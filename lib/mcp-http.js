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
  check(Buffer.byteLength(text)<=256*1024)
  return text
}

// The caller binds the credential to an exact destination; only the guarded
// transport supplied by that caller may issue requests. One session per run.
export async function exchange({endpoint,auth,key,call,signal,fetchImpl,filter={}}) {
  const deadline = AbortSignal.timeout(55_000)
  const abort = signal ? AbortSignal.any([signal,deadline]) : deadline
  let cancel, dispatched = false
  let phase='setup',http=0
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
      phase=method==='notifications/initialized'?'initialized':method==='tools/list'?'catalog':method
      http=0
      abort.throwIfAborted()
      const notification = method === 'notifications/initialized'
      const id = notification ? undefined : ++seq
      if (method === 'tools/call') dispatched = true
      const response = await fetchImpl(endpoint,{
        method:'POST',headers:{...headers},redirect:'error',cache:'no-store',credentials:'omit',signal:abort,
        body:JSON.stringify({jsonrpc:'2.0',id,method,params}),
      })
      try {
        http=response.status
        abort.throwIfAborted()
        check(response.ok && !response.redirected)
        if (notification) {
          check(response.status === 202 || response.status === 204)
          return
        }
        if(method==='tools/list')phase='catalog-body'
        const reply = await readReply(response,id,budget,abort)
        if(method==='tools/list')phase='catalog-rpc'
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
      for (let page=0; page<64; page++) {
        const result = await send('tools/list',{cursor})
        phase='catalog-shape'
        check(Array.isArray(result.tools))
        for (const tool of result.tools) {
          phase='catalog-name';check(validName(tool?.name))
          phase='catalog-duplicate';check(!names.has(tool.name))
          phase='catalog-limit';check(names.size < 4096)
          phase='catalog-schema';check(object(tool.inputSchema))
          names.add(tool.name)
          tools.push({name:tool.name,description:typeof tool.description === 'string' ? tool.description : '',inputSchema:tool.inputSchema})
        }
        cursor = result.nextCursor
        phase='catalog-cursor'
        if (cursor == null) break
        check(page < 63 && typeof cursor === 'string' && cursor.length > 0 && cursor.length <= 2048 && !cursors.has(cursor))
        cursors.add(cursor)
      }
      phase='catalog-render'
      if (!invocation) {
        const {query='',offset=0,limit=20}=filter
        check(typeof query==='string' && query.length<=128 && Number.isInteger(offset) && offset>=0 && offset<=4096 && Number.isInteger(limit) && limit>0 && limit<=50)
        const matches=query?tools.filter(t=>t.name.toLowerCase().includes(query.toLowerCase())):tools
        const large=tools.length>50 || Buffer.byteLength(JSON.stringify(tools))>192*1024
        if(!large&&!query&&!offset&&filter.limit===undefined)return render({tools},key,session)
        const compact=large&&!query&&filter.limit===undefined
        const page=[];let bytes=0
        for(const t of matches.slice(offset,offset+limit)) {
          const item=compact?{name:t.name}:t
          const size=Buffer.byteLength(JSON.stringify(item))
          if(bytes+size>192*1024 && page.length)break
          page.push(size>192*1024?{name:t.name,schemaTooLarge:true}:item);bytes+=size
        }
        const end=offset+page.length
        return render({count:tools.length,matched:matches.length,tools:page,nextOffset:end<matches.length?end:null,
          ...(compact?{hint:'Use query to retrieve schemas by tool name or offset to browse more names.'}:{})},key,session)
      }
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
    const failure=Error(dispatched ? 'MCP_CALL_OUTCOME_UNKNOWN' : deadline.aborted ? 'MCP_TIMEOUT' : abort.aborted ? 'MCP_ABORTED' : 'MCP_FAILED')
    if(!dispatched)failure.stage=`${phase}:${http}`
    throw failure
  } finally {
    if (cancel) abort.removeEventListener('abort',cancel)
  }
}
