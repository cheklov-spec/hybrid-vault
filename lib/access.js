import { randomUUID } from 'node:crypto'

const timeoutMs=90_000

// Host-owned display metadata only: no arguments, credentials, or request body.
function prompt(label,endpoint) {
  if (typeof label!=='string' || !label.trim() || label.length>160 || /\p{C}/u.test(label)) return null
  if (typeof endpoint!=='string' || endpoint.length>2048 ||
      !/^https:\/\/[A-Za-z0-9.-]+(?::[0-9]+)?(?:\/[A-Za-z0-9._~/-]*)?$/.test(endpoint)) return null
  const url=URL.parse(endpoint)
  if (!url || url.protocol!=='https:') return null
  return {label:label.trim(),endpoint:url.href}
}

// This gate *only* pauses a call for an unlock. Service-specific consent and
// revalidation of the destination, revision and expiry remain the caller's job.
export class AccessRequests {
  #store
  #requests=new Map()
  #disposed=false
  constructor(store) { this.#store=store }

  #current(sessionId) {
    const row=this.#requests.get(sessionId)
    if (row && (this.#disposed || row.signal.aborted || Date.now()>=row.until)) {
      row.settle(false)
      return undefined
    }
    return row
  }

  async wait(exec,{label,endpoint,restoreMcp=false,discover}) {
    const sessionId=exec?.agent?.id,signal=exec?.signal
    if (this.#disposed || typeof sessionId!=='string' || !sessionId || exec.parent ||
        exec.agent.session?.header?.origin==='subagent' || !signal || signal.aborted || this.#current(sessionId)) return false
    const info=typeof discover==='string' && /^[a-z][a-z0-9_-]{0,31}$/.test(discover)
      ? {label:`MCP · ${discover}`,endpoint:'',discover:true}
      :restoreMcp===true ? {label:'MCP · Vault',endpoint:''} : prompt(label,endpoint)
    if (!info) return false
    const state=this.#store.status()
    if (state.unlocked) return true
    if (state.exists===false || state.state==='corrupt') return false
    return new Promise(resolve=>{
      const id=randomUUID(),until=Date.now()+timeoutMs
      const cancel=()=>settle(false)
      const settle=approved=>{
        if (this.#requests.get(sessionId)?.id!==id) return
        this.#requests.delete(sessionId)
        signal.removeEventListener('abort',cancel)
        clearTimeout(timer)
        resolve(approved)
      }
      const timer=setTimeout(cancel,timeoutMs)
      timer.unref?.()
      this.#requests.set(sessionId,{id,info,until,signal,settle,vaultId:state.vaultId})
      signal.addEventListener('abort',cancel,{once:true})
      if (signal.aborted) cancel()
    })
  }

  pending({sessionId}={}) {
    const row=this.#current(sessionId)
    return row ? {id:row.id,...row.info} : null
  }

  finish({id,sessionId,approved}={}) {
    const row=this.#current(sessionId)
    if (!row || row.id!==id || typeof approved!=='boolean') return false
    let granted=false
    if (approved) {
      const state=this.#store.status()
      granted=state.unlocked===true && state.vaultId===row.vaultId && this.#current(sessionId)===row
    }
    row.settle(granted)
    return granted
  }

  dispose() {
    this.#disposed=true
    for (const row of this.#requests.values()) row.settle(false)
  }
}
