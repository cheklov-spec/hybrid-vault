// DSH stores opaque plugin-owned records, never bearer values or globally resolvable variables.
import {createHash,randomBytes} from 'node:crypto'
import {checkBinding,operationDestination} from './operations.js'
const trusted=mode=>mode==='trusted'||mode==='trusted-open'
const fail=()=>{throw Error('VAULT_BINDING_UNAVAILABLE')}
const check=ok=>{if(!ok)fail()}
const digest=s=>createHash('sha256').update(s).digest('hex')
const validId=id=>typeof id==='string' && /^sec_[0-9a-f]{24}$/.test(id)
const active=e=>!e.expiresOn || e.expiresOn>=new Date().toISOString().slice(0,10)
const pointer=(id,link)=>`hv:ref:v1:${id}:apiKey:${link.nonce}`
const matches=(rec,id,link)=>!!link && rec?.kind==='grant' && rec.payload?.ref===pointer(id,link)
function accepts(e,target) {
  if(!['api-key','api-url-key'].includes(e.template)||!e.values.apiKey||(!target.managed&&!e.allowedOrigin&&!e.values.apiUrl))return false
  try {checkBinding(e,target.kind,target.endpoint);return true}catch{return false}
}
export function serviceTargets(allowed=[]) {
  const targets=['hapy-models','openai-models'].map(kind=>({kind,consumer:kind,label:kind==='hapy-models'?'Hybrid Hapy':'OpenAI',endpoint:operationDestination(kind)}))
  for(const url of allowed) {
    try {
      const endpoint=operationDestination('mcp-tools',url,allowed)
      if(!targets.some(t=>t.endpoint===endpoint))targets.push({kind:'mcp-tools',consumer:'mcp-'+digest(endpoint).slice(0,24),endpoint,label:'MCP · '+new URL(endpoint).hostname})
    } catch { /* Invalid config never authorizes a destination. */ }
  }
  return targets
}
export class ReferenceBridge {
  #proofs=new Map()
  #busy=false
  #closed=false
  #inflight=new Set()
  constructor(store,provider,targets,access){
    this.store=store;this.provider=provider;this.targets=targets;this.access=access
  }
  #key(id,target){
    check(validId(id))
    check(/^[0-9a-f]{32}$/.test(target.nonce))
    return 'hybrid-vault/link-'+digest(JSON.stringify([this.store.status().vaultId,id,target.consumer,target.endpoint,target.nonce])).slice(0,40)
  }
  #guard(id,revision,epoch){
    check(!this.#closed && this.store.status().format===2 && this.store.entry(id).revision===revision && this.store.accessEpoch===epoch)
  }
  async #erase(id,link){
    const key=this.#key(id,link)
    // modifyRecord(undefined) means no change in DSH. Tombstone our nonce-specific
    // pointer under the provider lock, then drop the now inert private record.
    await this.provider.modifyRecord(key,async rec=>{
      check(matches(rec,id,link));return {kind:'grant',payload:{revoked:true}}
    })
    await this.provider.deleteRecord(key)
  }
  async status({id},managed=false){
    const s=this.store
    check(validId(id));const e=s.entry(id), epoch=s.accessEpoch
    const connections=[]
    const links=e.bindings??[]
    const candidates=[...this.targets.filter(t=>!t.entryId||t.entryId===id),...links.filter(l=>!this.targets.some(t=>t.consumer===l.consumer && t.endpoint===l.endpoint && (!t.entryId||t.entryId===id))).map(l=>({...l,label:'MCP',removed:true}))]
    for(const target of candidates){
      const {consumer,label,endpoint}=target
      if(!managed && (target.managed || consumer.startsWith('http:')))continue
      const link=links.find(l=>l.consumer===consumer && l.endpoint===endpoint)
      if(!link&&!accepts(e,target))continue
      const rec=link?await this.provider.readRecord(this.#key(id,link)).catch(fail):undefined
      this.#guard(id,e.revision,epoch)
      const state=rec===undefined?(link?'missing':'vault'):matches(rec,id,link)?'linked':'conflict'
      connections.push({consumer,label,endpoint,state,active:state==='linked'&&!target.removed&&active(e)&&accepts(e,target),mode:link?.mode??(s.canLease?'trusted':'trusted-open'),removed:!!target.removed})
    }
    const proof=randomBytes(24).toString('hex')
    const info={id,revision:e.revision,title:e.title,eligible:active(e),connections,canLease:s.canLease}
    if(this.#proofs.size>=64)this.#proofs.delete(this.#proofs.keys().next().value)
    this.#proofs.set(proof,{...structuredClone(info),epoch,managed,until:Date.now()+120000})
    return {...info,proof}
  }
  async action({id,revision,proof,confirmed,consumer,action,mode},managed=false){
    const ticket=this.#proofs.get(proof);this.#proofs.delete(proof)
    check(!this.#busy && confirmed===true && ticket?.id===id && ticket.revision===revision && ticket.managed===managed && Date.now()<ticket.until)
    const view=ticket.connections.find(t=>t.consumer===consumer)
    check(view && ['link','remove'].includes(action))
    const s=this.store,epoch=ticket.epoch
    this.#guard(id,revision,epoch)
    const e=s.entry(id), links=e.bindings??[], old=links.find(l=>l.consumer===consumer)
    const target=this.targets.find(t=>t.consumer===consumer && t.endpoint===view.endpoint && (!t.entryId||t.entryId===id))
    const next=links.filter(l=>l.consumer!==consumer)
    this.#busy=true
    try {
      this.cancel(id)
      if(action==='link'){
        check(target && active(e) && accepts(e,target) && mode===(ticket.canLease?'trusted':'trusted-open') && (mode!=='trusted'||s.canLease) && view.state!=='conflict')
        const link={consumer,endpoint:target.endpoint,mode,nonce:old?.nonce??randomBytes(16).toString('hex')}
        // CAS against the exact record seen at confirmation. A pointer alone is inert.
        await this.provider.modifyRecord(this.#key(id,link),async rec=>{
          this.#guard(id,revision,epoch)
          check(view.state==='linked'?matches(rec,id,old):rec===undefined)
          return {kind:'grant',payload:{ref:pointer(id,link)}}
        })
        try {
          this.#guard(id,revision,epoch)
          s.setBindings(id,revision,[...next,link])
        } catch {
          if(view.state!=='linked') await this.#erase(id,link)
          fail()
        }
      }else{
        check(old)
        // Revoke locally first. Never remove a foreign or replaced record.
        s.setBindings(id,revision,next)
        if(view.state==='linked')await this.#erase(id,old)
      }
      s.audit({action:action==='link'?'link':'unlink',credentialId:id,ok:true})
      return await this.status({id},managed)
    }catch{fail()}finally{this.#busy=false}
  }
  cancel(id){for(const op of this.#inflight)if(!id||op.id===id)op.controller.abort()}
  dispose(){this.#closed=true;this.cancel();this.#proofs.clear();this.access.dispose()}
  currentGrant(target,revision){
    if(this.#closed || !target.managed || !this.targets.includes(target))return false
    const entry=this.store.boundEntry(target.entryId,target.consumer,target.endpoint,true)
    return entry.revision===revision && trusted(entry.bindings[0].mode)
  }
  // Host-only, never exposed as a tool or remote method. The native transport
  // resolves only the binding captured at the owner's authorization.
  async resolveGrant(target,revision){
    check(this.currentGrant(target,revision))
    const result=await this.#bound(target.entryId,target)
    check(result && result.entry.revision===revision && this.currentGrant(target,revision))
    const value=result.entry.values.apiKey
    check(typeof value==='string' && /^[\x21-\x7e]{1,8192}$/.test(value))
    return value
  }
  async #bound(id,target,metadataOnly=false){
    const s=this.store
    if(s.status().unlocked && !s.entry(id).bindings?.some(l=>l.consumer===target.consumer && l.endpoint===target.endpoint))return null
    const meta=s.boundEntry(id,target.consumer,target.endpoint,true)
    const [link]=meta.bindings
    const rec=await this.provider.readRecord(this.#key(id,link)).catch(fail)
    check(matches(rec,id,link) && !this.#closed && !this.#busy)
    const entry=s.boundEntry(id,target.consumer,target.endpoint,metadataOnly)
    check(entry.revision===meta.revision && (metadataOnly || (accepts(entry,target) && active(entry))))
    return {entry,link}
  }
  // Only trusted built-in adapters call this method. No RPC/tool returns an entry.
  async run({id,endpoint,exec,approve,send,consumer,probe=false,fetchImpl=globalThis.fetch}){
    check(validId(id)&&!this.#closed && !this.#busy && exec?.agent && !exec.parent && exec.agent.session?.header?.origin!=='subagent')
    const target=this.targets.find(t=>t.endpoint===endpoint && (!t.entryId || t.entryId===id) && (consumer?t.consumer===consumer:!t.managed))
    check(target)
    const s=this.store
    let bound
    try {bound=await this.#bound(id,target,true)} catch {if(s.status().unlocked)fail()}
    if(!bound && !s.status().unlocked){
      if(probe)fail()
      if(!await this.access.wait(exec,{label:target.label,endpoint}))return {status:'cancelled'}
      bound=await this.#bound(id,target,true)
    }
    exec.signal.throwIfAborted()
    if(!trusted(bound?.link.mode)) {
      if(target.managed)fail()
      if(!s.status().unlocked && !await this.access.wait(exec,{label:target.label,endpoint}))return {status:'cancelled'}
      const ticket=await this.status({id})
      const connection=ticket.connections.find(c=>c.consumer===target.consumer && c.endpoint===endpoint)
      if(!ticket.eligible || !connection || !['vault','linked'].includes(connection.state))throw Error('Bind this credential to the exact service in Vault first.')
      exec.signal.throwIfAborted()
      if(!await approve({title:ticket.title,canLease:ticket.canLease}))return {status:'cancelled'}
      exec.signal.throwIfAborted()
      await this.action({id,revision:ticket.revision,consumer:target.consumer,proof:ticket.proof,action:'link',confirmed:true,mode:ticket.canLease?'trusted':'trusted-open'})
      bound=await this.#bound(id,target,true)
    }
    check(trusted(bound?.link.mode))
    const revision=bound.entry.revision, nonce=bound.link.nonce, mode=bound.link.mode
    const epoch=s.accessEpoch
    const op={id,controller:new AbortController()}
    this.#inflight.add(op)
    const signal=AbortSignal.any([exec.signal,op.controller.signal])
    const validate=async()=>{
      signal.throwIfAborted()
      const now=await this.#bound(id,target)
      signal.throwIfAborted()
      check(!this.#closed && !this.#busy && this.targets.includes(target) && !!now===!!bound && now?.link.nonce===nonce && now?.link.mode===mode)
      if(mode!=='trusted')check(s.accessEpoch===epoch)
      const entry=now.entry
      check(entry.revision===revision && active(entry))
      checkBinding(entry,target.kind,endpoint)
      return entry
    }
    try {
      const entry=await validate()
      try {
        check(s.audit({action:'approved-use',credentialId:id,kind:target.consumer}))
        const guarded=async(url,init)=>{
          check(url===endpoint && init.redirect==='error')
          await validate();signal.throwIfAborted()
          return fetchImpl(url,{...init,signal:AbortSignal.any([signal,init.signal].filter(Boolean))})
        }
        const result=await send(entry,signal,guarded)
        signal.throwIfAborted()
        s.audit({action:'use',credentialId:id,kind:target.consumer,ok:true})
        return result
      }finally{entry.values={}}
    }catch(error){
      s.audit({action:'use',credentialId:id,kind:target.consumer,ok:false})
      throw Error('Operation failed. Check status before retrying.')
    }
    finally{this.#inflight.delete(op)}
  }
}
