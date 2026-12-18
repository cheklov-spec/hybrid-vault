import {createRequire} from 'node:module'
import {join} from 'node:path'
import {randomUUID} from 'node:crypto'
import {protectResult} from './result-privacy.js'

const denied='Credential unavailable. Unlock Vault or restore the saved grant before trying again.'
const withheld=()=>({kind:'block',feedback:[{type:'text',text:'Sensitive service response withheld. Do not retry automatically.'}]})

// Resolve DSH's own package, never install a second copy of the client SDK.
export function installedManager(ctx){
  const service=ctx.get('mcpManager')
  if(service && typeof service.register==='function' && typeof service.whenSettled==='function'){
    const Type=Object.getPrototypeOf(service)?.constructor
    if(Type?.Config && Type.prototype.register)return Type
  }
  if(!process.env.DSH_INSTALL_DIR)return null
  try{return createRequire(join(process.env.DSH_INSTALL_DIR,'package.json'))('@deepseek-ai/dsh-mcp-manager').default}
  catch{return null}
}

// The global manager always uses its *owner's* credentials. A separate service
// scope keeps resolve() private to these registrations. Do not overrule the
// profile provider or put plaintext in env, Settings or a credential record.
export async function nativeCredentials(ctx,bridge,Manager=installedManager(ctx)){
  if(!Manager)return {available:()=>false,bind(){},remove(){},sweep(){},dispose(){},status:async server=>({server,status:'unavailable'})}
  const child=ctx.isolate('credentials').isolate('mcpClientHost').isolate('mcpManager')
  const refs=new Map(),rows=new Map(),executing=new WeakMap()
  const active=row=>{
    if(!row || refs.get(row.ref)!==row)return false
    try {return bridge.currentGrant(row.target,row.revision)}catch{return false}
  }
  child.provide('credentials',{
    async resolve(ref){
      const row=refs.get(ref)
      if(!active(row))return undefined
      try {
        const value=await bridge.resolveGrant(row.target,row.revision)
        if(!active(row)||!value)return undefined
        row.secrets.add(value)
        return {value,source:'store'}
      }catch{return undefined}
    },
  })
  const fiber=child.plugin(Manager,{})
  await fiber
  const manager=child.get('mcpManager')
  if(!manager)throw Error('Native manager unavailable')
  // Capture before dispatch: the grant might rotate or disappear in flight.
  const lookup=name=>{
    if(!name?.startsWith('mcp__'))return
    let found
    for(const row of rows.values())if(name.startsWith(row.prefix)&&(!found||row.prefix.length>found.prefix.length))found=row
    return found
  }
  ctx.tools.guard(exec=>{
    const row=lookup(exec.name)
    if(!row)return
    if(!active(row)||!row.secrets.size)return denied
    executing.set(exec,row)
  })
  ctx.on('tools/post-execute',async(exec,result,next)=>{
    const row=executing.get(exec)??lookup(exec.name)
    if(!row)return next()
    if(exec.signal.aborted || !active(row) || !row.secrets.size || !protectResult(result,row.secrets))return withheld()
    const decision=await next()
    return !exec.signal.aborted && active(row) && protectResult(decision,row.secrets)?decision:withheld()
  })
  // The native loader may contribute descriptions and schemas to the request
  // without a tool result. Never rewrite a frozen AgentLoop request. Stop it
  // before the adapter instead, without retaining its contents or diagnostics.
  ctx.on('llm/stream',(options,next)=>{
    const secrets=[...refs.values()].flatMap(row=>[...row.secrets]).filter(s=>s.length>=8)
    if(secrets.length){
      const {messages,system,tools,toolHistory}=options
      // Only examine the wire-shaped request, never functions, abort signals
      // or the provider's runtime internals. Bound scratch space per message.
      if(![system,tools,toolHistory,...(messages??[])].every(part=>protectResult(part,secrets))){
        return (async function*(){throw Error('Vault could not safely send this request. Review the conversation and service metadata.')})()
      }
    }
    return next()
  })
  function remove(name){
    const row=rows.get(name)
    if(!row || !refs.has(row.ref))return
    refs.delete(row.ref)
    row.off()
    // Keep a denying tombstone while the native manager serializes disposal.
    row.secrets.clear()
    void (async()=>{
      for await(const views of manager.watch(AbortSignal.timeout(35000))){
        if(rows.get(name)!==row)return
        if(!views.some(v=>v.name===name)){rows.delete(name);return}
      }
    })().catch(()=>{})
  }
  function available(name){
    return !ctx.get('mcpManager')?.list().some(s=>s.name===name) && !rows.get(name)?.secrets.size
  }
  function bind(target,revision){
    const {name,endpoint,auth}=target
    const previous=rows.get(name)
    if(previous && previous.target===target && previous.revision===revision && active(previous))return
    remove(name)
    if(!available(name))throw Error('MCP_NAME_IN_USE')
    const ref='HV_'+randomUUID().replaceAll('-','')
    const token='${credential:'+ref+'}'
    const headers=auth==='bearer'?{Authorization:'Bearer '+token}:{'X-API-Key':token}
    const row={target,revision,ref,secrets:new Set(),prefix:`mcp__${name}__`}
    refs.set(ref,row);rows.set(name,row)
    try {
      row.off=manager.register(name,{transport:'streamable-http',url:endpoint,headers,toolLoading:'on-demand'})
    }catch{refs.delete(ref);rows.delete(name);throw Error('Native registration unavailable')}
  }
  async function status(name,signal=AbortSignal.timeout(32000)){
    const row=rows.get(name)
    if(!active(row))return {server:name,status:'unavailable'}
    // The manager serializes removal and mount; the old status may remain
    // visible briefly during rotation. Never announce the retired generation.
    for await(const views of manager.watch(AbortSignal.any([signal,AbortSignal.timeout(32000)]))){
      if(!active(row))break
      const state=views.find(s=>s.name===name)?.status
      if(!state || state.state==='connecting'||state.state==='closed')continue
      if(state.state==='connected'&&!row.secrets.size)continue
      return {server:name,status:state.state,...(state.state==='connected'?{count:state.toolCount}:{})}
    }
    return {server:name,status:'unavailable'}
  }
  return {available,bind,remove,status,
    sweep(){for(const row of refs.values())if(!active(row))remove(row.target.name)},
    dispose(){for(const row of refs.values())remove(row.target.name);return fiber.dispose()},
  }
}
