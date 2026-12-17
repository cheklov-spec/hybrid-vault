import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

const source=readFileSync(new URL('../shield-scanner.js',import.meta.url),'utf8')
const scan=runInNewContext(source+'\nscanShield')
const a='synthetic_A1b2c3_demo', b='synthetic_B4e5f6_demo'
const refs=Array.from({length:8},(_,i)=>`[vault:sec_${String(i+1).padStart(24,'0')}]`)
const mcp=(headers,more={},name='notion')=>JSON.stringify({mcpServers:{[name]:{url:'https://mcp.example.invalid:8443/mcp',headers,...more}}},null,2)
function blocked(input) {
  const result=scan(input)
  assert.equal(result?.blocked===true || result?.ambiguous===true,true)
  assert.match(JSON.stringify(result),/^\{"(?:ambiguous|blocked)":true\}$/)
}
test('original synthetic MCP scenario and structured ordinary key/value data',()=>{
  const raw='{"mcpServers":{"demo":{"url":"https://example.invalid/mcp","headers":{"Authorization":"Bearer demo_example_token_123456"}}}}'
  const plan=scan(raw)
  assert.equal(plan.items[0].allowedOrigin,'https://example.invalid')
  assert.equal(plan.render([refs[0]]),raw.replace('demo_example_token_123456',refs[0]))
  assert.equal(scan('{"key":"example","value":"text"}'),null)
  assert.equal(scan('TOKEN=${VAR}\nexport SECRET="${NOT_SET}"'),null)
})
test('service names use endpoint first; generic labels, ports and paths stay out of titles',()=>{
  const headers={Authorization:'Bearer '+a}
  for(const [url,name,expected] of [
    ['https://hilight.example.invalid/mcp','hilight','Hilight MCP'],
    ['https://hilight.example.invalid/mcp','notion','Hilight MCP'],
    ['https://mcp.copper.example.org:8443/private','demo','Copper MCP'],
    ['https://api.githubcopilot.com/mcp','demo','GitHub MCP'],
    ['https://mcp.example.invalid/mcp','mcp-hilight','Hilight MCP'],
  ]) {
    const r=scan(mcp(headers,{url},name),'Подключи MCP Slack')
    assert.equal(r.items[0].title,expected);assert.equal(r.items[0].allowedOrigin,new URL(url).origin)
    assert.ok(!r.render([refs[0]]).includes(a))
  }
})
test('draft hints are local, unambiguous and never authorize a destination',()=>{
  const value='Bearer '+a
  const entry=scan(value,'Подключи MCP для Hilight:').items[0]
  assert.equal(entry.title,'Hilight MCP');assert.equal(entry.allowedOrigin,'')
  assert.equal(scan(value,'Hilight или GitHub').items[0].title,'API Token')
  assert.equal(scan(value,'Имя: confidential-text').items[0].title,'API Token')
  const pair=scan(mcp({Authorization:value,'X-API-Key':b},{url:'https://mcp.copper.example.org/mcp'}))
  assert.equal(pair.items[1].title,'Copper MCP · 2')
})
test('bounded long inputs without separators',()=>{
  for (const unit of ['a','auth','eyJ','https://']) assert.equal(scan(unit.repeat(Math.floor(131072/unit.length))),null)
})
test('MCP headers and env use distinct refs, retain JSON formatting, never copy values into metadata',()=>{
  const msg='Connect this MCP:\n```json\n'+mcp({Authorization:`Bearer ${a}`,'x-api-key':b},{env:{DB_PASSWORD:'synthetic pass'}})+'\n```'
  const {items,render}=scan(msg)
  assert.equal(items.length,3); assert.equal(items[0].title,'Notion MCP')
  assert.equal(items[0].allowedOrigin,'https://mcp.example.invalid:8443')
  assert.equal(items[1].category,'MCP');assert.equal(items[2].template,'custom');assert.equal(items[2].allowedOrigin,'')
  assert.equal(render(refs.slice(0,3)),msg.replace(a,refs[0]).replace(b,refs[1]).replace('synthetic pass',refs[2]))
  for (const {value,...metadata} of items) assert.ok(!JSON.stringify(metadata).includes(value))
})
test('simple .env retains CRLF, assignment formatting and quotes, handles repeated secrets',()=>{
  const input=`export OPENAI_API_KEY = "${a}"\r\n# non-secret note\r\nGITHUB_TOKEN='${b}'\r\nTOKEN=${a}\r\nPORT=8080\r\n`
  const {items,render}=scan(input)
  assert.equal(items.length,2);assert.equal(items[0].title,'OpenAI API Token');assert.equal(items[1].title,'GitHub API Token')
  assert.equal(render(refs.slice(0,2)),input.replaceAll(a,refs[0]).replace(b,refs[1]))
})
test('Bearer, known standalone formats and password variables are protected',()=>{
  for (const prefix of ['Bearer ','Authorization: bEaReR  ','X-API-Key: ','TOKEN=', 'MY_DATABASE_PASSWORD=']) {
    const r=scan(prefix+a);assert.equal(r.items[0].value,a);assert.equal(r.render([refs[0]]),prefix+refs[0])
  }
  for (const prefix of ['sk-proj-','sk-ant-','ghp_','glpat-','github_pat_','npm_']) {
    const r=scan(prefix+'a'.repeat(30));assert.equal(r.render([refs[0]]),refs[0])
  }
})
test('escaped JSON credentials and keys are decoded safely; unknown labels are never copied',()=>{
  const input=mcp({Authorization:'Bearer '+a},{},'untrusted-project').replace('Authorization','Authorizati\\u006fn').replace('synthetic','sy\\u006ethetic')
  const {items,render}=scan(input);assert.equal(items[0].value,a);assert.ok(!items[0].title.includes('untrusted'))
  assert.equal(JSON.parse(render([refs[0]])).mcpServers['untrusted-project'].headers.Authorization,'Bearer '+refs[0])
})
test('unknowns and duplicates fail closed, including escaped copies and partial recognition',()=>{
  for (const input of [mcp({Authorization:'Basic '+a}),mcp({Authorization:'Bearer '+a},{url:'https://example.invalid/?access_token='+b}),
    mcp({Authorization:'Bearer '+a},{url:'https://u:'+b+'@example.invalid'}),mcp({Authorization:'Bearer '+a},{url:'https://example.invalid/'+a}),
    mcp({Authorization:'Bearer '+a},{note:a}),mcp({Authorization:'Bearer '+a},{note:a}).replace('"note": "s','"note": "\\u0073'),
    mcp({Authorization:'Bearer '+a},{},a),`{"token":"${a}","to\\u006ben":"${b}"}`,`{"token":"${a}","TOKEN":"${b}"}`,
    `{"token":"${a}",`, `TOKEN=${a}\nPASSWORD=abc`, `TOKEN=${a}\n# ${a}`, `TOKEN=${a}\nAPI_KEY="${b}`, `token=${a} # note`,
    `postgres://user:${b}@example.invalid trailing`, `-----BEGIN PRIVATE KEY-----\n${a}`, `Bearer ${a} and ${b}`, 'PASSWORD=abc', 'a'.repeat(131073)]) blocked(input)
})
test('ordinary text, public IDs, placeholders, and already-protected credentials pass unchanged',()=>{
  for(const input of ['','Discussion about passwords','https://example.invalid/mcp','port=123', '8b3c5973-1234-4492-bfc1-24048d54ad21',
    'API_KEY=YOUR_API_KEY','TOKEN=${TOKEN}',`Bearer ${refs[0]}`,mcp({Authorization:'Bearer '+refs[0]}),refs[0],'{"version":1}']) assert.equal(scan(input),null)
})
test('bounded cardinality and strict refs; caller mutations cannot change the render plan',()=>{
  const lines=Array.from({length:9},(_,i)=>`SERVICE${i}_TOKEN=${a}_${i}`)
  blocked(lines.join('\n'));const r=scan(lines.slice(0,8).join('\n'))
  assert.equal(r.items.length,8);r.items.length=0;assert.ok(!r.render(refs).includes(a))
  for(const invalid of [[],[a,...refs.slice(1)],null,Array(8),[...refs,refs[0]]]) assert.throws(()=>r.render(invalid),/Invalid Vault references/)
})

