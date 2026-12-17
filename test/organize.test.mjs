import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,rmSync,realpathSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,dirname} from 'node:path'
import {SecureStore} from '../lib/v2.js'
import {Requests} from '../lib/requests.js'
import {resolveTemplate} from '../lib/templates.js'

const pass='temporary-only'
const sample={title:'Example',template:'api-key',...resolveTemplate('api-key'),values:{apiKey:'test-only'}}
const details={favorite:true,category:'private-group',tags:['private-tag'],expiresOn:'2099-12-31'}
function fixture(t) {
  const root=realpathSync(tmpdir()),dir=mkdtempSync(join(root,'hv-meta-'))
  t.after(()=>{assert.equal(dirname(dir),root);assert.equal(realpathSync(dir),dir);rmSync(dir,{recursive:true})})
  const s=new SecureStore({dir});s.initialize(pass);return s
}
test('organization is private, encrypted, retained on partial edits and portable',t=>{
  const s=fixture(t), dest=fixture(t)
  const e=s.save({...sample,...details})
  assert.doesNotMatch(JSON.stringify([e,s.list(),s.describe(e.id)]),/favorite|private-tag|private-group|2099/)
  assert.doesNotMatch(readFileSync(s.vaultPath,'utf8'),/favorite|private-tag|private-group|2099/)
  s.save({...e,title:'Edited',values:{apiKey:''}});s.lock();s.unlock(pass)
  const item=s.ownerList()[0];assert.equal(item.category,details.category)
  item.tags.push('not-persisted');assert.deepEqual(s.ownerList()[0].tags,details.tags)
  dest.importBackup(dest.previewBackup({...s.backup(),password:pass}))
  for(const [key,value] of Object.entries(details)) assert.deepEqual(dest.ownerList()[0][key],value)
  s.save({...item,category:'',tags:[],expiresOn:'',favorite:false,values:{apiKey:''}})
  assert.equal(s.ownerList()[0].favorite,undefined)
})
test('expired records stay editable but are excluded from selection and network operations',t=>{
  const s=fixture(t), requests=new Requests(s)
  const r=requests.create({template:'api-key',title:'Example'},{agent:{id:'a'},callId:'1'},1)
  const expired=s.save({...sample,expiresOn:'2000-01-01'})
  const today=s.save({...sample,expiresOn:new Date().toISOString().slice(0,10)})
  const star=s.save({...sample,...details})
  assert.deepEqual(requests.choices(r).map(x=>x.id),[star.id,today.id])
  assert.throws(()=>requests.select({...r,entryId:expired.id,revision:1}),{code:'CREDENTIAL_EXPIRED'})
  assert.throws(()=>s.checkOrigin(expired.id,'https://example.org'),{code:'CREDENTIAL_EXPIRED'})
  assert.equal(s.reveal(expired.id).values.apiKey,'test-only')
  assert.throws(()=>s.checkOrigin(today.id,'https://api.openai.com',true),{code:'CREDENTIAL_ENDPOINT_MISMATCH'})
  for(const invalid of [{tags:['']},{tags:Array(11).fill('x')},{expiresOn:'2026-02-29'},{category:'x'.repeat(61)},{favorite:'true'}]) {
    assert.throws(()=>s.save({...sample,...invalid}),{code:'INVALID_METADATA'})
  }
})
