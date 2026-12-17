import test from 'node:test'
import assert from 'node:assert/strict'
import {exchange} from '../lib/mcp-http.js'

const token='synthetic-key+test/='
const session='synthetic-session-private'
const first={endpoint:'https://one.invalid/mcp',auth:'bearer',key:token,call:null}
const second={endpoint:'https://two.invalid:9443/v2/messages',auth:'x-api-key',key:token,call:null}
const tool=name=>({name,description:'fixture',inputSchema:{type:'object'}})
const call={name:'vendor.arbitrary_action',arguments:{example:'example'}}
const reply=(id,result,options)=>Response.json({jsonrpc:'2.0',id,result},options)
function transport(target,respond) {
  const seen=[]
  async function fetchImpl(url,init) {
    const body=JSON.parse(init.body)
    seen.push({url,init,body})
    if (body.method==='initialize') return reply(body.id,{protocolVersion:'2025-06-18',instructions:'untrusted'},
      target.auth==='bearer'?{headers:{'Mcp-Session-Id':session}}:undefined)
    if (body.method==='notifications/initialized') return new Response(null,{status:202})
    return respond(body,init)
  }
  return {seen,fetchImpl}
}
test('bearer endpoint: paginated tools and SSE reply; no HTTP or session secrets returned',async()=>{
  const {seen,fetchImpl}=transport(first,({params,id})=>{
    if (!params.cursor)return reply(id,{tools:[{...tool('example'),description:token,internal:'ignored'}],nextCursor:'more'})
    const packet=JSON.stringify({jsonrpc:'2.0',id,result:{tools:[{...tool('any_new_tool'),inputSchema:{type:'object',description:session}}]}})
    return new Response(': event\r\n\r\ndata: {"id":99}\r\n\r\ndata: '+packet+'\r\n\r\n',{headers:{'content-type':'text/event-stream; charset=utf-8'}})
  })
  const result=await exchange({...first,fetchImpl})
  assert.deepEqual(JSON.parse(result).tools.map(t=>t.name),['example','any_new_tool'])
  assert.ok(!result.includes(token) && !result.includes(session) && !result.includes('ignored'))
  assert.deepEqual(seen.map(r=>r.body.method),['initialize','notifications/initialized','tools/list','tools/list'])
  assert.equal(seen.at(-1).body.params.cursor,'more')
  for (const [index,{url,init}] of seen.entries()) {
    assert.equal(url,first.endpoint);assert.equal(init.method,'POST');assert.equal(init.redirect,'error')
    assert.equal(init.credentials,'omit');assert.equal(init.cache,'no-store')
    assert.equal(init.headers.Authorization,'Bearer '+token);assert.equal(init.headers['X-API-Key'],undefined)
    assert.equal(init.headers['Mcp-Session-Id'],index?session:undefined)
    assert.equal(init.headers['MCP-Protocol-Version'],index?'2025-06-18':undefined)
    assert.ok(!init.body.includes(token))
  }
})
test('independent API key endpoint: discovered names, immutable call, structured results, no session reuse',async()=>{
  const {seen,fetchImpl}=transport(second,({id,method})=>method==='tools/list'?reply(id,{tools:[tool(call.name)]}):
    reply(id,{isError:true,content:[{type:'text',text:`test ${token}`},{type:'image',data:'ignored'}],structuredContent:{ok:false,nested:[encodeURIComponent(token)]}}))
  const input=structuredClone(call)
  const task=exchange({...second,call:input,fetchImpl});input.arguments.example='changed'
  const result=JSON.parse(await task)
  assert.deepEqual(result,{isError:true,content:['test [redacted]'],structuredContent:{ok:false,nested:['[redacted]']}})
  assert.deepEqual(seen.map(r=>r.body.method),['initialize','notifications/initialized','tools/list','tools/call'])
  assert.deepEqual(seen.at(-1).body.params,call)
  for (const {url,init} of seen) {
    assert.equal(url,second.endpoint);assert.equal(init.headers['X-API-Key'],token)
    assert.equal(init.headers.Authorization,undefined);assert.equal(init.headers['Mcp-Session-Id'],undefined)
  }
})
test('known encodings and split key echoes never become tool output',async()=>{
  for(const encoding of ['hex','base64','base64url']) {
    const echo=Buffer.from(token).toString(encoding)
    const {fetchImpl}=transport(first,({id})=>reply(id,{tools:[{...tool('example'),description:echo}]}))
    assert.ok(!(await exchange({...first,fetchImpl})).includes(echo))
  }
  const {fetchImpl}=transport(first,({id,method})=>method==='tools/list'?reply(id,{tools:[tool(call.name)]}):
    reply(id,{content:[token.slice(0,6),token.slice(6)].map(text=>({type:'text',text}))}))
  await assert.rejects(exchange({...first,call,fetchImpl}),/MCP_CALL_OUTCOME_UNKNOWN/)
})
test('large catalogs support compact pages and exact schema lookup beyond 256 entries',async()=>{
  const tools=Array.from({length:600},(_,n)=>tool('demo_'+n))
  const {fetchImpl,seen}=transport(first,({id})=>reply(id,{tools}))
  const read=async filter=>JSON.parse(await exchange({...first,fetchImpl,filter}))
  const page=await read({offset:260});assert.equal(page.count,600);assert.equal(page.nextOffset,280)
  assert.deepEqual(page.tools[0],{name:'demo_260'})
  const filtered=await read({query:'demo_599'})
  assert.deepEqual(filtered.tools,[tools[599]]);assert.equal(filtered.nextOffset,null)
  assert.ok(seen.every(r=>r.body.method!=='tools/call'))
})
test('rejects invalid endpoints and malformed auth or calls without dispatch',async()=>{
  let count=0
  for(const bad of [{endpoint:'http://one.invalid/mcp'},{endpoint:first.endpoint+'?token=test'},{endpoint:'https://user:pass@one.invalid/'},
    {endpoint:'https://one.invalid/../mcp'},{key:'test\r\nheader'},{auth:'basic'},{call:{name:'bad name',arguments:{}}},
    {call:{name:'valid',arguments:[]}}, {call:{name:'test',arguments:{x:'a'.repeat(65536)}}}]){
    await assert.rejects(exchange({...first,...bad,fetchImpl:()=>count++}),{message:'MCP_FAILED'})
  }
  assert.equal(count,0)
})
test('invalid capabilities, duplicate tools, repeated cursor, oversized body and redirects fail before tools/call',async()=>{
  for(const respond of [({id})=>reply(id,{tools:[tool('other')]}),({id})=>reply(id,{tools:[tool(call.name),tool(call.name)]}),
    ({id})=>reply(id,{tools:[],nextCursor:'repeat'}),({id})=>reply(id,{tools:[],description:'a'.repeat(2097152)}),
    ({id})=>reply(id+1,{tools:[]}),()=>Response.redirect(second.endpoint),()=>new Response(token,{status:401}),
    ()=>{throw Error(token+session)},({id})=>reply(id,{tools:[tool('a')],nextCursor:42})]){
    const {seen,fetchImpl}=transport(first,respond)
    await assert.rejects(exchange({...first,call,fetchImpl}),e=>e.message==='MCP_FAILED'&&!e.cause)
    assert.ok(seen.length<=4);assert.ok(!seen.some(r=>r.body.method==='tools/call'))
  }
})
test('lost or malformed tool response is never retried, no errors or key names leak',async()=>{
  for(const result of [()=>{throw Error(token+session)},id=>reply(id,{structuredContent:{[token]:true}}),id=>reply(id,{})]) {
    const {seen,fetchImpl}=transport(first,({id,method})=>method==='tools/list'?reply(id,{tools:[tool(call.name)]}):result(id))
    await assert.rejects(exchange({...first,call,fetchImpl}),e=>e.message==='MCP_CALL_OUTCOME_UNKNOWN'&&!e.cause)
    assert.equal(seen.filter(r=>r.body.method==='tools/call').length,1)
  }
})
test('external abort interrupts a stalled transport without reporting the private abort reason',async()=>{
  const controller=new AbortController()
  const task=exchange({...first,signal:controller.signal,fetchImpl:()=>new Promise(()=>{})})
  controller.abort(Error(token));await assert.rejects(task,{message:'MCP_ABORTED'})
})
