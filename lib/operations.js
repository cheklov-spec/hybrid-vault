// Host only. Consent is checked by the caller. No arbitrary request options,
// server-provided destinations or response bodies cross this API.
const HAPY_BASE = 'https://hapy.hplatform.ai/v1'
const HAPY_MODELS = `${HAPY_BASE}/models`
const OPENAI_ORIGIN = 'https://api.openai.com'
const OPENAI_BASE = `${OPENAI_ORIGIN}/v1`
const OPENAI_MODELS = `${OPENAI_BASE}/models`
// Migration only: validate historic bindings, never dispatch them here.
const legacyBindings = new Set(['mcp-tools', 'mcp-resources'])
const MAX_BYTES = 1024 * 1024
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
  if (legacyBindings.has(kind) && url && Array.isArray(allowedMcpUrls) &&
      allowedMcpUrls.some(item => address(item) === url)) return url
  throw failure('DESTINATION_NOT_ALLOWED')
}

export function operationDestination(kind, endpoint, allowedMcpUrls) {
  if (legacyBindings.has(kind)) return validateDestination(kind, endpoint, allowedMcpUrls)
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

async function readModels(response, signal) {
  const type = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase()
  check(type === 'application/json' && Number(response.headers.get('content-length')) <= MAX_BYTES)
  const reader = response.body.getReader()
  const decoder = new TextDecoder('utf-8', { fatal: true })
  let text = '', left = MAX_BYTES
  try {
    while (true) {
      signal.throwIfAborted()
      const { done, value } = await reader.read()
      if (done) break
      left -= value.byteLength
      check(left >= 0)
      text += decoder.decode(value, { stream: true })
    }
    return JSON.parse(text + decoder.decode()).data
  } finally {
    void reader.cancel().catch(() => {})
  }
}

async function discover(url, key, signal, fetchImpl) {
  signal.throwIfAborted()
  const response = await fetchImpl(url, {
    method: 'GET', headers: { Authorization: `Bearer ${key}`, Accept: 'application/json' },
    signal, redirect: 'error', credentials: 'omit', cache: 'no-store',
  })
  try {
    signal.throwIfAborted()
    check(!response.redirected && response.ok)
    const items = await readModels(response, signal)
    check(Array.isArray(items))
    const names = new Set()
    const echoes = [key, ...['base64', 'base64url', 'hex'].map(format => Buffer.from(key).toString(format))]
    for (const item of items) {
      const name = item?.id
      if (typeof name !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9_.:/-]{0,127}$/.test(name) ||
          echoes.some(secret => name.includes(secret))) continue
      names.add(name)
      check(names.size <= MAX_NAMES)
    }
    const joined = [...names].join('')
    check(!echoes.some(secret => joined.includes(secret)))
    return { names: [...names], count: names.size }
  } finally {
    if (response.body && !response.body.locked) void response.body.cancel().catch(() => {})
  }
}

export async function executeOperation({ kind, endpoint, entry, signal }, allowedMcpUrls = [], fetchImpl = globalThis.fetch) {
  const url = validateDestination(kind, endpoint, allowedMcpUrls)
  checkBinding(entry, kind, url)
  if (kind !== 'hapy-models' && kind !== 'openai-models') throw failure('DESTINATION_NOT_ALLOWED')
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
    return await Promise.race([discover(url, key, abort, fetchImpl), stopped])
  } catch {
    // Transport errors, JSON errors and even cancellation reasons may carry secrets.
    throw failure(deadline.aborted ? 'OPERATION_TIMEOUT' : abort.aborted ? 'OPERATION_ABORTED' : 'DISCOVERY_FAILED')
  } finally {
    if (cancel) abort.removeEventListener('abort', cancel)
  }
}
