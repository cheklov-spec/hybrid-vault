import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {runInNewContext} from 'node:vm'

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8')
const source=read('client.js')
function section(start,end) {
  const first=source.indexOf(start),last=source.indexOf(end,first)
  assert.ok(first>=0 && last>first,start)
  return source.slice(first,last)
}
const ui=runInNewContext([
  section('const EN =','const CSS ='),section('function localeId','function makeApi'),
  section('function formatTime','function resultText'),section('function historyUnavailable','function errorBox'),
  section('const organizeText','function organizationFields'),section('const settingsText','function touchMode'),
  section('const recoveryLabels','function RecoveryPanel'),section('const cardLabels','const turnKey'),
  section('const shieldMessages','function shieldRequestId'),
  ';({EN,RU,ZH,makeT,uiLang,formatTime,fieldLabel,templateLabel,settingsLocale,cardText,intro,errorText,organizeText,settingsText,introText,recoveryLabels,cardLabels,shieldMessages})',
].join('\n'))

test('all core UI sections and activity actions have Chinese and Russian translations',()=>{
  function compare(en,localized) {
    assert.deepEqual(Object.keys(localized).sort(),Object.keys(en).sort())
    for (const [k,v] of Object.entries(en)) {
      if(typeof v==='object') compare(v,localized[k])
      else {assert.equal(typeof localized[k],'string',k);assert.ok(localized[k].trim(),k)}
    }
  }
  for(const labels of [{en:ui.EN,ru:ui.RU,zh:ui.ZH},ui.organizeText,ui.settingsText,ui.introText,ui.recoveryLabels,ui.cardLabels,ui.shieldMessages]) {
    compare(labels.en,labels.zh);compare(labels.en,labels.ru)
  }
  const meta=JSON.parse(read('locale/zh.json'))
  assert.deepEqual(meta,JSON.parse(read('locale/zh-CN.json')))
  assert.match(meta.meta.description,/手动输入和文件/)
  assert.match(meta.meta.description,/服务器会收到密钥/)
})

test('locale snapshot, language tag variants and fallback select the right UI without mutating stored labels',()=>{
  let current='zh'
  const t=ui.makeT({locale:{getSnapshot:()=>({active:current})}})
  for(current of ['zh','zh-CN','zh_Hans','ZH-Hans-CN']) {
    assert.equal(ui.uiLang(t),'zh');assert.equal(t('tab'),'凭据库')
    assert.equal(ui.fieldLabel(t,{name:'apiKey',label:'API-ключ'}),'API 密钥')
    assert.equal(ui.templateLabel(t,'database-url'),'数据库连接地址')
    assert.match(ui.intro(t).safety,/请勿在聊天中发送主密码/)
    assert.equal(ui.settingsLocale(t).idle,'自动锁定')
    assert.match(ui.cardText(t).reference,/引用/)
    assert.equal(ui.formatTime('2026-12-17T10:00:00Z',t),new Date('2026-12-17T10:00:00Z').toLocaleString('zh'))
    assert.equal(ui.errorText({code:'DSH_LINKED',message:'test-only-canary'},t),ui.ZH.revokeFirst)
    assert.equal(ui.errorText({message:'test-only-canary'},t),ui.ZH.error)
  }
  current='ru-RU';assert.equal(t('tab'),'Хранилище')
  current='es';assert.equal(t('tab'),'Vault')
  assert.equal(ui.fieldLabel(t,{name:'apiKey',label:'API 密钥'}),'API key')
  assert.equal(ui.fieldLabel(t,{name:'field1',label:'自定义名称'}),'自定义名称')
  assert.equal(ui.makeT({locale:{getLocale:()=> 'zh-CN'}})('tab'),'凭据库')
  assert.equal(ui.makeT({})('tab'),'Vault')
})
