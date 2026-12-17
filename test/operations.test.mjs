import test from 'node:test'
import assert from 'node:assert/strict'
import { validateDestination, executeOperation } from '../lib/operations.js'

const endpoint = 'https://hapy.hplatform.ai/v1/models'
const mcp = 'https://mcp.example.test/mcp'
const apiKey = 'dummy-canary'
const hapy = { kind: 'hapy-models', endpoint, entry: { values: { apiKey, apiUrl: 'https://hapy.hplatform.ai/v1' } } }
const tools = { kind: 'mcp-tools', endpoint: mcp, entry: { values: { apiKey, apiUrl: mcp } } }
const origin = 'https://api.openai.com'
const openai = { kind:'openai-models', endpoint:origin+'/v1/models' }

test('OpenAI GET requires an explicitly bound record; returns filtered IDs only', async () => {
  for (const entry of [{template:'api-key',allowedOrigin:origin,values:{apiKey}},
    ...['','/','/v1','/v1/', '/v1/models'].map(path=>({template:'api-url-key',values:{apiKey,apiUrl:origin+path}}))]) {
    const result=await executeOperation({...openai,entry},[],async(url,opts)=>{
      assert.deepEqual([url,opts.method,opts.redirect,opts.credentials,opts.body,opts.headers.Authorization],
        [openai.endpoint,'GET','error','omit',undefined,'Bearer '+apiKey])
      return Response.json({data:[{id:'sample-model',owner:apiKey},{id:apiKey},{id:'invalid\ntext'}]})
    })
    assert.deepEqual(result,{names:['sample-model'],count:1})
  }
})

test('OpenAI rejects missing, ambiguous or mismatched bindings before dispatch', async () => {
  let sent=0
  for(const entry of [{template:'api-key',values:{apiKey}}, {template:'api-key',values:{apiKey,apiUrl:origin}},
    {template:'api-key',allowedOrigin:origin+'.invalid',values:{apiKey}}, {template:'custom',allowedOrigin:origin,values:{apiKey}},
    {template:'api-url-key',allowedOrigin:mcp,values:{apiKey,apiUrl:origin}},
    ...[undefined, origin+'.invalid', origin+'/v1?token=x',origin+'/v1/chat',mcp].map(apiUrl=>({template:'api-url-key',allowedOrigin:origin,values:{apiKey,apiUrl}}))]) {
    await assert.rejects(executeOperation({...openai,entry},[],()=>{sent++}),{code:'CREDENTIAL_ENDPOINT_MISMATCH'})
  }
  assert.equal(sent,0)
  assert.throws(()=>validateDestination(openai.kind,mcp,[mcp]))
})

test('MCP resources sends only resources/list after handshake and returns safe names across pages',async()=>{
  const resources={...tools,kind:'mcp-resources'}
  const methods=[]
  const mock=async(url,opts)=>{
    assert.equal(url,mcp)
    const {method,id,params}=JSON.parse(opts.body)
    methods.push(method)
    if(id===1)return Response.json({jsonrpc:'2.0',id,result:{protocolVersion:'2025-06-18'}})
    if(!id)return new Response(null,{status:202})
    if(id===2)return Response.json({jsonrpc:'2.0',id,result:{resources:[{name:'readme',uri:'file:///private',text:apiKey},
      {name:apiKey},{uri:'file:///no-name'},{name:'file:///private'},{name:'bad path'}],nextCursor:'next'}})
    assert.deepEqual(params,{cursor:'next'})
    return Response.json({jsonrpc:'2.0',id,result:{resources:[{name:'readme'},{name:'report-2'}],tools:[{name:'ignored'}]}})
  }
  await assert.rejects(executeOperation(resources,[],mock))
  assert.deepEqual(await executeOperation(resources,[mcp],mock),{names:['readme','report-2'],count:2})
  assert.deepEqual(methods,['initialize','notifications/initialized','resources/list','resources/list'])
})

