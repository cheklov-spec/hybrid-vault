import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { Shield } from '../lib/shield.js'
import { SecureStore } from '../lib/v2.js'
import { VaultStore } from '../lib/store.js'

const pass='test-vault-password'
const enabled={enabled:true,autoSave:true,warn:true}
const defaults={...enabled,enabled:false}
const api={title:'MCP demo',template:'api-key',value:'canary-api-key-private-12ab',category:'MCP',allowedOrigin:'https://example.invalid'}
const custom={title:'Database password',template:'custom',value:'canary-password-private-34cd',category:'Database'}
const batch={items:[api,custom],requestId:'req_'+'a'.repeat(24),confirmed:false}
function fixture(t,Store=SecureStore) {
  const root=realpathSync(tmpdir()),dir=mkdtempSync(join(root,'hv-shield-'))
  const store=new Store({dir}),shield=new Shield(store)
  t.after(()=>{
    store.lock()
    assert.equal(realpathSync(dir),dir);assert.equal(dirname(dir),root)
    rmSync(dir,{recursive:true})
  })
  return {dir,store,shield,read:()=>readFileSync(store.vaultPath,'utf8')}
}

test('Shield: default on only for ready v2; explicit opt-out survives lock and restart, damaged settings fail closed',t=>{
  const {store,shield,dir}=fixture(t)
  assert.deepEqual(shield.settings(),defaults)
  assert.throws(()=>shield.configure(enabled),{code:'SHIELD_LOCKED'})
  store.initialize(pass)
  assert.deepEqual(shield.settings(),enabled)
  store.lock()
  assert.deepEqual(new Shield(new SecureStore({dir})).settings(),enabled)
  store.unlock(pass)
  shield.configure(defaults)
  store.lock()
  assert.deepEqual(new Shield(new SecureStore({dir})).settings(),defaults)
  assert.throws(()=>shield.save(batch),{code:'SHIELD_DISABLED'})
  store.unlock(pass)
  assert.throws(()=>shield.configure({...enabled,warn:1}),{code:'SHIELD_INVALID'})
  const prefs={enabled:true,autoSave:false,warn:false}
  assert.deepEqual(shield.configure(prefs),prefs)
  store.lock()
  const fresh=new Shield(new SecureStore({dir}))
  assert.deepEqual(fresh.settings(),prefs)
  assert.throws(()=>fresh.configure(defaults),{code:'SHIELD_LOCKED'})
  for (const confirmed of [false,'true',1,undefined]) assert.throws(()=>fresh.save({...batch,confirmed}),{code:'SHIELD_CONFIRM_REQUIRED'})
  assert.equal(fresh.save({...batch,confirmed:true}).entries.length,2)
  const file=join(dir,'shield-settings.json')
  for (const raw of ['{',JSON.stringify({...enabled,vaultId:'0'.repeat(64)})]) {
    writeFileSync(file,raw)
    assert.deepEqual(fresh.settings(),defaults)
    assert.throws(()=>fresh.save(batch),{code:'SHIELD_DISABLED'})
  }
  const legacy=fixture(t,VaultStore)
  legacy.store.initialize(pass)
  assert.equal(legacy.shield.settings().enabled,false)
  assert.throws(()=>legacy.shield.configure(enabled),{code:'SHIELD_LOCKED'})
})

