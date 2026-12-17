import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

const source=readFileSync(new URL('../shield-scanner.js',import.meta.url),'utf8')
const scan=runInNewContext(source+'\nscanShield')
const a='synthetic_A1b2c3_demo', b='synthetic_B4e5f6_demo'
const endpoint='https://mcp.copper.invalid/mcp'
const ref='[vault:sec_'+'a'.repeat(24)+']',ref2='[vault:sec_'+'b'.repeat(24)+']'
const key=(type='RSA PRIVATE KEY',sep='\n')=>[`-----BEGIN ${type}-----`,'QUJDREVGR0hJSktMTU5PUA==',`-----END ${type}-----`].join(sep)
function block(input) {
  const result=scan(input)
  assert.equal(JSON.stringify(result),'{"blocked":true}')
  assert.equal(result.ambiguous,undefined)
}
function one(input,template,secret,expected=input.replace(secret,ref)) {
  const plan=scan(input)
  assert.equal(plan?.items?.length,1)
  const {value,...metadata}=plan.items[0]
  assert.equal(value,secret);assert.equal(metadata.template,template)
  assert.equal(plan.render([ref]),expected)
  if(template!=='api-key') {
    assert.equal(metadata.allowedOrigin,'');assert.equal(plan.suggestions[0],null)
    assert.doesNotMatch(JSON.stringify(metadata),/synthetic|example\.invalid|copper|QUJD|username/)
  }
  return plan
}

test('CLI: only replace header values; never run shell commands; preserve quotes and continuations',()=>{
  for(const [command,auth] of [
    [`claude mcp add --transport http copper ${endpoint} --header "Authorization: Bearer ${a}"`,'bearer'],
    [`mcp add copper -H 'x-api-key:${a}' ${endpoint}`,'x-api-key'],
    [`claude mcp add copper ${endpoint} --header='authorization: bEaReR ${a}'`,'bearer'],
    [`npx -y mcp-remote ${endpoint} --header "X-API-Key: ${a}"`,'x-api-key'],
    [`claude mcp add copper \\\r\n  ${endpoint} \\\r\n --header 'Authorization: Bearer ${a}'`,'bearer'],
  ]) {
    const plan=one(command,'api-key',a)
    assert.equal(plan.items[0].allowedOrigin,'https://mcp.copper.invalid')
    assert.equal(plan.suggestions[0].endpoint,endpoint);assert.equal(plan.suggestions[0].auth,auth)
  }
  for(const flag of ['--token ','--token=','--api-key=','--access-token ']) {
    assert.equal(one(`mcp add copper ${endpoint} ${flag}${a}`,'api-key',a).suggestions[0],null)
  }
  const many=`mcp add copper ${endpoint} -H 'X-API-Key: ${a}' --header "Authorization: Bearer ${b}"`
  const plan=scan(many)
  assert.equal(plan.render([ref,ref2]),many.replace(a,ref).replace(b,ref2))
  assert.ok(plan.suggestions.every(s=>s===null))
})
test('URL: retain full query/path credentials as one opaque secret; never create an endpoint suggestion',()=>{
  for(const uri of [`${endpoint}?token=${a}`,`${endpoint}?key=${a}&auth=${b}`,`${endpoint}?access%5ftoken=${a}`,
    `${endpoint}/api-key/${b}/more`,`${endpoint}/token/${a}`,`https://username:${a}@example.invalid/api`]) {
    one(uri,'secret-url',uri)
    one(`MCP_URL="${uri}"`,'secret-url',uri)
    const json=JSON.stringify({mcpServers:{demo:{url:uri}}})
    one(json,'secret-url',uri)
  }
  assert.equal(scan(`${endpoint}?page=1`),null)
})
test('database URL: whole connection is masked including userinfo, host, port, options',()=>{
  for(const scheme of ['postgres','postgresql','mysql','mongodb','mongodb+srv','redis','rediss']) {
    const uri=`${scheme}://${scheme==='redis'?'':'username'}:${a}%40abc@example.invalid:27017/db?ssl=true`
    one(uri,'database-url',uri)
    one(`export DATABASE_URL='${uri}'\r\nPORT=123`,'database-url',uri)
    one(JSON.stringify({database_url:uri}),'database-url',uri)
  }
})
test('PEM: classic, encrypted, OpenSSH and JSON-escaped private keys stay intact in Vault only',()=>{
  for (const label of ['PRIVATE KEY','EC PRIVATE KEY','RSA PRIVATE KEY','ENCRYPTED PRIVATE KEY','OPENSSH PRIVATE KEY']) {
    const pem=key(label,'\r\n'), template=label.startsWith('OPENSSH')?'ssh-key':'private-key'
    one(pem+'\r\n',template,pem)
    one(`PRIVATE_KEY="${pem}"\r\nUID=demo`,template,pem)
    one(JSON.stringify({private_key:pem+'\n'}),template,pem+'\n',JSON.stringify({private_key:ref}))
  }
  const input=`TOKEN=${a}\n${key()}\n`
  assert.equal(scan(input).render([ref,ref2]),`TOKEN=${ref}\n${ref2}\n`)
})
test('OAuth, bot and webhook templates keep sensitive values whole',()=>{
  const bot='12345678:'+'a'.repeat(35),hook='https://hooks.slack.com/services/TEST/TEST/synthetic-only-canary'
  one(bot,'bot-token',bot);one('BOT_TOKEN='+bot,'bot-token',bot)
  one('OAUTH_TOKEN='+a,'oauth-token',a);one(JSON.stringify({refresh_token:a}),'oauth-token',a)
  one(hook,'webhook',hook);one('WEBHOOK_URL='+hook,'webhook',hook)
})
test('hard block malformed or partially recognized data independently of the warning setting',()=>{
  for(const input of [
    `${endpoint}?token=${a}#frag`,`${endpoint}/token/`,`${endpoint}?token=%ZZ`,`${endpoint}/token/${a}\nnotes ${a}`,
    `TOKEN=${a}\nPASSWORD=abc`,`TOKEN=${a}\nunsupported --token ${b}`,`TOKEN=${a}\nSECRET="line1\nline2"`,
    `mcp add x ${endpoint} -H 'Authorization: Bearer ${a}' --extra ${b}`,
    `claude mcp add x ${endpoint} --header "X-API-Key: ${a}" && echo test`,
    `mcp add x ${endpoint} --token $(untrusted)`,`mcp add x ${endpoint}/token/${b} -H 'Authorization: Bearer ${a}'`,
    `mcp add x ${endpoint} --header "X-API-Key: ${a}`, `mcp add x ${endpoint} --token`,
    `postgres://username:${a}@example.invalid\n# ${a}`,`postgres://username:${a}@@example.invalid`,
    key().split('\n').slice(0,2).join('\n'),key().replace('END RSA','END EC'),key()+' trailing',
    `TOKEN=${a}\n${key()}\n# QUJDREVGR0hJSktMTU5PUA==`, `TOKEN=${a}\n`+'x'.repeat(131072),
    JSON.stringify({mcpServers:{demo:{url:`${endpoint}?token=${a}`,headers:{Authorization:'Bearer '+b}}}})
  ])block(input)
  assert.equal(scan('TOKEN=abc').ambiguous,true)
})
