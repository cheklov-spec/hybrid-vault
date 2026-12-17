import { spawn } from 'node:child_process'
import { localHelper } from './native/verify.js'

const {binary,verified}=localHelper('watch')
const unavailable = Object.freeze({get available() { return false }, dispose() {}})

export function watchLock(onLock) {
  if (process.platform!=='darwin' || process.arch!=='arm64' || !verified() || typeof onLock !== 'function') return unavailable
  try {
    const child = spawn(binary, [], {cwd:'/', shell:false, env:{}, stdio:['pipe','pipe','ignore']})
    return supervise(child,onLock)
  } catch { return unavailable }
}

// Separate process supervision from the platform checks for deterministic tests.
export function supervise(child,onLock,timeoutMs = 5000) {
  let ready = false, stopped = false
  const startup = setTimeout(lost,timeoutMs)
  startup.unref()
  function dispose() {
    if (stopped) return
    stopped = true
    ready = false
    clearTimeout(startup)
    child.stdin.destroy()
    child.stdout.destroy()
    if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL')
  }
  function lost() {
    if (stopped) return
    dispose()
    onLock()
  }
  for (const stream of [child,child.stdin,child.stdout]) {
    stream.on('error',lost)
    stream.once('close',lost)
    stream.unref?.()
  }
  child.once('exit',lost)
  child.stdout.once('end',lost)
  child.stdout.on('data',chunk=>{
    for (const byte of chunk) {
      if (stopped) return
      if (!ready && byte===0x52) {
        clearTimeout(startup)
        ready = true
      } else if (ready && byte===0x4c) onLock()
      else return lost()
    }
  })
  return Object.freeze({get available() { return ready },dispose})
}
