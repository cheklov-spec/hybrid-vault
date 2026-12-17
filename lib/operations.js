// Host only. Consent is checked by the caller. No arbitrary request options,
// tools/call, server-provided destinations or response bodies cross this API.
const HAPY_BASE = 'https://hapy.hplatform.ai/v1'
const HAPY_MODELS = `${HAPY_BASE}/models`
const OPENAI_ORIGIN = 'https://api.openai.com'
const OPENAI_BASE = `${OPENAI_ORIGIN}/v1`
const OPENAI_MODELS = `${OPENAI_BASE}/models`
const MCP_LISTS = new Map([['mcp-tools', 'tools'], ['mcp-resources', 'resources']])
const PROTOCOLS = ['2025-11-25', '2025-06-18', '2025-03-26']
const MAX_BYTES = 1024 * 1024
const MAX_PAGES = 8
const MAX_NAMES = 512
const TIMEOUT_MS = 15_000

function failure(code) {
  return Object.assign(new Error(code), { code })
}

// Only canonical, simple HTTPS addresses. In particular no query (including
// access_token), userinfo, fragments, encoded separators or path normalization.
function address(value) {
  if (typeof value !== 'string' || value.length > 2048 ||
      !/^https:\/\/[a-zA-Z0-9.\-]+(?::[0-9]+)?(?:\/[a-zA-Z0-9._~\/-]*)?$/.test(value) ||
      /(?:^|\/)\.{1,2}(?:\/|$)/.test(value)) return null
  const parsed = URL.parse(value)
  return parsed?.protocol === 'https:' ? parsed.href : null
}

// Store only an origin, never silently strip a path, query or userinfo.
export function normalizeOrigin(value) {
  if (typeof value !== 'string' || value.length > 270) throw failure('INVALID_ORIGIN')
  const match = /^https:\/\/([a-z0-9.-]+)(?::([1-9][0-9]{0,4}))?\/?$/i.exec(value)
  const parsed = match && URL.parse(value)
  if (!parsed || parsed.hostname !== match[1].toLowerCase() || parsed.hostname.length > 253 ||
      parsed.hostname.split('.').some(label => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label))) {
    throw failure('INVALID_ORIGIN')
  }
  return parsed.origin
}

export function checkOrigin(entry, url) {
  if (entry.allowedOrigin !== undefined && entry.allowedOrigin !== new URL(url).origin) {
    throw failure('CREDENTIAL_ENDPOINT_MISMATCH')
  }
}

export function validateDestination(kind, endpoint, allowedMcpUrls = []) {
  const url = address(endpoint)
  if (kind === 'hapy-models' && endpoint === HAPY_MODELS) return HAPY_MODELS
  if (kind === 'openai-models' && endpoint === OPENAI_MODELS) return OPENAI_MODELS
  if (MCP_LISTS.has(kind) && url && Array.isArray(allowedMcpUrls) &&
      allowedMcpUrls.some(item => address(item) === url)) return url
  throw failure('DESTINATION_NOT_ALLOWED')
}

export function operationDestination(kind, endpoint, allowedMcpUrls) {
  if (MCP_LISTS.has(kind)) return validateDestination(kind, endpoint, allowedMcpUrls)
  if (endpoint !== undefined) throw failure('DESTINATION_NOT_ALLOWED')
  return validateDestination(kind, kind === 'openai-models' ? OPENAI_MODELS : HAPY_MODELS)
}

export function checkBinding(entry, kind, url) {
  checkOrigin(entry, url)
  const apiUrl = entry.values?.apiUrl
  if (kind === 'openai-models') {
    const boundUrl = entry.template === 'api-url-key' &&
      [OPENAI_ORIGIN + '/', OPENAI_BASE, OPENAI_BASE + '/', OPENAI_MODELS].includes(address(apiUrl))
    if (!boundUrl && !(entry.template === 'api-key' && entry.allowedOrigin === OPENAI_ORIGIN && apiUrl === undefined)) {
      throw failure('CREDENTIAL_ENDPOINT_MISMATCH')
    }
  } else if (apiUrl !== undefined && address(apiUrl) !== url &&
      !(kind === 'hapy-models' && [HAPY_BASE, `${HAPY_BASE}/`].includes(apiUrl))) {
    throw failure('CREDENTIAL_ENDPOINT_MISMATCH')
  }
}

function check(condition) {
  if (!condition) throw failure('INVALID_RESPONSE')
}

// A streamable HTTP response can remain open after its matching event.
// Parse only complete SSE messages and stop at our JSON-RPC response.
function matchEvent(event, id) {
  const data = event.split('\n').filter(line => line.startsWith('data:'))
    .map(line => line.slice(5).trimStart()).join('\n')
  if (!data) return
  const obj = JSON.parse(data)
  if (obj?.id === id && !Object.hasOwn(obj, 'method')) return obj
}

