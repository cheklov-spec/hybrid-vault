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

test('historic endpoint allowlists cannot enable MCP networking through model discovery', async () => {
  let sent = false
  for (const kind of ['mcp-tools', 'mcp-resources']) {
    assert.equal(validateDestination(kind, mcp, [mcp]), mcp)
    await assert.rejects(executeOperation({...tools,kind}, [mcp], () => { sent=true }), {code:'DESTINATION_NOT_ALLOWED'})
  }
  assert.equal(sent,false)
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

test('model discovery rejects event streams, encoded and split echoes', async () => {
  await assert.rejects(executeOperation(hapy, [], async () => new Response('data: {}', {headers:{'Content-Type':'text/event-stream'}})), {code:'DISCOVERY_FAILED'})
  const data = ['base64','base64url','hex'].map(format => ({id:Buffer.from(apiKey).toString(format)}))
  assert.deepEqual(await executeOperation(hapy, [], async () => Response.json({data})), {names:[],count:0})
  await assert.rejects(executeOperation(hapy, [], async () => Response.json({data:[{id:'dummy-'},{id:'canary'}]})), {code:'DISCOVERY_FAILED'})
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
