import { Remote, TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol'
import { randomBytes } from 'node:crypto'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { writeJsonAtomicSync } from './atomic.js'

// Plain JS methods: keep the parameter names aligned with the client's WIRE map.
export function markRemoteMethod(serviceClass, method) {
  const instance = Object.create(serviceClass.prototype)
  Remote(method)(undefined, {
    kind:'method', name:method, static:false, private:false,
    addInitializer(fn) { fn.call(instance) },
  })
}

export class HybridVaultRemoteService extends TypertRemoteService {
  static inject = []
  constructor(ctx, config) {
    super(ctx, 'hybridVault')
    this.backend = config
  }
  get owner() {
    if (this.ctx.invocation?.peer?.principal?.kind !== 'owner') throw Error('Owner access required')
    return this.backend
  }
  welcome() {
    const {store}=this.owner
    const state=store.status()
    return {offer:state.state==='absent' && !state.exists && !existsSync(join(store.dir,'welcome-dismissed.json'))}
  }
  deferWelcome() {
    const {store}=this.owner
    if (store.status().state==='absent') writeJsonAtomicSync(join(store.dir,'welcome-dismissed.json'),true)
    return {offer:false}
  }
  status() {
    const {store,keychain,touch,requests,watch,shield}=this.owner
    const state=store.status()
    return {...state,accessEpoch:store.accessEpoch,openRevision:store.data?.revision,hasLeases:store.hasLeases===true,shield:shield?.settings(),watchAvailable:watch?.available===true,historyError:requests?.historyError===true,keychainAvailable:keychain?.available===true,
      touchAvailable:state.format===2 && !!state.vaultId && !state.keychain && touch?.available===true}
  }
  shieldPolicy() { return this.owner.shield.settings() }
  configureShield(request) { return this.owner.shield.configure(request) }
  saveShield(request) { return this.owner.shield.save(request) }
  editShield(request) { const backend=this.owner;backend.bridge?.cancel(request.id);const result=backend.shield.edit(request);backend.mcp?.sync();return result }
  credentialStatus(request) {return this.owner.bridge.status(request)}
  credentialAction(request) {const backend=this.owner;return backend.bridge.action(request).finally(()=>backend.mcp?.sync())}
  pendingAccess(request) {return this.owner.access.pending(request)}
  finishAccess(request) {return this.owner.access.finish(request)}
  mcpInfo(request) {return this.owner.mcp.info(request)}
  mcpConnect(request) {return this.owner.mcp.connect(request)}
  mcpDisconnect(request) {return this.owner.mcp.disconnect(request)}
  async touchAccess(action) {
    const backend=this.owner
    const {store,touch}=backend
    const state=store.status()
    if (backend.pending || backend.disposed || state.format!==2 || !state.vaultId || state.keychain) throw Error('Unavailable')
    if (action==='disable' && state.unlocked && state.touchId) {
      store.disableTouch()
      return this.status()
    }
    const enroll=action==='enable' && state.unlocked && !state.touchId
    const unlock=action==='unlock' && !state.unlocked && state.touchId
    if ((!enroll && !unlock) || !touch?.available) throw Error('Unavailable')
    const token=Symbol()
    backend.touchToken=token
    backend.pending=true
    let result
    try {
      result=await touch.derive(state.vaultId,enroll?undefined:store.touchBlob())
      const now=store.status()
      if (backend.disposed || backend.touchToken!==token || now.vaultId!==state.vaultId ||
          now.unlocked!==state.unlocked || now.touchId!==state.touchId) throw Error('Unavailable')
      if (enroll) store.enableTouch(result.raw,result.blob)
      else {store.unlockTouch(result.raw);backend.mcp?.sync()}
      return this.status()
    } catch { throw Error('Touch ID unavailable; use master password') }
    finally { result?.raw?.fill(0); backend.pending=false; backend.touchToken=null }
  }
  migrate(password) {
    const {store}=this.owner
    if (!store.status().unlocked) throw Error('Vault is locked')
    store.migrate(password)
    return this.status()
  }
  async keyAccess(action) {
    const backend=this.owner
    const {store,keychain}=backend
    const state=store.status()
    if (backend.pending || !keychain.available || state.touchId || state.format!==2 || !state.vaultId) throw Error('Keychain unavailable')
    const id=state.vaultId
    const token=Symbol()
    backend.keyToken=token
    let raw
    backend.pending=true
    try {
      if (action==='unlock' && !state.unlocked && state.keychain) {
        raw=await keychain.get(id)
        if (backend.disposed || backend.keyToken!==token || store.status().vaultId!==id) throw Error('Vault changed')
        store.unlockKeychain(raw);backend.mcp?.sync()
      } else if (action==='enable' && state.unlocked && !state.keychain) {
        raw=randomBytes(32)
        await keychain.put(id,raw)
        try {
          if (backend.disposed || backend.keyToken!==token || store.status().vaultId!==id) throw Error('Vault changed')
          store.enableKeychain(raw)
        } catch (error) { await keychain.remove(id); throw error }
      } else if (action==='disable' && state.unlocked && state.keychain) {
        store.disableKeychain()
        try { await keychain.remove(id) }
        catch {return {...this.status(),cleanupRequired:true}}
      } else throw Error('Unavailable')
      return this.status()
    } catch { throw Error('Keychain operation unavailable; use master password') }
    finally {raw?.fill(0); backend.pending=false; backend.keyToken=null}
  }
  init(password) { return this.owner.store.initialize(password) }
  changePassword(request) {
    const backend=this.owner
    if (backend.pending) throw Error('Busy')
    backend.store.changePassword(request.current,request.next)
    return this.status()
  }
  setIdle(minutes) {
    this.owner.store.setIdle(minutes)
    return this.status()
  }
  async unlock(password) {
    const backend=this.owner; backend.touchToken=null; backend.keyToken=null
    if (backend.disposed || backend.pending)throw Error('Unavailable')
    backend.pending=true
    try {
      const state=backend.store.unlockAsync?await backend.store.unlockAsync(password):backend.store.unlock(password)
      if(backend.disposed)throw Error('Unavailable')
      backend.mcp?.sync();return state
    } finally {backend.pending=false}
  }
  lock() { const backend=this.owner; backend.touchToken=null; backend.keyToken=null; backend.bridge?.cancel(); const result=backend.store.lock('manual');backend.mcp?.sync();return result }
  list() {
    const {store}=this.owner
    return {ok:true,entries:store.ownerList()}
  }
  duplicateGroups() {return {groups:this.owner.store.duplicateGroups()}}
  setClipboard(seconds) { this.owner.store.setClipboard(seconds); return this.status() }
  activity() { return {events:this.owner.store.recentActivity()} }
  backup() { return this.owner.store.backup() }
  previewBackup(request) { return this.owner.store.previewBackup(request) }
  importBackup(request) { return this.owner.store.importBackup(request) }
  save(entry) { const backend=this.owner;if(entry.id)backend.bridge?.cancel(entry.id);const saved=backend.store.save(entry);if(entry.id)backend.mcp?.sync();return {ok:true,entry:saved} }
  remove(request) {
    const {store}=this.owner
    if (store.describe(request.id).revision!==request.revision) throw Error('STALE_ENTRY')
    this.owner.bridge?.cancel(request.id)
    return store.remove(request.id)
  }
  reveal(request) {
    const store=this.owner.store
    const meta=store.describe(request.id)
    if(meta.revision!==request.revision)throw Error('STALE_ENTRY')
    if(!meta.fields.some(f=>f.name===request.field))throw Error('Unknown field')
    const entry=store.reveal(request.id)
    return {revision:entry.revision,value:entry.values[request.field]}
  }
  get history() {
    const {requests}=this.owner
    if (requests.historyError) throw Error('HISTORY_UNAVAILABLE')
    return requests
  }
  pendingRequest(request) { return {ok:true,request:this.history.get(request)} }
  choices(request) { return {entries:this.history.choices(request)} }
  selectRequest(request) { return {ok:true,request:this.history.select(request)} }
  submitRequest(request) { return {ok:true,request:this.history.submit(request)} }
  resumeRequest(request) { return {ok:true,continued:this.history.resume(request,this.owner.agents)} }
  dismissRequest(request) { return {ok:true,request:this.history.dismiss(request)} }
}
for (const method of ['status','init','unlock','lock','list','save','remove','reveal','pendingRequest','submitRequest','resumeRequest','dismissRequest','migrate','keyAccess','touchAccess','changePassword','setIdle','choices','selectRequest','setClipboard','activity','backup','previewBackup','importBackup','welcome','deferWelcome','shieldPolicy','configureShield','saveShield','editShield','credentialStatus','credentialAction','pendingAccess','finishAccess','mcpInfo','mcpConnect','mcpDisconnect','duplicateGroups']) markRemoteMethod(HybridVaultRemoteService, method)
