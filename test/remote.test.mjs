import test from 'node:test'
import assert from 'node:assert/strict'
import { Context } from '@deepseek-ai/cordis'
import { HybridVaultRemoteService } from '../lib/remote.mjs'
import { VaultStore } from '../lib/store.js'
import { SecureStore } from '../lib/v2.js'
import { Requests } from '../lib/requests.js'
import { mkdtempSync, realpathSync, rmSync, writeFileSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

test('security and selection require owner; no values or catalog in a selected receipt',async t=>{
  const dir=mkdtempSync(join(realpathSync(tmpdir()),'hv-selection-'))
  t.after(()=>{if(realpathSync(dir)===dir)rmSync(dir,{recursive:true})})
  const store=new SecureStore({dir}), requests=new Requests(store)
  const ctx=new Context()
  const fiber=ctx.plugin(HybridVaultRemoteService,{store,requests})
  await fiber
  t.after(()=>fiber.dispose())
  const client=kind=>ctx.extend({invocation:{peer:{principal:{kind}}}}).get('hybridVault')
  const api=client('owner'), guest=client('guest')
  for (const method of ['choices','selectRequest','changePassword','setIdle']) assert.throws(()=>guest[method]({}),/Owner/)
  api.init('temporary-password')
  assert.equal(api.setIdle(10).idleMinutes,10)
  const {entry}=api.save({title:'local-title',template:'api-key',fields:[{name:'apiKey'}],values:{apiKey:'private-canary'}})
  const row=requests.create({title:'Select',reason:'Purpose',template:'api-key'},{agent:{id:'session'},callId:'tool'},1)
  const args={id:row.id,sessionId:row.sessionId}
  assert.equal(api.pendingRequest(args).request.reason,'Purpose')
  const list=api.choices(args)
  assert.equal(list.entries.length,1)
  assert.ok(!JSON.stringify(list).includes('private-canary'))
  const receipt=api.selectRequest({...args,entryId:entry.id,revision:entry.revision})
  assert.equal(receipt.request.selected,true)
  assert.doesNotMatch(JSON.stringify(receipt),/private-canary|local-title/)
  api.lock()
})

test('corrupt card history blocks only card RPCs, never vault recovery',async t=>{
  const dir=mkdtempSync(join(realpathSync(tmpdir()),'hv-rpc-history-'))
  t.after(()=>{if(realpathSync(dir)===dir)rmSync(dir,{recursive:true})})
  const store=new VaultStore({dir})
  store.initialize('temporary-test-password'); store.lock()
  const path=join(dir,'requests-v2.json')
  writeFileSync(path,'[broken')
  const ctx=new Context()
  const fiber=ctx.plugin(HybridVaultRemoteService,{store,requests:new Requests(store)})
  await fiber
  t.after(()=>fiber.dispose())
  const api=ctx.extend({invocation:{peer:{principal:{kind:'owner'}}}}).get('hybridVault')
  assert.equal(api.status().historyError,true)
  for(const name of ['pendingRequest','submitRequest','dismissRequest','resumeRequest']) {
    assert.throws(()=>api[name]({}),/HISTORY_UNAVAILABLE/)
  }
  assert.equal((await api.unlock('temporary-test-password')).unlocked,true)
  assert.deepEqual(api.list().entries,[])
  assert.equal(readFileSync(path,'utf8'),'[broken')
  api.lock()
})

test('Cordis invocation: owner-only access, single field disclosure, stale delete refused',async t=>{
  const dir=mkdtempSync(join(realpathSync(tmpdir()),'hv-rpc-'))
  t.after(()=>{if(realpathSync(dir)===dir)rmSync(dir,{recursive:true})})
  const store=new VaultStore({dir})
  const ctx=new Context()
  const fiber=ctx.plugin(HybridVaultRemoteService,{store,requests:new Requests(store)})
  await fiber
  t.after(()=>fiber.dispose())
  const client=kind=>ctx.extend({invocation:{peer:{principal:{kind}}}}).get('hybridVault')
  const api=client('owner')
  assert.throws(()=>client('guest').status(),/Owner/)
  assert.throws(()=>ctx.get('hybridVault').status(),/Owner/)
  api.init('test-password-only')
  const {entry}=api.save({title:'Test',template:'api-url-key',fields:[{name:'apiUrl'},{name:'apiKey'}],values:{apiUrl:'https://example.org',apiKey:'sample-canary'}})
  assert.equal(entry.values,undefined)
  assert.throws(()=>client('guest').reveal({id:entry.id,field:'apiKey'}),/Owner/)
  assert.throws(()=>api.reveal({id:entry.id,field:'apiKey'}),/STALE_ENTRY/)
  assert.throws(()=>api.reveal({id:entry.id,field:'apiKey',revision:2}),/STALE_ENTRY/)
  assert.deepEqual(api.reveal({id:entry.id,field:'apiUrl',revision:1}),{revision:1,value:'https://example.org'})
  assert.throws(()=>api.remove({id:entry.id,revision:0}),/STALE_ENTRY/)
  api.lock()
  assert.throws(()=>api.reveal({id:entry.id,field:'apiKey'}),/locked/)
})