export async function readReply(response, id, budget, signal) {
  const type = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase()
  const sse = id !== undefined && type === 'text/event-stream'
  check(type === 'application/json' || sse)
  check(Number(response.headers.get('content-length')) <= budget.left)
  const reader = response.body.getReader()
  const decoder = new TextDecoder('utf-8', { fatal: true })
  let text = ''
  try {
    while (true) {
      signal.throwIfAborted()
      const { done, value } = await reader.read()
      if (done) break
      budget.left -= value.byteLength
      check(budget.left >= 0)
      text += decoder.decode(value, { stream: true })
      if (!sse) continue
      text = text.replaceAll('\r\n', '\n')
      let end
      while ((end = text.indexOf('\n\n')) !== -1) {
        const reply = matchEvent(text.slice(0, end), id)
        if (reply) return reply
        text = text.slice(end + 2)
      }
    }
    check(!sse)
    return JSON.parse(text + decoder.decode())
  } finally {
    void reader.cancel().catch(() => {})
  }
}

async function discover(url, key, list, signal, fetchImpl) {
  const isMcp = list !== undefined
  const names = new Set()
  const echoes=[key,Buffer.from(key).toString('base64'),Buffer.from(key).toString('base64url'),Buffer.from(key).toString('hex')]
  const budget = { left: MAX_BYTES }
  const headers = { Authorization: `Bearer ${key}`, Accept: 'application/json' }
  let session
  function collect(items) {
    check(Array.isArray(items))
    for (const item of items) {
      const name = isMcp ? item?.name : item?.id
      const safe = isMcp ? /^[a-zA-Z0-9_.-]{1,128}$/ : /^[a-zA-Z0-9][a-zA-Z0-9_.:/-]{0,127}$/
      if (typeof name !== 'string' || !safe.test(name) || echoes.some(secret=>name.includes(secret)) ||
          (session && name.includes(session))) continue
      names.add(name)
      check(names.size <= MAX_NAMES)
    }
  }

  async function send(payload) {
    signal.throwIfAborted()
    const response = await fetchImpl(url, {
      method: isMcp ? 'POST' : 'GET', headers: { ...headers },
      ...(isMcp ? { body: JSON.stringify(payload) } : {}),
      signal, redirect: 'error', credentials: 'omit', cache: 'no-store',
    })
    try {
      signal.throwIfAborted()
      check(!response.redirected && response.ok)
      if (payload?.method === 'notifications/initialized') {
        check(response.status === 202 || response.status === 204)
        return
      }
      const reply = await readReply(response, payload?.id, budget, signal)
      if (!isMcp) return reply
      check(reply?.jsonrpc === '2.0' && reply.id === payload.id && !('error' in reply) &&
        !('method' in reply) && reply.result && typeof reply.result === 'object')
      if (payload.method === 'initialize') {
        session = response.headers.get('mcp-session-id')
        if (session !== null) {
          check(/^[\x21-\x7e]{1,512}$/.test(session))
          headers['Mcp-Session-Id'] = session
        }
      }
      return reply.result
    } finally {
      if (response.body && !response.body.locked) void response.body.cancel().catch(() => {})
    }
  }

  if (!isMcp) {
    collect((await send()).data)
  } else {
    headers.Accept = 'application/json, text/event-stream'
    headers['Content-Type'] = 'application/json'
    const init = await send({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {
      protocolVersion: PROTOCOLS[0], capabilities: {}, clientInfo: { name: 'hybrid-vault', version: '1' },
    } })
    check(PROTOCOLS.includes(init.protocolVersion))
    headers['MCP-Protocol-Version'] = init.protocolVersion
    await send({ jsonrpc: '2.0', method: 'notifications/initialized' })
    const seen = new Set()
    let cursor
    for (let page = 0; page < MAX_PAGES; page++) {
      const result = await send({ jsonrpc: '2.0', id: page + 2, method: `${list}/list`,
        params: cursor === undefined ? {} : { cursor } })
      collect(result[list])
      cursor = result.nextCursor
      if (cursor === undefined) break
      check(typeof cursor === 'string' && cursor.length > 0 && cursor.length <= 2048 &&
        page + 1 < MAX_PAGES && !seen.has(cursor))
      seen.add(cursor)
    }
  }
  const joined=[...names].join('')
  check(!echoes.some(secret=>joined.includes(secret)))
  return { names: [...names], count: names.size }
}

export async function executeOperation({ kind, endpoint, entry, signal }, allowedMcpUrls = [], fetchImpl = globalThis.fetch) {
  const url = validateDestination(kind, endpoint, allowedMcpUrls)
  checkBinding(entry, kind, url)
  const key = entry?.values?.apiKey
  if (typeof key !== 'string' || key.length > 8192 || !/^[a-zA-Z0-9._~+\/-]+=*$/.test(key)) {
    throw failure('INVALID_CREDENTIAL')
  }
  const deadline = AbortSignal.timeout(TIMEOUT_MS)
  const abort = signal ? AbortSignal.any([signal, deadline]) : deadline
  let cancel
  try {
    abort.throwIfAborted()
    const stopped = new Promise((_, reject) => {
      cancel = () => reject(failure('OPERATION_ABORTED'))
      abort.addEventListener('abort', cancel, { once: true })
    })
    return await Promise.race([discover(url, key, MCP_LISTS.get(kind), abort, fetchImpl), stopped])
  } catch {
    // Transport errors, JSON errors and even cancellation reasons may carry secrets.
    throw failure(deadline.aborted ? 'OPERATION_TIMEOUT' : abort.aborted ? 'OPERATION_ABORTED' : 'DISCOVERY_FAILED')
  } finally {
    if (cancel) abort.removeEventListener('abort', cancel)
  }
}
