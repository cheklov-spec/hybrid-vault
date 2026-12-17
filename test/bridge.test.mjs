import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,realpathSync,rmSync} from 'node:fs'
import {createRequire} from 'node:module'
import {tmpdir} from 'node:os'
import {join,dirname} from 'node:path'
import {SecureStore} from '../lib/v2.js'
import {ReferenceBridge,serviceTargets} from '../lib/credentials.js'
import {AccessRequests} from '../lib/access.js'
import {HybridVaultRemoteService} from '../lib/remote.mjs'
const endpoint='https://service.invalid/mcp', password='synthetic-password-only'
const sample={title:'Synthetic example',template:'api-key',allowedOrigin:'https://service.invalid',fields:[{name:'apiKey'}],values:{apiKey:'synthetic-bridge-test-key'}}
const exec={agent:{id:'session'},signal:new AbortController().signal}
function fixture(t) {
  const root=realpathSync(tmpdir()),dir=mkdtempSync(join(root,'hv-bridge-'))
  const store=new SecureStore({dir});store.initialize(password)
  const {id}=store.save(sample),records=new Map()
  const provider={async readRecord(k){return records.get(k)},async modifyRecord(k,fn){const v=await fn(records.get(k));if(v)records.set(k,v);return records.get(k)},async deleteRecord(k){records.delete(k)}}
  const access=new AccessRequests(store),bridge=new ReferenceBridge(store,provider,serviceTargets([endpoint]),access)
  t.after(()=>{bridge.dispose();store.lock();assert.equal(realpathSync(dir),dir);assert.equal(dirname(dir),root);rmSync(dir,{recursive:true})})
  const info=()=>bridge.status({id})
  const plan=async(mode='trusted',action='link')=>{const s=await info();return {id,proof:s.proof,revision:s.revision,consumer:s.connections[0].consumer,confirmed:true,action,mode}}
  const link=async(mode,action)=>bridge.action(await plan(mode,action))
  const calls={asks:0,network:0}
  const run=(opts={})=>bridge.run({id,endpoint,exec,approve:async()=>{calls.asks++;return true},
    fetchImpl:async(url,init)=>{calls.network++;assert.equal(url,endpoint);assert.equal(init.headers.Authorization,'Bearer '+sample.values.apiKey);return 'ok'},
    send:(e,signal,fetch)=>fetch(endpoint,{redirect:'error',headers:{Authorization:'Bearer '+e.values.apiKey},signal}),...opts})
  return {dir,store,id,bridge,access,records,info,plan,link,run,calls}
}
test('one grant covers subsequent service calls and survives idle without copying a key',async t=>{
  const {store,records,link,run,calls,id,info}=fixture(t)
  await run();assert.equal(calls.asks,1)
  const state=await info();assert.equal(state.connections[0].state,'linked')
  assert.equal(records.size,1);const record=[...records.values()][0]
  assert.deepEqual(Object.keys(record.payload),['ref']);assert.match(record.payload.ref,/^hv:ref:v1:sec_[a-f0-9]{24}:apiKey:[a-f0-9]{32}$/)
  assert.ok(!JSON.stringify([...records]).includes(sample.values.apiKey))
  store.lock('idle');assert.equal(await run(),'ok');assert.equal(calls.asks,1)
  await run({write:true});await run();assert.equal(calls.asks,1);assert.equal(calls.network,4)
  store.unlock(password)
  await link('ask','remove');assert.equal(records.size,0);assert.equal(store.hasLeases,false);assert.equal(store.remove(id).removed,true)
})
test('denial never stores a grant; unsupported monitor permits only unlocked access',async t=>{
  const {store,records,run,calls,info}=fixture(t);store.canLease=false
  assert.deepEqual(await run({approve:async()=>false}),{status:'cancelled'});assert.equal(records.size,0)
  await run();await run();assert.equal(calls.asks,1);assert.equal((await info()).connections[0].mode,'trusted-open')
  store.lock('idle');assert.equal(store.hasLeases,false)
})
test('proof expires on lock, is single use and bound to displayed target and revision',async t=>{
  const {store,bridge,plan,records,run}=fixture(t)
  const a=await plan();await assert.rejects(bridge.action({...a,confirmed:false}));await assert.rejects(bridge.action(a))
  const b=await plan();store.lock();store.unlock(password);await assert.rejects(bridge.action(b))
  const c=await plan();await assert.rejects(bridge.action({...c,consumer:'untrusted'}))
  assert.equal(records.size,0);await assert.rejects(run({endpoint:endpoint+'/other'}))
  for(const name of ['credentialStatus','credentialAction','pendingAccess','finishAccess'])assert.throws(()=>HybridVaultRemoteService.prototype[name].call({get owner(){throw Error('owner')}},{}),/owner/)
})
test('tampering, revocation and stale access block dispatch; foreign record is never overwritten',async t=>{
  const {link,records,run,calls,info,bridge,plan}=fixture(t)
  await link();const [key]=records.keys();records.set(key,{kind:'grant',payload:{ref:'foreign'}})
  assert.equal((await info()).connections[0].state,'conflict');await assert.rejects(run());assert.equal(calls.network,0)
  await assert.rejects(bridge.action(await plan()));await link('ask','remove');assert.equal(records.get(key).payload.ref,'foreign')
  await link();await assert.rejects(run({send:async(e,signal,fetch)=>{await link('trusted','remove');return fetch(endpoint,{redirect:'error'})}}));assert.equal(calls.network,0)
})
test('manual lock shows session-specific unlock and never resumes on unlock alone',async t=>{
  const {store,link,access,run,calls}=fixture(t);await link();store.lock('manual')
  const result=run();await new Promise(r=>setImmediate(r));const row=access.pending({sessionId:'session'})
  assert.ok(row);store.unlock(password);assert.equal(calls.network,0)
  assert.equal(access.finish({sessionId:'session',id:row.id,approved:true}),true);assert.equal(await result,'ok');assert.equal(calls.asks,0)
})
test('real DSH provider, temporary YAML contains a pointer only',{skip:!process.versions.electron||!process.env.DSH_INSTALL_DIR},async t=>{
  const req=createRequire(join(process.env.DSH_INSTALL_DIR,'package.json'))
  const {Context}=req('@deepseek-ai/cordis'),{LocalCredentialProvider}=req('@deepseek-ai/dsh-credentials-local')
  const {dir,bridge,link,run}=fixture(t),path=join(dir,'temp-credentials.yaml')
  const ctx=new Context(),fiber=ctx.plugin(LocalCredentialProvider,{path,dshHome:dir,watch:false})
  await fiber
  try {
    bridge.provider=ctx.credentials
    await link();const text=readFileSync(path,'utf8')
    assert.match(text,/hv:ref:v1:/);assert.ok(!text.includes(sample.values.apiKey));assert.ok(!text.includes(sample.title))
    assert.equal(await run(),'ok');await link('session','remove');assert.ok(!readFileSync(path,'utf8').includes('hv:ref:'))
  }finally{await fiber.dispose()}
})
