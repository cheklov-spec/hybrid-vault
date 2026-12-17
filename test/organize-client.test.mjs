import test from 'node:test'
import assert from 'node:assert/strict'
import { webcrypto } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

const source=readFileSync(new URL('../client.js',import.meta.url),'utf8')
const start=source.indexOf('const comparable =')
const end=source.indexOf('function syncCapabilities',start)
assert.ok(start>=0 && end>start)
function client(crypto) {
  return runInNewContext(source.slice(start,end)+'\n({organizationFields,expiryState,matchesOrganization,generatePassword,generatedDraft})',{crypto})
}
const {organizationFields,expiryState,matchesOrganization,generatePassword,generatedDraft}=client(webcrypto)

test('organization: trim metadata, omit values, preserve explicit removals and bounds',()=>{
  const entry={favorite:true,category:'  Работа ',tags:[' Test ','Test','прод','','   '],expiresOn:'2028-02-29',values:{password:'sample'}}
  assert.deepEqual(JSON.parse(JSON.stringify(organizationFields(entry))),{
    favorite:true,category:'Работа',tags:['Test','прод'],expiresOn:'2028-02-29',
  })
  assert.deepEqual(JSON.parse(JSON.stringify(organizationFields({}))),{favorite:false,category:'',tags:[],expiresOn:''})
  assert.ok(organizationFields({category:'a'.repeat(60),tags:Array.from({length:10},(_,i)=>'z'.repeat(31)+i)}))
  for (const invalid of [{favorite:1},{category:'a'.repeat(61)},{tags:['a'.repeat(33)]},{tags:Array(11).fill('a')},
    {tags:'prod'},{tags:[null]},{tags:['test\n']},{category:'\t'},{expiresOn:'2027-02-29'},{expiresOn:'2027-3-7'}]) {
    assert.equal(organizationFields(invalid),null)
  }
})

test('expiration: inclusive UTC day, leap year and exact 30-day cutoff',()=>{
  const today='2028-02-01'
  for(const [date,status] of [['',''],['2028-01-31','expired'],[today,'soon'],['2028-03-02','soon'],['2028-03-03','']]) {
    assert.equal(expiryState(date,today),status)
  }
})

test('search and filters compose without inspecting private field values',()=>{
  const entry={title:'Server',favorite:true,category:'Работа',tags:['Прод','Cloud'],expiresOn:'2027-01-01',values:{apiKey:'private'}}
  const filter={favorite:true,category:'Работа',expiry:'soon'}
  const matches=(query,filters=filter)=>matchesOrganization(entry,'API key',query,filters,'2026-12-17')
  for(const q of ['ПРОД','работа','SERVER',' API KEY ','ｃｌｏｕｄ']) assert.ok(matches(q))
  assert.equal(matches('private'),false)
  assert.equal(matches('',{...filter,category:'Личное'}),false)
  assert.equal(matches('',{...filter,expiry:'expired'}),false)
  assert.equal(matchesOrganization({},'Other','',{favorite:true},'2026-12-17'),false)
})

test('generator: 24 characters, all classes, no insecure fallback',()=>{
  for(let i=0;i<32;i++) {
    const generated=generatePassword()
    assert.equal(generated.length,24)
    for (const re of [/[A-Z]/,/[a-z]/,/[0-9]/,/[^a-zA-Z0-9]/]) assert.match(generated,re)
  }
  assert.throws(()=>client(undefined).generatePassword())
  assert.throws(()=>client({getRandomValues:b=>b.fill(0)}).generatePassword(),/Randomness unavailable/)
  assert.throws(()=>client({getRandomValues:b=>b.fill(255)}).generatePassword(),/Randomness unavailable/)
})

test('generator: scoped to username-password, never overwrites populated fields',()=>{
  const original={template:'username-password',values:{username:'test'}}
  const populated=generatedDraft(original,'generated')
  assert.equal(populated.values.username,'test')
  assert.equal(populated.values.password,'generated')
  assert.equal(original.values.password,undefined)
  assert.equal(generatedDraft(populated,'another'),populated)
  for (const template of ['api-key','api-url-key','custom','key-value']) {
    const draft={template,values:{}}
    assert.equal(generatedDraft(draft,'new'),draft)
  }
  assert.equal(generatedDraft(null,'new'),null)
})
