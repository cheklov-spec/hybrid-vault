// Host-half smoke test: exercises the agent tools without a browser.
// Run with: node test/smoke.mjs
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import assert from 'node:assert/strict'
import { VaultStore } from '../lib/store.js'
import { buildTools } from '../lib/tools.js'
import { Requests } from '../lib/requests.js'

const dir = mkdtempSync(path.join(tmpdir(), 'hv-smoke-'))
const store = new VaultStore({ dir, lockAfterMinutes: 15 })
const requests = new Requests(store)
const tools = Object.fromEntries(buildTools(store,{requests,turnOf:()=>1}).map((tool) => [tool.name, tool]))
const call = (name, args = {}) => tools[name].execute(args, {agent:{id:'test'},callId:'call'})

try {
  store.initialize('smoke-password-123')

  const requested = JSON.parse(await call('vault_request', {
    title: 'Hybrid Hapy connector',
    reason: 'Corporate AI hub',
    template: 'api-url-key',
  }))
  assert.match(requested.requestId, /^req_/)
  assert.deepEqual(requested.fields.map((field) => field.name), ['apiUrl', 'apiKey'])

  const saved = requests.submit({
    id: requested.requestId, sessionId:'test',
    values: { apiUrl: 'https://hapy.hplatform.ai/v1', apiKey: 'canary-key-value' },
  })
  assert.equal(saved.status,'completed')

  const listed = await call('vault_list')
  assert.ok(listed.includes('Hybrid Hapy connector'), 'list carries metadata')
  assert.ok(!listed.includes('canary-key-value'), 'list never carries a value')

  const described = JSON.parse(await call('vault_describe', { id: saved.credentialId }))
  assert.ok(!JSON.stringify(described).includes('canary-key-value'), 'describe never carries a value')
  assert.deepEqual(described.entry.fields.map((field) => field.name), ['apiUrl', 'apiKey'])

  store.lock('smoke')
  await assert.rejects(() => call('vault_list'), /locked/i)

  console.log('smoke ok: request → save → list/describe are value-free, locked vault refuses')
} finally {
  rmSync(dir, { recursive: true, force: true })
}
