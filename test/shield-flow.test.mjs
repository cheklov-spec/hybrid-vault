import test from 'node:test'
import assert from 'node:assert/strict'
import {Context} from '@deepseek-ai/cordis'
import {readFileSync,mkdtempSync,realpathSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,dirname} from 'node:path'
import {runInNewContext} from 'node:vm'
import {webcrypto} from 'node:crypto'
import {SecureStore} from '../lib/v2.js'
import {Shield} from '../lib/shield.js'
import {HybridVaultRemoteService} from '../lib/remote.mjs'

const source=readFileSync(new URL('../client.js',import.meta.url),'utf8')
const slice=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)))
const {makeApi,scanShield,shieldRequestId,shieldPaste,saveAndReplace,shieldPanelVisible}=runInNewContext([
  slice('function makeApi(ctx)','function formatTime'),slice('function scanShield(','const shieldUiText'),
  slice('function shieldRequestId','function ShieldDock'),
  '({makeApi,scanShield,shieldRequestId,shieldPaste,saveAndReplace,shieldPanelVisible})',
].join('\n'),{crypto:webcrypto})
const token='demo_example_token_123456'
const input=JSON.stringify({mcpServers:{notion:{url:'https://example.invalid/mcp',headers:{Authorization:'Bearer '+token}}}})
const settings={enabled:true,warn:true,autoSave:true}
function capture(text,options=settings,extra={}) {
  const steps=[]
  const event={type:'paste',isTrusted:true,cancelable:true,clipboardData:{getData:()=>text},
    preventDefault(){this.defaultPrevented=true;steps.push('cancel')},stopImmediatePropagation(){steps.push('stop')},...extra}
  return {found:shieldPaste(event,options,scanShield),steps}
}
test('closing hides the entire Shield panel without disabling the next paste',()=>{
  assert.equal(shieldPanelVisible(false,'',0,[{}]),true)
  assert.equal(shieldPanelVisible(false,'',0,[]),false)
  assert.equal(capture(input).found.items.length,1)
  assert.equal(shieldPanelVisible(false,'',1,[]),true)
  assert.equal(shieldPanelVisible(true,'',0,[]),true)
})
test('compact Shield actions are labeled icon buttons, independent of the status strip',()=>{
  const action=runInNewContext(slice('function shieldAction(', 'function ShieldReceipt(')+'\nshieldAction',{
    h:(tag,props,...children)=>({tag,props,children}),
  })
  for(const [kind,label] of [['edit','Редактировать'],['delete','Удалить'],['close','Закрыть']]){
    let clicks=0
    const b=action(kind,label,()=>clicks++)
    assert.equal(b.tag,'button');assert.equal(b.props.type,'button')
    assert.equal(b.props['aria-label'],label);assert.equal(b.props.title,label)
    assert.equal(b.children.length,1);assert.equal(b.children[0].tag,'svg')
    assert.ok(b.children[0].children[0].props.d);b.props.onClick();assert.equal(clicks,1)
  }
  assert.equal(shieldPanelVisible(false,'failed',0,[]),true)
})
test('capture skips disabled, synthetic, typing and ordinary text, protects both insertion routes',()=>{
  for(const x of [capture(input,{enabled:false}),capture('hello'),capture(input,settings,{isTrusted:false}),
    capture(input,settings,{type:'beforeinput',inputType:'insertText'})]) assert.deepEqual(x,{steps:[],found:null})
  assert.equal(capture(input,settings,{cancelable:false}).found.unsafe,true)
  assert.equal(capture('TOKEN=abc').found.ambiguous,true)
  assert.equal(capture('TOKEN=abc',{...settings,warn:false}).found,null)
  const b=capture(input,settings,{type:'beforeinput',inputType:'insertFromPaste',clipboardData:null,data:input})
  assert.deepEqual(b.steps,['cancel','stop']);assert.equal(b.found.items[0].value,token)
})
test('client → owner RPC → locked vault → reference only → edit → delete',async t=>{
  const root=realpathSync(tmpdir()),dir=mkdtempSync(join(root,'hv-shield-flow-'))
  const store=new SecureStore({dir}),shield=new Shield(store),ctx=new Context()
  const fiber=ctx.plugin(HybridVaultRemoteService,{store,shield})
  t.after(()=>{fiber.dispose();store.lock();assert.equal(realpathSync(dir),dir);assert.equal(dirname(dir),root);rmSync(dir,{recursive:true})})
  await fiber
  const client=kind=>ctx.extend({invocation:{peer:{principal:{kind}}}}).get('hybridVault')
  for(const method of ['saveShield','configureShield','editShield','shieldPolicy']) assert.throws(()=>client('guest')[method]({}),/Owner/)
  const host=client('owner')
  const api=makeApi({connection:{rpc:{call:async(_,path,{args})=>{
    const method=path.split('/')[1]; const result=await host[method](...Object.values(structuredClone(args)))
    assert.ok(!JSON.stringify(result).includes(token));return {ok:true,value:result}
  }}}})
  const password='temporary-only'
  await api.init(password);await api.refreshShield();assert.equal(api.shieldSnapshot().enabled,true)
  await api.lock()
  const {found,steps}=capture(input,api.shieldSnapshot());assert.deepEqual(steps,['cancel','stop'])
  const span={draftRev:7};let draft=''
  const job={found,requestId:shieldRequestId(),confirmed:false,span,actions:{insertText(text,guard){
    assert.equal(guard,span);draft=text;return true
  }}}
  const {entries,inserted}=await saveAndReplace(api,job,()=>true)
  assert.equal(inserted,true);assert.equal(entries.length,1);const [row]=entries
  assert.equal(draft,input.replace(token,`[vault:${row.id}]`));assert.equal(row.mask,'••••3456')
  assert.equal(store.status().unlocked,false)
  for(const path of [store.vaultPath,store.auditPath]) assert.ok(!readFileSync(path,'utf8').includes(token))
  await assert.rejects(api.editShield({...row,value:'',title:'Renamed'}))
  await api.unlock(password);assert.equal(store.get(row.id).values.apiKey,token)
  const next=await api.editShield({...row,value:'',title:'Renamed'});assert.equal(next.title,'Renamed')
  await api.remove(next.id,next.revision);assert.equal(store.list().length,0)
})
test('late response, invalid references, write failure: no raw fallback or overwrite',async()=>{
  const job={found:capture(input).found,requestId:shieldRequestId(),confirmed:true,actions:{insertText:()=>{throw Error('must not insert')}}}
  const api={saveShield:async()=>({entries:[{id:'sec_'+'a'.repeat(24)}]})}
  assert.equal((await saveAndReplace(api,job,()=>false)).inserted,false)
  await assert.rejects(saveAndReplace({saveShield:async()=>{throw Error('IO')}},job,()=>true))
  await assert.rejects(saveAndReplace({saveShield:async()=>({entries:[{id:'unknown'}]})},job,()=>true))
})
