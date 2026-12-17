import { spawn, spawnSync } from 'node:child_process'
import { localHelper,supportedDesktop } from './native/verify.js'
import {release} from 'node:os'

const {binary,verified}=localHelper('touch')
const supported=supportedDesktop({platform:process.platform,arch:process.arch,profile:process.env.DSH_PROFILE,
  electron:process.versions.electron,system:release(),executable:process.execPath})
const failure = () => Error('Touch ID unavailable')
const options = {cwd:'/',shell:false,env:{},stdio:['pipe','pipe','ignore'],killSignal:'SIGKILL'}
let probe
export const touch = Object.freeze({
  get available() {
    if (!supported) return false
    if (!probe || Date.now() >= probe.until) {
      const ok = verified() && spawnSync(binary,[],{...options,input:Buffer.from([0]),timeout:3000,maxBuffer:64}).status === 0
      probe = {ok,until:Date.now()+(ok ? 30000 : 5000)}
    }
    return probe.ok
  },
  async derive(id,blob) {
    const enroll = blob === undefined
    if (!supported || typeof id !== 'string' || !/^[0-9a-f]{64}$/.test(id) || !verified() ||
        (!enroll && (!Buffer.isBuffer(blob) || !blob.length || blob.length>4096))) throw failure()
    const input = Buffer.concat([Buffer.from([enroll?1:2]),Buffer.from(id,'ascii'),blob ?? Buffer.alloc(0)])
    const output = Buffer.alloc(enroll ? 4128 : 32)
    let size = 0
    try {
      await new Promise((resolve,reject)=>{
        const child = spawn(binary,[],{...options,timeout:90000})
        let failed = false
        const abort = () => { failed=true; child.kill('SIGKILL') }
        child.once('error',()=>{failed=true})
        child.stdin.once('error',abort)
        child.stdout.once('error',abort)
        child.stdout.on('data',chunk=>{
          try {
            if (size+chunk.length>output.length) return abort()
            size += chunk.copy(output,size)
          } finally { chunk.fill(0) }
        })
        child.once('close',code=>{
          if (failed || code!==0 || (enroll ? size<=32 : size!==32)) reject(failure())
          else resolve()
        })
        child.stdin.end(input)
      })
      return {raw:Buffer.from(output.subarray(0,32)),blob:enroll?Buffer.from(output.subarray(32,size)):undefined}
    } finally { input.fill(0); output.fill(0) }
  },
})
