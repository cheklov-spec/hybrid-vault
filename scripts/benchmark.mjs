/** Run with `node scripts/benchmark.mjs [100|1000|10000 ...]` (Node 24).
 * One sample per size, no network, native helpers, profile or user storage.
 * Fixture creation uses the v1 bulk writer and the production v2 migration;
 * these are NOT timings for N consecutive user saves or an empty v2 init.
 */
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import {mkdtempSync,realpathSync,rmSync,statSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {dirname,join} from 'node:path'
import {performance} from 'node:perf_hooks'
import {VaultStore} from '../lib/store.js'
import {resolveTemplate} from '../lib/templates.js'
import {SecureStore} from '../lib/v2.js'
import {HybridVaultRemoteService} from '../lib/remote.mjs'

const sizes=[100,1000,10000]
const args=process.argv.slice(2)
if (args.length>sizes.length || new Set(args).size!==args.length || args.some(n=>!sizes.map(String).includes(n))) {
  throw Error('Expected distinct entry counts from: 100, 1000, 10000')
}
const root=realpathSync(tmpdir())
const password=randomBytes(24).toString('hex')
const {fields}=resolveTemplate('api-key')
function sample(i) {
  return {title:`Synthetic service ${i}`,template:'api-key',fields,values:{apiKey:`synthetic-only-${String(i).padStart(32,'0')}`}}
}
function timed(result,key,fn) {
  const start=performance.now()
  const value=fn()
  result[key]=Number((performance.now()-start).toFixed(2))
  return value
}
function measure(count) {
  const dir=mkdtempSync(join(root,'hv-bench-'))
  const result={entries:count}
  const options={dir}
  let legacy,store
  try {
    timed(result,'fixtureMs',()=>{
      legacy=new VaultStore(options)
      legacy.initialize(password)
      // All IDs are unique by construction; avoid a linear lookup per item.
      const entries=Array.from({length:count},(_,i)=>legacy.prepareEntry(sample(i),`req_${i.toString(16).padStart(24,'0')}`,[]).entry)
      legacy.persist(entries)
      legacy.lock()
      store=new SecureStore(options)
      store.unlock(password)
      store.migrate(password)
      store.lock()
    })
    result.bytes=statSync(store.vaultPath).size
    store=timed(result,'loadMs',()=>new SecureStore(options))
    timed(result,'unlockMs',()=>store.unlock(password))
    const list=timed(result,'ownerListMs',()=>store.ownerList())
    assert.equal(list.length,count)
    assert.ok(list.every(e=>!Object.hasOwn(e,'values')))
    // Measure the owner method separately, excluding RPC transport and UI.
    const response=timed(result,'listMs',()=>HybridVaultRemoteService.prototype.list.call({owner:{store}}))
    assert.equal(response.entries.length,count)
    assert.ok(response.entries.every(e=>!Object.hasOwn(e,'values')))
    timed(result,'serializeListMs',()=>JSON.stringify(response))
    const appended=timed(result,'appendOpenMs',()=>store.save(sample(count)))
    store.lock()
    const locked=timed(result,'appendLockedMs',()=>store.save(sample(count+1)))
    assert.equal(store.status().unlocked,false)
    timed(result,'verifyMs',()=>{
      // Re-read and authenticate the complete snapshot including the locked
      // suffix, then verify every ID and synthetic value in a single pass.
      store=new SecureStore(options)
      store.unlock(password)
      const expected=[...list,appended,locked]
      assert.equal(store.data.entries.length,expected.length)
      for(const [i,e] of store.data.entries.entries()) {
        assert.equal(e.id,expected[i].id)
        assert.equal(e.title,expected[i].title)
        assert.equal(e.values.apiKey,sample(i).values.apiKey)
      }
    })
    result.integrity='ok'
    return result
  } finally {
    try {legacy?.lock();store?.lock()} finally {
      assert.equal(dirname(dir),root)
      assert.equal(realpathSync(dir),dir)
      assert.ok(dir.startsWith(join(root,'hv-bench-')))
      rmSync(dir,{recursive:true})
    }
  }
}

const results={node:process.version,platform:process.platform,arch:process.arch,samples:[]}
const base=mkdtempSync(join(root,'hv-bench-init-'))
try {
  const store=new SecureStore({dir:base})
  timed(results,'emptyInitMs',()=>store.initialize(password))
  store.lock()
  timed(results,'emptyUnlockMs',()=>store.unlock(password))
  store.lock()
} finally {
  assert.equal(dirname(base),root)
  assert.equal(realpathSync(base),base)
  assert.ok(base.startsWith(join(root,'hv-bench-init-')))
  rmSync(base,{recursive:true})
}
for(const count of args.length?args.map(Number):sizes) results.samples.push(measure(count))
console.log(JSON.stringify(results,null,2))
