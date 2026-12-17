import {readReply} from './operations.js'

const versions = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05']
const validName = name => typeof name === 'string' && /^[a-zA-Z0-9._-]{1,128}$/.test(name)
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value)
function check(ok) { if (!ok) throw Error('Invalid MCP data') }

// Only known echoes can be scrubbed. The destination itself must be trusted
// with the credential. Never expose raw response objects, headers or errors.
function render(output, key, session) {
  const patterns = new Set()
  for (const secret of [key,session].filter(Boolean)) {
    patterns.add(secret)
    patterns.add(encodeURIComponent(secret))
    patterns.add(JSON.stringify(secret).slice(1,-1))
    patterns.add(Buffer.from(secret).toString('base64'))
    patterns.add(Buffer.from(secret).toString('base64url'))
    patterns.add(Buffer.from(secret).toString('hex'))
  }
  const fragments=[]
  const text = JSON.stringify(output, (name,value) => {
    for (const secret of patterns) {
      if (name.length >= secret.length && name.includes(secret)) throw Error('Unsafe key')
      if (typeof value === 'string') value = value.replaceAll(secret,'[redacted]')
    }
    if(typeof value==='string') fragments.push(value)
    return value
  })
  const joined=fragments.join('')
  for(const secret of patterns)check(!joined.includes(secret))
  check(Buffer.byteLength(text) <= 256 * 1024)
  return text
}

// The caller binds the credential to an exact destination; only the guarded
// transport supplied by that caller may issue requests. One session per run.
export async function exchange({endpoint,auth,key,call,signal,fetchImpl}) {
  const deadline = AbortSignal.timeout(55_000)
  const abort = signal ? AbortSignal.any([signal,deadline]) : deadline
  let cancel, dispatched = false
  try {
    abort.throwIfAborted()
    check(typeof fetchImpl === 'function' && typeof endpoint === 'string' && endpoint.length <= 2048 &&
      /^https:\/\/[a-zA-Z0-9.-]+(?::[0-9]+)?(?:\/[a-zA-Z0-9._~\/-]*)?$/.test(endpoint) &&
      new URL(endpoint).href === endpoint)
    check((auth === 'bearer' || auth === 'x-api-key') && typeof key === 'string' && /^[\x21-\x7e]{1,8192}$/.test(key))
    // Snapshot the call before the first await. No arbitrary JSON-RPC fields.
    let invocation = null
    if (call != null) {
      check(validName(call.name) && object(call.arguments))
      const body = JSON.stringify({name:call.name,arguments:call.arguments})
      check(Buffer.byteLength(body) <= 64 * 1024)
      invocation = JSON.parse(body)
      check(object(invocation.arguments))
    }
    const headers = {Accept:'application/json, text/event-stream','Content-Type':'application/json'}
    if (auth === 'bearer') headers.Authorization = `Bearer ${key}`
    else headers['X-API-Key'] = key
    let seq = 0, session
    const budget = {left:2 * 1024 * 1024}
    async function send(method,params) {
      abort.throwIfAborted()
      const notification = method === 'notifications/initialized'
      const id = notification ? undefined : ++seq
      if (method === 'tools/call') dispatched = true
      const response = await fetchImpl(endpoint,{
        method:'POST',headers:{...headers},redirect:'error',cache:'no-store',credentials:'omit',signal:abort,
        body:JSON.stringify({jsonrpc:'2.0',id,method,params}),
      })
      try {
        abort.throwIfAborted()
        check(response.ok && !response.redirected)
        if (notification) {
          check(response.status === 202 || response.status === 204)
          return
        }
        const reply = await readReply(response,id,budget,abort)
        abort.throwIfAborted()
        check(reply?.jsonrpc === '2.0' && reply.id === id && !('method' in reply) && !('error' in reply) && object(reply.result))
        if (method === 'initialize') {
          session = response.headers.get('mcp-session-id')
          if (session !== null) {
            check(/^[\x21-\x7e]{1,512}$/.test(session))
            headers['Mcp-Session-Id'] = session
          }
        }
        return reply.result
      } finally {
        if (response.body && !response.body.locked) void response.body.cancel().catch(()=>{})
      }
    }
    async function run() {
      const init = await send('initialize',{protocolVersion:versions[0],capabilities:{},clientInfo:{name:'hybrid-vault',version:'1'}})
      check(versions.includes(init.protocolVersion))
      headers['MCP-Protocol-Version'] = init.protocolVersion
      await send('notifications/initialized')
      const tools = [], names = new Set(), cursors = new Set()
      let cursor
      for (let page=0; page<8; page++) {
        const result = await send('tools/list',{cursor})
        check(Array.isArray(result.tools))
        for (const tool of result.tools) {
          check(validName(tool?.name) && !names.has(tool.name) && names.size < 256 && object(tool.inputSchema))
          names.add(tool.name)
          tools.push({name:tool.name,description:typeof tool.description === 'string' ? tool.description : '',inputSchema:tool.inputSchema})
        }
        cursor = result.nextCursor
        if (cursor == null) break
        check(page < 7 && typeof cursor === 'string' && cursor.length > 0 && cursor.length <= 2048 && !cursors.has(cursor))
        cursors.add(cursor)
      }
      if (!invocation) return render({tools},key,session)
      check(names.has(invocation.name))
      const result = await send('tools/call',invocation)
      check((result.isError === undefined || typeof result.isError === 'boolean') &&
        (Array.isArray(result.content) || object(result.structuredContent)))
      const content = (result.content ?? []).filter(c=>c?.type==='text' && typeof c.text==='string').map(c=>c.text)
      return render({isError:result.isError===true,content,structuredContent:result.structuredContent},key,session)
    }
    const stopped = new Promise((_,reject)=>{
      cancel = () => reject(Error('Stopped'))
      abort.addEventListener('abort',cancel,{once:true})
    })
    return await Promise.race([run(),stopped])
  } catch {
    // A disconnected or malformed reply after dispatch does not mean the
    // operation failed upstream. Never resend it automatically.
    throw Error(dispatched ? 'MCP_CALL_OUTCOME_UNKNOWN' : deadline.aborted ? 'MCP_TIMEOUT' : abort.aborted ? 'MCP_ABORTED' : 'MCP_FAILED')
  } finally {
    if (cancel) abort.removeEventListener('abort',cancel)
  }
}
