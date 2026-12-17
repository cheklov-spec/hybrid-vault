import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, writeFileSync, existsSync, rmSync, realpathSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname, basename } from 'node:path'
import { randomBytes } from 'node:crypto'
import { SecureStore } from '../lib/v2.js'
import { VaultStore } from '../lib/store.js'
import { wrapDekWithRawKey } from '../lib/crypto.js'

const pass = 'temporary-password'
const other = 'new-temporary-password'
const rid = 'req_' + 'e'.repeat(24)
const sample = { title:'demo-canary-title', template:'api-key', fields:[{name:'apiKey',label:'canary-label'}], values:{apiKey:'canary-secret'} }
function fixture(t) {
  const root = realpathSync(tmpdir())
  const dir = mkdtempSync(join(root, 'hv2-test-'))
  t.after(() => {
    assert.equal(realpathSync(dir), dir)
    assert.equal(dirname(dir), root)
    assert.ok(basename(dir).startsWith('hv2-test-'))
    rmSync(dir, {recursive:true,force:true})
  })
  const fresh = () => new SecureStore({dir})
  return {dir, fresh, store:fresh()}
}
const text = s => readFileSync(s.vaultPath,'utf8')
const locked = {code:'VAULT_LOCKED'}

test('async unlock rejects overlapping requests, late lock, concurrent append and incorrect password',async t=>{
  const {store:s}=fixture(t);s.initialize(pass);s.lock()
  const first=s.unlockAsync(pass)
  await assert.rejects(s.unlockAsync(pass),{code:'BUSY'})
  s.lock('system');await assert.rejects(first,{code:'STALE_VAULT'})
  assert.equal(s.status().unlocked,false)
  const pending=s.unlockAsync(pass);s.save(sample)
  await assert.rejects(pending,{code:'STALE_VAULT'})
  await assert.rejects(s.unlockAsync(other),{code:'BAD_PASSWORD'})
  assert.equal(s.status().unlocked,false)
  assert.equal((await s.unlockAsync(pass)).unlocked,true);assert.equal(s.list().length,1)
})

test('security settings: current password required, no change on failure, idle persists',t=>{
  const {store:s,fresh}=fixture(t)
  s.initialize(pass); s.save(sample)
  const before=text(s)
  assert.throws(()=>s.setIdle(0),{code:'INVALID_IDLE'})
  assert.throws(()=>s.changePassword('incorrect',other),{code:'BAD_PASSWORD'})
  assert.throws(()=>s.changePassword(pass,pass))
  assert.equal(text(s),before)
  s.changePassword(pass,other); s.setIdle(5); s.lock()
  assert.throws(()=>s.changePassword(other,pass),locked)
  assert.throws(()=>s.setIdle(60),locked)
  const re=fresh()
  assert.equal(re.status().idleMinutes,5)
  assert.throws(()=>re.unlock(pass),{code:'BAD_PASSWORD'})
  re.unlock(other); assert.equal(re.list().length,1)
  re.lastUsedAt=Date.now()-300001
  assert.equal(re.status().unlocked,false)
})

test('v2: locked restart allows only new entries, opaque receipts, no metadata on disk', t => {
  const {store:s, fresh,dir} = fixture(t)
  assert.equal(s.status().format, 2)
  assert.equal(s.status().canWrite, false)
  const init=s.initialize(pass)
  assert.equal(init.format,2)
  assert.match(init.vaultId,/^[a-f0-9]{64}$/)
  const old=s.save(sample)
  const retained = s.dek
  s.lock()
  assert.ok(retained.every(byte=>byte===0))
  const writer=fresh()
  assert.equal(writer.status().canWrite,true)
  assert.equal(writer.status().unlocked,false)
  const newer=writer.save(sample,rid)
  assert.equal(newer.id,'sec_'+rid.slice(4))
  assert.equal(writer.hasReceipt(rid),true)
  assert.equal(fresh().hasReceipt(rid),true)
  assert.equal(writer.hasReceipt('req_'+'a'.repeat(24)),false)
  assert.equal(writer.data,undefined)
  assert.equal(writer.dek,undefined)
  const before=text(writer)
  assert.doesNotMatch(before,/canary|apiKey|api-key|sec_|req_/)
  assert.equal(writer.save({...sample,values:{apiKey:'changed'}},rid).id,newer.id)
  for (const fn of [()=>writer.list(),()=>writer.describe(old.id),()=>writer.get(old.id),()=>writer.remove(old.id),
    ()=>writer.save({...sample,id:old.id}),()=>writer.enableKeychain(randomBytes(32)),()=>writer.disableKeychain()]) assert.throws(fn,locked)
  assert.equal(text(writer),before)
  assert.equal(existsSync(join(dir,'device-key.bin')),false)
  writer.unlock(pass)
  assert.equal(writer.get(newer.id).values.apiKey,sample.values.apiKey)
  assert.equal(writer.save({...sample,id:old.id,revision:1,values:{apiKey:'edited'}}).revision,2)
  assert.throws(()=>writer.save({...sample,id:old.id}),{code:'STALE_ENTRY'})
  assert.throws(()=>writer.save({...sample,id:old.id,revision:1}),{code:'STALE_ENTRY'})
  writer.remove(newer.id)
  writer.enablePasswordMode(other)
  writer.lock()
  assert.throws(()=>writer.unlock(pass),{code:'BAD_PASSWORD'})
  writer.unlock(other)
  assert.equal(writer.list().length,1)
  assert.equal(writer.get(old.id).values.apiKey,'edited')
})