test('only approved destinations, no query, fragments, credentials or coercion', () => {
  assert.equal(validateDestination('hapy-models', endpoint), endpoint)
  assert.equal(validateDestination('mcp-tools', mcp, ['https://MCP.EXAMPLE.TEST:443/mcp']), mcp)
  assert.throws(() => validateDestination('mcp-tools', mcp))
  assert.throws(() => validateDestination('tools/call', mcp, [mcp]))
  assert.throws(() => validateDestination('hapy-models', endpoint + '/'))
  assert.throws(() => validateDestination('mcp-tools', mcp + '/x', [mcp]))
  for (const bad of [null, new URL(mcp), mcp + '?token=foo', mcp + '#foo', mcp + '?', mcp + '/../mcp',
    'https://user:pass@host/mcp', 'https://host/%2F', 'https://host/\\mcp', 'http://host', ' https://host']) {
    assert.throws(() => validateDestination('mcp-tools', bad, [bad]))
  }
})

test('invalid inputs never dispatch', async () => {
  let sent = false
  for (const input of [tools, { ...hapy, entry: tools.entry }, { ...hapy, entry: { values: { apiKey: 'key\r\nheader' } } },
    { ...hapy, entry: { values: { apiKey, apiUrl: 'https://hapy.hplatform.ai/v1?token=x' } } }]) {
    await assert.rejects(executeOperation(input, [], () => { sent = true }))
  }
  assert.equal(sent, false)
})

test('Hapy returns safe model ids only', async () => {
  let observed
  const result = await executeOperation(hapy, [], async (url, opts) => {
    observed = [url, opts.method, opts.redirect, opts.headers.Authorization, opts.body]
    return Response.json({ data: [{ id: 'vendor/model:v2', owned_by: apiKey }, { id: 'vendor/model:v2' },
      { id: 'a\ntext' }, { id: '<html>' }, { id: `prefix-${apiKey}` }, { id: 'x'.repeat(129) }] })
  })
  assert.deepEqual(observed, [endpoint, 'GET', 'error', 'Bearer ' + apiKey, undefined])
  assert.deepEqual(result, { names: ['vendor/model:v2'], count: 1 })
})

test('MCP negotiates JSON, reads SSE, follows cursor only on approved endpoint', async () => {
  const calls = []
  const result = await executeOperation(tools, [mcp], async (url, opts) => {
    const body = JSON.parse(opts.body)
    calls.push([url, opts.redirect, opts.method, body.method, opts.headers['Mcp-Session-Id'], body.params?.cursor])
    if (body.id === 1) return Response.json({ jsonrpc: '2.0', id: 1, result: { protocolVersion: '2025-06-18' } },
      { headers: { 'Mcp-Session-Id': 'dummy-session' } })
    if (!body.id) return new Response(null, { status: 202 })
    if (body.id === 2) return Response.json({ jsonrpc: '2.0', id: 2, result: { tools: [
      { name: 'read_only', description: apiKey }, { name: 'dummy-session' }, { name: apiKey }], nextCursor: 'abc' } })
    const msg = JSON.stringify({ jsonrpc: '2.0', id: 3, result: { tools: [{ name: 'safe.name' }, { name: 'unsafe/' }] } })
    return new Response(`: keepalive\r\n\r\ndata: ${msg}\r\n\r\n`, { headers: { 'Content-Type': 'text/event-stream' } })
  })
  assert.deepEqual(result, { names: ['read_only', 'safe.name'], count: 2 })
  assert.deepEqual(calls, ['initialize', 'notifications/initialized', 'tools/list', 'tools/list'].map((method, i) =>
    [mcp, 'error', 'POST', method, i ? 'dummy-session' : undefined, i === 3 ? 'abc' : undefined]))
})

test('malformed, oversized and failed responses do not leak data', async () => {
  for (const mock of [() => Response.redirect('https://other.example.test/'), () => { throw Error(apiKey) },
    () => Response.json({ error: apiKey }, { status: 403 }), () => Response.json({ data: [], text: 'a'.repeat(1048576) }),
    () => new Response(apiKey, { headers: { 'Content-Type': 'application/json' } })]) {
    await assert.rejects(executeOperation(hapy, [], mock), e => e.message === 'DISCOVERY_FAILED' && !e.cause)
  }
})

test('cancellation works even for stalled fetch, never propagates private reason', async () => {
  const controller = new AbortController()
  const task = executeOperation({ ...hapy, signal: controller.signal }, [], () => new Promise(() => {}))
  controller.abort(Error(apiKey))
  await assert.rejects(task, { message: 'OPERATION_ABORTED' })
})
