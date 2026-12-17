import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,realpathSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,dirname} from 'node:path'
import {SecureStore} from '../lib/v2.js'

const password='temporary-only'
const endpoint='https://service.invalid/mcp'
const session={consumer:'mcp:test',endpoint,nonce:'1'.repeat(32),mode:'session'}
const ask={...session,mode:'ask',consumer:'mcp:second',nonce:'2'.repeat(32)}
const unlocked={...session,mode:'unlocked',consumer:'mcp:third',nonce:'3'.repeat(32)}
const sample={title:'Test',template:'api-key',allowedOrigin:'https://service.invalid',fields:[{name:'apiKey'}],values:{apiKey:'synthetic-value'}}
const locked={code:'VAULT_LOCKED'}, linked={code:'DSH_LINKED'}
function fixture(t) {
  const root=realpathSync(tmpdir()),dir=mkdtempSync(join(root,'hv-leases-'))
  const fresh=()=>new SecureStore({dir}),s=fresh();s.initialize(password)
  t.after(()=>{s.lock();assert.equal(realpathSync(dir),dir);assert.equal(dirname(dir),root);rmSync(dir,{recursive:true})})
  const {id}=s.save(sample)
  return {s,id,fresh,read:(store=s,binding=session)=>store.boundEntry(id,binding.consumer,binding.endpoint)}
}
test('only an exact session binding can use a row after idle; manual lock and restart clear keys',t=>{
  const {s,id,read,fresh}=fixture(t)
  const second=s.save(sample)
  assert.equal(s.setBindings(id,1,[session,ask,unlocked]),2)
  assert.equal(s.hasLeases,true)
  assert.doesNotMatch(readFileSync(s.vaultPath,'utf8'),/mcp:test|synthetic-value|service.invalid|bindings/)
  assert.equal(s.describe(id).bindings,undefined)
  const clear=read(s,ask);clear.values.apiKey='discarded';clear.bindings[0].consumer='changed'
  assert.equal(read(s,unlocked).values.apiKey,sample.values.apiKey)
  const epoch=s.accessEpoch,dek=s.dek
  s.lastUsedAt=0;s.autoLock()
  assert.equal(s.accessEpoch,epoch+1);assert.equal(s.status().unlocked,false);assert.equal(s.data,undefined)
  assert.ok(dek.every(n=>n===0));assert.equal(s.dek,undefined)
  s.save({...sample,title:'locked append'})
  assert.equal(read().values.apiKey,sample.values.apiKey)
  assert.throws(()=>read(s,ask),locked);assert.throws(()=>read(s,unlocked),locked)
  assert.throws(()=>read(s,{...session,consumer:'mcp:other'}))
  assert.throws(()=>read(s,{...session,endpoint:endpoint+'/other'}))
  assert.throws(()=>s.boundEntry(second.id,session.consumer,endpoint),locked)
  assert.throws(()=>s.list(),locked);assert.throws(()=>s.reveal(id),locked)
  const other=fresh();assert.equal(other.hasLeases,false);assert.throws(()=>read(other),locked)
  other.unlock(password);other.lock('idle');assert.equal(read(other).values.apiKey,sample.values.apiKey)
  other.lock('manual');assert.equal(other.hasLeases,false);assert.throws(()=>read(other),locked)
})
test('changing keys and revoking bindings rekey leases; edits cannot forge or redirect',t=>{
  const {s,id,read}=fixture(t)
  const bindings=[session]
  assert.equal(s.setBindings(id,1,bindings),2);bindings.length=0
  assert.throws(()=>s.setBindings(id,1,[]),{code:'STALE_ENTRY'})
  assert.throws(()=>s.remove(id),linked)
  for (const change of [{allowedOrigin:''},{allowedOrigin:'https://another.invalid'},{template:'custom'},
    {fields:[...sample.fields,{name:'apiUrl'}],values:{...sample.values,apiUrl:'https://another.invalid'}}]) {
    assert.throws(()=>s.save({...sample,id,revision:2,...change}),linked)
  }
  const forged=s.save({...sample,bindings:[session]})
  assert.equal(s.entry(forged.id).bindings,undefined)
  s.save({...sample,id,revision:2,title:'Updated',values:{apiKey:'new-value'},bindings:[ask]})
  assert.equal(read().title,'Updated');assert.deepEqual(read().bindings,[session])
  s.lock('idle');assert.equal(read().values.apiKey,'new-value');s.unlock(password)
  const revision=s.setBindings(id,3,[ask]);assert.equal(s.hasLeases,false)
  assert.throws(()=>read());assert.equal(read(s,ask).values.apiKey,'new-value')
  s.setBindings(id,revision,[]);assert.equal(s.remove(id).removed,true)
})
test('invalid bindings, expired credentials and audit failures never grant access',t=>{
  const {s,id,read}=fixture(t)
  for(const links of [[session,session],[{...session,extra:1}],[{...session,mode:'forever'}],
    [{...session,consumer:''}],[{...session,nonce:'invalid'}],[{...session,endpoint:'https://another.invalid/mcp'}],
    [{...session,endpoint:endpoint+'?q=a'}]]) assert.throws(()=>s.setBindings(id,1,links))
  s.setBindings(id,1,[session]);const audit=s.audit;s.audit=()=>false
  assert.throws(()=>read(),{code:'AUDIT_FAILED'});s.audit=audit
  s.save({...sample,id,revision:2,expiresOn:'2000-01-01'})
  assert.throws(()=>read(),{code:'CREDENTIAL_EXPIRED'});assert.equal(s.hasLeases,false)
  assert.throws(()=>s.setBindings(id,3,[session,ask]),{code:'CREDENTIAL_EXPIRED'})
  s.setBindings(id,3,[])
})
test('session window never extends by activity; monitor loss, system lock, dispose and failed unlock clear keys',t=>{
  const {s,id,read}=fixture(t)
  s.setBindings(id,1,[session]);s.lock('idle');s.canLease=false
  assert.equal(s.hasLeases,false);s.canLease=true;assert.throws(()=>read(),locked)
  for (const reason of ['system','dispose','manual']) {
    s.unlock(password);assert.equal(s.hasLeases,true);s.lock(reason);assert.equal(s.hasLeases,false)
  }
  s.unlock(password);s.lock('idle');assert.throws(()=>s.unlock('incorrect'));assert.equal(s.hasLeases,false)
  s.unlock(password)
  const clock=Date.now,base=clock()
  try {
    Date.now=()=>base+7*3600000;s.lastUsedAt=Date.now()
    s.save({...sample,id,revision:2,title:'a change'});s.lock('idle')
    assert.equal(s.hasLeases,true)
    Date.now=()=>base+8*3600000+1;assert.equal(s.hasLeases,false);assert.throws(()=>read(),locked)
  } finally {Date.now=clock}
})
test('backups and imports do not convey authority; unsigned suffix cannot grant a session lease',t=>{
  const {s,id,fresh}=fixture(t)
  const raw=()=>JSON.parse(readFileSync(s.vaultPath,'utf8'))
  s.setBindings(id,1,[session]); const withLink=raw()
  const backup=s.backup()
  const restored=fixture(t).s
  restored.importBackup(restored.previewBackup({...backup,password}))
  assert.equal(restored.data.entries.at(-1).bindings,undefined);assert.equal(restored.hasLeases,false)
  s.setBindings(id,2,[]);s.remove(id);s.lock()
  const empty=raw();empty.rows.push(withLink.rows[0]);writeFileSync(s.vaultPath,JSON.stringify(empty))
  const forged=fresh();assert.throws(()=>forged.unlock(password),{code:'VAULT_CORRUPT'});assert.equal(forged.hasLeases,false)
})
test('a stale on-disk snapshot invalidates previously authorized session access',t=>{
  const {s,id,read,fresh}=fixture(t)
  s.setBindings(id,1,[session]);s.lock('idle')
  fresh().save(sample)
  assert.throws(()=>read(),{code:'STALE_VAULT'});assert.equal(s.hasLeases,false)
})
