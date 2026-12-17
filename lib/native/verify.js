import {createHash} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {lstatSync,readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'

function owned(file,max) {
  const stat=lstatSync(file)
  if (!stat.isFile() || stat.nlink!==1 || stat.uid!==process.getuid() || (stat.mode&0o022) || stat.size>max) throw Error()
  return readFileSync(file)
}
export function supportedDesktop({platform,arch,profile,electron,system,executable}) {
  // The Desktop shell exports DSH_PROFILE to tools, not necessarily to the
  // plugin host. Treat the packaged Electron executable as a second signal.
  const packaged=typeof executable==='string' && executable.endsWith('/DeepSeek Harness.app/Contents/MacOS/DeepSeek Harness')
  const desktop=profile==='desktop' || (!profile && packaged)
  return platform==='darwin' && arch==='arm64' && desktop && !!electron &&
    Number.parseInt(system,10)>=22 // Darwin 22 = macOS 13
}
// Ad-hoc identity and a local pin detect build drift; they are not publisher
// authentication and cannot protect a compromised writable JS installation.
export function localHelper(kind) {
  if (!['touch','watch'].includes(kind)) throw Error('Unknown helper')
  const binary=fileURLToPath(new URL(kind==='touch'?'./HybridVaultTouch':'./HybridVaultWatch',import.meta.url))
  const pin=fileURLToPath(new URL(`./${kind}-pin.json`,import.meta.url))
  let expected
  try { if (process.platform==='darwin') expected=JSON.parse(owned(pin,256)).sha256 } catch {}
  function verified() {
    try {
      if (!expected || createHash('sha256').update(owned(binary,4194304)).digest('hex')!==expected) return false
      return spawnSync('/usr/bin/codesign',['--verify','--strict','-R',`=identifier "ai.hplatform.hybrid-vault.${kind}"`,binary],
        {stdio:'ignore',env:{},timeout:2000,killSignal:'SIGKILL'}).status===0
    } catch {return false}
  }
  return {binary,verified}
}
