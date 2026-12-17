/**
 * Hybrid Vault cryptography.
 *
 * Envelope layout:
 *   master password --scrypt--> KEK --AES-256-GCM--> encrypted DEK
 *   random DEK --AES-256-GCM--> encrypted records
 *
 * The DEK is random per vault. Changing the master password re-wraps the
 * DEK and never re-encrypts records. Device mode stores a random 32-byte
 * key with mode 0600 (or DPAPI on Windows) and uses it directly as the KEK.
 */
import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from 'node:crypto'

export const VAULT_VERSION = 1
export const DEFAULT_SCRYPT = Object.freeze({ N: 16384, r: 8, p: 1, keyLength: 32 })
const ALGO = 'aes-256-gcm'
const IV_BYTES = 12
const TAG_BYTES = 16
const KEY_BYTES = 32
const AAD_PREFIX = Buffer.from('hybrid-vault:v1', 'utf8')

function aad(parts) {
  return Buffer.concat([AAD_PREFIX, ...parts.map((part) => Buffer.from(String(part), 'utf8'))])
}

function deriveKek(password, salt, params) {
  if (typeof password !== 'string' || password.length === 0) throw new Error('master password is required')
  return scryptSync(password, salt, params.keyLength ?? KEY_BYTES, {
    N: params.N ?? DEFAULT_SCRYPT.N,
    r: params.r ?? DEFAULT_SCRYPT.r,
    p: params.p ?? DEFAULT_SCRYPT.p,
    maxmem: 64 * 1024 * 1024,
  })
}

function seal(key, plaintext, associated) {
  const iv = randomBytes(IV_BYTES)
  const cipher = createCipheriv(ALGO, key, iv, { authTagLength: TAG_BYTES })
  cipher.setAAD(associated)
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()])
  return {
    iv: iv.toString('base64'),
    tag: cipher.getAuthTag().toString('base64'),
    ciphertext: ciphertext.toString('base64'),
  }
}

function open(key, payload, associated) {
  const decipher = createDecipheriv(ALGO, key, Buffer.from(payload.iv, 'base64'), { authTagLength: TAG_BYTES })
  decipher.setAAD(associated)
  decipher.setAuthTag(Buffer.from(payload.tag, 'base64'))
  return Buffer.concat([
    decipher.update(Buffer.from(payload.ciphertext, 'base64')),
    decipher.final(),
  ])
}

export function createVaultKeyMaterial(password) {
  const salt = randomBytes(16)
  const params = { ...DEFAULT_SCRYPT, salt: salt.toString('base64') }
  const kek = deriveKek(password, salt, params)
  const dek = randomBytes(KEY_BYTES)
  return {
    kdf: { algo: 'scrypt', ...params },
    wrappedDek: seal(kek, dek, aad(['dek', params.salt])),
    dek,
  }
}

export function unwrapDek(password, kdf, wrappedDek) {
  const salt = Buffer.from(kdf.salt, 'base64')
  const kek = deriveKek(password, salt, kdf)
  return open(kek, wrappedDek, aad(['dek', kdf.salt]))
}

export function rewrapDek(dek, password) {
  const salt = randomBytes(16)
  const params = { ...DEFAULT_SCRYPT, salt: salt.toString('base64') }
  const kek = deriveKek(password, salt, params)
  return {
    kdf: { algo: 'scrypt', ...params },
    wrappedDek: seal(kek, dek, aad(['dek', params.salt])),
  }
}

export function wrapDekWithRawKey(dek, rawKey) {
  if (!Buffer.isBuffer(rawKey) || rawKey.length !== KEY_BYTES) throw new Error('device key must be 32 bytes')
  const salt = randomBytes(16)
  return {
    kdf: { algo: 'raw-key', salt: salt.toString('base64') },
    wrappedDek: seal(rawKey, dek, aad(['dek', salt.toString('base64')])),
  }
}

export function unwrapDekWithRawKey(rawKey, kdf, wrappedDek) {
  if (!Buffer.isBuffer(rawKey) || rawKey.length !== KEY_BYTES) throw new Error('device key must be 32 bytes')
  return open(rawKey, wrappedDek, aad(['dek', kdf.salt]))
}

export function encryptJson(dek, value, recordId, revision) {
  const plaintext = Buffer.from(JSON.stringify(value), 'utf8')
  return seal(dek, plaintext, aad([recordId, revision]))
}

export function decryptJson(dek, payload, recordId, revision) {
  const plaintext = open(dek, payload, aad([recordId, revision]))
  return JSON.parse(plaintext.toString('utf8')
  )
}

export function randomId(prefix) {
  return `${prefix}_${randomBytes(12).toString('hex')}`
}

export function safeEqual(left, right) {
  const a = Buffer.from(String(left))
  const b = Buffer.from(String(right))
  return a.length === b.length && timingSafeEqual(a, b)
}