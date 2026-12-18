import assert from 'node:assert/strict'
import test from 'node:test'
import {protectResult} from '../lib/result-privacy.js'

const marker='synthetic+ONLY /42?©'
const block=text=>({type:'text',text})
const ok={isError:false,value:{content:[block('example')]},content:[block('example')]}

test('clean envelopes and decisions are not mutated or retained across calls',()=>{
  const snapshot=structuredClone(ok)
  assert.equal(protectResult(ok,new Set([marker])),true)
  assert.equal(protectResult({kind:'accept'},[marker]),true)
  assert.equal(protectResult(ok,['example']),false)
  assert.equal(protectResult(ok,[]),true)
  assert.equal(protectResult(ok,marker),true)
  assert.deepEqual(ok,snapshot)
})

test('inspect canonical values, model projections, metadata, deferred messages and errors',()=>{
  for(const envelope of [
    {...ok,value:{structuredContent:{nested:[{a:marker}]}}},
    {...ok,content:[block('Bearer '+marker)]},
    {...ok,meta:{[marker]:1}},
    {...ok,additionalContexts:[{role:'user',content:[block(marker)]}]},
    {isError:true,error:{message:'failure',info:{name:'Example',code:'TEST',reason:marker}},content:[]},
    {isError:true,error:{message:marker},content:[]},
    {kind:'accept',value:{nested:[marker]}},
    {kind:'block',feedback:[block(marker)]},
  ])assert.equal(protectResult(envelope,['other synthetic value',marker]),false)
})

test('detect common literal, JSON, URL, form, hex and base64 encodings and split content',()=>{
  const secret=marker+'\n"test"'
  const bytes=Buffer.from(secret)
  for(const echo of [secret,JSON.stringify(secret),encodeURIComponent(secret),
    encodeURIComponent(secret).replace(/%[A-F0-9]{2}/g,m=>m.toLowerCase()),
    new URLSearchParams({v:secret}).toString(),bytes.toString('hex'),bytes.toString('hex').toUpperCase(),
    bytes.toString('base64'),bytes.toString('base64url'),bytes.toString('hex').replace(/../g,'%$&')]) {
    const pieces=[echo.slice(0,6),echo.slice(6,11),echo.slice(11)]
    assert.equal(protectResult({...ok,content:pieces.map(block)},secret),false)
    assert.equal(protectResult({...ok,value:{nested:pieces}},secret),false)
  }
})

test('shared values are valid; unreadable or cyclic envelopes fail closed without invoking getters',()=>{
  const shared=block('safe')
  assert.equal(protectResult({value:shared,content:[shared]},marker),true)
  let called=false
  assert.equal(protectResult({get value(){called=true;return marker}},marker),false)
  assert.equal(called,false)
  const cycle={};cycle.value=cycle
  assert.equal(protectResult(cycle,marker),false)
})
