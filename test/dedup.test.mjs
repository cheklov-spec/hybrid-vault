import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdtempSync,realpathSync,readFileSync,readdirSync,rmSync} from 'node:fs'
import {join,dirname} from 'node:path'
import {tmpdir} from 'node:os'
import {Shield} from '../lib/shield.js'
import {SecureStore} from '../lib/v2.js'
import {resolveTemplate} from '../lib/templates.js'

const pass='test-vault-temporary'
const item={title:'Synthetic service',value:'synthetic-canary-token-9843',template:'api-key',allowedOrigin:'https://demo.invalid'}
const hint={name:'service',endpoint:item.allowedOrigin+'/mcp',auth:'bearer'}
const conflict={code:'SHIELD_CONFLICT'}
function fixture(t) {
  const root=realpathSync(tmpdir()),dir=mkdtempSync(join(root,'hv-dedup-'))
  const store=new SecureStore({dir});store.initialize(pass)
  t.after(()=>{store.lock();assert.equal(realpathSync(dir),dir);assert.equal(dirname(dir),root);rmSync(dir,{recursive:true})})
  const shield=new Shield(store)
  let seq=0
  const request=(items=[item],suggestions=[])=>({requestId:'req_'+(++seq).toString(16).padStart(24,'0'),items,suggestions,confirmed:false})
  const save=(i=item,h)=>shield.save(request([i],[h])).entries[0]
  return {store,shield,dir,request,save}
}

test('unlocked Shield reuses the saved name and current revision, including retries and mixed batches',t=>{
  const {store,shield,request,save}=fixture(t)
  const first=save(item,hint)
  const updated=shield.edit({...first,title:'Renamed',value:''})
  const before=readFileSync(store.vaultPath)
  const once=request([item],[hint])
  for(const instance of [shield,shield,new Shield(store)]) {
    assert.deepEqual(instance.save(once).entries,[{...updated,reused:true}])
  }
  assert.deepEqual(readFileSync(store.vaultPath),before)
  assert.deepEqual(store.entry(updated.id).mcpHint,hint)
  const batch=request([{...item,value:'fresh-synthetic-value'},item],[null,hint])
  const result=shield.save(batch)
  assert.equal(result.entries[0].reused,undefined)
  assert.deepEqual(result.entries[1],{...updated,reused:true})
  assert.deepEqual(shield.save(batch),result)
  assert.equal(store.list().length,2)
  assert.throws(()=>shield.save({...batch,items:[item]}),conflict)
  assert.throws(()=>new Shield(store).save(batch),conflict)
  store.lock();assert.throws(()=>shield.save(batch),conflict)
  store.unlock(pass)
  assert.deepEqual(shield.save(batch),result)
  const rotated=shield.edit({...updated,value:'replacement-synthetic-1177'})
  assert.equal(rotated.mask,'••••1177')
  assert.throws(()=>shield.save(batch),conflict)
  assert.deepEqual(save({...item,value:'replacement-synthetic-1177'},hint),{...rotated,reused:true})
  assert.notEqual(save(item,hint).id,rotated.id)
})

test('locked appends compare nothing; after unlock only duplicate IDs are reported, without persistent fingerprints',t=>{
  const {store,save,dir}=fixture(t)
  const first=save();store.lock()
  const second=save(),third=save()
  assert.equal(new Set([first.id,second.id,third.id]).size,3)
  assert.equal(second.reused,undefined)
  assert.throws(()=>store.duplicateGroups(),{code:'VAULT_LOCKED'})
  assert.equal(store.data,undefined)
  const before=readFileSync(store.vaultPath)
  store.unlock(pass)
  assert.deepEqual(store.duplicateGroups(),[[first.id,second.id,third.id]])
  assert.deepEqual(readFileSync(store.vaultPath),before)
  assert.equal(store.list().length,3)
  const sha=createHash('sha256').update(item.value).digest('hex')
  for(const name of readdirSync(dir)) {
    const data=readFileSync(join(dir,name),'utf8')
    for (const fragment of [item.value,sha,item.title,item.allowedOrigin]) assert.ok(!data.includes(fragment))
  }
})

test('schema, destination, auth, bindings and expiry prevent unsafe matches',t=>{
  const {store,save}=fixture(t)
  const {id}=save(item,hint)
  assert.notEqual(save(item,{...hint,endpoint:hint.endpoint+'/more'}).id,id)
  assert.notEqual(save(item,{...hint,auth:'x-api-key'}).id,id)
  assert.notEqual(save({...item,allowedOrigin:'https://different.invalid'}).id,id)
  assert.notEqual(save({...item,template:'custom',allowedOrigin:''}).id,id)
  store.setBindings(id,1,[{consumer:'http:bearer:service',endpoint:hint.endpoint,nonce:'1'.repeat(32),mode:'trusted'}])
  assert.equal(save(item,hint).id,id)
  store.setBindings(id,2,[{consumer:'http:bearer:service',endpoint:hint.endpoint+'/another',nonce:'2'.repeat(32),mode:'trusted'}])
  const fresh=save(item,hint)
  assert.notEqual(fresh.id,id)
  store.save({...store.describe(fresh.id),expiresOn:'2000-01-01',values:{apiKey:''}})
  assert.notEqual(save(item,hint).id,fresh.id)
  assert.deepEqual(store.duplicateGroups(),[])
})

test('all additional single-field templates use their own sensitive shape, masked edits and deduplication',t=>{
  const {shield,store,save}=fixture(t)
  for(const template of ['database-url','secret-url','private-key','ssh-key','oauth-token','webhook','bot-token']) {
    const source={template,title:'Synthetic '+template,value:'synthetic-demo-credential-1234'}
    const created=save(source)
    assert.equal(created.reused,undefined);assert.equal(created.mask,'••••')
    const [field]=resolveTemplate(template).fields
    assert.equal(store.get(created.id).values[field.name],source.value)
    assert.equal(field.sensitive,true)
    assert.deepEqual(save(source),{...created,reused:true})
    const updated=shield.edit({...created,value:'new-synthetic-5678'})
    assert.equal(updated.mask,'••••')
    assert.deepEqual(save({...source,value:'new-synthetic-5678'}),{...updated,reused:true})
  }
  assert.equal(store.list().length,7)
  assert.deepEqual(store.duplicateGroups(),[])
})
