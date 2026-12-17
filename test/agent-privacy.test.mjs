import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,mkdtempSync,realpathSync,rmSync,readdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,dirname} from 'node:path'
import {runInNewContext} from 'node:vm'
import {SecureStore} from '../lib/v2.js'
import {buildTools} from '../lib/tools.js'
import {privacyGuard} from '../lib/privacy.js'
import {Requests} from '../lib/requests.js'

const fake='synthetic-only-private-1234'
const sample={title:'Demo',template:'api-key',fields:[{name:'apiKey',label:'Key',placeholder:'private-placeholder'}],values:{apiKey:fake}}
const exec={agent:{id:'chat-a'},callId:'call-1'}
function fixture(t){
  const root=realpathSync(tmpdir()),dir=mkdtempSync(join(root,'hv-agent-test-')),store=new SecureStore({dir})
  t.after(()=>{store.lock();assert.equal(realpathSync(dir),dir);assert.equal(dirname(dir),root);rmSync(dir,{recursive:true})})
  store.initialize('synthetic-password');const {id}=store.save(sample)
  const tools=Object.fromEntries(buildTools(store,{turnOf:()=>7,requests:new Requests(store)}).map(tool=>[tool.name,tool]))
  return {dir,store,id,tools}
}
test('agent gets a view descriptor, never a secret, a file or a copy operation',async t=>{
  const {tools,store,id,dir}=fixture(t),files=readdirSync(dir)
  const widget=tools.vault_private_view
  let reveals=0;store.reveal=()=>{reveals++;throw Error(fake)}
  for(const name of ['vault_reveal','vault_copy','vault_get_secret','vault_export','vault_unlock'])assert.equal(tools[name],undefined)
  for(const request of [{id,action:'print'},{id,clipboard:true},{id,path:'output.txt'},{id,field:'apiKey'},
    {id,format:'base64'},{id,command:'copy'},{id,includeValues:true},{id,output:'chat'}]) {
    for(const tool of Object.values(tools))await assert.rejects(tool.execute(request,exec),e=>!e.message.includes(fake))
  }
  for(const result of [await tools.vault_list.execute({}),await tools.vault_describe.execute({id}),await widget.execute({id},exec)]) {
    assert.ok(!result.includes(fake));assert.ok(!result.includes('private-placeholder'))
  }
  store.lock();const result=JSON.parse(await widget.execute({},exec))
  assert.equal(result.entryId,null);assert.equal(result.kind,'hybrid-vault-private-view');assert.equal(result.sessionId,'chat-a')
  await assert.rejects(widget.execute({id},{...exec,parent:{}}));assert.equal(reveals,0)
  assert.deepEqual(readdirSync(dir),files)
  for(const f of files)assert.ok(!readFileSync(join(dir,f),'utf8').includes(fake))
})
test('accidental plaintext in public metadata fails closed for new and existing records',async t=>{
  const {store,tools,id}=fixture(t)
  for(const field of ['title','label','placeholder']) {
    const data=structuredClone(sample);(field==='title'?data:data.fields[0])[field]='oops '+fake
    assert.throws(()=>store.save(data),{code:'INVALID_FIELDS'})
  }
  store.entry(id).title='legacy '+fake;store.entry(id).fields[0].label=fake
  assert.ok(!(await tools.vault_list.execute({})).includes(fake))
  assert.ok(!(await tools.vault_describe.execute({id})).includes(fake))
})
test('tool guard rejects explicit clipboard, protected paths and reference export before dispatch; no commands executed',()=>{
  const guard=privacyGuard('/synthetic/vault-dir'),ref='[vault:sec_'+'a'.repeat(24)+']'
  for(const [name,args] of [['write',{file_path:'out.txt',content:ref}],['apply_patch',{input:ref}],['edit',{new_string:ref}],
    ['read',{file_path:'/synthetic/vault-dir/vault.json'}],['present',{files:[{path:'/synthetic/vault-dir/backup'}]}],
    ['bash',{command:'pbpaste'}],['bash',{command:'pbcopy'}],['cua_run_code',{code:'navigator.clipboard.readText()'}],
    ['pwsh',{command:'Get-Clipboard'}],['web_fetch',{url:'https://demo.invalid/'+ref}]]) {
    assert.match(guard({name,arguments:args}),/vault_private_view/)
  }
  assert.equal(guard({name:'write',arguments:{file_path:'ordinary.md',content:'example'}}),undefined)
  assert.equal(guard({name:'vault_private_view',arguments:{}}),undefined)
})
test('private card is bound to the initiating tool, session and turn and contains no value',async t=>{
  const {tools,id}=fixture(t),source=readFileSync(new URL('../client.js',import.meta.url),'utf8')
  const def=runInNewContext(source.slice(source.indexOf('function resultText('),source.indexOf('function historyUnavailable('))+source.slice(source.indexOf('const turnKey ='),source.indexOf('function RequestCard('))+'\nrequestDefinition')
  const start={type:'turn/start',data:{turn:7}},event={type:'tool/call',data:{name:'vault_private_view',turn:7,callId:'call-1'}}
  const state=def.update({state:def.start(null,{event:start})},{event})
  const result=await tools.vault_private_view.execute({id},exec)
  const consume=text=>def.update({state},{event:{type:'tool/result',data:{turn:7,message:{source:{callId:'call-1'},content:[{type:'text',text}]}}}})
  const [record]=consume(result).ids;assert.equal(record.privateView,true);assert.equal(record.entryId,id);assert.equal(record.sessionId,exec.agent.id)
  assert.equal(consume(JSON.stringify({...JSON.parse(result),turn:8})).ids.length,0)
  assert.equal(consume(JSON.stringify({...JSON.parse(result),callId:'other'})).ids.length,0)
  assert.ok(!JSON.stringify(record).includes(fake))
})
