/** Encrypted v1 vault. All mutations publish a new snapshot only after atomic persistence. */
import { appendFileSync, closeSync, constants, existsSync, fstatSync, mkdirSync, openSync, readFileSync, readSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { homedir } from 'node:os'
import path from 'node:path'
import {
  DEFAULT_SCRYPT, createVaultKeyMaterial, decryptJson, encryptJson, randomId,
  unwrapDek, unwrapDekWithRawKey, rewrapDek,
} from './crypto.js'
import { writeJsonAtomicSync } from './atomic.js'
import { checkOrigin, normalizeOrigin } from './operations.js'

const secretId = /^sec_[0-9a-f]{24}$/
const requestKey = /^req_[0-9a-f]{24}$/
const fieldName = /^[a-zA-Z][a-zA-Z0-9_-]{0,63}$/
const nowIso = () => new Date().toISOString()
const digest = text => createHash('sha256').update(text).digest('hex')
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value)
const revision = value => Number.isSafeInteger(value) && value > 0
const apiTemplates = new Set(['api-key', 'api-url-key'])
const activityActions = new Set(['init','migrate','lock','unlock','lock-mode','save','remove','reveal','use','backup','restore'])

function coded(code, message) {
  return Object.assign(new Error(message), { code })
}

// Metadata is shared with the agent. Protect old records on read as well as
// new writes. Compare within the record only; never build a global value oracle.
function leaksMetadata(entry,text) {
  return typeof text==='string' && entry.fields.some(f=>{
    if(!f.sensitive && ['username','key','apiUrl'].includes(f.name))return false
    const secret=entry.values[f.name]
    return !!secret && (text===secret || (secret.length>=8 && text.includes(secret)))
  })
}

export function checkPassword(password) {
  if (typeof password !== 'string' || password.length < 8) {
    throw coded('WEAK_PASSWORD', 'master password must be at least 8 characters')
  }
}

function check(condition) {
  if (!condition) throw coded('VAULT_CORRUPT', 'vault is corrupt or unsupported')
}

// Organization metadata belongs only to the encrypted entry and owner UI.
function organization(input,previous={}) {
  const field=(name,otherwise)=>Object.hasOwn(input,name)?input[name]:previous[name]??otherwise
  const favorite=field('favorite',false), category=field('category',''), tags=field('tags',[]), expiresOn=field('expiresOn','')
  const label=(s,n)=>typeof s==='string' && s.length<=n && !/[\p{Cc}]/u.test(s)
  if (typeof favorite!=='boolean' || !label(category,60) || !Array.isArray(tags) || tags.length>10 ||
      !tags.every(tag=>label(tag,32)&&tag.trim()) || typeof expiresOn!=='string' || (expiresOn &&
      (!/^\d{4}-\d{2}-\d{2}$/.test(expiresOn) || !Number.isFinite(Date.parse(expiresOn)) ||
       new Date(expiresOn).toISOString().slice(0,10)!==expiresOn))) throw coded('INVALID_METADATA','Invalid organization fields')
  return {...(favorite?{favorite}:{}),...(category.trim()?{category:category.trim()}:{}),
    ...(tags.length?{tags:[...new Set(tags.map(tag=>tag.trim()))]}:{}),...(expiresOn?{expiresOn}:{})}
}
const active=entry=>!entry.expiresOn || entry.expiresOn>=nowIso().slice(0,10)

function base64(text, size) {
  if (typeof text !== 'string' || !text) return false
  const bytes = Buffer.from(text, 'base64')
  return (size === undefined || bytes.length === size) && bytes.toString('base64') === text
}

function envelope(value, size) {
  return object(value) && base64(value.iv, 12) && base64(value.tag, 16) && base64(value.ciphertext, size)
}

