import { SecureStore } from './lib/v2.js'
import { Shield } from './lib/shield.js'
import { AccessRequests } from './lib/access.js'
import { ReferenceBridge,serviceTargets } from './lib/credentials.js'
import { McpConnections } from './lib/mcp.js'
import { nativeCredentials } from './lib/native-credentials.js'
import { operationTool } from './lib/approval.js'
import { keychain } from './lib/keychain.js'
import { touch } from './lib/touch.js'
import { watchLock } from './lib/watch.js'
import { Requests } from './lib/requests.js'
import { buildTools } from './lib/tools.js'
import { privacyGuard } from './lib/privacy.js'
import { HybridVaultRemoteService } from './lib/remote.mjs'

export const name = 'hybrid-vault'
export const inject = ['tools','agents','userQuestions','credentials']

export async function apply(ctx, config = {}) {
  const store = new SecureStore({dir:config.storeDir || undefined, lockAfterMinutes:config.lockAfterMinutes})
  const requests = new Requests(store)
  const access=new AccessRequests(store)
  const targets=serviceTargets(config.allowedMcpUrls??[])
  const bridge=new ReferenceBridge(store,ctx.credentials,targets,access)
  const native=await nativeCredentials(ctx,bridge)
  const mcp=new McpConnections(bridge,native,config.mcpSuggestions)
  const backend = {store,requests,access,bridge,mcp,shield:new Shield(store),agents:ctx.agents,keychain,touch,disposed:false,pending:false}
  store.canLease=false
  const turnOf = agent => ctx.agents.turnBoundaryOf(agent.session).lastTurn
  ctx.effect(() => {
    backend.watch=watchLock(()=>{
      backend.touchToken=null
      backend.keyToken=null
      bridge.cancel()
      store.lock('system')
      native.sweep()
    })
    const timer = setInterval(() => {
      try {store.canLease=backend.watch.available;store.autoLock();native.sweep()} catch {store.lock('system');native.sweep()}
    }, 5000)
    timer.unref()
    return async () => {
      clearInterval(timer)
      backend.disposed=true
      backend.watch.dispose()
      const closing=mcp.dispose();bridge.dispose()
      store.lock('dispose')
      await closing
    }
  })
  await ctx.plugin(HybridVaultRemoteService, backend)
  ctx.tools.guard(privacyGuard(store.dir))
  ctx.tools.register(mcp.catalogTool())
  ctx.tools.register(mcp.connectTool(ctx.userQuestions))
  mcp.restoreNames()
  const operation = operationTool(store,ctx.userQuestions,config.allowedMcpUrls ?? [],undefined,bridge)
  for (const tool of buildTools(store,{requests,turnOf,operation})) ctx.tools.register(tool)
}
