import test from 'node:test'
import assert from 'node:assert/strict'
import {operationTool} from '../lib/approval.js'

const args={id:'sec_'+'a'.repeat(24),kind:'hapy-models'}
const exec={agent:{id:'session'},signal:AbortSignal.timeout(5000)}
function setup({accept=true,stale=false,fail=false}={}) {
  const counts={reads:0,calls:0,asks:0}
  const tool=operationTool({
    audit:()=>true,
    describe:()=>({title:'Example',template:'api-key',revision:stale?counts.asks:1}),
    reveal:()=>{counts.reads++;return {values:{apiKey:'private-canary'}}},
  },{ask:async ({questions:[q]})=>{
    counts.asks++
    assert.match(q.question,/hapy\.hplatform\.ai\/v1\/models/)
    assert.equal(q.intent.kind,'approval')
    assert.match(q.question,/Сервер получит API-ключ/)
    assert.ok(!q.question.includes('private-canary'))
    assert.equal(q.intent.remember,undefined)
    return {answers:[{id:q.id,selected:[accept?q.intent.approve:q.intent.reject]}]}
  }},[],async ({entry})=>{
    counts.calls++
    if (fail) throw Error(entry.values.apiKey)
    return {names:['model'],count:1}
  })
  return {tool,counts}
}
test('deny, invalid target and delegated use never read secrets',async()=>{
  const {tool,counts}=setup({accept:false})
  assert.match(await tool.execute(args,exec),/cancelled/)
  await assert.rejects(tool.execute({...args,kind:'mcp-tools',endpoint:'https://example.org'},exec))
  await assert.rejects(tool.execute(args,{...exec,parent:{}}))
  assert.deepEqual(counts,{reads:0,calls:0,asks:1})
})
test('consent is single-use and bound to the displayed revision',async()=>{
  const {tool,counts}=setup()
  for(let i=0;i<2;i++)assert.equal(JSON.parse(await tool.execute(args,exec)).count,1)
  assert.deepEqual(counts,{reads:2,calls:2,asks:2})
  const stale=setup({stale:true})
  await assert.rejects(stale.tool.execute(args,exec),/changed/)
  assert.equal(stale.counts.reads,0)
})
test('sensitive network error is never forwarded',async()=>{
  const {tool}=setup({fail:true})
  await assert.rejects(tool.execute(args,exec),e=>!e.message.includes('private-canary'))
})

test('legacy allowlists never expose or dispatch non-model operations',async()=>{
  const endpoint='https://mcp.example.test/mcp'
  let calls=0
  const tool=operationTool({}, {}, [endpoint], undefined, {run(){calls++}})
  assert.deepEqual(tool.parameters.properties.kind.enum,['hapy-models','openai-models'])
  assert.equal(tool.parameters.properties.endpoint,undefined)
  for(const kind of ['mcp-tools','mcp-resources','constructor']) {
    await assert.rejects(tool.execute({...args,kind,endpoint},exec),/Invalid vault operation/)
    await assert.rejects(tool.execute({...args,kind},exec),/Invalid vault operation/)
  }
  await assert.rejects(tool.execute({...args,endpoint},exec),/Invalid vault operation/)
  assert.equal(calls,0)
})

test('OpenAI discovery requires fresh consent, revision and expiry checks before reveal',async()=>{
  const origin='https://api.openai.com',endpoint=origin+'/v1/models'
  const request={...args,kind:'openai-models'}
  let accept=false,expired=false,unbound=false,reads=0,calls=0,asks=0
  const tool=operationTool({
    describe:()=>({title:'Example',template:'api-key',revision:1}),audit:()=>true,
    checkOrigin(id,url,strict){assert.deepEqual([id,url,strict],[args.id,endpoint,true])},
    assertActive(){if(expired) throw Error('expired')},
    reveal(){reads++;return {template:'api-key',allowedOrigin:unbound?undefined:origin,values:{apiKey:'sample'}}},
  },{ask:async({questions:[q]})=>{
    asks++
    assert.ok(q.question.includes(endpoint));assert.match(q.question,/OpenAI/)
    return {answers:[{id:q.id,selected:[accept?q.intent.approve:q.intent.reject]}]}
  }},[],async input=>{calls++;assert.equal(input.kind,request.kind);return {names:[],count:0}})
  assert.match(await tool.execute(request,exec),/cancelled/)
  accept=true;expired=true
  await assert.rejects(tool.execute(request,exec),/expired/)
  assert.deepEqual([asks,reads,calls],[2,0,0])
  expired=false
  await tool.execute(request,exec)
  assert.deepEqual([asks,reads,calls],[3,1,1])
  unbound=true;await assert.rejects(tool.execute(request,exec));assert.equal(calls,1)
})
