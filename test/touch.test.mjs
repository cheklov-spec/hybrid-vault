import test from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { mkdtempSync, realpathSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join,dirname } from 'node:path'
import { Context } from '@deepseek-ai/cordis'
import { SecureStore } from '../lib/v2.js'
import { HybridVaultRemoteService } from '../lib/remote.mjs'
import { touch } from '../lib/touch.js'

const password='temporary-test-only'
async function fixture(t,device) {
  const root=realpathSync(tmpdir()), dir=mkdtempSync(join(root,'hv-touch-test-'))
  const backend={store:new SecureStore({dir}),touch:device}
  const ctx=new Context()
  const fiber=ctx.plugin(HybridVaultRemoteService,backend)
  t.after(()=>{
    backend.store.lock(); fiber.dispose()
    assert.equal(realpathSync(dir),dir); assert.equal(dirname(dir),root)
    rmSync(dir,{recursive:true})
  })
  await fiber
  const client=kind=>ctx.extend({invocation:{peer:{principal:{kind}}}}).get('hybridVault')
  const api=client('owner')
  api.init(password)
  return {api,guest:client('guest'),backend,restart(){api.lock();backend.store=new SecureStore({dir})}}
}
async function roundtrip(t,device) {
  const {api,guest,restart,backend}=await fixture(t,device)
  await assert.rejects(guest.touchAccess('enable'),/Owner/)
  assert.equal(api.status().touchAvailable,true)
  api.lock()
  assert.equal(api.status().touchId,false)
  assert.equal(api.status().touchAvailable,true)
  await assert.rejects(api.touchAccess('enable'))
  await api.unlock(password)
  const enrolled=await api.touchAccess('enable')
  assert.equal(enrolled.touchId,true)
  assert.equal('blob' in enrolled || 'raw' in enrolled,false)
  restart()
  const {entry}=api.save({title:'sample',template:'api-key',fields:[{name:'apiKey'}],values:{apiKey:'temporary-only'}})
  assert.equal(api.status().unlocked,false)
  await assert.rejects(api.touchAccess('disable'))
  assert.equal((await api.touchAccess('unlock')).unlocked,true)
  assert.equal(api.reveal({id:entry.id,field:'apiKey',revision:entry.revision}).value,'temporary-only')
  restart()
  backend.touch={available:false}
  await assert.rejects(api.touchAccess('unlock'))
  await api.unlock(password)
  assert.equal((await api.touchAccess('disable')).touchId,false)
  restart(); await api.unlock(password)
  assert.equal(api.list().entries.length,1)
}
test('Touch ID: owner, locked append, restart, password recovery without sensor',async t=>{
  const raw=randomBytes(32),blob=randomBytes(128)
  const calls=[]
  await roundtrip(t,{available:true,async derive(id,input){
    calls.push(id); if(input)assert.deepEqual(input,blob)
    return {raw:Buffer.from(raw),blob}
  }})
  assert.equal(calls.length,2); assert.equal(calls[0],calls[1])
})
test('Touch ID: cancellation, concurrent access, late completion and wrong key fail closed',async t=>{
  let release
  const device={available:true,derive:async()=>{throw Error('private error')}}
  const {api,backend}=await fixture(t,device)
  const snapshot=()=>readFileSync(backend.store.vaultPath,'utf8')
  const initial=snapshot()
  await assert.rejects(api.touchAccess('enable'),/^Error: Touch ID unavailable/)
  assert.equal(initial,snapshot())
  const raw=randomBytes(32),blob=randomBytes(128)
  device.derive=async()=>({raw,blob})
  await api.touchAccess('enable')
  assert.ok(raw.every(x=>x===0)); api.lock()
  const before=snapshot()
  await assert.rejects(api.touchAccess('unlock'))
  device.derive=()=>new Promise(resolve=>{release=resolve})
  const pending=api.touchAccess('unlock')
  await assert.rejects(api.touchAccess('unlock'))
  api.lock(); const late=randomBytes(32); release({raw:late})
  await assert.rejects(pending); assert.ok(late.every(x=>x===0))
  assert.equal(api.status().unlocked,false); assert.equal(snapshot(),before)
  await api.unlock(password)
})
if (process.env.HV_TEST_LOCAL_SENSOR==='1') test('local Touch ID hardware roundtrip',t=>roundtrip(t,touch))
