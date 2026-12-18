/** Encrypted append-only access when locked. The public recipient is pinned separately
 * and in memory. A local attacker able to replace BOTH files before startup, roll
 * back snapshots, or inject/drop unconfirmed appends needs an external trust anchor
 * to defend against. Anyone with the public key can encrypt, not decrypt or sign.
 * Back up vault-v2.pin together with vault.json. No Keychain key is stored here.
 */
import { createCipheriv, createDecipheriv, createHash, createHmac, createPrivateKey, createPublicKey,
  diffieHellman, generateKeyPairSync, hkdfSync, randomBytes, randomUUID, scrypt, scryptSync, timingSafeEqual } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { isDeepStrictEqual, promisify } from 'node:util'
import { VaultStore, checkPassword, validateData } from './store.js'
import { checkOrigin, validateDestination } from './operations.js'
import { writeFileAtomicSync } from './atomic.js'

const hash = bytes => createHash('sha256').update(bytes).digest('hex')
const b64 = bytes => bytes.toString('base64')
const context = (...parts) => Buffer.from(JSON.stringify(['hybrid-vault-v2', ...parts]))
const token = (doc, id) => hash(context('receipt', doc.vaultId, id))
const fail = (code, message) => { throw Object.assign(new Error(message), { code }) }
const corrupt = () => fail('VAULT_CORRUPT', 'invalid or damaged vault')
const stale = () => fail('STALE_VAULT', 'vault changed; reopen before writing')
const der = key => key.export({ type: 'spki', format: 'der' })
const encode = doc => JSON.stringify(doc) + '\n'
function decode(value, length) {
  if (typeof value !== 'string' || !value) corrupt()
  const bytes = Buffer.from(value, 'base64')
  if ((length && bytes.length !== length) || b64(bytes) !== value) corrupt()
  return bytes
}
function recipient(value) {
  const key = createPublicKey({ key: decode(value, 44), type: 'spki', format: 'der' })
  if (key.asymmetricKeyType !== 'x25519' || b64(der(key)) !== value) corrupt()
  return key
}
function privateKey(bytes) {
  return createPrivateKey({ key: bytes, type: 'pkcs8', format: 'der' })
}
const passwordCost=Object.freeze({N:65536,r:8,p:1,maxmem:128*1024**2})
const deriveAsync=promisify(scrypt)
function passwordKey(password, salt) {
  if (typeof password !== 'string' || !password) fail('BAD_PASSWORD', 'master password required')
  // Fixed parameters, never accept a cost supplied by an untrusted file.
  return scryptSync(password, decode(salt, 16), 32, passwordCost)
}
function externalKey(raw) {
  if (!(raw instanceof Uint8Array) || raw.length !== 32) fail('INVALID_KEY', 'expected a 32-byte key')
  return Buffer.from(raw)
}
function seal(key, data, aad) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key, iv)
  cipher.setAAD(aad)
  const body = Buffer.concat([cipher.update(data), cipher.final()])
  return b64(Buffer.concat([iv, cipher.getAuthTag(), body]))
}
function open(key, box, aad) {
  const bytes = decode(box)
  if (bytes.length <= 28) corrupt()
  const cipher = createDecipheriv('aes-256-gcm', key, bytes.subarray(0, 12))
  cipher.setAAD(aad)
  cipher.setAuthTag(bytes.subarray(12, 28))
  const plain = cipher.update(bytes.subarray(28))
  try { cipher.final(); return plain } catch { plain.fill(0); corrupt() }
}
function wrapPassword(doc, secret, password) {
  const salt = b64(randomBytes(16))
  const key = passwordKey(password, salt)
  try { return { salt, box: seal(key, secret, context('password', doc.vaultId, salt)) } }
  finally { key.fill(0) }
}
function recordKey(priv, pub, aad) {
  const shared = diffieHellman({ privateKey: priv, publicKey: pub })
  try { return Buffer.from(hkdfSync('sha256', shared, Buffer.alloc(32), aad, 32)) }
  finally { shared.fill(0) }
}
function encryptEntry(doc, entry) {
  const pair = generateKeyPairSync('x25519')
  const ephemeral = b64(der(pair.publicKey))
  const receipt = token(doc, entry.id)
  const aad = context('record', doc.vaultId, receipt, ephemeral)
  const key = recordKey(pair.privateKey, recipient(doc.publicKey), aad)
  const plain = Buffer.from(JSON.stringify(entry))
  try { return { receipt, ephemeral, box: seal(key, plain, aad) } }
  finally { key.fill(0); plain.fill(0) }
}
function decryptEntry(doc, priv, row) {
  const aad = context('record', doc.vaultId, row.receipt, row.ephemeral)
  const key = recordKey(priv, recipient(row.ephemeral), aad)
  try { return decryptRow(doc,row,key) } finally { key.fill(0) }
}
function decryptRow(doc,row,key) {
  const aad = context('record', doc.vaultId, row.receipt, row.ephemeral)
  let plain
  try {
    plain = open(key, row.box, aad)
    const entry = JSON.parse(plain.toString())
    if (token(doc, entry.id) !== row.receipt) corrupt()
    return entry
  } finally { plain?.fill(0) }
}
const leaseDuration = 8 * 60 * 60 * 1000
// Ephemeral comparison only: never serialize this index or derive a stable
// value fingerprint. Names and categories are user choices, not identity.
function duplicateIndexKey(entry) {
  const fields=entry.fields.map(f=>[f.name,entry.template==='custom'?f.label:null,f.sensitive,f.multiline,entry.values[f.name]])
  fields.sort(([a],[b])=>a<b?-1:a>b?1:0)
  const destinations=new Set()
  if(entry.mcpHint)destinations.add(JSON.stringify([entry.mcpHint.endpoint,entry.mcpHint.auth]))
  for(const {consumer,endpoint} of entry.bindings??[]) {
    const auth=consumer.startsWith('http:')?consumer.split(':')[1]:'bearer'
    destinations.add(JSON.stringify([endpoint,auth]))
  }
  return JSON.stringify([entry.template,fields,entry.allowedOrigin??'',Array.from(destinations).sort()])
}
function duplicateIndex(entries) {
  const today=new Date().toISOString().slice(0,10)
  const index=new Map()
  for(const entry of entries) {
    if(entry.expiresOn && entry.expiresOn<today) continue
    const key=duplicateIndexKey(entry)
    const group=index.get(key)
    if(group) group.push(entry)
    else index.set(key,[entry])
  }
  return index
}
const bindingError = () => fail('INVALID_BINDING','Invalid credential binding')
function validateBindings(entry,bindings) {
  if (!Array.isArray(bindings) || bindings.length>64) bindingError()
  if (!bindings.length) return
  if (!['api-key','api-url-key'].includes(entry.template) || !entry.values.apiKey) bindingError()
  const seen=new Set()
  for (const binding of bindings) {
    if (!binding || typeof binding!=='object' || Object.keys(binding).length!==4 ||
        !['consumer','endpoint','nonce','mode'].every(k=>Object.hasOwn(binding,k))) bindingError()
    const {consumer,endpoint,nonce,mode}=binding
    if (typeof consumer!=='string' || !/^[a-zA-Z0-9._:-]{1,128}$/.test(consumer) ||
        typeof nonce!=='string' || !/^[a-f0-9]{32}$/.test(nonce) ||
        !['session','ask','unlocked','trusted','trusted-open'].includes(mode)) bindingError()
    validateDestination('mcp-tools',endpoint,[endpoint])
    checkOrigin(entry,endpoint)
    const pair=JSON.stringify([consumer,endpoint])
    if (seen.has(pair)) bindingError()
    seen.add(pair)
  }
}
function eraseKeys(keys) {
  for (const key of keys.values()) key.fill(0)
  keys.clear()
}
// Only retain per-row AEAD keys and opaque receipt hashes. A session lease
// cannot decrypt new appends or a replacement encrypted with fresh ephemeral keys.
function deriveLeases(doc,entries,secret) {
  const keys=new Map()
  let priv
  try {
    for (const [i,entry] of entries.entries()) {
      if (!entry.bindings?.some(b=>['session','trusted'].includes(b.mode)) || (entry.expiresOn && entry.expiresOn<new Date().toISOString().slice(0,10))) continue
      const row=doc.rows[i]
      if (i>=doc.checkpoint.count || row.receipt!==token(doc,entry.id)) corrupt()
      priv ??= privateKey(secret)
      const aad=context('record',doc.vaultId,row.receipt,row.ephemeral)
      keys.set(row.receipt,recordKey(priv,recipient(row.ephemeral),aad))
    }
    return keys
  } catch (error) {eraseKeys(keys);throw error}
}
// Checkpoint all records from the last unlocked mutation. Locked saves only
// extend the suffix; they cannot update the checkpoint without the private key.
function checkpoint(doc, secret, count = doc.rows.length) {
  const key = Buffer.from(hkdfSync('sha256', secret, Buffer.alloc(32), context('checkpoint', doc.vaultId), 32))
  try {
    const mac = createHmac('sha256', key).update(context('manifest', doc.vaultId,
      doc.password, doc.keychain ?? null, count, doc.rows.slice(0, count),
      ...(doc.touchId === undefined ? [] : ['touch-v1', doc.touchId]))).digest('hex')
    return { count, mac }
  } finally { key.fill(0) }
}
function parseV2(text) {
  try {
    const doc = JSON.parse(text)
    if (doc.version !== 2 || hash(der(recipient(doc.publicKey))) !== doc.vaultId ||
      !Array.isArray(doc.rows) || !Number.isSafeInteger(doc.checkpoint.count) ||
      doc.checkpoint.count < 0 || doc.checkpoint.count > doc.rows.length ||
      !Number.isSafeInteger(doc.revision) || doc.revision < 1) corrupt()
    decode(doc.password.salt, 16); decode(doc.password.box, 76)
    if (doc.keychain !== undefined) decode(doc.keychain, 76)
    if (doc.touchId !== undefined) {
      if (doc.keychain !== undefined || doc.touchId.blob.length > 5464 || decode(doc.touchId.blob).length > 4096) corrupt()
      decode(doc.touchId.box, 76)
    }
    const seen = new Set()
    for (const row of doc.rows) {
      if (!/^[a-f0-9]{64}$/.test(row.receipt) || seen.has(row.receipt)) corrupt()
      seen.add(row.receipt)
      decode(row.ephemeral, 44); decode(row.box)
    }
    return doc
  } catch { corrupt() }
}
function readEntries(doc, secret) {
  try {
    const priv = privateKey(secret)
    if (b64(der(createPublicKey(priv))) !== doc.publicKey ||
      checkpoint(doc, secret, doc.checkpoint.count).mac !== doc.checkpoint.mac) corrupt()
    const entries = doc.rows.map(row => decryptEntry(doc, priv, row))
    validateData({ version: 1, revision: doc.revision, entries }, doc)
    for (const [i,entry] of entries.entries()) {
      if (!Object.hasOwn(entry,'bindings')) continue
      // Anyone with the public recipient can append, but never grant access.
      if (i>=doc.checkpoint.count) corrupt()
      validateBindings(entry,entry.bindings)
    }
    return entries
  } catch { corrupt() }
}