// v1 wrote one fixed scrypt profile. Never pass arbitrary disk-supplied cost parameters to scryptSync.
function parseDocument(raw) {
  let doc
  try { doc = JSON.parse(raw) } catch { check(false) }
  check(object(doc) && doc.version === 1 && revision(doc.revision) && object(doc.kdf))
  check(base64(doc.kdf.salt, 16) && envelope(doc.wrappedDek, 32) && envelope(doc.payload))
  if (doc.lockMode === 'password') {
    check(doc.kdf.algo === 'scrypt' && Object.entries(DEFAULT_SCRYPT).every(([key, n]) => doc.kdf[key] === n))
  } else {
    check(doc.lockMode === 'device' && doc.kdf.algo === 'raw-key')
  }
  return doc
}

export function validateData(data, doc) {
  check(object(data) && data.version === 1 && data.revision === doc.revision && Array.isArray(data.entries))
  const ids = new Set()
  for (const entry of data.entries) {
    check(object(entry) && typeof entry.id === 'string' && secretId.test(entry.id) && !ids.has(entry.id))
    ids.add(entry.id)
    check(revision(entry.revision) && typeof entry.title === 'string' && typeof entry.template === 'string')
    organization(entry)
    if (Object.hasOwn(entry, 'allowedOrigin')) {
      check(apiTemplates.has(entry.template) && normalizeOrigin(entry.allowedOrigin) === entry.allowedOrigin)
    }
    check(typeof entry.createdAt === 'string' && typeof entry.updatedAt === 'string' && object(entry.values))
    check(Array.isArray(entry.fields) && entry.fields.length > 0 && entry.fields.length <= 8)
    const names = new Set()
    for (const field of entry.fields) {
      check(object(field) && typeof field.name === 'string' && fieldName.test(field.name) && !names.has(field.name))
      check(typeof field.label === 'string' && typeof field.sensitive === 'boolean' && typeof field.multiline === 'boolean')
      check(Object.hasOwn(entry.values, field.name) && typeof entry.values[field.name] === 'string')
      names.add(field.name)
    }
  }
}

function normalizeField(field) {
  if (!object(field) || typeof field.name !== 'string' || !fieldName.test(field.name)) {
    throw coded('INVALID_FIELDS', 'invalid field name')
  }
  return {
    name: field.name,
    label: String(field.label ?? field.name).slice(0, 120),
    sensitive: field.sensitive !== false,
    multiline: field.multiline === true,
    placeholder: String(field.placeholder ?? '').slice(0, 240),
  }
}

export class VaultStore {
  #digest
  #mode
  #auditError = false