test('MCP suggestions preserve endpoint, normalize alias and use token-free indexed metadata only',()=>{
  const raw=JSON.stringify({mcpServers:{
    'Demo Support':{type:'http',url:'https://MCP.EXAMPLE.invalid:8443/v1/Tools',headers:{authorization:'bEaReR '+a}},
    'Некорректное имя':{serverUrl:'https://api.copper.invalid:443/mcp',headers:{'X-API-Key':b}},
  }})
  const plan=scan(raw)
  assert.deepEqual(JSON.parse(JSON.stringify(plan.suggestions)),[
    {name:'demo-support',endpoint:'https://mcp.example.invalid:8443/v1/Tools',auth:'bearer'},
    {name:'copper',endpoint:'https://api.copper.invalid/mcp',auth:'x-api-key'},
  ])
  assert.ok(!JSON.stringify(plan.suggestions).includes('synthetic'))
  assert.equal(plan.render(refs.slice(0,2)),raw.replace(a,refs[0]).replace(b,refs[1]))
  assert.equal(scan(JSON.stringify({url:'https://mcp.copper.invalid',headers:{'x-api-key':a}})).suggestions[0].endpoint,'https://mcp.copper.invalid/')
})
test('MCP suggestions never infer a destination from env, hints, unsupported headers or ambiguous configurations',()=>{
  const headers={Authorization:'Bearer '+a}
  for (const raw of [
    mcp(headers,{env:{API_KEY:b}}),mcp({...headers,'X-API-Key':b}),mcp({...headers,'X-API-Key':a}),
    mcp({Authorization:'Bearer '+a,'X-API-Key':refs[0]}),mcp({Authorization:'Bearer '+a,'X-Project':'team'}),
    mcp({},{env:{API_KEY:a}}),mcp({},{Authorization:'Bearer '+a}),mcp({},{headers:undefined,apiKey:a}),
    mcp(headers,{type:'stdio'}),mcp(headers,{url:undefined}),mcp(headers,{serverUrl:'https://other.invalid/mcp'}),
    'TOKEN='+a, 'Authorization: Bearer '+a, JSON.stringify({nested:{url:'https://example.invalid/mcp',headers}}),
    JSON.stringify({mcpServers:{one:{url:'https://demo.invalid/1',headers},two:{url:'https://demo.invalid/2',headers}}}),
    JSON.stringify({mcpServers:{one:{url:'https://demo.invalid/mcp',headers},two:{url:'https://demo.invalid/mcp',headers:{'x-api-key':b}}}}),
  ]) {
    const plan=scan(raw,'Подключи MCP Hilight')
    assert.ok(plan?.items?.length)
    assert.equal(plan.suggestions.length,plan.items.length)
    assert.ok(plan.suggestions.every(s=>s===null))
  }
})
test('Shield never offers partial success for a second secret in an MCP path or arguments',()=>{
  const headers={Authorization:'Bearer '+a}
  for(const url of ['https://example.invalid/mcp/a1b2c3d4e5f6','https://example.invalid/token/demo','https://demo.invalid/mcp/token/abc123def456ghi'])blocked(mcp(headers,{url}))
  for(const args of [['--token',b],['--api-key='+b],['--client-secret',b]])blocked(mcp(headers,{args}))
  blocked(mcp(headers,{serverUrl:'https://demo.invalid/token/demo'}))
})
test('MCP suggestions are not produced for URL query, credentials, leaked keys or non-HTTPS',()=>{
  for(const url of ['https://demo.invalid/mcp?token='+b,'https://user:pass@demo.invalid/mcp',
    'https://demo.invalid/mcp/'+a,'https://demo.invalid/mcp#fragment','http://demo.invalid/mcp']) {
    blocked(mcp({Authorization:'Bearer '+a},{url}))
  }
})