test('v2: Keychain is optional and removable, password remains valid',t=>{
  const {store:s,fresh,dir}=fixture(t)
  const {vaultId}=s.initialize(pass)
  const raw=randomBytes(32)
  assert.throws(()=>s.enableKeychain(raw.subarray(1)),{code:'INVALID_KEY'})
  assert.equal(s.enableKeychain(raw).keychain,true)
  const id=s.save(sample).id
  s.lock()
  for(const name of readdirSync(dir)) {
    const bytes=readFileSync(join(dir,name))
    assert.ok(!bytes.includes(raw) && !bytes.includes(raw.toString('base64')) && !bytes.includes(raw.toString('hex')))
  }
  const re=fresh()
  assert.equal(re.status().vaultId,vaultId)
  assert.throws(()=>re.unlockKeychain(randomBytes(32)),{code:'KEYCHAIN_FAILED'})
  assert.equal(re.status().unlocked,false)
  re.unlockKeychain(raw)
  assert.equal(re.get(id).values.apiKey,sample.values.apiKey)
  re.lock()
  re.unlock(pass)
  assert.equal(re.disableKeychain().keychain,false)
  re.lock()
  assert.throws(()=>re.unlockKeychain(raw),{code:'KEYCHAIN_FAILED'})
  re.unlock(pass)
  assert.equal(re.get(id).values.apiKey,sample.values.apiKey)
})

for (const mode of ['password','device']) test(`v1 ${mode}: explicit verified migration with exact backup, no key deletion`,t=>{
  const {dir,fresh}=fixture(t)
  const old=new VaultStore({dir})
  old.initialize(pass)
  const id=old.save(sample,rid).id
  old.save({...sample,id,revision:1,title:'первая',values:{apiKey:'☃\nnew'}})
  old.save(sample)
  const expected=old.list().map(item=>old.get(item.id))
  const raw=randomBytes(32)
  if(mode==='device') {
    const doc=JSON.parse(text(old))
    Object.assign(doc,wrapDekWithRawKey(old.dek,raw),{lockMode:'device'})
    writeFileSync(old.deviceKeyPath,raw)
    writeFileSync(old.vaultPath,JSON.stringify(doc))
  }
  old.lock()
  const original=text(old)
  const s=fresh()
  assert.equal(s.status().format,1)
  assert.throws(()=>s.migrate(other),locked)
  s.unlock(mode==='device'?'':pass)
  assert.throws(()=>s.migrate('short'),{code:'WEAK_PASSWORD'})
  assert.equal(text(s),original)
  const result=s.migrate(other)
  assert.equal(result.format,2)
  assert.equal(readFileSync(result.backupPath,'utf8'),original)
  assert.deepEqual(s.list().map(item=>s.get(item.id)),expected)
  if(mode==='device') assert.deepEqual(readFileSync(old.deviceKeyPath),raw)
  s.lock()
  const re=fresh()
  assert.ok(re.hasReceipt(rid))
  assert.throws(()=>re.unlock(pass),{code:'BAD_PASSWORD'})
  re.unlock(other)
  assert.deepEqual(re.list().map(item=>re.get(item.id)),expected)
})

test('v2: corrupted locked append, checkpoint removal, swapped public key and stale writer fail closed',t=>{
  const {store:s,fresh}=fixture(t)
  s.initialize(pass)
  s.save(sample)
  s.lock()
  const stale=fresh()
  s.save(sample,rid)
  assert.throws(()=>stale.save(sample),{code:'STALE_VAULT'})
  const source=text(s)
  const write=doc=>writeFileSync(s.vaultPath,JSON.stringify(doc))
  const mutated=JSON.parse(source)
  mutated.rows[1].box=mutated.rows[0].box
  write(mutated)
  const failed=fresh()
  assert.throws(()=>failed.unlock(pass),{code:'VAULT_CORRUPT'})
  assert.equal(failed.status().unlocked,false)
  const dropped=JSON.parse(source)
  dropped.rows.shift()
  write(dropped)
  assert.throws(()=>fresh().unlock(pass),{code:'VAULT_CORRUPT'})
  const another=fixture(t).store
  another.initialize(other)
  write(JSON.parse(text(another)))
  const swapped=fresh()
  assert.equal(swapped.status().state,'corrupt')
  assert.throws(()=>swapped.save(sample),{code:'VAULT_CORRUPT'})
})

test('stale migration refuses to touch legacy data and cannot silently change formats', t => {
  const {dir,fresh}=fixture(t)
  const old=new VaultStore({dir})
  old.initialize(pass)
  const s=fresh()
  s.unlock(pass)
  old.save(sample)
  const unchanged=text(old)
  assert.throws(()=>s.migrate(other),{code:'STALE_VAULT'})
  assert.equal(text(old),unchanged)
  assert.equal(fresh().status().format,1)
})

test('auto lock blocks edits; failed audit prevents a locked append',t=>{
  const {store:s}=fixture(t)
  s.initialize(pass)
  const id=s.save(sample).id
  s.lastUsedAt=0
  assert.throws(()=>s.save({...sample,id}),locked)
  assert.equal(s.status().canWrite,true)
  const raw=text(s)
  s.audit=()=>false
  assert.throws(()=>s.save(sample,rid),{code:'AUDIT_FAILED'})
  assert.equal(s.hasReceipt(rid),false)
  assert.equal(text(s),raw)
})
