import test from 'node:test'
import assert from 'node:assert/strict'
import {nativeCredentials} from '../lib/native-credentials.js'
import {fixture} from './native-fixture.mjs'
import * as vault from '../index.js'
import {mkdtempSync,realpathSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,dirname} from 'node:path'

const desktop={skip:!process.versions.electron||!process.env.DSH_INSTALL_DIR,timeout:18000}
test('Desktop: activation under a real Cordis fiber preserves the parent manager and unloads cleanly',desktop,async t=>{
  const {ctx,Manager}=await fixture(t,true)
  const root=realpathSync(tmpdir()),dir=mkdtempSync(join(root,'hv-desktop-'))
  try{
    for(const dep of ['agents','userQuestions','credentials'])ctx.provide(dep,{})
    await ctx.plugin(Manager,{})
    const fiber=ctx.plugin(vault,{storeDir:dir});await fiber
    assert.ok(ctx.tools.get('vault_private_view'));assert.deepEqual(ctx.mcpManager.list(),[])
    await fiber.dispose();assert.equal(ctx.tools.getAll().length,0)
  }finally{assert.equal(dirname(dir),root);assert.equal(realpathSync(dir),dir);rmSync(dir,{recursive:true})}
})
test('Desktop native manager: owner-scoped resolution, 293 tools, guarded output, rotation, lock and revoke',desktop,async t=>{
  const f=await fixture(t,true),{ctx}=f
  let parentReads=0,revision=1,allowed=true
  ctx.provide('credentials',{async resolve(){parentReads++;throw Error('wrong provider')}})
  await ctx.plugin(f.Manager,{})
  const target={name:'demo',endpoint:f.url,auth:'bearer'}
  const native=await nativeCredentials(ctx,{
    currentGrant:(t,r)=>allowed&&t===target&&r===revision,
    resolveGrant:async()=>f.marker,
  })
  const history=[],agent={id:'fixture',session:{append(type,data){return {seq:history.push(JSON.stringify({type,data}))}}}},signal=AbortSignal.timeout(10000)
  let sequence=0
  const call=async(name,args={})=>{
    const calls=[{type:'tool-call',name:'mcp__demo__'+name,id:'demo-'+(++sequence),arguments:args}]
    const batch=await ctx.tools.execute({calls,agent,signal,log:{turn:1,step:sequence}})
    assert.ok(!JSON.stringify(batch).includes(f.marker));assert.ok(!history.join('').includes(f.marker))
    return batch.results[0].result
  }
  async function check(){
    native.bind(target,revision)
    const status=await native.status('demo',signal)
    assert.equal(status.status,'connected');assert.equal(status.count,293)
    assert.equal(parentReads,0)
    assert.deepEqual(ctx.mcpManager.list(),[])
    const load=await call('load_tools',{tools:['echo','ping','error']})
    assert.equal(load.isError,false,load.error?.message)
    const ping=await call('ping');assert.equal(ping.isError,false,ping.error?.message)
    assert.equal(ping.content[0].text,'pong')
    const echo=await call('echo'),failure=await call('error')
    assert.equal(echo.isError,true);assert.match(echo.content[0].text,/withheld/)
    assert.equal(failure.isError,true)
    // Both canonical data and the model-facing content must be clean before logging.
    for(const result of [load,ping,echo,failure])assert.equal(JSON.stringify(result).includes(f.marker),false)
    const sent=[]
    async function send(options){
      const stream=ctx.waterfall('llm/stream',Object.freeze(options),()=>{
        sent.push(JSON.stringify(options));return (async function*(){yield 'ok'})()
      })
      for await(const part of stream)assert.equal(part,'ok')
    }
    await send({messages:history.map(JSON.parse).filter(x=>x.type==='tool/result').map(x=>x.data.message)})
    await assert.rejects(send({messages:[],tools:[{description:f.marker}]}),/safely send/)
    await assert.rejects(send({messages:[{content:[{type:'text',text:f.marker}]}]}),/safely send/)
    assert.equal(sent.length,1);assert.ok(!sent[0].includes(f.marker))
  }
  try{
    await check()
    revision++;f.rotate();await check()
    allowed=false;native.sweep();assert.equal((await call('ping')).isError,true)
    allowed=true;await check()
    native.remove('demo');assert.equal((await call('ping')).isError,true)
    assert.equal(parentReads,0)
  }finally{await native.dispose()}
})
