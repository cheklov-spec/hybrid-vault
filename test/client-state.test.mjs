import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

// Test the client's policy and transport functions directly, no DOM/React.
const source=readFileSync(new URL('../client.js',import.meta.url),'utf8')
function section(start,end) {
  const first=source.indexOf(start), last=source.indexOf(end,first)
  assert.ok(first>=0 && last>first)
  return source.slice(first,last)
}
const {makeApi,syncCapabilities,readCurrentField,cardLoadError}=runInNewContext([
  section('function makeApi(ctx)','function formatTime'),
  section('function syncCapabilities','function VaultPanel'),
  section('function historyUnavailable','function errorText'),
  section('function cardLoadError','function RequestEditor'),
  '({makeApi,syncCapabilities,readCurrentField,cardLoadError})',
].join('\n'))

test('passive capability changes update locked and open panels, never mix vaults or auth states',()=>{
  for (const unlocked of [false,true]) {
    const old={vaultId:'one',unlocked,touchAvailable:false}
    assert.equal(syncCapabilities(old,{...old}),old)
    const next={...old,touchAvailable:true}
    assert.equal(syncCapabilities(old,next),next)
    assert.equal(syncCapabilities(next,old),old)
    assert.equal(syncCapabilities(old,{...next,vaultId:'other'}),old)
    assert.equal(syncCapabilities(old,{...next,unlocked:!unlocked}),old)
    assert.equal(syncCapabilities(old,{...old,historyError:true}).historyError,true)
  }
})
test('stale reveal triggers one refresh without returning a value or retrying',async()=>{
  let reads=0, refreshes=0
  const api={reveal:async()=>{reads++;return {revision:2,value:'temporary'}}}
  const read=(revision,visible)=>readCurrentField(api,{id:'x',revision},{name:'field'},()=>visible,async()=>{refreshes++})
  assert.equal(await read(1,true),undefined)
  assert.equal(reads,1); assert.equal(refreshes,1)
  assert.equal(await read(2,false),undefined)
  assert.equal(await read(2,true),'temporary'); assert.equal(refreshes,1)
})
test('failed card reads only show localized, safe error keys',()=>{
  const t=k=>k
  assert.equal(cardLoadError({code:'HISTORY_UNAVAILABLE',message:'private'},t),'historyError')
  assert.equal(cardLoadError(Error('private'),t),'cardLoadError')
})
const args={id:'req_demo',sessionId:'chat-a'}
const result=deleted=>({ok:true,value:{request:{...args,status:'completed',title:'Test',canResume:!deleted,deleted}}})
const transport=call=>makeApi({connection:{rpc:{call}}})
test('selection transport retains only a minimal receipt and refreshes after unlock',async()=>{
  const api=transport(async(_,method,{args:{request}})=>{
    assert.equal(request.sessionId,args.sessionId)
    return {ok:true,value:{request:{...args,status:'completed',selected:true,canResume:true,
      needsUnlock:method.endsWith('/selectRequest'),title:'Example',credentialId:'not-for-cache'}}}
  })
  await api.selectRequest({...args,entryId:'test',revision:1})
  const receipt=()=>api.receipt(args.sessionId,args.id)
  assert.equal(receipt().selected,true); assert.equal(receipt().needsUnlock,true)
  assert.equal(receipt().credentialId,undefined)
  await api.refreshReceipt(args)
  assert.equal(receipt().needsUnlock,false)
})
test('a deleted receipt blocks continuation and an older sync cannot resurrect it',async()=>{
  let count=0,release
  const api=transport(async(_,method)=>{
    assert.equal(method,'hybridVault/pendingRequest')
    count++
    if (count===2) return new Promise(resolve=>{release=resolve})
    return result(count>2)
  })
  await api.pendingRequest(args)
  const delayed=api.refreshReceipt(args)
  await api.refreshReceipt(args)
  release(result(false)); await delayed
  const receipt=api.receipt(args.sessionId,args.id)
  assert.equal(receipt.deleted,true); assert.equal(receipt.canResume,false)
  await api.resumeRequest(args); assert.equal(count,3)
})
test('declined continuation rechecks deletion without sending a second follow-up',async()=>{
  const calls=[]
  const api=transport(async(_,method)=>{
    calls.push(method)
    return method.endsWith('/resumeRequest') ? {ok:true,value:{continued:false}} : result(calls.length>1)
  })
  await api.pendingRequest(args); await api.resumeRequest(args); await api.resumeRequest(args)
  assert.deepEqual(calls,['hybridVault/pendingRequest','hybridVault/resumeRequest','hybridVault/pendingRequest'])
  assert.equal(api.receipt(args.sessionId,args.id).deleted,true)
})
