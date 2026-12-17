import { mkdtempSync, rmSync, readFileSync, existsSync, writeFileSync, realpathSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import assert from 'node:assert/strict'
import test from 'node:test'
import { VaultStore } from '../lib/store.js'
import { encryptJson, wrapDekWithRawKey } from '../lib/crypto.js'

const password = 'correct-horse-battery'
const input = {
  title: 'Hybrid Hapy', template: 'api-url-key',
  fields: [{ name: 'apiUrl', label: 'API URL', sensitive: false }, { name: 'apiKey', label: 'API key', sensitive: true }],
  values: { apiUrl: 'https://hapy.example/v1', apiKey: 'canary-secret-value' },
}
const requestId = 'req_0123456789abcdef01234567'
const expectedId = 'sec_0123456789abcdef01234567'

function fresh(t, initialize = true) {
  const root = realpathSync(tmpdir())
  const dir = mkdtempSync(path.join(root, 'hv-test-'))
  t.after(() => {
    assert.equal(realpathSync(dir), dir)
    assert.equal(path.dirname(dir), root)
    assert.match(path.basename(dir), /^hv-test-/)
    rmSync(dir, { recursive: true })
  })
  const store = new VaultStore({ dir })
  if (initialize) store.initialize(password)
  return store
}

function reopen(store) {
  const other = new VaultStore({ dir: store.dir })
  other.unlock(password)
  return other
}

test('encryption covers values and metadata; audit and list never include values', t => {
  const s = fresh(t)
  const saved = s.save(input)
  assert.match(saved.id, /^sec_[0-9a-f]{24}$/)
  assert.deepEqual(s.list(), [saved])
  assert.deepEqual(s.describe(saved.id), saved)
  assert.ok(!JSON.stringify(saved).includes(input.values.apiKey))
  const raw = readFileSync(s.vaultPath, 'utf8')
  assert.ok(!raw.includes(input.values.apiKey) && !raw.includes(input.title))
  assert.deepEqual(reopen(s).reveal(saved.id).values, input.values)
  const audit = readFileSync(s.auditPath, 'utf8')
  assert.match(audit, /"action":"save"/)
  assert.match(audit, /"action":"reveal"/)
  assert.ok(!audit.includes(input.values.apiKey) && !audit.includes(password))
})

test('minimum password length enforced for initialization and password change', t => {
  const s = fresh(t, false)
  for (const weak of [undefined, '', '1234567']) assert.throws(() => s.initialize(weak), { code: 'WEAK_PASSWORD' })
  assert.equal(s.status().exists, false)
  s.initialize(password)
  assert.throws(() => s.enablePasswordMode('1234567'), { code: 'WEAK_PASSWORD' })
  assert.throws(() => s.initialize(password), { code: 'VAULT_EXISTS' })
})

test('manual lock clears memory and refuses reads and writes until valid unlock', t => {
  const s = fresh(t)
  const saved = s.save(input)
  const key = s.dek
  s.lock()
  s.lock()
  assert.ok(key.every(byte => byte === 0))
  assert.equal(s.data, undefined)
  assert.equal(s.dek, undefined)
  assert.equal(s.status().canWrite, false)
  for (const fn of [() => s.save(input), () => s.remove(saved.id), () => s.list(), () => s.get(saved.id), () => s.describe(saved.id)]) {
    assert.throws(fn, { code: 'VAULT_LOCKED' })
  }
  for (const wrong of ['', 'wrong-password']) assert.throws(() => s.unlock(wrong), { code: 'BAD_PASSWORD' })
  s.unlock(password)
  assert.equal(s.get(saved.id).values.apiKey, input.values.apiKey)
})

test('idle expiry applies even before timer fires; metadata reads do not extend timeout', t => {
  const s = fresh(t)
  const saved = s.save(input)
  s.lastUsedAt -= 10000
  const last = s.lastUsedAt
  s.list(); s.describe(saved.id)
  assert.equal(s.lastUsedAt, last)
  s.lastUsedAt -= s.lockAfterMs
  assert.throws(() => s.save(input), { code: 'VAULT_LOCKED' })
  assert.equal(s.dek, undefined)
})

test('password rotation preserves entries but refuses the old password', t => {
  const s = fresh(t)
  const saved = s.save(input)
  s.enablePasswordMode('another-password')
  s.lock()
  assert.throws(() => s.unlock(password), { code: 'BAD_PASSWORD' })
  s.unlock('another-password')
  assert.equal(s.get(saved.id).values.apiKey, input.values.apiKey)
})

test('device key creation disabled; existing v1 device vault must be explicitly opened read-only', t => {
  const s = fresh(t)
  const saved = s.save(input)
  assert.throws(() => s.enableDeviceMode(password), { code: 'DEVICE_MODE_DISABLED' })
  assert.equal(existsSync(s.deviceKeyPath), false)
  const doc = JSON.parse(readFileSync(s.vaultPath, 'utf8'))
  const legacy = { ...doc, ...wrapDekWithRawKey(s.dek, s.dek), lockMode: 'device' }
  writeFileSync(s.deviceKeyPath, s.dek, { mode: 0o600 })
  writeFileSync(s.vaultPath, JSON.stringify(legacy))
  s.lock()
  const other = new VaultStore({ dir: s.dir })
  assert.equal(other.status().unlocked, false)
  assert.equal(other.unlock('').canWrite, false)
  assert.equal(other.get(saved.id).values.apiKey, input.values.apiKey)
  for (const fn of [() => other.save(input), () => other.remove(saved.id), () => other.enablePasswordMode(password)]) {
    assert.throws(fn, { code: 'LEGACY_READ_ONLY' })
  }
  other.lock()
  assert.equal(other.dek, undefined)
  assert.deepEqual(JSON.parse(readFileSync(s.vaultPath, 'utf8')), legacy)
})

test('field validation and update: blank keeps the original; stale edits fail', t => {
  const s = fresh(t)
  const change = { ...input, values: { apiUrl: 'https://b.example', apiKey: '' } }
  assert.throws(() => s.save(change), { code: 'INVALID_VALUE' })
  assert.throws(() => s.save({ ...input, fields: [input.fields[0], input.fields[0]] }), { code: 'INVALID_FIELDS' })
  const saved = s.save(input)
  const updated = s.save({ ...change, id: saved.id, revision: 1 })
  assert.equal(updated.revision, 2)
  assert.throws(() => s.save({ ...input, id: saved.id }), { code: 'STALE_ENTRY' })
  assert.throws(() => s.save({ ...input, id: saved.id, revision: 1 }), { code: 'STALE_ENTRY' })
  assert.deepEqual(s.get(saved.id).values, { apiUrl: change.values.apiUrl, apiKey: input.values.apiKey })
  assert.deepEqual(s.remove(saved.id), { removed: true, id: saved.id })
  assert.throws(() => s.get(saved.id), { code: 'NOT_FOUND' })
  assert.deepEqual(reopen(s).list(), [])
})

test('request replay across restart returns metadata without writing again or replacing values', t => {
  const s = fresh(t)
  assert.equal(s.hasReceipt(requestId), false)
  const first = s.save(input, requestId)
  assert.equal(first.id, expectedId)
  assert.equal(s.hasReceipt(requestId), true)
  assert.equal(s.hasReceipt(expectedId), false)
  s.lock()
  assert.equal(s.hasReceipt(requestId), false)
  const before = readFileSync(s.vaultPath)
  const other = reopen(s)
  assert.equal(other.hasReceipt(requestId), true)
  assert.deepEqual(other.save({ ...input, title: 'duplicate', values: {} }, requestId), first)
  assert.deepEqual(other.list(), [first])
  assert.deepEqual(other.get(first.id).values, input.values)
  assert.deepEqual(readFileSync(s.vaultPath), before)
})

test('reject malformed request ids and forged manual ids', t => {
  const s = fresh(t)
  for (const id of [null, '', 'req_a', expectedId, requestId + '0', requestId.toUpperCase()]) {
    assert.throws(() => s.save(input, id), { code: 'INVALID_REQUEST_ID' })
  }
  assert.throws(() => s.save({ ...input, id: expectedId }), { code: 'NOT_FOUND' })
  assert.throws(() => s.save({ ...input, id: expectedId }, requestId), { code: 'INVALID_ID' })
  assert.equal(s.list().length, 0)
})

test('failed create, update and deletion do not mutate memory or appear after the next write', t => {
  const s = fresh(t)
  const saved = s.save(input)
  const before = readFileSync(s.vaultPath)
  const persist = s.persist
  s.persist = () => { throw new Error('IO failure') }
  for (const fn of [() => s.save(input, requestId), () => s.save({ ...input, id: saved.id, revision:saved.revision, title: 'bad' }), () => s.remove(saved.id)]) {
    assert.throws(fn, /IO failure/)
    assert.deepEqual(s.list(), [saved])
  }
  assert.deepEqual(readFileSync(s.vaultPath), before)
  s.persist = persist
  const second = s.save(input)
  assert.deepEqual(reopen(s).list(), [saved, second])
})

test('stale writer cannot overwrite a newer snapshot', t => {
  const s = fresh(t)
  const older = reopen(s)
  const saved = s.save(input)
  assert.throws(() => older.save(input), { code: 'STALE_VAULT' })
  assert.deepEqual(reopen(s).list(), [saved])
})

test('bad KDF, malformed files, altered tag and invalid decrypted contents leave no partial unlock', t => {
  const s = fresh(t)
  const doc = JSON.parse(readFileSync(s.vaultPath, 'utf8'))
  const invalid = encryptJson(s.dek, { version: 1, revision: doc.revision, entries: [null] }, 'vault', doc.revision)
  s.lock()
  for (const raw of ['{', JSON.stringify({ ...doc, kdf: { ...doc.kdf, p: 100000 } }),
    JSON.stringify({ ...doc, payload: { ...doc.payload, tag: Buffer.alloc(16).toString('base64') } }),
    JSON.stringify({ ...doc, payload: invalid })]) {
    writeFileSync(s.vaultPath, raw)
    assert.throws(() => s.unlock(password), { code: 'VAULT_CORRUPT' })
    assert.equal(s.status().unlocked, false)
    assert.equal(s.data, undefined)
    assert.equal(s.dek, undefined)
    assert.equal(readFileSync(s.vaultPath, 'utf8'), raw)
  }
})

test('audit unavailable refuses reveal and mutation but does not prevent locking', t => {
  const s = fresh(t)
  const saved = s.save(input)
  s.auditPath = s.dir
  for (const fn of [() => s.get(saved.id), () => s.reveal(saved.id), () => s.save(input), () => s.remove(saved.id)]) {
    assert.throws(fn, { code: 'AUDIT_FAILED' })
  }
  assert.equal(s.status().auditError, true)
  assert.deepEqual(s.list(), [saved])
  s.lock()
  assert.throws(() => s.unlock(password), { code: 'AUDIT_FAILED' })
  assert.equal(s.status().unlocked, false)
})
