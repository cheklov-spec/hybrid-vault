import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

// Exercise the actual client transport without a DOM or a live vault.
function transport(call) {
  const source=readFileSync(new URL('../client.js',import.meta.url),'utf8')
  const start=source.indexOf('function makeApi(ctx)')
  const end=source.indexOf('function formatTime',start)
  return runInNewContext(`(${source.slice(start,end).trim()})`)({connection:{rpc:{call}}})
}
const args={id:'req_test',sessionId:'chat-a'}
const reply=status=>({ok:true,value:{request:{...args,status,title:'Example'}}})
test('save keeps a receipt until explicit continuation and never resends values',async()=>{
  const calls=[]
  const api=transport(async(_,method,payload)=>{
    calls.push(method)
    if(method.endsWith('/submitRequest')) {
      const result=reply('completed')
      result.value.request.canResume=true
      return result
    }
    assert.deepEqual(JSON.parse(JSON.stringify(payload.args.request)),args)
    return {ok:true,value:{continued:true}}
  })
  await api.submitRequest({...args,values:{apiKey:'dummy'}})
  const receipt=()=>api.receipt(args.sessionId,args.id)
  assert.equal(receipt().canResume,true)
  assert.deepEqual(calls,['hybridVault/submitRequest'])
  await Promise.all([api.resumeRequest(args),api.resumeRequest(args)])
  assert.deepEqual(calls,['hybridVault/submitRequest','hybridVault/resumeRequest'])
  assert.equal(receipt().status,'completed')
  assert.equal(receipt().canResume,false)
})
test('remounted card gets terminal status even when an older read arrives late',async()=>{
  let release, updates=0
  const api=transport((_,method)=>method.endsWith('/submitRequest')?Promise.resolve(reply('completed')):new Promise(r=>{release=r}))
  const unsubscribe=api.subscribe(()=>updates++)
  const pending=api.pendingRequest(args)
  await api.submitRequest({...args,values:{apiKey:'dummy'}})
  release(reply('pending'))
  assert.equal((await pending).request.status,'completed')
  assert.equal(api.receipt('chat-b',args.id),undefined)
  assert.equal(updates,1)
  assert.deepEqual(Object.keys(api.receipt(args.sessionId,args.id)).sort(),['id','status','title'])
  unsubscribe()
})
test('lost submit reply triggers a metadata read, not a second write',async()=>{
  const calls=[]
  const api=transport(async(_,method,payload)=>{
    calls.push(method)
    if(method.endsWith('/submitRequest')) throw Error('Disconnected')
    assert.equal(payload.args.request.values,undefined)
    return reply('completed')
  })
  assert.equal((await api.submitRequest({...args,values:{apiKey:'dummy'}})).request.status,'completed')
  assert.deepEqual(calls,['hybridVault/submitRequest','hybridVault/pendingRequest'])
})