export class SecureStore extends VaultStore {
  #legacy = false
  #doc
  #digest
  #pin
  #broken = false
  #restore
  #accessEpoch=0
  get accessEpoch() {return this.#accessEpoch}
  #leases=new Map()
  #canLease=true
  #deadline=0
  #monotonicDeadline=0
  get canLease() {return this.#canLease}
  set canLease(enabled) {
    if (this.#canLease===(enabled===true)) return
    this.#canLease=enabled===true
    eraseKeys(this.#leases)
    if (this.#leaseWindow() && this.dek && !this.#legacy) this.#leases=deriveLeases(this.#current(),this.data.entries,this.dek)
  }
  #leaseWindow() {
    return this.#canLease && Date.now()<this.#deadline && performance.now()<this.#monotonicDeadline
  }
  get hasLeases() {
    this.autoLock()
    return this.#leases.size>0
  }
  autoLock() {
    if (!this.#leaseWindow() && this.#leases.size) eraseKeys(this.#leases)
    super.autoLock()
  }
  #clipboardSeconds = 0
  constructor(options = {}) {
    super(options)
    this.#pin = join(this.dir, 'vault-v2.pin')
    this.settingsPath = join(this.dir, 'idle-minutes.json')
    this.clipboardPath = join(this.dir,'clipboard-seconds.json')
    try {
      const seconds=JSON.parse(readFileSync(this.clipboardPath,'utf8'))
      if ([30,60].includes(seconds)) this.#clipboardSeconds=seconds
    } catch { /* Optional, disabled by default. */ }
    if (existsSync(this.settingsPath)) {
      try {
        const minutes = JSON.parse(readFileSync(this.settingsPath,'utf8'))
        if (![1,5,10,15,30,60].includes(minutes)) throw Error()
        this.lockAfterMs = minutes * 60000
      } catch { this.lockAfterMs = 60000 }
    }
    if (!existsSync(this.vaultPath)) {
      // A remaining pin is evidence of an incomplete restore, not a clean install.
      this.#broken=existsSync(this.#pin)
      return
    }
    try {
      const raw = this.readRaw()
      this.#legacy = JSON.parse(raw).version === 1
      if (!this.#legacy) {
        this.#doc = parseV2(raw)
        this.#digest = hash(raw)
        this.#verifyPin(this.#doc)
      }
    } catch { this.#doc = undefined; this.#broken = true }
  }
  status() {
    if (this.#legacy) return { ...super.status(), format: 1, keychain: false, vaultId: null }
    this.autoLock()
    const unlocked = Boolean(this.dek && this.data)
    return {
      exists: Boolean(this.#doc || this.#broken), format: 2, keychain: Boolean(this.#doc?.keychain),
      touchId: Boolean(this.#doc?.touchId),
      idleMinutes: this.lockAfterMs / 60000,
      clipboardSeconds:this.#clipboardSeconds,
      vaultId: this.#doc?.vaultId ?? null, lockMode: 'password', unlocked,
      state: this.#broken ? 'corrupt' : !this.#doc ? 'absent' : unlocked ? 'visible' : 'needs-password',
      canWrite: Boolean(this.#doc && !this.#broken), entryCount: this.data?.entries.length ?? 0,
      vaultPath: this.vaultPath, auditError: this.auditError,
    }
  }
  #verifyPin(doc) {
    try { if (readFileSync(this.#pin, 'utf8') !== doc.vaultId + '\n') corrupt() }
    catch { corrupt() }
  }
  #current() {
    if (this.#broken) corrupt()
    if (!this.#doc) fail('VAULT_NOT_FOUND', 'vault does not exist')
    this.#verifyPin(this.#doc)
    if (hash(this.readRaw()) !== this.#digest) stale()
    return this.#doc
  }
  #attempt(revision) {
    if (!this.audit({ action: 'write-attempt', revision })) fail('AUDIT_FAILED', 'unable to audit vault write')
  }
  #write(doc, text) {
    try { writeFileAtomicSync(this.vaultPath, text) }
    catch { fail('WRITE_FAILED', 'could not persist vault') }
    this.#digest = hash(text)
    this.#doc = doc
  }
  initialize(password) {
    if (existsSync(this.vaultPath) || existsSync(this.#pin) || this.data || this.#doc || this.#broken) fail('VAULT_EXISTS', 'vault already exists')
    return this.#create(password, [])
  }
  migrate(newPassword) {
    if (!this.#legacy) fail('NOT_LEGACY', 'migration requires a v1 vault')
    this.assertVisible()
    return this.#create(newPassword, this.data.entries.map(({bindings,...entry})=>entry), this.freshLegacyRaw())
  }
  #create(password, entries, legacyRaw) {
    checkPassword(password)
    const pair = generateKeyPairSync('x25519')
    const pub = der(pair.publicKey)
    const secret = pair.privateKey.export({ type: 'pkcs8', format: 'der' })
    let verified, backupPath
    try {
      const doc = { version: 2, vaultId: hash(pub), publicKey: b64(pub), revision: 1 }
      doc.password = wrapPassword(doc, secret, password)
      doc.rows = entries.map(entry => encryptEntry(doc, entry))
      doc.checkpoint = checkpoint(doc, secret)
      const text = encode(doc)
      const candidate = parseV2(text)
      verified = this.#unwrap(candidate, password)
      const restored = readEntries(candidate, verified)
      if (!isDeepStrictEqual(restored, JSON.parse(JSON.stringify(entries)))) corrupt()
      this.#attempt(1)
      if (legacyRaw !== undefined) {
        backupPath = join(this.dir, `vault-v1-${randomUUID()}.bak`)
        writeFileSync(backupPath, legacyRaw, { flag: 'wx', mode: 0o600, flush: true })
        if (readFileSync(backupPath, 'utf8') !== legacyRaw) fail('BACKUP_FAILED', 'invalid backup')
        this.freshLegacyRaw()
      } else if (existsSync(this.vaultPath)) stale()
      writeFileAtomicSync(this.#pin, doc.vaultId + '\n')
      this.#verifyPin(doc)
      this.#write(doc, text)
      this.#legacy = false
      this.dek?.fill(0)
      this.dek = verified
      verified = undefined
      this.data = { version: 2, revision: 1, entries: restored }
      this.#deadline=Date.now()+leaseDuration
      this.#monotonicDeadline=performance.now()+leaseDuration
      this.touch()
      this.audit({ action: backupPath ? 'migrate' : 'init', ok: true })
      return { ...this.status(), ...(backupPath ? { backupPath } : {}) }
    } finally { secret.fill(0); verified?.fill(0) }
  }
  #unwrap(doc, password, raw, touch = false) {
    const key = raw === undefined ? passwordKey(password, doc.password.salt) : externalKey(raw)
    try {
      if (touch) return open(key, doc.touchId.box, context('touch-v1', doc.vaultId, doc.touchId.blob))
      return raw === undefined
        ? open(key, doc.password.box, context('password', doc.vaultId, doc.password.salt))
        : open(key, doc.keychain, context('keychain', doc.vaultId))
    } catch { fail(raw === undefined ? 'BAD_PASSWORD' : 'KEYCHAIN_FAILED', 'invalid key or damaged vault') }
    finally { key.fill(0) }
  }
  unlock(password) {
    if (this.#legacy) return super.unlock(password)
    return this.#unlock(password)
  }
  #deriving=false
  async unlockAsync(password) {
    if(this.#legacy)return super.unlock(password)
    if(this.#deriving)fail('BUSY','Unlock in progress')
    if(typeof password!=='string'||!password)fail('BAD_PASSWORD','Master password required')
    this.lock('manual')
    const doc=this.#current(),epoch=this.#accessEpoch
    this.#deriving=true
    let key,secret
    try {
      key=await deriveAsync(password,decode(doc.password.salt,16),32,passwordCost)
      if(this.#accessEpoch!==epoch || this.dek || this.#current()!==doc)stale()
      try {secret=open(key,doc.password.box,context('password',doc.vaultId,doc.password.salt))}
      catch {fail('BAD_PASSWORD','invalid key or damaged vault')}
      return this.#openSnapshot(doc,secret,'password')
    } finally { key?.fill(0);this.#deriving=false }
  }
  unlockKeychain(rawKey) {
    eraseKeys(this.#leases)
    if (!this.#doc?.keychain || rawKey === undefined) fail('KEYCHAIN_FAILED', 'keychain unavailable')
    return this.#unlock(undefined, rawKey)
  }
  #unlock(password, raw, touch = false) {
    eraseKeys(this.#leases)
    if (this.dek) this.lock()
    const doc = this.#current()
    const secret = this.#unwrap(doc, password, raw, touch)
    return this.#openSnapshot(doc,secret,touch?'touch-id':raw?'keychain':'password')
  }
  #openSnapshot(doc,secret,mode) {
    try {
      const entries = readEntries(doc, secret)
      if (!this.audit({ action: 'unlock', mode, ok: true })) {
        fail('AUDIT_FAILED', 'unable to record vault access')
      }
      if (this.#canLease) this.#leases=deriveLeases(doc,entries,secret)
      this.#deadline=Date.now()+leaseDuration
      this.#monotonicDeadline=performance.now()+leaseDuration
      this.dek = secret
      this.data = { version: 2, revision: doc.revision, entries }
      this.touch()
      return this.status()
    } catch (error) { eraseKeys(this.#leases);secret.fill(0); throw error }
  }
  assertWritable() {
    if (this.#legacy) return super.assertWritable()
    this.assertVisible()
  }
  #commit(doc, entries) {
    if (!Number.isSafeInteger(doc.revision + 1)) corrupt()
    if (this.dek) doc.checkpoint = checkpoint(doc, this.dek)
    doc.revision++
    this.#attempt(doc.revision)
    this.#current()
    const next=this.dek && this.#leaseWindow()?deriveLeases(doc,entries,this.dek):new Map()
    try {this.#write(doc, encode(doc))}
    catch(error) {eraseKeys(next);throw error}
    if (this.dek) {
      eraseKeys(this.#leases)
      this.#leases=next
      this.data = { version: 2, revision: doc.revision, entries }
      this.touch()
    }
  }
  lock(reason) {
    if (reason!=='idle' || !this.#leaseWindow()) {
      eraseKeys(this.#leases)
      this.#deadline=0
      this.#monotonicDeadline=0
    }
    this.#accessEpoch++
    this.#restore=undefined
    return super.lock(reason)
  }
  setClipboard(seconds) {
    this.assertVisible()
    if (this.#legacy || ![0,30,60].includes(seconds)) fail('INVALID_INTERVAL','Invalid clipboard interval')
    writeFileAtomicSync(this.clipboardPath,JSON.stringify(seconds)+'\n')
    this.#clipboardSeconds=seconds
  }
  backup() {
    this.assertVisible()
    const {keychain,touchId,...doc}=this.#current()
    doc.rows=doc.rows.map((row,i)=>{
      const {bindings,...entry}=this.data.entries[i]
      return bindings ? encryptEntry(doc,entry) : row
    })
    // Cover even the locked append suffix. No device-specific unlock wrapper travels.
    doc.checkpoint=checkpoint(doc,this.dek)
    const data=encode({format:'hybrid-vault-backup-1',doc})
    if (Buffer.byteLength(data)>12*1024*1024) fail('BACKUP_SIZE','Backup too large')
    if (!this.audit({action:'backup',ok:true})) fail('AUDIT_FAILED','Audit unavailable')
    return {data}
  }
  previewBackup({data,password}) {
    this.assertVisible()
    this.#restore=undefined
    const current=this.#current()
    let secret
    try {
      if (typeof data!=='string' || Buffer.byteLength(data)>12*1024*1024) corrupt()
      const envelope=JSON.parse(data)
      if (envelope.format!=='hybrid-vault-backup-1') corrupt()
      const doc=parseV2(encode(envelope.doc))
      if (doc.touchId || doc.keychain || doc.checkpoint.count!==doc.rows.length) corrupt()
      secret=this.#unwrap(doc,password)
      const entries=readEntries(doc,secret)
      const token=randomBytes(32).toString('hex')
      // Prepare ciphertext for this vault only. No backup password or plaintext in the pending plan.
      const titles=new Set(this.data.entries.map(e=>e.title.trim().normalize('NFKC').toLowerCase()))
      let renamed=0
      const suffixes=new Map()
      const rows=entries.map(source=>{
        const {id,createdAt,updatedAt,revision,bindings,...input}=source
        const {entry}=this.prepareEntry(input,undefined,[])
        const base=entry.title.trim() || 'Imported'
        let n=suffixes.get(base) ?? 1
        entry.title=base
        while (titles.has(entry.title.normalize('NFKC').toLowerCase())) entry.title=`${base.slice(0,175)} (${++n})`
        if (entry.title!==base) renamed++
        suffixes.set(base,n)
        titles.add(entry.title.normalize('NFKC').toLowerCase())
        return encryptEntry(current,entry)
      })
      this.#restore={token,rows,revision:current.revision,expires:Date.now()+60000}
      return {token,count:rows.length,renamed}
    } catch { fail('BACKUP_INVALID','Cannot verify backup') }
    finally {secret?.fill(0)}
  }
  importBackup({token}) {
    this.assertVisible()
    const plan=this.#restore
    this.#restore=undefined
    const doc=this.#current()
    if (!plan || plan.token!==token || plan.revision!==doc.revision || Date.now()>=plan.expires) stale()
    if (plan.rows.length) {
      const candidate={...doc,rows:[...doc.rows,...plan.rows]}
      const entries=readEntries(candidate,this.dek)
      this.#commit(candidate,entries)
      this.audit({action:'restore',ok:true})
    }
    return {count:plan.rows.length}
  }
  setIdle(minutes) {
    this.assertVisible()
    if (this.#legacy || ![1,5,10,15,30,60].includes(minutes)) fail('INVALID_IDLE', 'Invalid lock interval')
    this.#current()
    writeFileAtomicSync(this.settingsPath,JSON.stringify(minutes)+'\n')
    this.lockAfterMs=minutes*60000
    this.touch()
  }
  changePassword(current,next) {
    this.assertVisible()
    if (this.#legacy || current === next) fail('INVALID_PASSWORD','Choose a different password')
    checkPassword(next)
    const secret=this.#unwrap(this.#current(),current)
    try {
      if (!timingSafeEqual(secret,this.dek)) corrupt()
      return this.enablePasswordMode(next)
    } finally { secret.fill(0) }
  }
  enablePasswordMode(password) {
    if (this.#legacy) return super.enablePasswordMode(password)
    this.assertVisible()
    checkPassword(password)
    const doc = this.#current()
    this.#commit({ ...doc, password: wrapPassword(doc, this.dek, password) }, this.data.entries)
    return this.status()
  }
  get selectionRevision() { return this.#current().revision }
  selectionTag({id,sessionId,callId,turn,credentialId,revision,template,fields}) {
    this.assertVisible()
    const doc = this.#current()
    const key = Buffer.from(hkdfSync('sha256', this.dek, Buffer.alloc(32), context('selection-v1',doc.vaultId), 32))
    try {
      const shape = fields.map(({name,label,sensitive,multiline}) => [name,label,sensitive,multiline])
      return createHmac('sha256',key).update(context('resume',id,sessionId,callId,turn,credentialId,revision,template,shape)).digest('hex')
    } finally { key.fill(0) }
  }
  touchBlob() {
    return decode(this.#current().touchId?.blob)
  }
  unlockTouch(raw) {
    eraseKeys(this.#leases)
    if (!this.#doc?.touchId || raw === undefined || this.dek) fail('TOUCH_FAILED', 'Touch ID unavailable')
    return this.#unlock(undefined, raw, true)
  }
  enableTouch(raw, wrapped) {
    this.assertVisible()
    const doc = this.#current()
    if (doc.keychain || doc.touchId || !Buffer.isBuffer(wrapped) || !wrapped.length || wrapped.length > 4096) {
      fail('TOUCH_FAILED', 'Invalid enrollment')
    }
    const blob = b64(wrapped)
    const key = externalKey(raw)
    try {
      const box = seal(key, this.dek, context('touch-v1', doc.vaultId, blob))
      this.#commit({...doc, touchId:{blob, box}}, this.data.entries)
    } finally { key.fill(0) }
  }
  disableTouch() {
    this.assertVisible()
    const {touchId, ...doc} = this.#current()
    if (touchId) this.#commit(doc, this.data.entries)
  }
  enableKeychain(rawKey) {
    this.assertVisible()
    const doc = this.#current()
    if (doc.touchId) fail('TOUCH_ENABLED', 'Disable Touch ID first')
    const key = externalKey(rawKey)
    try {
      const keychain = seal(key, this.dek, context('keychain', doc.vaultId))
      this.#commit({ ...doc, keychain }, this.data.entries)
      return this.status()
    } finally { key.fill(0) }
  }
  disableKeychain() {
    this.assertVisible()
    const { keychain, ...doc } = this.#current()
    if (keychain) this.#commit(doc, this.data.entries)
    return this.status()
  }
  hasReceipt(id) {
    if (this.#legacy) return super.hasReceipt(id)
    this.autoLock()
    if (typeof id !== 'string' || !/^req_[a-f0-9]{24}$/.test(id) || !this.#doc || this.#broken) return false
    const digest = token(this.#doc, 'sec_' + id.slice(4))
    return this.#doc.rows.some(row => row.receipt === digest)
  }
  duplicateGroups() {
    this.assertVisible()
    if(!this.#legacy)this.#current()
    return Array.from(duplicateIndex(this.data.entries).values())
      .filter(group=>group.length>1).map(group=>group.map(e=>e.id))
  }
  // Compare only with the pre-batch, unlocked snapshot. Keep result ordering
  // and deterministic request slots; add all new entries in one transaction.
  appendShieldBatch(sources,requestId,hints=[]) {
    this.autoLock()
    if (this.#legacy || !Array.isArray(sources) || !sources.length || sources.length>8 ||
        typeof requestId!=='string' || !/^req_[a-f0-9]{24}$/.test(requestId)) {
      fail('SHIELD_INVALID','Invalid Shield batch')
    }
    const doc=this.#current()
    const slots=Array.from({length:8},(_,index)=>
      hash(context('shield-v1',doc.vaultId,requestId,index)).slice(0,24))
    const receipts=new Set(slots.map(slot=>token(doc,'sec_'+slot)))
    if (receipts.size!==slots.length || doc.rows.some(row=>receipts.has(row.receipt))) {
      fail('SHIELD_CONFLICT','Shield batch already processed')
    }
    const index=this.dek && this.data ? duplicateIndex(this.data.entries) : null
    const added=[]
    const entries=Array.from(sources,(source,i)=>{
      const candidate=this.prepareEntry(source,'req_'+slots[i],[]).entry
      if(hints[i])candidate.mcpHint=structuredClone(hints[i])
      const existing=index?.get(duplicateIndexKey(candidate))?.[0]
      if(!existing)added.push(candidate)
      const {id,title,revision}=existing??candidate
      return {id,title,revision,...(existing?{reused:true}:{})}
    })
    if(added.length){
      const rows=added.map(entry=>encryptEntry(doc,entry))
      this.#commit({...doc,rows:[...doc.rows,...rows]},[...(this.data?.entries??[]),...added])
      for (const {id,revision} of added) this.audit({action:'save',credentialId:id,revision,ok:true})
    }
    return {revision:this.#doc.revision,entries}
  }
  // Metadata is inside the authenticated encrypted row. Normal saves and
  // imports cannot set it. Imported entries always receive a new identity.
  setBindings(id,revision,bindings) {
    if(this.#legacy) bindingError()
    const previous=this.entry(id)
    if(previous.revision!==revision) fail('STALE_ENTRY','record has changed; reload it first')
    const next=structuredClone(bindings)
    validateBindings(previous,next)
    if (next.length && previous.expiresOn && previous.expiresOn<new Date().toISOString().slice(0,10)) {
      if (next.some(b=>!previous.bindings?.some(p=>isDeepStrictEqual(p,b)))) fail('CREDENTIAL_EXPIRED','Credential expired')
    }
    const doc=this.#current(), entry={...previous,revision:revision+1,updatedAt:new Date().toISOString()}
    if(next.length)entry.bindings=next;else delete entry.bindings
    const row=encryptEntry(doc,entry)
    this.#commit({...doc,rows:doc.rows.map(r=>r.receipt===row.receipt?row:r)},this.data.entries.map(e=>e.id===id?entry:e))
    return entry.revision
  }
  boundEntry(id,consumer,endpoint,metadataOnly=false) {
    this.autoLock()
    if (this.#legacy || typeof id!=='string' || !/^sec_[0-9a-f]{24}$/.test(id)) bindingError()
    let doc
    try {doc=this.#current()} catch(error) {eraseKeys(this.#leases);throw error}
    const receipt=token(doc,id)
    const index=doc.rows.findIndex(row=>row.receipt===receipt)
    if(index<0 || index>=doc.checkpoint.count) bindingError()
    const locked=!this.dek
    let entry
    if (locked) {
      const key=this.#leases.get(receipt)
      if (!key) fail('VAULT_LOCKED','vault is locked')
      entry=decryptRow(doc,doc.rows[index],key)
    } else entry=this.data.entries[index]
    const binding=entry.bindings?.find(b=>b.consumer===consumer && b.endpoint===endpoint)
    if (entry.id!==id || !binding) bindingError()
    if (locked && !['session','trusted'].includes(binding.mode)) fail('VAULT_LOCKED','vault is locked')
    checkOrigin(entry,endpoint)
    if (entry.expiresOn && entry.expiresOn<new Date().toISOString().slice(0,10)) fail('CREDENTIAL_EXPIRED','Credential expired')
    if(metadataOnly)return {id,title:entry.title,revision:entry.revision,bindings:[{...binding}]}
    if (!this.audit({action:'reveal',credentialId:id,ok:true})) fail('AUDIT_FAILED','unable to audit access')
    // The resolver must separately verify nonce and ask-mode consent before use.
    return locked ? entry : structuredClone(entry)
  }
  save(source, requestId) {
    if (this.#legacy) return super.save(source, requestId)
    this.autoLock()
    const doc = this.#current()
    if (source?.id !== undefined) this.assertVisible()
    const entries = this.data?.entries ?? []
    const linked=source?.id===undefined?undefined:entries.find(e=>e.id===source.id && e.bindings?.length)
    if (linked && source.template!==undefined && source.template!==linked.template) fail('DSH_LINKED','Revoke DSH bindings first')
    const { previous, entry } = this.prepareEntry(source, requestId, entries)
    if (previous === entry) return this.publicEntry(previous)
    if(previous?.mcpHint && previous.allowedOrigin===entry.allowedOrigin && previous.template===entry.template)entry.mcpHint=previous.mcpHint
    if (previous?.bindings?.length) {
      if(previous.template!==entry.template || previous.allowedOrigin!==entry.allowedOrigin ||
          previous.values.apiUrl!==entry.values.apiUrl || !entry.values.apiKey) fail('DSH_LINKED','Revoke DSH bindings first')
      entry.bindings=structuredClone(previous.bindings)
    }
    const row = encryptEntry(doc, entry)
    const index = doc.rows.findIndex(r => r.receipt === row.receipt)
    if (index >= 0 && !previous) {
      if (requestId !== undefined) return { id: entry.id }
      stale()
    }
    const rows = doc.rows.slice()
    const next = entries.slice()
    if (index < 0) { rows.push(row); next.push(entry) }
    else { rows[index] = row; next[index] = entry }
    this.#commit({ ...doc, rows }, next)
    this.audit({ action: 'save', credentialId: entry.id, revision: entry.revision, ok: true })
    return this.publicEntry(entry)
  }
  remove(id) {
    if (this.#legacy) return super.remove(id)
    this.assertVisible()
    if(this.entry(id).bindings?.length) fail('DSH_LINKED','Revoke DSH bindings first')
    const doc = this.#current()
    const index = this.data.entries.findIndex(entry => entry.id === id)
    if (index < 0) fail('NOT_FOUND', 'secret not found')
    this.#commit({ ...doc, rows: doc.rows.filter((_, n) => n !== index) }, this.data.entries.filter((_, n) => n !== index))
    this.audit({ action: 'remove', credentialId: id, ok: true })
    return { removed: true, id }
  }
}
