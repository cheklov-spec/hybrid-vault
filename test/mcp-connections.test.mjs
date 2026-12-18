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
  const provider={async readRecord(k){return records.get(k)},async modifyRecord(k,fn){const v=await fn(records.get(k));if(v)records.set(k,v);return v},async deleteRecord(k){records.delete(k)}}
  function open(){
    const store=new SecureStore({dir}),access=new AccessRequests(store),bridge=new ReferenceBridge(store,provider,[],access)
    const native={
      available:name=>!tools.has(name),
      bind(target,revision){tools.set(target.name,{target,revision})},remove:name=>tools.delete(name),
      sweep(){for(const [name,row] of tools)if(row.target&&!bridge.currentGrant(row.target,row.revision))tools.delete(name)},
      async status(name){
        const {target,revision}=tools.get(name)
        const value=await bridge.resolveGrant(target,revision)
        traffic.push({url:target.endpoint,auth:target.auth,valid:value==='synthetic-'+target.name})
        return {server:name,status:'connected',count:293}
      },dispose(){tools.clear()},
    }
    const mcp=new McpConnections(bridge,native)
    return {store,access,bridge,mcp,dispose(){mcp.dispose();bridge.dispose();store.lock()}}
  }
  const backend=open();backend.store.initialize(password)
  t.after(()=>{backend.dispose();assert.equal(realpathSync(dir),dir);assert.equal(dirname(dir),root);rmSync(dir,{recursive:true})})
  function add(name,auth='bearer'){
    const allowedOrigin=`https://${name}.invalid`
    const {id,revision}=backend.store.save({title:name,allowedOrigin,template:'api-key',fields:[{name:'apiKey'}],values:{apiKey:'synthetic-'+name}})
    return {id,revision,endpoint:allowedOrigin+'/mcp',auth,name,confirmed:true}
  }
  return {backend,provider,open,records,tools,traffic,add}
}
test('approved credentials survive idle and restart; changed or revoked records fail closed',async t=>{
  const {backend,open,records,tools,traffic,add}=fixture(t),a=add('alpha'),b=add('beta','x-api-key')
  await backend.mcp.connect(a);await backend.mcp.connect(b)
  assert.equal(tools.size,2);assert.equal(records.size,2)
  assert.ok(!JSON.stringify([...records]).includes('synthetic-'))
  assert.equal((await backend.mcp.native.status(a.name)).count,293)
  assert.deepEqual(traffic[0],{url:a.endpoint,auth:'bearer',valid:true})
  backend.store.lock('idle');await backend.mcp.native.status('beta')
  assert.deepEqual(traffic.at(-1),{url:b.endpoint,auth:'x-api-key',valid:true})
  backend.dispose();assert.equal(tools.size,0)
  const second=open();const catalog=second.mcp.catalogTool().execute({},exec)
  const pending=second.access.pending({sessionId:'test'});assert.equal(pending.endpoint,'')
  second.store.unlock(password);second.access.finish({id:pending.id,sessionId:'test',approved:true})
  assert.deepEqual(JSON.parse(await catalog),{servers:['alpha','beta']});second.mcp.sync();assert.equal(tools.size,2)
  const old=tools.get('alpha');await second.mcp.disconnect({...a,revision:2})
  assert.equal(tools.size,1);assert.equal(records.size,1);await assert.rejects(second.bridge.resolveGrant(old.target,old.revision))
  records.clear();await assert.rejects(second.mcp.native.status('beta'))
  assert.equal(second.store.describe(a.id).title,'alpha');second.dispose()
})
test('owner-only RPC rejects changed destinations, collision, non-HTTPS and absent confirmation',async t=>{
  const {backend,tools,traffic,add,records}=fixture(t),a=add('alpha')
  const ctx=new Context(),fiber=ctx.plugin(HybridVaultRemoteService,backend);await fiber;t.after(()=>fiber.dispose())
  const api=kind=>ctx.extend({invocation:{peer:{principal:{kind}}}}).get('hybridVault')
  for(const name of ['mcpInfo','mcpConnect','mcpDisconnect'])assert.throws(()=>api('guest')[name](a),/Owner/)
  for(const delta of [{confirmed:false},{revision:5},{name:'wrong name'},{auth:'cookie'},...['https://other.invalid/mcp','https://alpha.invalid/mcp?token=test','http://alpha.invalid/mcp','https://user@alpha.invalid/mcp'].map(endpoint=>({endpoint}))])await assert.rejects(api('owner').mcpConnect({...a,...delta}))
  tools.set('alpha',{})
  await assert.rejects(api('owner').mcpConnect(a));assert.equal(tools.size,1);assert.equal(records.size,0);assert.equal(traffic.length,0)
  tools.clear();await api('owner').mcpConnect(a);assert.equal(api('owner').mcpInfo(a).connections.length,1)
  await assert.rejects(api('owner').mcpConnect({...a,revision:2}));assert.equal(traffic.length,0)
  assert.ok(!readFileSync(backend.store.vaultPath,'utf8').includes(a.endpoint))
})
test('pre-filled settings never authorize, register or connect by themselves',async t=>{
  const {backend,tools,add,traffic,records}=fixture(t),a=add('demo')
  const suggested=new McpConnections(backend.bridge,backend.mcp.native,[a])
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
  assert.equal(JSON.parse(await call()).count,293);assert.equal(tools.size,1)
  assert.equal(JSON.parse(await call()).count,293);assert.equal(count,2);next.dispose()
})
test('fresh chat discovers tools across restart; index alone cannot authorize network requests',async t=>{
  const {backend,open,tools,traffic,add}=fixture(t),a=add('demo')
  await backend.mcp.connect(a)
  const index=readFileSync(join(backend.store.dir,'mcp-names.json'),'utf8')
  assert.deepEqual(JSON.parse(index).names,['demo']);assert.ok(!index.includes(a.endpoint)&&!index.includes(a.id))
  backend.dispose();const next=open();next.mcp.restoreNames()
  assert.equal(tools.size,0);assert.equal(traffic.length,0)
  const fresh={...exec,agent:{id:'another-chat'}}
  const task=next.mcp.connectTool({}).execute({server:'demo'},fresh)
  const pending=next.access.pending({sessionId:'another-chat'});assert.ok(pending);assert.equal(traffic.length,0)
  next.store.unlock(password);next.mcp.sync();next.access.finish({sessionId:'another-chat',id:pending.id,approved:true})
  assert.equal(JSON.parse(await task).count,293)
  assert.equal(JSON.parse(await next.mcp.connectTool({}).execute({server:'demo'},exec)).count,293)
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
  assert.equal(tools.size,1);assert.equal((await next.mcp.native.status(a.name)).count,293)
  assert.equal(JSON.stringify([...records]),before);next.dispose()
})
