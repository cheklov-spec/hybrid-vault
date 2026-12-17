import { SecureStore } from './lib/v2.js'
import { operationTool } from './lib/approval.js'
import { keychain } from './lib/keychain.js'
import { touch } from './lib/touch.js'
import { watchLock } from './lib/watch.js'
import { Requests } from './lib/requests.js'
import { buildTools } from './lib/tools.js'
import { HybridVaultRemoteService } from './lib/remote.mjs'

export const name = 'hybrid-vault'
export const inject = ['tools','agents','userQuestions']

export async function apply(ctx, config = {}) {
  const store = new SecureStore({dir:config.storeDir || undefined, lockAfterMinutes:config.lockAfterMinutes})
  const requests = new Requests(store)
  const backend = {store,requests,agents:ctx.agents,keychain,touch,disposed:false,pending:false}
  const turnOf = agent => ctx.agents.turnBoundaryOf(agent.session).lastTurn
  ctx.effect(() => {
    backend.watch=watchLock(()=>{
      backend.touchToken=null
      backend.keyToken=null
      store.lock('system')
    })
    const timer = setInterval(() => store.autoLock(), 5000)
    timer.unref()
    return () => {
      clearInterval(timer)
      backend.disposed=true
      backend.watch.dispose()
      if (store.status().unlocked) store.lock('dispose')
    }
  })
  await ctx.plugin(HybridVaultRemoteService, backend)
  const operation = operationTool(store,ctx.userQuestions,config.allowedMcpUrls ?? [])
  for (const tool of buildTools(store,{requests,turnOf,operation})) ctx.tools.register(tool)
}
