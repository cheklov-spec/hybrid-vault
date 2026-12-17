import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync, realpathSync, readFileSync, rmSync, writeFileSync, appendFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {dirname, join} from 'node:path'
import {VaultStore} from '../lib/store.js'
import {SecureStore} from '../lib/v2.js'
import {executeOperation, normalizeOrigin} from '../lib/operations.js'
import {operationTool} from '../lib/approval.js'

const pass='test-password'
const origin='https://private.example:8443'
const sample={title:'test',template:'api-key',fields:[{name:'apiKey'}],values:{apiKey:'test-only'},allowedOrigin:origin}
function fixture(t,Store) {
  const root=realpathSync(tmpdir()),dir=mkdtempSync(join(root,'hv-origin-'))
  t.after(()=>{
    assert.equal(realpathSync(dir),dir); assert.equal(dirname(dir),root)
    rmSync(dir,{recursive:true})
  })
  const store=new Store({dir}); store.initialize(pass)
  return store
}

test('only simple HTTPS origins, no paths, credentials or wildcard hosts',()=>{
  assert.equal(normalizeOrigin('HTTPS://Example.org:443/'),'https://example.org')
  assert.equal(normalizeOrigin(origin),origin)
  for (const invalid of ['https://u:p@a.org','http://example.org','https://*.example.org','https://a.org/x',
    'https://a.org/..','https://a.org?','https://a.org#','https://a.org\\','https://a..org','https://a.org:65536',
    'https://127.1','https://a.org\n',null,undefined,false,{}]) {
    assert.throws(()=>normalizeOrigin(invalid),{code:'INVALID_ORIGIN'})
  }
})

for (const Store of [VaultStore,SecureStore]) test(`${Store.name}: origin private, encrypted, retained, explicitly cleared`,async t=>{
  const store=fixture(t,Store)
  if(Store===SecureStore) store.lock()
  const saved=store.save(sample)
  assert.ok(!('allowedOrigin' in saved))
  store.lock()
  assert.throws(()=>store.ownerList(),{code:'VAULT_LOCKED'})
  assert.throws(()=>store.recentActivity(),{code:'VAULT_LOCKED'})
  assert.doesNotMatch(readFileSync(store.vaultPath,'utf8'),/private\.example|allowedOrigin|test-only/)
  store.unlock(pass)
  const {id}=saved
  assert.equal(store.ownerList()[0].allowedOrigin,origin)
  assert.ok(!('allowedOrigin' in store.describe(id)))
  assert.ok(!('allowedOrigin' in store.list()[0]))
  assert.ok(!('values' in store.ownerList()[0]))
  const edit={id,revision:1,fields:sample.fields,values:{apiKey:''}}
  for(const allowedOrigin of [null,false,undefined,'bad']) assert.throws(()=>store.save({...edit,allowedOrigin}),{code:'INVALID_ORIGIN'})
  store.save(edit)
  assert.equal(store.ownerList()[0].allowedOrigin,origin)
  let asked=false
  const tool=operationTool(store,{ask(){asked=true}},[])
  await assert.rejects(tool.execute({id,kind:'hapy-models'},{agent:{}}),{code:'CREDENTIAL_ENDPOINT_MISMATCH'})
  assert.equal(asked,false)
  store.save({...edit,revision:2,allowedOrigin:''})
  assert.equal(store.ownerList()[0].allowedOrigin,undefined)
})

test('origin is additional to target allowlist and URL binding; rejected requests never dispatch',async()=>{
  let sent=0
  const mock=async()=>{sent++; return Response.json({data:[{id:'sample'}]})}
  for(const endpoint of ['https://private.example/mcp','https://sub.private.example:8443/mcp','https://private.example.evil:8443/mcp']) {
    await assert.rejects(executeOperation({kind:'mcp-tools',endpoint,entry:sample},[endpoint],mock),{code:'CREDENTIAL_ENDPOINT_MISMATCH'})
  }
  await assert.rejects(executeOperation({kind:'mcp-tools',endpoint:origin+'/mcp',entry:sample},[],mock),{code:'DESTINATION_NOT_ALLOWED'})
  const endpoint=origin+'/mcp'
  await assert.rejects(executeOperation({kind:'mcp-tools',endpoint,entry:{...sample,values:{...sample.values,apiUrl:origin+'/other'}}},[endpoint],mock),{code:'CREDENTIAL_ENDPOINT_MISMATCH'})
  assert.equal(sent,0)
  const allowedOrigin='https://hapy.hplatform.ai'
  await executeOperation({kind:'hapy-models',endpoint:allowedOrigin+'/v1/models',entry:{...sample,allowedOrigin}},[],mock)
  assert.equal(sent,1)
})

test('audit tail is bounded, filtered, newest first and does not expose credentials',t=>{
  const store=fixture(t,SecureStore)
  const first={at:new Date(0).toISOString(),action:'save',ok:true}
  writeFileSync(store.auditPath,JSON.stringify(first)+'\n'+'x'.repeat(70000)+'\n')
  assert.deepEqual(store.recentActivity(),[])
  for(let i=1;i<=35;i++) store.audit({...first,at:new Date(i).toISOString(),credentialId:'sensitive',ok:i%2===0})
  store.audit({...first,action:'sensitive'});store.audit({...first,ok:'sensitive'});store.audit({...first,at:'sensitive'})
  appendFileSync(store.auditPath,'broken\n'+JSON.stringify(first).slice(0,-1))
  const events=store.recentActivity()
  assert.equal(events.length,30)
  assert.deepEqual(events[0],{...first,at:new Date(35).toISOString(),ok:false})
  assert.equal(events[29].at,new Date(6).toISOString())
  assert.doesNotMatch(JSON.stringify(events),/sensitive/)
})
