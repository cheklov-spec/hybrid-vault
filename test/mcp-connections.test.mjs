import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,realpathSync,rmSync,readFileSync} from 'node:fs'
import {join,dirname} from 'node:path'
import {tmpdir} from 'node:os'
import {SecureStore} from '../lib/v2.js'
import {ReferenceBridge} from '../lib/credentials.js'
import {AccessRequests} from '../lib/access.js'
import {McpConnections} from '../lib/mcp.js'
import {Shield} from '../lib/shield.js'
import {HybridVaultRemoteService} from '../lib/remote.mjs'
import {Context} from '@deepseek-ai/cordis'
const password='temporary-only'
const exec={agent:{id:'test'},signal:new AbortController().signal}
function fixture(t) {
  const root=realpathSync(tmpdir()),dir=mkdtempSync(join(root,'hv-connection-'))
  const records=new Map(),tools=new Map(),traffic=[]
  const registry={register(tool){if(tools.has(tool.name))throw Error('duplicate');tools.set(tool.name,tool);return ()=>tools.delete(tool.name)}}
  const provider={async readRecord(k){return records.get(k)},async modifyRecord(k,fn){const v=await fn(records.get(k));if(v)records.set(k,v);return v},async deleteRecord(k){records.delete(k)}}
  let toolName='example-action'
  async function fake(url,request){
    const {id,method,params}=JSON.parse(request.body)
    traffic.push({url,method,headers:request.headers})
    if(!id)return new Response(null,{status:202})
    const result=method==='initialize'?{protocolVersion:'2025-03-26'}:method==='tools/list'?{tools:[{name:toolName,inputSchema:{type:'object'}}]}:{content:[{type:'text',text:params.name}]}
    return Response.json({jsonrpc:'2.0',id,result})
  }
  function open(){
    const store=new SecureStore({dir}),access=new AccessRequests(store),bridge=new ReferenceBridge(store,provider,[],access)
    const mcp=new McpConnections(bridge,registry,fake)
    return {store,access,bridge,mcp,dispose(){mcp.dispose();bridge.dispose();store.lock()}}
  }
  const backend=open();backend.store.initialize(password)
  t.after(()=>{backend.dispose();assert.equal(realpathSync(dir),dir);assert.equal(dirname(dir),root);rmSync(dir,{recursive:true})})
  function add(name,auth='bearer'){
    const allowedOrigin=`https://${name}.invalid`
    const {id,revision}=backend.store.save({title:name,allowedOrigin,template:'api-key',fields:[{name:'apiKey'}],values:{apiKey:'synthetic-'+name}})
    return {id,revision,endpoint:allowedOrigin+'/mcp',auth,name,confirmed:true}
  }
  return {backend,provider,open,records,tools,traffic,add,rename:v=>{toolName=v}}
}
test('two independently approved endpoints, arbitrary runtime tools, no auto-call, restart and revoke',async t=>{
  const {backend,open,records,tools,traffic,add,rename}=fixture(t),a=add('alpha'),b=add('beta','x-api-key')
  await backend.mcp.connect(a);await backend.mcp.connect(b)
  assert.equal(traffic.length,0);assert.equal(tools.size,4);assert.equal(records.size,2)
  assert.ok(!JSON.stringify([...records]).includes('synthetic-'))
  assert.equal((await backend.mcp.test({...a,revision:2})).count,1)
  assert.equal(traffic[0].headers.Authorization,'Bearer synthetic-alpha')
  backend.store.lock('idle');rename('new-tool-42')
  const call=tools.get('mcp__beta__call_tool')
  const result=JSON.parse(await call.execute({name:'new-tool-42',arguments:{}},exec))
  assert.equal(result.content[0],'new-tool-42');assert.equal(traffic.at(-1).headers['X-API-Key'],'synthetic-beta')
  assert.equal(traffic.at(-1).headers.Authorization,undefined);assert.equal(traffic.at(-1).url,b.endpoint)
  backend.dispose();assert.equal(tools.size,0)
  const second=open();const catalog=second.mcp.catalogTool().execute({},exec)
  const pending=second.access.pending({sessionId:'test'});assert.equal(pending.endpoint,'')
  second.store.unlock(password);second.access.finish({id:pending.id,sessionId:'test',approved:true})
  assert.deepEqual(JSON.parse(await catalog),{servers:['alpha','beta']});second.mcp.sync();assert.equal(tools.size,4)
  const old=tools.get('mcp__alpha__list_tools');await second.mcp.disconnect({...a,revision:2})
  assert.equal(tools.size,2);assert.equal(records.size,1);await assert.rejects(old.execute({},exec))
  assert.equal(second.store.describe(a.id).title,'alpha');second.dispose()
})
test('owner-only RPC rejects changed destinations, collision, non-HTTPS and absent confirmation',async t=>{
  const {backend,tools,traffic,add,records}=fixture(t),a=add('alpha')
  const ctx=new Context(),fiber=ctx.plugin(HybridVaultRemoteService,backend);await fiber;t.after(()=>fiber.dispose())
  const api=kind=>ctx.extend({invocation:{peer:{principal:{kind}}}}).get('hybridVault')
  for(const name of ['mcpInfo','mcpConnect','mcpTest','mcpDisconnect'])assert.throws(()=>api('guest')[name](a),/Owner/)
  for(const delta of [{confirmed:false},{revision:5},{name:'wrong name'},{auth:'cookie'},...['https://other.invalid/mcp','https://alpha.invalid/mcp?token=test','http://alpha.invalid/mcp','https://user@alpha.invalid/mcp'].map(endpoint=>({endpoint}))])await assert.rejects(api('owner').mcpConnect({...a,...delta}))
  tools.set('mcp__alpha__call_tool',{})
  await assert.rejects(api('owner').mcpConnect(a));assert.equal(tools.size,1);assert.equal(records.size,0);assert.equal(traffic.length,0)
  tools.clear();await api('owner').mcpConnect(a);assert.equal(api('owner').mcpInfo(a).connections.length,1)
  await assert.rejects(api('owner').mcpConnect({...a,revision:2}));assert.equal(traffic.length,0)
  assert.ok(!readFileSync(backend.store.vaultPath,'utf8').includes(a.endpoint))
})
test('pre-filled settings never authorize, register or connect by themselves',async t=>{
  const {backend,tools,add,traffic,records}=fixture(t),a=add('demo')
  const suggested=new McpConnections(backend.bridge,{register(){throw Error()}},undefined,[a])
  suggested.sync();assert.equal(suggested.info(a).endpoint,a.endpoint)
  assert.equal(suggested.info(a).connections.length,0);assert.equal(tools.size,0)
  assert.equal(records.size,0);assert.equal(traffic.length,0);suggested.dispose()
})
test('chat first use: encrypted hint, decline does nothing, approval persists, subsequent calls do not ask',async t=>{
  const {backend,traffic,tools,records,open}=fixture(t)
  const shield=new Shield(backend.store)
  const hint={name:'desk',endpoint:'https://desk.invalid/mcp',auth:'bearer'}
  backend.store.lock();shield.save({requestId:'req_'+'a'.repeat(24),confirmed:false,items:[{title:'Desk',category:'MCP',allowedOrigin:'https://desk.invalid',template:'api-key',value:'synthetic-desk'}],suggestions:[hint]})
  assert.ok(!readFileSync(backend.store.vaultPath,'utf8').includes(hint.endpoint));backend.dispose()
  const next=open();next.store.unlock(password)
  let count=0
  const tool=next.mcp.connectTool({ask:async({questions:[q]})=>{count++;assert.ok(q.detail.includes(hint.endpoint));return {answers:[{id:q.id,selected:[count===1?q.intent.reject:q.intent.approve]}]}}})
  const call=()=>tool.execute({server:'desk'},exec)
  assert.equal(JSON.parse(await call()).status,'cancelled');assert.equal(records.size+traffic.length,0)
  assert.equal(JSON.parse(await call()).tools.length,1);assert.equal(tools.size,2)
  assert.equal(JSON.parse(await call()).tools.length,1);assert.equal(count,2);next.dispose()
})
test('fresh chat discovers tools across restart; index alone cannot authorize network requests',async t=>{
  const {backend,open,tools,traffic,add}=fixture(t),a=add('demo')
  await backend.mcp.connect(a)
  const index=readFileSync(join(backend.store.dir,'mcp-names.json'),'utf8')
  assert.deepEqual(JSON.parse(index).names,['demo']);assert.ok(!index.includes(a.endpoint)&&!index.includes(a.id))
  backend.dispose();const next=open();next.mcp.restoreNames()
  assert.equal(tools.size,2);assert.equal(traffic.length,0)
  const fresh={...exec,agent:{id:'another-chat'}}
  const task=tools.get('mcp__demo__list_tools').execute({},fresh)
  const pending=next.access.pending({sessionId:'another-chat'});assert.ok(pending);assert.equal(traffic.length,0)
  next.store.unlock(password);next.mcp.sync();next.access.finish({sessionId:'another-chat',id:pending.id,approved:true})
  assert.equal(JSON.parse(await task).tools.length,1)
  assert.equal(JSON.parse(await tools.get('mcp__demo__list_tools').execute({},exec)).tools.length,1)
  await next.mcp.disconnect({...a,revision:2});next.dispose();const third=open();third.mcp.restoreNames();assert.equal(tools.size,0);third.dispose()
})
test('legacy named MCP keeps the same credential pointer without another approval or tool duplication',async t=>{
  const {backend,open,records,tools,add}=fixture(t),a=add('support')
  const target={entryId:a.id,endpoint:a.endpoint,consumer:'mcp-support',kind:'mcp-tools',label:'Support'}
  backend.bridge.targets.push(target)
  const ticket=await backend.bridge.status(a)
  await backend.bridge.action({id:a.id,proof:ticket.proof,revision:a.revision,action:'link',consumer:target.consumer,confirmed:true,mode:'trusted'})
  const before=JSON.stringify([...records]);backend.dispose()
  const next=open();next.store.unlock(password);next.mcp.sync()
  assert.equal(tools.size,2);assert.equal((await next.mcp.test({...a,revision:2})).count,1)
  assert.equal(JSON.stringify([...records]),before);next.dispose()
})
