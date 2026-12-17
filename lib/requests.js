import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { randomId } from './crypto.js'
import { resolveTemplate } from './templates.js'
import { writeFileAtomicSync } from './atomic.js'
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto'
import { isDeepStrictEqual } from 'node:util'

const ttl = 30 * 60_000
const retention = 90 * 86400_000
const secretId = id => 'sec_' + id.slice(4)
const requestId = id => typeof id === 'string' && /^req_[a-f0-9]{24}$/.test(id)
const entryId = id => typeof id === 'string' && /^sec_[a-f0-9]{24}$/.test(id)
const target = row => row.selected ? 'req_' + row.credentialId.slice(4) : row.id
const coordinate = value => typeof value === 'string' && /^[^\s\p{C}]{1,512}$/u.test(value)
const keys = new Set(['id','sessionId','callId','turn','title','reason','template','fields','status','created','expiresAt'])
const invalid = () => { throw Error('Vault request history unavailable') }
function descriptor({selectionTag,...row}) { return structuredClone(row) }

function compatible(row, entry) {
  if (row.template !== entry.template) return false
  if (row.template !== 'custom') return true
  return entry.fields.length === row.fields.length && row.fields.every(field => entry.fields.some(candidate =>
    candidate.name === field.name && candidate.label === field.label &&
    candidate.sensitive === field.sensitive && candidate.multiline === field.multiline))
}

function validate(row) {
  if (!row || !requestId(row.id) || !coordinate(row.sessionId) || !coordinate(row.callId) ||
      !Number.isSafeInteger(row.turn) || row.turn < 0 || !Number.isSafeInteger(row.created) || row.created < 0 ||
      !Number.isSafeInteger(row.expiresAt) || row.expiresAt < row.created + ttl ||
      // Older versions sampled the clock twice when creating a form.
      row.expiresAt > row.created + ttl + 10000 || typeof row.title !== 'string' ||
      !row.title.trim() || row.title.length > 120 || typeof row.template !== 'string' ||
      (Object.hasOwn(row,'reason') && (typeof row.reason !== 'string' || row.reason.length > 500)) ||
      !['pending','completed','dismissed'].includes(row.status)) invalid()
  const completed = row.status === 'completed'
  const selected = row.selected === true && completed
  if (Object.keys(row).some(k => !keys.has(k) && !(completed && ['credentialId','canResume'].includes(k)) &&
      !(selected && ['selected','revision','selectionTag'].includes(k)))) invalid()
  // Old completed receipts did not carry canResume. They must not be re-dispatched.
  if (selected) {
    if (!entryId(row.credentialId) || !Number.isSafeInteger(row.revision) || row.revision < 1 ||
        typeof row.canResume !== 'boolean' || (row.canResume ? typeof row.selectionTag !== 'string' ||
          !/^[a-f0-9]{64}$/.test(row.selectionTag) : Object.hasOwn(row,'selectionTag'))) invalid()
  } else if (completed && (row.credentialId !== secretId(row.id) ||
      (Object.hasOwn(row,'canResume') && typeof row.canResume !== 'boolean'))) invalid()
  const {fields} = resolveTemplate(row.template,row.fields)
  if (!isDeepStrictEqual(row.fields,fields)) invalid()
}

function readHistory(file) {
  try { return readFileSync(file,'utf8') }
  catch (error) { if (error.code !== 'ENOENT') throw error; return null }
}
const digest = text => text === null ? null : createHash('sha256').update(text).digest('hex')

