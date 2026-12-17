import test from 'node:test'
import assert from 'node:assert/strict'
import {tmpdir} from 'node:os'
import {join,dirname} from 'node:path'
import {mkdtempSync,readFileSync,rmSync,realpathSync} from 'node:fs'
import {randomBytes,webcrypto} from 'node:crypto'
import {runInNewContext} from 'node:vm'
import {SecureStore} from '../lib/v2.js'

const password='backup-test-password'
const sample={title:'backup-canary',template:'api-key',fields:[{name:'apiKey'}],values:{apiKey:'never-plaintext'},allowedOrigin:'https://example.org'}
function fixture(t) {
  const root=realpathSync(tmpdir()),dir=mkdtempSync(join(root,'hv-recovery-'))
  t.after(()=>{assert.equal(dirname(dir),root);assert.equal(realpathSync(dir),dir);rmSync(dir,{recursive:true})})
  const store=new SecureStore({dir}); store.initialize(password)
  return store
}
test('portable backup authenticates locked suffix, strips device keys, merges without replacing',t=>{
  const original=fixture(t), dest=fixture(t)
  original.enableTouch(randomBytes(32),randomBytes(128)); original.lock()
  original.save(sample); original.unlock(password)
  const {data}=original.backup()
  assert.doesNotMatch(data,/backup-canary|never-plaintext|touchId|keychain|example.org/)
  dest.changePassword(password,'different-password')
  const old=dest.save(sample)
  const preview=dest.previewBackup({data,password})
  assert.equal(preview.count,1); assert.equal(preview.renamed,1); assert.equal(dest.list().length,1)
  assert.equal(dest.importBackup(preview).count,1)
  assert.throws(()=>dest.importBackup(preview))
  dest.lock(); const check=new SecureStore({dir:dest.dir}); check.unlock('different-password')
  const entries=check.ownerList()
  assert.equal(entries.length,2); assert.equal(old.id,entries[0].id); assert.notEqual(entries[1].id,old.id)
  assert.notEqual(entries[0].title,entries[1].title); assert.equal(entries[1].allowedOrigin,sample.allowedOrigin)
  assert.equal(check.reveal(entries[1].id).values.apiKey,sample.values.apiKey)
})
test('invalid backups, lock, bad tokens and concurrent edits never replace the vault',t=>{
  const s=fixture(t); s.save(sample)
  const {data}=s.backup(), doc=JSON.parse(data)
  const before=readFileSync(s.vaultPath)
  doc.doc.rows=[]
  for(const input of [{data,password:'incorrect'},{data:'{',password},{data:JSON.stringify(doc),password}]) {
    assert.throws(()=>s.previewBackup(input),{code:'BACKUP_INVALID'})
  }
  assert.deepEqual(readFileSync(s.vaultPath),before)
  const pending=s.previewBackup({data,password}); s.lock()
  assert.throws(()=>s.backup(),{code:'VAULT_LOCKED'})
  s.unlock(password);assert.throws(()=>s.importBackup(pending))
  const old=s.previewBackup({data,password});s.save(sample)
  assert.throws(()=>s.importBackup(old));assert.equal(s.list().length,2)
  s.previewBackup({data,password});assert.throws(()=>s.importBackup({token:'bad'}))
  s.setClipboard(30);assert.equal(new SecureStore({dir:s.dir}).status().clipboardSeconds,30)
  assert.throws(()=>s.setClipboard(-1))
})
test('clipboard cleanup skips modified clipboard and superseded timers',async()=>{
  const source=readFileSync(new URL('../client.js',import.meta.url),'utf8')
  let content='sample'; const timers=[]
  const schedule=runInNewContext(source.slice(source.indexOf('let clipboardGeneration'),source.indexOf('const comparable ='))+'\nscheduleClear',{
    crypto:webcrypto,TextEncoder,setTimeout:fn=>timers.push(fn),navigator:{clipboard:{readText:async()=>content,writeText:async v=>{content=v}}}})
  await schedule('sample',30,assert.fail);content='unrelated'; await timers.shift()();assert.equal(content,'unrelated')
  await schedule(content,30,assert.fail); await schedule(content,60,assert.fail)
  await timers.shift()();assert.equal(content,'unrelated');await timers.shift()();assert.equal(content,'')
})
