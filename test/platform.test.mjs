import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {supportedDesktop} from '../lib/native/verify.js'
import {touch} from '../lib/touch.js'

const target={platform:'darwin',arch:'arm64',profile:'desktop',electron:'44.0',system:'22.0.0'}
test('Touch ID targets only macOS 13+ native arm64 Electron Desktop hosts',()=>{
  assert.equal(supportedDesktop(target),true)
  for(const delta of [{arch:'x64'},{platform:'win32'},{platform:'linux'},{profile:'web'},{profile:undefined},
    {system:'21.6.0'},{system:''},{electron:undefined}]) assert.equal(supportedDesktop({...target,...delta}),false)
  if (!process.versions.electron) assert.equal(touch.available,false)
})
test('packaged Desktop host without shell profile still detects native capability',()=>{
  const host={...target,profile:undefined,executable:'/Applications/DeepSeek Harness.app/Contents/MacOS/DeepSeek Harness'}
  assert.equal(supportedDesktop(host),true)
  for(const delta of [{profile:'web'},{arch:'x64'},{electron:undefined},{executable:'/usr/local/bin/node'}]) {
    assert.equal(supportedDesktop({...host,...delta}),false)
  }
})
test('unlock and setup actions are hidden without a usable helper, including existing enrollment',()=>{
  const source=readFileSync(new URL('../client.js',import.meta.url),'utf8')
  const {touchMode,setupStep}=runInNewContext(source.slice(source.indexOf('function touchMode('),source.indexOf('// A native modal'))+'\n({touchMode,setupStep})')
  const state={exists:true,unlocked:true,format:2,touchAvailable:true}
  assert.equal(touchMode(state),'setup');assert.equal(touchMode({...state,touchId:true}),'unlock')
  assert.equal(touchMode({...state,unlocked:false,touchId:true}),'unlock')
  for(const touchId of [false,true]) {
    const unavailable={...state,touchId,touchAvailable:false}
    assert.equal(touchMode(unavailable),'hidden'); assert.equal(setupStep(unavailable),'ready')
  }
  for(const delta of [{keychain:true},{format:1},{exists:false},{touchAvailable:undefined}]) assert.equal(touchMode({...state,...delta}),'hidden')
})
