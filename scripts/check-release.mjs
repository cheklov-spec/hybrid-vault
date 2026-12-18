import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import {localHelper} from '../lib/native/verify.js'

const manifest=JSON.parse(readFileSync('package.json','utf8'))
assert.equal(manifest.name,'hybrid-vault')
assert.equal(manifest.publishConfig.tag,'latest')
assert.match(manifest.version,/^\d+\.\d+\.\d+$/)
for (const hook of ['preinstall','install','postinstall','prepare']) assert.ok(!manifest.scripts[hook])
const [pack]=JSON.parse(execFileSync('npm',['pack','--dry-run','--json','--ignore-scripts'],{encoding:'utf8'}))
const files=new Map(pack.files.map(f=>[f.path,f]))
assert.equal(manifest.license,'Apache-2.0')
assert.ok(files.has('LICENSE'))
for (const path of ['index.js','client.js',manifest.dsh.bundle.patch.slice(2),'README.md','README.ru.md','SECURITY.md','CONTRIBUTING.md','icon.svg','locale/en.json','locale/ru.json','lib/mcp.js','lib/native-credentials.js','lib/result-privacy.js','lib/shield.js','lib/credentials.js']) assert.ok(files.has(path),path)
assert.ok(!files.has('lib/mcp-http.js'))
for(const language of ['en','ru','zh','zh-CN']){
  assert.ok(files.has(`locale/${language}.json`))
  const {meta}=JSON.parse(readFileSync(`locale/${language}.json`,'utf8'))
  assert.ok(meta.title && meta.description && (!meta.detail||files.has(meta.detail)))
  const filename=language==='en'?'README.md':language==='ru'?'README.ru.md':'README.zh-CN.md'
  assert.ok(files.has(filename))
  const page=readFileSync(filename,'utf8')
  assert.match(page,/Vault Shield/);assert.match(page,/dsh plugin --profile web add hybrid-vault/)
  assert.doesNotMatch(page,/Universal MCP|Универсальн|0\.[69]\.0-beta|hybrid-vault@beta/i)
}
const shots=JSON.parse(readFileSync('screenshots.json','utf8'))
assert.ok(Array.isArray(shots)&&shots.length>=1&&shots.length<=8)
for(const shot of shots){
  assert.match(shot,/^assets\/screenshots\/[a-z0-9-]+\.png$/)
  const image=readFileSync(shot)
  assert.equal(image.subarray(0,8).toString('hex'),'89504e470d0a1a0a')
  assert.ok(image.readUInt32BE(16)>=640 && image.readUInt32BE(20)>=240)
}
for(const [path] of files){
  assert.doesNotMatch(path,/(?:^|\/)(?:\.|node_modules|vault\.json|requests-v2\.json|device-key|audit\.jsonl)|\.(?:bak|hvbackup|tgz|app|p12|pem|key)(?:$|\/)/i)
  const bytes=readFileSync(path)
  assert.doesNotMatch(bytes.toString('latin1'),/\/Users\/|\/private\/tmp\/|BEGIN [\w ]*PRIVATE KEY|npm_[a-zA-Z0-9]{30,}/,path)
}
for (const kind of ['touch','watch']) {
  const {verified,binary}=localHelper(kind)
  assert.ok(verified(),`Rebuild and verify ${kind} on Apple Silicon before publishing`)
  const path='lib/native/'+binary.split('/').at(-1)
  assert.ok(files.get(path)?.mode & 0o100,'Missing executable '+path)
  assert.ok(files.has(`lib/native/${kind}-pin.json`))
  assert.equal(execFileSync('/usr/bin/lipo',['-archs',binary],{encoding:'utf8'}).trim(),'arm64')
}
console.log(`Checked ${pack.id}: ${files.size} files, ${pack.size} bytes; both arm64 helpers verified.`)
