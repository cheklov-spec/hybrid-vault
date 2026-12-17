import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

// Exercise only the pure guards and async flow. No live clipboard, UI or credentials.
const source=readFileSync(new URL('../private-view.js',import.meta.url),'utf8')
const {privateAction,privateEntry,privateText,privateViewCSS}=runInNewContext(source+'\n({privateAction,privateEntry,privateText,privateViewCSS})')
const click={type:'click',isTrusted:true}
const sample={id:'synthetic',revision:4,title:'test',fields:[{name:'key',label:'Key',sensitive:true},{name:'second',label:'Second'}],values:{key:'canary'}}
const meta=privateEntry([sample],sample.id)
function flow(){
  const state={unlocked:true,vaultId:'test',clipboardSeconds:60},field={value:''},calls=[],copies=[]
  let current=true
  const api={status:async()=>({...state}),reveal:async(...args)=>{calls.push(args);return {revision:4,value:'canary'}}}
  const act=(action,event=click,name='key')=>privateAction(event,action,api,meta,name,()=>current,field,(value,seconds)=>copies.push([value,seconds]))
  return {act,state,field,calls,copies,api,cancel(){current=false}}
}
test('Private View only lists minimal metadata and has matching locales and reduced-motion CSS',()=>{
  assert.deepEqual(Object.keys(meta),['id','title','revision','fields'])
  assert.deepEqual(Object.keys(meta.fields[0]),['name','label'])
  assert.doesNotMatch(JSON.stringify(meta),/canary/)
  assert.throws(()=>privateEntry([sample],'absent'))
  assert.deepEqual(Object.keys(privateText.ru).sort(),Object.keys(privateText.en).sort())
  assert.match(privateViewCSS,/prefers-reduced-motion:no-preference/)
  assert.match(privateViewCSS,/480ms ease-out 1/)
})
test('Private View rejects untrusted, missing and unrelated gestures before reveal',async()=>{
  const f=flow()
  for(const event of [null,{}, {type:'click',isTrusted:false},{type:'focus',isTrusted:true},{...click,nativeEvent:{isTrusted:false}}]) {
    assert.equal(await f.act('show',event),'ignored');assert.equal(await f.act('copy',event),'ignored')
  }
  assert.equal(await f.act('show',click,'unknown'),'ignored')
  assert.equal(await f.act('other'),'ignored')
  f.state.unlocked=false;assert.equal(await f.act('show'),'locked')
  f.state.unlocked=true;assert.equal(f.calls.length,0);assert.equal(f.copies.length,0);assert.equal(f.field.value,'')
})
test('Private View binds field and revision; show and copy need separate actions',async()=>{
  const f=flow()
  assert.equal(await f.act('show',click,'second'),'shown')
  assert.deepEqual(f.calls,[[sample.id,'second',4]])
  assert.equal(f.field.value,'canary');assert.equal(f.copies.length,0)
  const g=flow();assert.equal(await g.act('copy'),'copied')
  assert.deepEqual(g.calls,[[sample.id,'key',4]]);assert.deepEqual(g.copies,[['canary',60]]);assert.equal(g.field.value,'')
})
test('Private View drops late responses after lock, blur, unmount or a changed revision',async()=>{
  for (const action of ['copy','show']) for(const reason of ['blur','lock','revision','vault','epoch','edit']) {
    const f=flow()
    f.api.reveal=async()=>{
      if(reason==='blur') f.cancel()
      if(reason==='lock') f.state.unlocked=false
      if(reason==='vault') f.state.vaultId='different'
      if(reason==='epoch') f.state.accessEpoch=1
      if(reason==='edit') f.state.openRevision=2
      return {revision:reason==='revision'?5:4,value:'canary'}
    }
    assert.equal(await f.act(action),reason==='blur'?'ignored':['revision','edit'].includes(reason)?'stale':'locked')
    assert.equal(f.field.value,'');assert.equal(f.copies.length,0)
  }
})