  get auditError() { return this.#auditError }

  constructor(options = {}) {
    this.dir = options.dir ? path.resolve(String(options.dir)) : path.join(homedir(), '.dsh', 'hybrid-vault')
    this.vaultPath = path.join(this.dir, 'vault.json')
    this.auditPath = path.join(this.dir, 'audit.jsonl')
    this.deviceKeyPath = path.join(this.dir, 'device-key.bin')
    const minutes = Number(options.lockAfterMinutes)
    this.lockAfterMs = (Number.isFinite(minutes) ? Math.min(1440, Math.max(0, Math.floor(minutes))) : 15) * 60_000
    this.lastUsedAt = 0
    this.dek = undefined
    this.data = undefined
  }

  status() {
    this.autoLock()
    const exists = existsSync(this.vaultPath)
    let lockMode = this.#mode ?? 'password'
    let corrupt = false
    if (!this.data && exists) {
      try { lockMode = parseDocument(this.readRaw()).lockMode } catch { corrupt = true }
    }
    const unlocked = Boolean(this.dek && this.data)
    return {
      exists, unlocked, lockMode, canWrite: unlocked && lockMode === 'password',
      state: corrupt ? 'corrupt' : !exists ? 'absent' : unlocked ? 'visible' : 'needs-password',
      entryCount: this.data?.entries.length ?? 0,
      vaultPath: this.vaultPath,
      auditError: this.#auditError,
    }
  }

  initialize(password) {
    if (existsSync(this.vaultPath) || this.data) throw coded('VAULT_EXISTS', 'vault already exists')
    checkPassword(password)
    const { dek, kdf, wrappedDek } = createVaultKeyMaterial(password)
    try {
      this.persist([], { kdf, wrappedDek }, dek)
    } catch (error) {
      dek.fill(0)
      throw error
    }
    this.audit({ action: 'init', ok: true })
    return this.status()
  }

  unlock(password) {
    this.#clear()
    if (!existsSync(this.vaultPath)) throw coded('VAULT_NOT_FOUND', 'vault does not exist')
    const raw = this.readRaw()
    const doc = parseDocument(raw)
    let dek
    if (doc.lockMode === 'device') {
      // Explicit access for existing v1 device vaults only. No new key files or automatic conversion.
      let key
      try {
        key = readFileSync(this.deviceKeyPath)
        dek = unwrapDekWithRawKey(key, doc.kdf, doc.wrappedDek)
      } catch {
        throw coded('DEVICE_KEY_FAILED', 'legacy device key is unavailable or invalid')
      } finally { key?.fill(0) }
    } else {
      try { dek = unwrapDek(password, doc.kdf, doc.wrappedDek) } catch {
        throw coded('BAD_PASSWORD', 'invalid master password or damaged vault key')
      }
    }
    let data
    try {
      data = decryptJson(dek, doc.payload, 'vault', doc.revision)
      validateData(data, doc)
    } catch {
      dek.fill(0)
      throw coded('VAULT_CORRUPT', 'vault payload is damaged or unsupported')
    }
    if (!this.audit({ action: 'unlock', mode: doc.lockMode, ok: true })) {
      dek.fill(0)
      throw coded('AUDIT_FAILED', 'unable to record vault access')
    }
    this.dek = dek
    this.data = data
    this.#mode = doc.lockMode
    this.#digest = digest(raw)
    this.touch()
    return this.status()
  }

  enableDeviceMode() {
    throw coded('DEVICE_MODE_DISABLED', 'new device keys are disabled')
  }

  enablePasswordMode(newPassword) {
    this.assertWritable()
    checkPassword(newPassword)
    this.persist(this.data.entries, rewrapDek(this.dek, newPassword))
    this.audit({ action: 'lock-mode', mode: 'password', ok: true })
    return this.status()
  }

  #clear() {
    this.dek?.fill(0)
    this.dek = undefined
    this.data = undefined
    this.#mode = undefined
    this.#digest = undefined
    this.lastUsedAt = 0
  }

  lock(reason = 'manual') {
    const wasOpen = Boolean(this.dek)
    this.#clear()
    if (wasOpen) this.audit({ action: 'lock', reason: reason === 'idle' ? 'idle' : 'manual', ok: true })
    return this.status()
  }

  autoLock() {
    if (this.dek && this.lockAfterMs > 0 && Date.now() - this.lastUsedAt >= this.lockAfterMs) this.lock('idle')
  }

  list() {
    this.assertVisible()
    return this.data.entries.map(entry => this.publicEntry(entry))
  }

  ownerList() {
    this.assertVisible()
    return this.data.entries.map(entry => ({ ...this.publicEntry(entry), ...organization(entry), linked:!!entry.bindings?.length,
      ...(entry.allowedOrigin ? { allowedOrigin: entry.allowedOrigin } : {}) }))
  }

  assertActive(id) {
    if (!active(this.entry(id))) throw coded('CREDENTIAL_EXPIRED','Credential expired; renew it in Vault')
  }
  checkOrigin(id, url, requireBinding=false) {
    this.assertActive(id)
    const entry=this.entry(id)
    if (requireBinding && !entry.allowedOrigin && !entry.values.apiUrl) throw coded('CREDENTIAL_ENDPOINT_MISMATCH','Bind this key to the service in Vault first')
    checkOrigin(entry, url)
  }

