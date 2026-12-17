import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, realpathSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Requests } from '../lib/requests.js'
import { VaultStore } from '../lib/store.js'
import { SecureStore } from '../lib/v2.js'

function fixture(t,Store=VaultStore) {
  const dir = mkdtempSync(join(realpathSync(tmpdir()), 'hv-requests-'))
  t.after(() => { if (realpathSync(dir) === dir) rmSync(dir,{recursive:true}) })
  const store = new Store({dir})
  store.initialize('sample-password')
  let time = Date.now()
  const open = () => new Requests(store,()=>time)
  const q = open()
  const create = (sessionId,callId='1') => q.create({title:'Test',template:'api-key'},{agent:{id:sessionId},callId},1)
  return {store,q,create,open,expire:()=>{time+=1800001}}
}
test('form receipts survive restart; submissions isolated by chat and idempotent',t=>{
  const {store,q,create,open}=fixture(t)
  const a=create('a'), b=create('b')
  const input={id:a.id,sessionId:'a',values:{apiKey:'sample-canary'}}
  assert.equal(q.submit({...input,sessionId:'b'}).status,'expired')
  assert.equal(store.list().length,0)
  const done=q.submit(input)
  assert.equal(done.status,'completed')
  assert.equal(open().submit(input).credentialId,done.credentialId)
  assert.equal(store.list().length,1)
  assert.equal(q.dismiss(b).status,'dismissed')
  assert.equal(open().submit({...input,id:b.id,sessionId:'b'}).status,'dismissed')
  assert.ok(!readFileSync(q.file,'utf8').includes('sample-canary'))
})
test('expired forms cannot write, including before restart',t=>{
  const {store,q,create,expire,open}=fixture(t)
  const a=create('a'); expire()
  for (const queue of [q,open()]) assert.equal(queue.submit(a).status,'expired')
  assert.equal(store.list().length,0)
})
test('only the originating live turn resumes once, with a value-free reference',t=>{
  const {q,create,open}=fixture(t)
  const messages=[]
  const agents={get:id=>id==='a'?{followup:m=>messages.push(m)}:null,turnBoundaryOf:()=>({lastTurn:1})}
  const input={...create('a'),values:{apiKey:'sample-canary'}}
  assert.equal(q.submit(input,agents).canResume,true)
  q.submit(input,agents)
  assert.equal(messages.length,0)
  const restored=open()
  assert.equal(restored.resume({...input,sessionId:'b'},agents),false)
  assert.equal(restored.resume(input,{...agents,turnBoundaryOf:()=>({lastTurn:2})}),false)
  assert.equal(restored.resume(input,agents),true)
  assert.equal(open().resume(input,agents),false)
  assert.equal(open().get(input).status,'completed')
  assert.equal(messages.length,1)
  assert.match(messages[0].content[0].text,/vault:sec_/)
  assert.ok(!JSON.stringify(messages).includes('sample-canary'))
})
test('interrupted receipt is repaired without a second write',t=>{
  const {store,q,create,open}=fixture(t)
  const a=create('a'); q.finish=()=>{throw Error('interrupted')}
  assert.throws(()=>q.submit({...a,values:{apiKey:'sample'}}),/interrupted/)
  assert.equal(open().get(a).status,'completed')
  assert.equal(store.list().length,1)
})

test('malformed, incomplete or forged history is isolated without overwriting evidence',t=>{
  const {store,q,create,open}=fixture(t)
  const a=create('a')
  const done=q.submit({...a,values:{apiKey:'sample'}})
  const variants=['{','null','{}',...[ [a,a], [a,{...a,id:'req_'+'a'.repeat(24)}],
    [a,{...done,id:'invalid'}], [{...a,fields:[]}], [{...a,fields:[{...a.fields[0],sensitive:false}]}],
    [{...a,turn:-1}], [{...a,sessionId:''}], [{...a,expiresAt:a.created}], [{...a,values:{}}],
    [{...done,credentialId:'sec_'+'0'.repeat(24)}], [{...done,credentialId:done.credentialId+'\nextra'}],
    [{...done,canResume:'yes'}], [{...a,status:'other'}] ].map(data=>JSON.stringify(data))]
  for (const text of variants) {
    writeFileSync(q.file,text)
    const requests=open()
    assert.equal(requests.historyError,true)
    assert.equal(requests.get(a).status,'expired')
    assert.equal(requests.resume(a,{}),false)
    assert.throws(()=>requests.create({title:'Test',template:'api-key'},{agent:{id:'b'},callId:'1'},1),/history unavailable/)
    assert.equal(readFileSync(q.file,'utf8'),text)
  }
  store.lock(); store.unlock('sample-password')
  assert.equal(store.list().length,1)
})

test('external history damage during a session prevents a new write to either file',t=>{
  const {q,store,create}=fixture(t)
  const a=create('a')
  writeFileSync(q.file,'{')
  assert.throws(()=>q.submit({...a,values:{apiKey:'test'}}),/history unavailable/)
  assert.equal(q.historyError,true)
  assert.equal(store.list().length,0)
  assert.equal(readFileSync(q.file,'utf8'),'{')
})

test('v2: locked resume works only for an existing credential, including after reload',t=>{
  const {q,create,open,store}=fixture(t,SecureStore)
  const a=create('a'),b=create('b')
  const submit=row=>q.submit({...row,values:{apiKey:'test'}})
  const removed=submit(a),kept=submit(b)
  store.remove(removed.credentialId); store.lock()
  const messages=[]
  const agents={get:()=>({followup:m=>messages.push(m)}),turnBoundaryOf:()=>({lastTurn:1})}
  const restored=open()
  assert.equal(restored.get(a).deleted,true)
  assert.equal(restored.resume(a,agents),false)
  assert.equal(restored.resume(b,agents),true)
  assert.equal(messages.length,1)
  assert.ok(messages[0].content[0].text.includes(`[vault:${kept.credentialId}]`))
  assert.equal(store.status().unlocked,false)
})

test('custom fields without placeholders and older receipts remain readable',t=>{
  const {q,open}=fixture(t)
  const a=q.create({title:'Custom',template:'custom',fields:[{name:'token',label:'Token'}]}, {agent:{id:'a'},callId:'1'},1)
  const done=open().submit({...a,values:{token:'test'}})
  delete done.canResume
  writeFileSync(q.file,JSON.stringify([done]))
  const old=open()
  assert.equal(old.historyError,false)
  assert.equal(old.get(a).status,'completed')
  assert.equal(old.resume(a,{}),false)
})
