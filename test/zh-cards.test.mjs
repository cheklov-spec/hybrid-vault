import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {runInNewContext} from 'node:vm'

const cards=['shield-ui','credential-ui','access-ui','mcp-ui','private-view'].map(name=>
  readFileSync(new URL('../'+name+'.js',import.meta.url),'utf8')).join('\n')
const render=runInNewContext(cards+`\n({shieldUiText,credentialText,accessLabels,vaultMcpLabels,privateText,shieldUiLocale})`,{
  uiLang:t=>t.locale().split('-')[0].toLowerCase(),
})

test('all card dictionaries include Chinese, English and Russian, including nested credential states',()=>{
  function verify({en,ru,zh}){
    assert.deepEqual(Object.keys(ru).sort(),Object.keys(en).sort())
    assert.deepEqual(Object.keys(zh).sort(),Object.keys(en).sort())
    for (const key of Object.keys(en)) {
      if (typeof en[key]==='object')verify({en:en[key],ru:ru[key],zh:zh[key]})
      else assert.match(zh[key],/\p{Script=Han}/u,key)
    }
  }
  for(const name of ['shieldUiText','credentialText','accessLabels','vaultMcpLabels','privateText'])verify(render[name])
  assert.doesNotMatch(cards,/t\.locale\(/)
})

test('cards honor the shared locale selector and preserve security and timing notices',()=>{
  for(const code of ['zh','zh-CN','zh-Hans','en','ru']){
    assert.equal(render.shieldUiLocale({locale:()=>code}),render.shieldUiText[code.split('-')[0]])
  }
  assert.match(render.privateText.zh.visible,/15 秒/)
  assert.match(render.vaultMcpLabels.zh.lease,/8 小时/)
  assert.match(render.credentialText.zh.reference,/修改数据/)
  assert.match(render.shieldUiText.zh.hint,/手动输入.*文件/)
})