test('Shield: locked appends are encrypted as one revision, retry does not write or disclose',t=>{
  const {store,shield,dir,read}=fixture(t)
  store.initialize(pass);shield.configure(enabled);store.lock()
  const start=JSON.parse(read()).revision
  const result=shield.save(batch)
  const {entries:[a,b]}=result
  assert.notEqual(a.id,b.id);assert.match(a.id,/^sec_[a-f0-9]{24}$/)
  assert.deepEqual(a,{id:a.id,title:api.title,revision:1,mask:'••••12ab'})
  assert.deepEqual(b,{id:b.id,title:custom.title,revision:1,mask:'••••'})
  const raw=read()
  assert.equal(JSON.parse(raw).revision,start+1)
  assert.equal(store.status().unlocked,false);assert.equal(store.data,undefined)
  assert.deepEqual(shield.save(batch),result)
  for (const request of [{...batch,items:[api]},{...batch,items:[custom,api]}, {...batch,items:[api,{...custom,value:'different'}]}]) {
    assert.throws(()=>shield.save(request),{code:'SHIELD_CONFLICT'})
  }
  const fresh=new SecureStore({dir})
  assert.throws(()=>new Shield(fresh).save(batch),{code:'SHIELD_CONFLICT'})
  assert.equal(read(),raw)
  for(const name of readdirSync(dir)) {
    const data=readFileSync(join(dir,name),'utf8')
    for (const s of [batch.requestId,api.value,custom.value,api.title,custom.title,api.allowedOrigin]) assert.ok(!data.includes(s))
  }
  fresh.unlock(pass)
  assert.equal(fresh.list().length,2)
  assert.equal(fresh.reveal(a.id).values.apiKey,api.value)
  assert.equal(fresh.reveal(b.id).values.field1,custom.value)
  assert.equal(fresh.ownerList()[0].allowedOrigin,api.allowedOrigin)
  assert.equal(fresh.ownerList()[1].category,custom.category)
  fresh.lock()
})

test('Shield: failed validation, audit and stale writer never partially commit',t=>{
  const {store,shield,read,dir}=fixture(t)
  store.initialize(pass);shield.configure(enabled)
  const original=read()
  for (const items of [[],Array(9).fill(api),[api,null],[api,{...custom,value:''}],[api,{...custom,template:'unknown'}],
    [api,{...custom,category:'x'.repeat(61)}],[custom,{...api,allowedOrigin:'http://example.org'}],
    [custom,{...api,title:custom.value}],[api,{...custom,value:'x'.repeat(65537)}]]) {
    assert.throws(()=>shield.save({...batch,items}),{code:'SHIELD_INVALID'})
  }
  assert.throws(()=>shield.save({...batch,requestId:'req_bad'}),{code:'SHIELD_INVALID'})
  const audit=store.audit
  store.audit=()=>false
  assert.throws(()=>shield.save(batch),{code:'SHIELD_WRITE_FAILED'})
  store.audit=audit
  assert.equal(read(),original);assert.equal(store.list().length,0)
  const stale=new Shield(new SecureStore({dir}))
  const output=shield.save({...batch,items:Array(8).fill({...api,value:'short'})})
  assert.equal(new Set(output.entries.map(e=>e.id)).size,8)
  assert.ok(output.entries.every(e=>e.mask==='••••'))
  const after=read()
  assert.throws(()=>stale.save(batch),{code:'SHIELD_WRITE_FAILED'})
  assert.equal(read(),after)
})

test('Shield: editing needs unlock and revision; retain origin/category, blank keeps value',t=>{
  const {shield,store}=fixture(t)
  store.initialize(pass);shield.configure(enabled)
  const {entries:[a,b]}=shield.save(batch)
  const update={id:a.id,revision:1,title:'Renamed',value:''}
  store.lock();assert.throws(()=>shield.edit(update),{code:'SHIELD_LOCKED'});store.unlock(pass)
  assert.deepEqual(shield.edit(update),{id:a.id,revision:2,title:'Renamed',mask:'••••12ab'})
  assert.throws(()=>shield.edit(update),{code:'STALE_ENTRY'})
  assert.equal(store.reveal(a.id).values.apiKey,api.value)
  assert.equal(store.ownerList()[0].allowedOrigin,api.allowedOrigin)
  assert.equal(store.ownerList()[0].category,api.category)
  assert.equal(shield.edit({...update,revision:2,value:'different-canary-1234'}).mask,'••••1234')
  assert.equal(shield.edit({...b,value:'different-canary-1234'}).mask,'••••')
  store.remove(a.id)
  assert.throws(()=>shield.save(batch),{code:'SHIELD_CONFLICT'})
  store.lock();store.unlock(pass);assert.equal(store.list().length,1)
})
