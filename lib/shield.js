import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { writeJsonAtomicSync } from './atomic.js'
import { resolveTemplate } from './templates.js'
import { validateDestination } from './operations.js'

const defaults = Object.freeze({enabled:true,autoSave:true,warn:true})
const flags = input => Object.keys(defaults).every(key=>typeof input?.[key]==='boolean')
const options = ({enabled,autoSave,warn}) => ({enabled,autoSave,warn})
const invalid = code => { throw Object.assign(Error(code),{code}) }
const validTitle = text => typeof text==='string' && text.trim() && text.length<=200 && !/[\p{Cc}]/u.test(text)
const validValue = text => typeof text==='string' && text.trim() && text.length<=65536
const singleField = new Set(['api-key','custom','database-url','secret-url','private-key','ssh-key','oauth-token','webhook','bot-token'])
const mask = (template,value) => template==='api-key' && value.length>=16 && /^[\x21-\x7e]+$/.test(value)
  ? '••••'+value.slice(-4) : '••••'

function prepare(item) {
  const {template,value,title,category='',allowedOrigin=''}=item??{}
  if (!singleField.has(template) || !validTitle(title) || !validValue(value) ||
      typeof category!=='string' || typeof allowedOrigin!=='string') invalid('SHIELD_INVALID')
  const {fields}=resolveTemplate(template,[{name:'field1',label:'Secret',sensitive:true,multiline:/[\r\n]/.test(value)}])
  if(fields.length!==1 || fields[0].sensitive!==true)invalid('SHIELD_INVALID')
  return {title:title.trim(),category,template,allowedOrigin,fields,values:{[fields[0].name]:value}}
}

export class Shield {
  #store
  #file
  #cache=new Map()
  #key=randomBytes(32)
  constructor(store) {
    this.#store=store
    this.#file=join(store.dir,'shield-settings.json')
  }
  settings() {
    const state=this.#store.status()
    if (state.format===2 && state.vaultId && state.canWrite) {
      try {
        const saved=JSON.parse(readFileSync(this.#file,'utf8'))
        if (saved?.vaultId===state.vaultId && flags(saved)) return options(saved)
      } catch (error) {
        if (error.code==='ENOENT') return {...defaults}
      }
    }
    // A damaged or foreign settings file must not re-enable automatic saving.
    return {...defaults,enabled:false}
  }
  #requireOpen() {
    const state=this.#store.status()
    if (state.format!==2 || !state.unlocked || !state.vaultId) invalid('SHIELD_LOCKED')
    return state.vaultId
  }
  configure(input) {
    const vaultId=this.#requireOpen()
    if (!flags(input)) invalid('SHIELD_INVALID')
    const prefs=options(input)
    try { writeJsonAtomicSync(this.#file,{vaultId,...prefs}) }
    catch { invalid('SHIELD_WRITE_FAILED') }
    return prefs
  }
  save(input) {
    const {enabled,autoSave}=this.settings()
    if (!enabled) invalid('SHIELD_DISABLED')
    const {items,confirmed,requestId}=input??{}
    if (!autoSave && confirmed!==true) invalid('SHIELD_CONFIRM_REQUIRED')
    if (typeof requestId!=='string' || !/^req_[a-f0-9]{24}$/.test(requestId) || typeof confirmed!=='boolean' ||
        !Array.isArray(items) || !items.length || items.length>8) invalid('SHIELD_INVALID')
    const sources=Array.from(items,prepare)
    const hints=sources.map((source,i)=>{
      const hint=input.suggestions?.[i]
      if(!hint || source.template!=='api-key' || !source.allowedOrigin)return null
      try {
        const {name,endpoint,auth}=hint
        if(typeof name!=='string'||!/^[a-z][a-z0-9_-]{0,31}$/.test(name)||!['bearer','x-api-key'].includes(auth) ||
           validateDestination('mcp-tools',endpoint,[endpoint])!==endpoint || new URL(endpoint).origin!==source.allowedOrigin ||
           items.some(({value})=>name.includes(value)||endpoint.includes(value)))return null
        return {name,endpoint,auth}
      }catch{return null}
    })
    // Never echo a credential through a guessed title or other public metadata.
    for (const {value} of items) {
      if (sources.some(s=>[s.title,s.category,s.allowedOrigin].some(label=>label.includes(value)))) invalid('SHIELD_INVALID')
    }
    // Retry cache contains no values, titles, masks or reusable secret hashes.
    // After eviction/restart, deterministic row receipts refuse a second append.
    const tag=createHmac('sha256',this.#key).update(JSON.stringify([sources,hints])).digest()
    const now=Date.now()
    for (const [id,row] of this.#cache) if (row.until<=now) this.#cache.delete(id)
    const prior=this.#cache.get(requestId)
    let rows
    if (prior) {
      if (!timingSafeEqual(prior.tag,tag) || prior.revision!==this.#store.selectionRevision) invalid('SHIELD_CONFLICT')
      // Reused titles are private and cannot be cached across a lock. A retry
      // must not expose them (or append new copies) until the Vault reopens.
      if(prior.rows.some(r=>r.reused) && !this.#store.status().unlocked)invalid('SHIELD_CONFLICT')
      rows=prior.rows.map((row,i)=>({...row,title:row.reused?this.#store.describe(row.id).title:sources[i].title}))
    } else {
      let committed
      try { committed=this.#store.appendShieldBatch(sources,requestId,hints) }
      catch (error) {
        if (error?.code==='SHIELD_CONFLICT') invalid('SHIELD_CONFLICT')
        if (['INVALID_METADATA','INVALID_ORIGIN'].includes(error?.code)) invalid('SHIELD_INVALID')
        invalid('SHIELD_WRITE_FAILED')
      }
      rows=committed.entries
      if (this.#cache.size>=128) this.#cache.delete(this.#cache.keys().next().value)
      this.#cache.set(requestId,{rows:rows.map(({title,...row})=>row),revision:committed.revision,tag,until:now+300000})
    }
    return {entries:rows.map((row,i)=>({...row,mask:mask(sources[i].template,items[i].value)}))}
  }
  edit(input) {
    this.#requireOpen()
    const {id,revision,title,value}=input??{}
    if (typeof id!=='string' || !/^sec_[a-f0-9]{24}$/.test(id) || !Number.isSafeInteger(revision) ||
        !validTitle(title) || (value!=='' && !validValue(value))) invalid('SHIELD_INVALID')
    const meta=this.#store.describe(id)
    if (meta.revision!==revision) invalid('STALE_ENTRY')
    if (!singleField.has(meta.template) || meta.fields.length!==1 || !meta.fields[0].sensitive) invalid('SHIELD_INVALID')
    const field=meta.fields[0].name
    const actual=value || this.#store.reveal(id).values[field]
    if (title.includes(actual)) invalid('SHIELD_INVALID')
    const saved=this.#store.save({...meta,title:title.trim(),values:{[field]:value}})
    return {id,title:saved.title,revision:saved.revision,mask:mask(meta.template,actual)}
  }
}
