import test from 'node:test'
import assert from 'node:assert/strict'
import {Context} from '@deepseek-ai/cordis'
import {mkdtempSync,realpathSync,readFileSync,rmSync,writeFileSync,readdirSync} from 'node:fs'
import {join,dirname} from 'node:path'
import {tmpdir} from 'node:os'
import {runInNewContext} from 'node:vm'
import {SecureStore} from '../lib/v2.js'
import {HybridVaultRemoteService} from '../lib/remote.mjs'

const source=readFileSync(new URL('../client.js',import.meta.url),'utf8')
const step=runInNewContext('('+source.slice(source.indexOf('function setupStep'),source.indexOf('// A native modal')).trim()+')')
async function fresh(t,available=false) {
  const root=realpathSync(tmpdir()),dir=mkdtempSync(join(root,'hv-first-use-'))
  const backend={store:new SecureStore({dir}),touch:{available,derive:async()=>{throw Error('Cancelled')}}}
  const ctx=new Context(),fiber=ctx.plugin(HybridVaultRemoteService,backend)
  await fiber
  t.after(()=>{fiber.dispose();assert.equal(realpathSync(dir),dir);assert.equal(dirname(dir),root);rmSync(dir,{recursive:true})})
  const client=kind=>ctx.extend({invocation:{peer:{principal:{kind}}}}).get('hybridVault')
  return {api:client('owner'),guest:client('guest'),dir,restart(){backend.store.lock();backend.store=new SecureStore({dir})}}
}
test('welcome read is passive, owner-only; Later persists without creating a vault',async t=>{
  const {api,guest,dir,restart}=await fresh(t)
  assert.throws(()=>guest.welcome(),/Owner/);assert.throws(()=>guest.deferWelcome(),/Owner/)
  assert.equal(api.welcome().offer,true);assert.deepEqual(readdirSync(dir),[])
  api.deferWelcome();restart();assert.equal(api.welcome().offer,false)
  assert.equal(api.status().exists,false)
  api.init('temporary-password');assert.equal(step(api.status()),'ready')
})
test('failed setup retries, duplicate init cannot overwrite, no invitation when locked or corrupt',async t=>{
  const {api,dir,restart}=await fresh(t)
  assert.throws(()=>api.init('short'));assert.equal(api.welcome().offer,true)
  api.init('temporary-password');assert.equal(api.welcome().offer,false)
  assert.throws(()=>api.init('different-password'))
  restart();assert.equal(api.welcome().offer,false);await api.unlock('temporary-password');api.lock()
  writeFileSync(join(dir,'vault.json'),'{');restart()
  assert.equal(api.status().state,'corrupt');assert.equal(api.welcome().offer,false)
  assert.throws(()=>api.init('different-password'));assert.equal(readFileSync(join(dir,'vault.json'),'utf8'),'{')
})
test('a remaining pin is not a new install and cannot be overwritten by setup',async t=>{
  const {api,dir,restart}=await fresh(t)
  const pin=join(dir,'vault-v2.pin')
  writeFileSync(pin,'retained-pin')
  assert.throws(()=>api.init('temporary-password'));restart()
  assert.equal(api.welcome().offer,false);assert.equal(api.status().state,'corrupt')
  assert.equal(readFileSync(pin,'utf8'),'retained-pin')
})
test('supported sensor offered only after creation, cancellation preserves password',async t=>{
  const {api,restart}=await fresh(t,true)
  assert.equal(api.status().touchAvailable,false)
  api.init('temporary-password');assert.equal(step(api.status()),'offer')
  await assert.rejects(api.touchAccess('enable'));assert.equal(api.status().touchId,false)
  restart();assert.equal((await api.unlock('temporary-password')).unlocked,true)
  assert.equal(step({...api.status(),touchId:true}),'enabled')
})
test('setup notifies waiting cards without passing password or continuing a turn',async()=>{
  const makeApi=runInNewContext('('+source.slice(source.indexOf('function makeApi(ctx)'),source.indexOf('function formatTime')).trim()+')')
  const calls=[]
  const api=makeApi({connection:{rpc:{call:async(_,method)=>{calls.push(method);return {ok:true,value:{}}}}}})
  let events=0
  const off=api.onSetup((...args)=>{assert.deepEqual(args,[]);events++})
  await api.init('temporary-password');off();await api.deferWelcome()
  assert.equal(events,1);assert.deepEqual(calls,['hybridVault/init','hybridVault/deferWelcome'])
})