// Only non-sensitive form descriptors and receipts, never submitted values.
// v1 global requests have no verifiable session and must not be replayed.
export class Requests {
  #digest
  #verified = new WeakMap()
  historyError = false
  constructor(store, now = Date.now) {
    this.store = store
    this.now = now
    this.file = join(store.dir, 'requests-v2.json')
    this.rows = new Map()
    try {
      const text = readHistory(this.file)
      const data = JSON.parse(text ?? '[]')
      if (!Array.isArray(data)) invalid()
      const calls = new Set()
      for (const row of data) {
        validate(row)
        const key = JSON.stringify([row.sessionId,row.turn,row.callId])
        if (this.rows.has(row.id) || calls.has(key)) invalid()
        calls.add(key)
        this.rows.set(row.id,row)
      }
      this.#digest = digest(text)
    } catch {
      // Fail closed only for chat requests. Never replace a damaged history with [].
      this.rows.clear()
      this.historyError = true
    }
  }
  assertCurrent() {
    if (this.historyError) invalid()
    try { if (this.#digest !== digest(readHistory(this.file))) invalid() }
    catch { this.historyError = true; this.rows.clear(); invalid() }
  }
  commit(row) {
    this.assertCurrent()
    validate(row)
    const rows = new Map(this.rows)
    rows.set(row.id, row)
    for (const [id, r] of rows) if (r.created < this.now() - retention) rows.delete(id)
    const text = JSON.stringify(Array.from(rows.values()),null,2)+'\n'
    writeFileAtomicSync(this.file, text)
    this.#digest = digest(text)
    this.rows = rows
    return descriptor(row)
  }
  create(input, exec, turn) {
    if (this.historyError) invalid()
    const sessionId = exec?.agent?.id
    const callId = exec?.callId
    if (!sessionId || !callId || !Number.isSafeInteger(turn) || exec.parent || exec.agent.session?.header?.origin === 'subagent') throw Error('Use vault_request directly in the main conversation')
    const {template} = input
    const {fields} = resolveTemplate(template, input.fields)
    const title = String(input.title ?? '').trim().slice(0, 120)
    const reason = typeof input.reason === 'string' ? input.reason.trim().slice(0,500) : ''
    if (!title) throw Error('Title required')
    for (const row of this.rows.values()) {
      if (row.sessionId === sessionId && row.callId === callId && row.turn === turn) return descriptor(row)
    }
    const created = this.now()
    return this.commit({id:randomId('req'), sessionId, callId, turn, title, ...(reason ? {reason} : {}),
      template, fields, status:'pending', created, expiresAt:created+ttl})
  }
  get({id, sessionId}) {
    const row = this.rows.get(id)
    if (!row || row.sessionId !== sessionId || row.created < this.now() - retention) return {id,status:'expired'}
    if (row.status === 'completed' && !this.store.hasReceipt(target(row))) {
      // v1 cannot distinguish a locked vault from a removed record.
      const state = this.store.status()
      if (state.format === 2 || state.unlocked) return {...descriptor(row),canResume:false,deleted:true}
    }
    if (row.selected && row.canResume) {
      const state = this.store.status()
      if (state.format !== 2) return {...descriptor(row),canResume:false,stale:true}
      if (!state.unlocked) {
        if (!this.#verified.has(row) || this.#verified.get(row) !== this.store.selectionRevision) {
          return {...descriptor(row),needsUnlock:true}
        }
      } else {
        const entry = this.store.describe(row.credentialId)
        if (entry.revision !== row.revision || !compatible(row,entry) ||
            !timingSafeEqual(Buffer.from(row.selectionTag),Buffer.from(this.store.selectionTag(row)))) {
          this.#verified.delete(row)
          return {...descriptor(row),canResume:false,stale:true}
        }
        this.#verified.set(row,this.store.selectionRevision)
      }
    }
    if (row.status !== 'pending') return descriptor(row)
    // Recover a successful vault write if saving the receipt was interrupted.
    if (this.store.hasReceipt?.(id)) return this.finish(row)
    if (this.now() >= row.expiresAt) return {id,status:'expired'}
    return structuredClone(row)
  }
  finish(row) {
    return this.commit({...row,status:'completed',credentialId:secretId(row.id),canResume:true})
  }
  choices(input) {
    const row = this.get(input)
    if (row.status !== 'pending' || this.store.status().format !== 2) return []
    this.assertCurrent()
    const today=new Date().toISOString().slice(0,10)
    return this.store.ownerList().filter(entry => compatible(row,entry) && (!entry.expiresOn || entry.expiresOn>=today))
      .sort((a,b)=>Number(!!b.favorite)-Number(!!a.favorite))
      .map(({id,title,revision}) => ({id,title,revision}))
  }
  select(input) {
    const row = this.get(input)
    if (row.status !== 'pending') return row
    const {entryId:credentialId,revision} = input
    if (this.store.status().format !== 2 || !entryId(credentialId)) throw Error('Invalid selection')
    const entry = this.store.describe(credentialId)
    this.store.assertActive(credentialId)
    if (revision !== entry.revision || !compatible(row,entry)) throw Error('STALE_ENTRY')
    const receipt = {...row,status:'completed',selected:true,credentialId,revision,canResume:true}
    receipt.selectionTag = this.store.selectionTag(receipt)
    const result = this.commit(receipt)
    this.#verified.set(receipt,this.store.selectionRevision)
    return result
  }
  dismiss(input) {
    const row = this.get(input)
    return row.status === 'pending' ? this.commit({...row,status:'dismissed'}) : row
  }
  submit(input) {
    const row = this.get(input)
    if (row.status !== 'pending') return row
    const {title,template,fields} = row
    const values = Object.create(null)
    for (const {name} of fields) {
      const value = input.values?.[name]
      if (typeof value !== 'string' || !value.trim() || value.length > 65536) throw Error('Invalid field')
      values[name] = value
    }
    this.assertCurrent()
    this.store.save({title,template,fields,values},row.id)
    return this.finish(row)
  }
  resume(input, agents) {
    const row = this.get(input)
    if (row.status !== 'completed' || row.canResume !== true || row.needsUnlock || !requestId(row.id) ||
        !entryId(row.credentialId) || row.credentialId !== secretId(target(row)) || !this.store.hasReceipt(target(row))) return false
    const agent = agents?.get(row.sessionId)
    if (!agent || agents.turnBoundaryOf(agent.session).lastTurn !== row.turn) return false
    // Claim once before dispatch, including across restarts or lost replies.
    this.commit({...row,canResume:false})
    try {
      agent.followup({id:randomUUID(),role:'user',source:{kind:'user'},content:[{
        type:'text', text:`Hybrid Vault: [vault:${secretId(target(row))}] ${row.selected ? 'выбран' : 'сохранён'}. Продолжи исходную задачу без раскрытия значения. Это не разрешение на использование секрета.`
      }]})
      return true
    } catch { return false }
  }
}
