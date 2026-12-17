import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, realpathSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { Requests } from '../lib/requests.js'
import { resolveTemplate, templateNames } from '../lib/templates.js'
import { buildTools } from '../lib/tools.js'
import { SecureStore } from '../lib/v2.js'

const extra = {
  'database-url': ['databaseUrl', 'Database connection URL', false],
  'secret-url': ['secretUrl', 'Secret URL', false],
  'private-key': ['privateKey', 'Private key (PEM)', true],
  'ssh-key': ['sshKey', 'SSH private key', true],
  'oauth-token': ['oauthToken', 'OAuth token', false],
  webhook: ['webhookUrl', 'Webhook URL', false],
  'bot-token': ['botToken', 'Bot token', false],
}

test('vault_request supports all templates and built-ins cannot be downgraded by supplied fields', () => {
  const tool = buildTools({}).find(item => item.name === 'vault_request')
  assert.deepEqual(tool.parameters.properties.template.enum, [...templateNames(), 'custom'])
  for (const [template, [name, label, multiline]] of Object.entries(extra)) {
    const form = resolveTemplate(template, [{name, label, sensitive:false}])
    assert.deepEqual(form.fields, [{name, label, multiline, sensitive:true, placeholder:''}])
    form.fields[0].sensitive = false
    assert.equal(resolveTemplate(template).fields[0].sensitive, true)
  }
  for (const [template, fields] of Object.entries({
    'key-value':['key','value'], 'api-key':['apiKey'], 'api-url-key':['apiUrl','apiKey'],
    'username-password':['username','password'], custom:['field1'],
  })) {
    assert.deepEqual(resolveTemplate(template,[{name:'field1',label:'Field'}]).fields.map(f=>f.name),fields)
  }
})

test('new cards save while locked, preserve multiline input and restore alongside old cards without exposing values', async t => {
  const root = realpathSync(tmpdir()), dir = mkdtempSync(join(root, 'hv-extra-templates-'))
  const store = new SecureStore({dir})
  t.after(() => {
    store.lock()
    assert.equal(realpathSync(dir),dir); assert.equal(dirname(dir),root)
    rmSync(dir,{recursive:true})
  })
  store.initialize('synthetic-password'); store.lock()
  const requests = new Requests(store)
  const tools = Object.fromEntries(buildTools(store,{requests,turnOf:()=>1}).map(tool=>[tool.name,tool]))
  const create = async template => JSON.parse(await tools.vault_request.execute({template,title:'Example'},
    {agent:{id:'test-'+template},callId:'1'}))
  const previous = await create('api-url-key')
  const saved = []
  for (const [template,[name,,multiline]] of Object.entries(extra)) {
    const card = await create(template)
    const input = {id:card.requestId,sessionId:card.sessionId}
    const value = multiline ? 'synthetic-line\nprivate-canary\r\n' : 'https://example.invalid/private-canary'
    const receipt = requests.submit({...input,values:{[name]:value}})
    assert.equal(receipt.status,'completed')
    assert.doesNotMatch(JSON.stringify({card,receipt}),/private-canary/)
    saved.push({template,name,value,input,id:receipt.credentialId})
  }
  for (const file of [requests.file,store.vaultPath,store.auditPath]) assert.doesNotMatch(readFileSync(file,'utf8'),/private-canary/)
  const restored = new Requests(store)
  assert.equal(restored.historyError,false)
  assert.equal(restored.get({id:previous.requestId,sessionId:previous.sessionId}).status,'pending')
  store.unlock('synthetic-password')
  for (const {template,name,value,input,id} of saved) {
    assert.equal(restored.get(input).template,template)
    assert.equal(store.reveal(id).values[name],value)
    assert.doesNotMatch(await tools.vault_describe.execute({id}),/private-canary/)
  }
  assert.doesNotMatch(await tools.vault_list.execute({}),/private-canary/)
})
