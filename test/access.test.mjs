import test from 'node:test'
import assert from 'node:assert/strict'
import {getEventListeners} from 'node:events'
import {AccessRequests} from '../lib/access.js'

const info={label:'List tools',endpoint:'https://example.invalid/mcp'}
function fixture(){
  const state={exists:true,unlocked:false,vaultId:'test'}
  const access=new AccessRequests({status:()=>({...state})})
  const controller=new AbortController()
  const exec={agent:{id:'a'},signal:controller.signal}
  return {state,access,controller,exec}
}

test('access: unlock alone never resumes; same session, current ID and explicit confirmation required',async()=>{
  const {access,exec,state}=fixture()
  const result=access.wait(exec,{...info,token:'never-in-ui'})
  const row=access.pending({sessionId:'a'})
  assert.deepEqual(row,{id:row.id,...info})
  assert.equal(access.pending({sessionId:'b'}),null)
  assert.equal(await access.wait(exec,info),false)
  state.unlocked=true
  assert.equal(access.finish({sessionId:'b',id:row.id,approved:true}),false)
  assert.equal(access.finish({sessionId:'a',id:'stale',approved:true}),false)
  assert.equal(access.finish({sessionId:'a',id:row.id,approved:'true'}),false)
  assert.deepEqual(access.pending({sessionId:'a'}),row)
  const action={sessionId:'a',id:row.id,approved:true}
  assert.equal(access.finish(action),true)
  assert.equal(await result,true)
  assert.equal(access.finish(action),false)
  assert.equal(access.pending(action),null)
  assert.equal(getEventListeners(exec.signal,'abort').length,0)
  assert.equal(await access.wait(exec,info),true)
})

test('access: cancel, failed unlock, relock or changed vault cannot grant permission',async()=>{
  const {access,exec,state}=fixture()
  const ids=new Set()
  for (const outcome of ['cancel','locked','changed']) {
    state.unlocked=false
    const result=access.wait(exec,info)
    const {id}=access.pending({sessionId:'a'});ids.add(id)
    state.unlocked=outcome!=='locked'
    if(outcome==='changed') state.vaultId='different'
    assert.equal(access.finish({sessionId:'a',id,approved:outcome!=='cancel'}),false)
    assert.equal(await result,false)
  }
  assert.equal(ids.size,3)
})

test('access: abort and disposal release pending callers and prevent replay',async()=>{
  const {access,controller,exec}=fixture()
  const first=access.wait(exec,info)
  const second=access.wait({...exec,agent:{id:'b'},signal:new AbortController().signal},info)
  controller.abort()
  assert.equal(await first,false);assert.equal(await access.wait(exec,info),false)
  assert.ok(access.pending({sessionId:'b'}))
  access.dispose();access.dispose()
  assert.equal(await second,false);assert.equal(access.pending({sessionId:'b'}),null)
  assert.equal(await access.wait({...exec,signal:new AbortController().signal},info),false)
})

test('access: prompt disappears after 90 seconds',async t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  const {access,exec}=fixture()
  const wait=access.wait(exec,info)
  t.mock.timers.tick(89999)
  assert.ok(access.pending({sessionId:'a'}))
  t.mock.timers.tick(1)
  assert.equal(await wait,false);assert.equal(access.pending({sessionId:'a'}),null)
  assert.equal(getEventListeners(exec.signal,'abort').length,0)
})

test('access: no prompts for invalid targets, delegated agents or missing vault',async()=>{
  const {access,exec,state}=fixture()
  for(const endpoint of ['http://example.invalid','https://user@example.invalid/mcp','https://example.invalid/?access_token=test']) {
    assert.equal(await access.wait(exec,{...info,endpoint}),false)
  }
  assert.equal(await access.wait({...exec,parent:{}},info),false)
  state.exists=false;assert.equal(await access.wait(exec,info),false)
  assert.equal(access.pending({sessionId:'a'}),null)
})
