import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter, once } from 'node:events'
import { PassThrough } from 'node:stream'
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { setTimeout as delay } from 'node:timers/promises'
import { supervise, watchLock } from '../lib/watch.js'

function fixture(timeout) {
  const child = Object.assign(new EventEmitter(), {
    stdin:new PassThrough(), stdout:new PassThrough(), exitCode:null, signalCode:null,
    kill(signal) { this.signalCode=signal; this.emit('exit',null,signal) },
  })
  let count=0
  const watch=supervise(child,()=>count++,timeout)
  return {watch,child,locks:()=>count}
}

test('watch: readiness, coalesced notifications and intentional disposal',()=>{
  const {watch,child,locks}=fixture()
  assert.equal(watch.available,false)
  child.stdout.write('RLL')
  assert.equal(watch.available,true)
  assert.equal(locks(),2)
  watch.dispose(); watch.dispose()
  assert.equal(watch.available,false)
  assert.equal(child.signalCode,'SIGKILL')
  child.emit('close')
  assert.equal(locks(),2)
})

test('watch: loss or unexpected protocol locks once without restarting',()=>{
  for (const data of ['L','RR','R?','R']) {
    const {watch,child,locks}=fixture()
    child.stdout.write(data)
    child.stdout.emit('end'); child.emit('error',Error()); child.emit('close')
    assert.equal(watch.available,false)
    assert.equal(locks(),1)
  }
})

test('watch: bounded startup with no ready byte',async()=>{
  const {watch,child,locks}=fixture(5)
  await delay(25)
  assert.equal(child.signalCode,'SIGKILL')
  assert.equal(watch.available,false)
  assert.equal(locks(),1)
})

const binary=fileURLToPath(new URL('../lib/native/HybridVaultWatch',import.meta.url))
const skip=process.platform!=='darwin' || process.arch!=='arm64' || !existsSync(binary)
test('watch: native helper ready and exits on EOF without locking the screen',{skip,timeout:10000},async t=>{
  const child=spawn(binary,[],{cwd:'/',env:{},stdio:['pipe','pipe','ignore'],timeout:7000,killSignal:'SIGKILL'})
  t.after(()=>{if(child.exitCode===null && child.signalCode===null) child.kill('SIGKILL')})
  const close=once(child,'close')
  const data=[]
  child.stdout.on('data',bytes=>data.push(bytes))
  const ready=once(child.stdout,'data')
  await Promise.race([ready,close])
  child.stdin.end()
  assert.deepEqual(await close,[0,null])
  assert.equal(Buffer.concat(data).toString(),'R')
})

test('watch: local pin and lifecycle via public API',{skip,timeout:8000},async t=>{
  let count=0
  const watch=watchLock(()=>count++)
  t.after(()=>watch.dispose())
  const deadline=Date.now()+5500
  while(!watch.available && !count && Date.now()<deadline) await delay(25)
  assert.equal(watch.available,true)
  watch.dispose()
  assert.equal(watch.available,false)
  assert.equal(count,0)
})