  recentActivity() {
    this.assertVisible()
    const events = []
    let fd
    try {
      fd = openSync(this.auditPath, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
      const stat = fstatSync(fd)
      if (!stat.isFile()) return events
      const start = Math.max(0, stat.size - 65536)
      const tail = Buffer.alloc(stat.size - start)
      const count = readSync(fd, tail, 0, tail.length, start)
      const lines = tail.toString('utf8', 0, count).split('\n')
      // Discard any partial first or final line. Never pass through arbitrary log fields.
      for (let i = lines.length - 2; i >= (start ? 1 : 0) && events.length < 30; i--) {
        if (!lines[i] || lines[i].length > 1024) continue
        try {
          const {at, action, ok} = JSON.parse(lines[i])
          if (activityActions.has(action) && typeof ok === 'boolean' && typeof at === 'string' &&
              at.length === 24 && new Date(at).toISOString() === at) events.push({at, action, ok})
        } catch { /* Skip malformed or incomplete events. */ }
      }
    } catch { this.#auditError = true }
    finally { if (fd !== undefined) closeSync(fd) }
    return events
  }

  describe(id) {
    return this.publicEntry(this.entry(id))
  }

  get(id) {
    return this.reveal(id)
  }

  hasReceipt(requestId) {
    this.autoLock()
    if (!this.data || typeof requestId !== 'string' || !requestKey.test(requestId)) return false
    const id = `sec_${requestId.slice(4)}`
    return this.data.entries.some(entry => entry.id === id)
  }

  // Shared validation for v1 and v2; a locked v2 writer has no readable entries.
  prepareEntry(source, requestId, entries) {
    const input = object(source) ? source : {}
    let id
    if (requestId !== undefined) {
      if (typeof requestId !== 'string' || !requestKey.test(requestId)) throw coded('INVALID_REQUEST_ID', 'invalid request id')
      if (input.id !== undefined) throw coded('INVALID_ID', 'a form cannot choose a record id')
      id = `sec_${requestId.slice(4)}`
    } else {
      id = input.id === undefined ? randomId('sec') : input.id
      if (typeof id !== 'string' || !secretId.test(id)) throw coded('INVALID_ID', 'invalid record id')
    }
    const previous = entries.find(entry => entry.id === id)
    if (requestId !== undefined && previous) return { previous, entry: previous }
    if (input.id !== undefined && !previous) throw coded('NOT_FOUND', 'secret not found')
    if (previous && previous.revision !== input.revision) {
      throw coded('STALE_ENTRY', 'record has changed; reload it first')
    }
    if (!Array.isArray(input.fields) || !input.fields.length || input.fields.length > 8) {
      throw coded('INVALID_FIELDS', 'one to eight fields required')
    }
    const fields = input.fields.map(normalizeField)
    const values = Object.create(null)
    for (const field of fields) {
      if (Object.hasOwn(values, field.name)) throw coded('INVALID_FIELDS', 'duplicate field name')
      const raw = input.values?.[field.name]
      if (typeof raw !== 'string') throw coded('INVALID_VALUE', 'field must be a string')
      const value = raw === '' ? previous?.values[field.name] : raw
      if (typeof value !== 'string' || !value) throw coded('INVALID_VALUE', `value for ${field.name} is required`)
      values[field.name] = value
    }
    const entry = {
      ...organization(input,previous),
      id, title: String(input.title ?? previous?.title ?? 'Untitled').slice(0, 200),
      template: String(input.template ?? previous?.template ?? 'key-value'), fields, values,
      revision: (previous?.revision ?? 0) + 1,
      createdAt: previous?.createdAt ?? nowIso(), updatedAt: nowIso(),
    }
    const origin = Object.hasOwn(input, 'allowedOrigin') ? input.allowedOrigin : previous?.allowedOrigin ?? ''
    if([entry.title,entry.template,...fields.flatMap(f=>[f.name,f.label,f.placeholder])].some(text=>leaksMetadata(entry,text))) {
      throw coded('INVALID_FIELDS','Keep secrets out of public metadata')
    }
    if (origin !== '') {
      if (!apiTemplates.has(entry.template)) throw coded('INVALID_ORIGIN', 'Origin requires an API credential')
      entry.allowedOrigin = normalizeOrigin(origin)
    }
    return { previous, entry }
  }

  save(source, requestId) {
    this.assertWritable()
    const { entry, previous } = this.prepareEntry(source, requestId, this.data.entries)
    if (entry === previous) return this.publicEntry(previous)
    const id = entry.id
    const entries = previous ? this.data.entries.map(item => item === previous ? entry : item) : [...this.data.entries, entry]
    this.persist(entries)
    this.audit({ action: 'save', credentialId: id, revision: entry.revision, ok: true })
    return this.publicEntry(entry)
  }

  remove(id) {
    this.assertWritable()
    const entries = this.data.entries.filter(entry => entry.id !== id)
    if (entries.length === this.data.entries.length) throw coded('NOT_FOUND', 'secret not found')
    this.persist(entries)
    this.audit({ action: 'remove', credentialId: id, ok: true })
    return { removed: true, id }
  }

  reveal(id) {
    const entry = this.entry(id)
    if (!this.audit({ action: 'reveal', credentialId: id, ok: true })) {
      throw coded('AUDIT_FAILED', 'unable to record secret access')
    }
    this.touch()
    return structuredClone(entry)
  }

  // Do not turn a committed write into an apparent failure: expose audit degradation via status.
  audit(fields) {
    try {
      mkdirSync(this.dir, { recursive: true, mode: 0o700 })
      appendFileSync(this.auditPath, `${JSON.stringify({ at: nowIso(), ...fields })}\n`, { mode: 0o600 })
      return true
    } catch {
      this.#auditError = true
      return false
    }
  }

  freshLegacyRaw() {
    const raw = this.readRaw()
    if (digest(raw) !== this.#digest) throw coded('STALE_VAULT', 'vault changed; reopen before writing')
    return raw
  }

  persist(entries, keyMaterial, dek = this.dek) {
    if (!dek) throw coded('VAULT_LOCKED', 'vault is locked')
    let before
    if (this.data) {
      before = parseDocument(this.freshLegacyRaw())
    } else if (existsSync(this.vaultPath)) {
      throw coded('VAULT_EXISTS', 'vault already exists')
    }
    const revision = (before?.revision ?? 0) + 1
    const data = { version: 1, entries, revision }
    const doc = {
      version: 1, lockMode: 'password',
      kdf: keyMaterial?.kdf ?? before.kdf,
      wrappedDek: keyMaterial?.wrappedDek ?? before.wrappedDek,
      payload: encryptJson(dek, data, 'vault', revision), revision,
      createdAt: before?.createdAt ?? nowIso(), updatedAt: nowIso(),
    }
    validateData(data, doc)
    if (!this.audit({ action: 'write-attempt', revision })) throw coded('AUDIT_FAILED', 'unable to audit vault write')
    const fingerprint = digest(`${JSON.stringify(doc, null, 2)}\n`)
    try { writeJsonAtomicSync(this.vaultPath, doc) } catch {
      throw coded('WRITE_FAILED', 'could not persist vault')
    }
    this.#digest = fingerprint
    this.#mode = doc.lockMode
    this.dek = dek
    this.data = data
    this.touch()
  }

  readRaw() {
    try { return readFileSync(this.vaultPath, 'utf8') } catch {
      throw coded('VAULT_CORRUPT', 'vault cannot be read')
    }
  }

  entry(id) {
    this.assertVisible()
    const entry = this.data.entries.find(candidate => candidate.id === id)
    if (!entry) throw coded('NOT_FOUND', 'secret not found')
    return entry
  }

  publicEntry(entry) {
    const { id, title, template, fields, revision, createdAt, updatedAt } = entry
    const safe=text=>leaksMetadata(entry,text)?'[redacted]':text
    return { id, title:safe(title), template:safe(template), fields: fields.map(({ name, label, sensitive, multiline, placeholder }) =>
      ({name:safe(name),label:safe(label),sensitive,multiline,placeholder:safe(placeholder)})), revision, createdAt, updatedAt }
  }

  assertVisible() {
    this.autoLock()
    if (!this.dek || !this.data) throw coded('VAULT_LOCKED', 'vault is locked')
  }

  assertWritable() {
    this.assertVisible()
    if (this.#mode !== 'password') throw coded('LEGACY_READ_ONLY', 'legacy device vault is read-only')
  }

  touch() { this.lastUsedAt = Date.now() }
}
