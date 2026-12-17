import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync, realpathSync, readFileSync, writeFileSync, rmSync} from 'node:fs'
import {join, dirname} from 'node:path'
import {tmpdir} from 'node:os'
import {SecureStore} from '../lib/v2.js'
import {Requests} from '../lib/requests.js'
import {resolveTemplate} from '../lib/templates.js'

const password='temporary-password'
function fixture(t) {
  const root=realpathSync(tmpdir()),dir=mkdtempSync(join(root,'hv-selection-'))
  const store=new SecureStore({dir})
  t.after(()=>{
    store.lock()
    assert.equal(realpathSync(dir),dir);assert.equal(dirname(dir),root)
    rmSync(dir,{recursive:true})
  })
  store.initialize(password)
  let now=Date.now(),call=0
  const open=()=>new Requests(store,()=>now),q=open()
  const create=(extra={})=>q.create({title:'Request',template:'api-key',...extra},
    {agent:{id:'chat'},callId:String(++call)},1)
  const add=(title,template='api-key',custom)=>{
    const {fields}=resolveTemplate(template,custom)
    return store.save({title,template,fields,values:Object.fromEntries(fields.map(f=>[f.name,'canary-value']))})
  }
  const messages=[]
  const agents={get:()=>({followup:m=>messages.push(m)}),turnBoundaryOf:()=>({lastTurn:1})}
  return {store,q,open,create,add,messages,agents,expire:()=>{now+=1800001}}
}
const pick=(request,entry)=>({...request,entryId:entry.id,revision:entry.revision})

test('choices expose only matching metadata; selection never writes secrets or auto-resumes',t=>{
  const {store,q,create,add,messages,agents,open}=fixture(t)
  const a=add('Private title'),b=add('Second')
  add('Unrelated','api-url-key')
  const row=create({reason:'x'.repeat(503)})
  assert.equal(open().get(row).reason,'x'.repeat(500))
  assert.deepEqual(q.choices(row),[a,b].map(({id,title,revision})=>({id,title,revision})))
  const before=readFileSync(store.vaultPath,'utf8')
  const done=q.select(pick(row,a))
  assert.equal(done.selected,true); assert.equal(done.credentialId,a.id); assert.equal(done.selectionTag,undefined)
  assert.deepEqual(q.select(pick(row,b)),done)
  assert.deepEqual(q.dismiss(row),done);assert.deepEqual(q.submit(row),done)
  assert.deepEqual(q.choices(row),[])
  assert.equal(readFileSync(store.vaultPath,'utf8'),before)
  assert.doesNotMatch(readFileSync(q.file,'utf8'),/Private title|canary-value/)
  assert.equal(messages.length,0)
  store.lock()
  assert.equal(q.resume(row,agents),true)
  assert.equal(open().resume(row,agents),false)
  assert.equal(messages.length,1)
  assert.ok(messages[0].content[0].text.includes(`[vault:${a.id}]`))
  assert.doesNotMatch(JSON.stringify(messages),/Private title|canary-value|xxxx/)
})

test('selection requires a pending same-chat form, unlocked vault, matching shape and current revision',t=>{
  const {store,q,create,add,expire}=fixture(t)
  const fields=[{name:'token',label:'Token'}]
  const row=create({template:'custom',fields})
  const good=add('correct','custom',fields)
  const bad=add('wrong','custom',[{...fields[0],sensitive:false}])
  const unrelated=add('other')
  const input=pick(row,good)
  assert.deepEqual(q.choices(row).map(x=>x.id),[good.id])
  assert.throws(()=>q.select(pick(row,bad)),/STALE_ENTRY/)
  assert.throws(()=>q.select(pick(row,unrelated)),/STALE_ENTRY/)
  assert.throws(()=>q.select({...input,revision:undefined}),/STALE_ENTRY/)
  assert.throws(()=>q.select({...input,entryId:good.id+'\nappend'}))
  assert.equal(q.select({...input,sessionId:'other'}).status,'expired')
  assert.deepEqual(q.choices({...input,sessionId:'other'}),[])
  store.lock()
  assert.throws(()=>q.choices(row),{code:'VAULT_LOCKED'})
  assert.throws(()=>q.select(input),{code:'VAULT_LOCKED'})
  store.unlock(password)
  store.save({...good,values:{token:'new'}})
  assert.throws(()=>q.select(input),/STALE_ENTRY/)
  expire();assert.equal(q.select(input).status,'expired');assert.deepEqual(q.choices(row),[])
})

test('selection resume verifies integrity after restart; valid-looking substitution cannot wake agent',t=>{
  const {store,q,open,create,add,agents,messages}=fixture(t)
  const a=add('First'),b=add('Other'),row=create()
  q.select(pick(row,a))
  store.lock()
  const restored=open()
  assert.equal(restored.get(row).needsUnlock,true)
  assert.equal(restored.resume(row,agents),false)
  store.unlock(password)
  assert.equal(restored.get(row).canResume,true)
  const [receipt]=JSON.parse(readFileSync(q.file,'utf8'))
  for (const credentialId of [b.id,a.id+'\nforged text']) {
    writeFileSync(q.file,JSON.stringify([{...receipt,credentialId}]))
    const forged=open()
    assert.equal(forged.resume(row,agents),false)
  }
  assert.equal(messages.length,0)
  writeFileSync(q.file,JSON.stringify([receipt]))
  assert.equal(open().resume(row,agents),true)
  assert.equal(open().resume(row,agents),false)
})

test('changed or deleted selection does not resume',t=>{
  const {store,q,create,add,agents,messages}=fixture(t)
  const a=add('First'),row=create()
  q.select(pick(row,a))
  store.save({...a,values:{apiKey:'changed'}})
  store.lock()
  assert.equal(q.get(row).needsUnlock,true)
  assert.equal(q.resume(row,agents),false)
  store.unlock(password)
  assert.equal(q.get(row).stale,true)
  assert.equal(q.resume(row,agents),false)
  store.remove(a.id);store.lock()
  assert.equal(q.get(row).deleted,true)
  assert.equal(q.resume(row,agents),false)
  assert.equal(messages.length,0)
})
