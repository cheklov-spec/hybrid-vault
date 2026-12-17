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

test('new discovery operations require fresh consent, revision and expiry checks before reveal',async()=>{
  const mcp='https://mcp.example.test/mcp',origin='https://api.openai.com'
  for(const kind of ['mcp-resources','openai-models']) {
    const isOpenAI=kind==='openai-models'
    const endpoint=isOpenAI?origin+'/v1/models':mcp
    const request={...args,kind,...(isOpenAI?{}:{endpoint})}
    let accept=false,expired=false,unbound=false,reads=0,calls=0,asks=0
    const tool=operationTool({
      describe:()=>({title:'Example',template:'api-key',revision:1}),audit:()=>true,
      checkOrigin(id,url,strict){assert.deepEqual([id,url,strict],[args.id,endpoint,isOpenAI])},
      assertActive(){if(expired) throw Error('expired')},
      reveal(){reads++;return {template:'api-key',allowedOrigin:unbound?undefined:new URL(endpoint).origin,values:{apiKey:'sample'}}},
    },{ask:async({questions:[q]})=>{
      asks++
      assert.ok(q.question.includes(endpoint));assert.match(q.question,isOpenAI?/OpenAI/:/ресурсов MCP/)
      return {answers:[{id:q.id,selected:[accept?q.intent.approve:q.intent.reject]}]}
    }},[mcp,mcp+'?private=bad'],async input=>{calls++;assert.equal(input.kind,kind);return {names:[],count:0}})
    assert.deepEqual(tool.parameters.properties.endpoint.enum,[mcp])
    await assert.rejects(tool.execute({...request,endpoint:isOpenAI?mcp:origin},exec))
    assert.match(await tool.execute(request,exec),/cancelled/)
    accept=true;expired=true
    await assert.rejects(tool.execute(request,exec),/expired/)
    assert.deepEqual([asks,reads,calls],[2,0,0])
    expired=false
    await tool.execute(request,exec)
    assert.deepEqual([asks,reads,calls],[3,1,1])
    if(isOpenAI){unbound=true;await assert.rejects(tool.execute(request,exec));assert.equal(calls,1)}
  }
})
