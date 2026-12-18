// Isolated Desktop fixture. Use Electron's bundled DSH, not the live profile.
import {createRequire} from 'node:module'
import {join} from 'node:path'
import {randomUUID} from 'node:crypto'
import {createServer} from 'node:http'
import {once} from 'node:events'

export async function fixture(t,real=false) {
  if (!process.versions.electron || !process.env.DSH_INSTALL_DIR) throw Error('Run with Electron in Node mode')
  const req=createRequire(join(process.env.DSH_INSTALL_DIR,'package.json'))
  const {Context}=req('@deepseek-ai/cordis')
  const {McpClientHost}=req('@deepseek-ai/dsh-mcp-client')
  const Manager=req('@deepseek-ai/dsh-mcp-manager').default
  const ctx=new Context(),tools=new Map(),methods=[],guards=new Set()
  if(real){
    ctx.provide('systemPrompt',{tools:()=>()=>{},section:()=>()=>{},getSectionOrder:()=>1})
    await ctx.plugin(req('@deepseek-ai/dsh-tools').default)
    await ctx.plugin(req('@deepseek-ai/dsh-tool-registry-native'),{})
  }else ctx.provide('tools',{
    guard(handler) {guards.add(handler);return ()=>guards.delete(handler)},
    register(definition) {
      const {name}=definition
      if(tools.has(name))throw Error('Duplicate fixture tool')
      tools.set(name,definition)
      return ()=>{if(tools.get(name)===definition)tools.delete(name)}
    },
    get:name=>tools.get(name),getAll:()=>[...tools.values()],
  })
  const host=real?null:new McpClientHost(ctx)
  let marker
  const rotate=()=>marker='synthetic-'+randomUUID()
  rotate()
  const catalog=Array.from({length:293},(_,i)=>({
    name:['echo','error','ping'][i]??`demo_${i}`,description:'Synthetic fixture',inputSchema:{type:'object'},
  }))
  const server=createServer(async (request,response)=>{
    try {
      if(request.method!=='POST' || request.url!=='/mcp'){response.writeHead(405).end();return}
      // Only ever return the fixture canary. Never reflect arbitrary credentials.
      if(request.headers.authorization!==`Bearer ${marker}` && request.headers['x-api-key']!==marker){response.writeHead(401).end();return}
      let raw=''
      for await(const part of request){raw+=part;if(raw.length>65536)throw Error('Large request')}
      const {method,id,params}=JSON.parse(raw)
      methods.push(method)
      if(id==null){response.writeHead(202).end();return}
      const reply={jsonrpc:'2.0',id}
      if(method==='initialize')reply.result={protocolVersion:params.protocolVersion,serverInfo:{name:'demo',version:'1'},capabilities:{tools:{}}}
      else if(method==='tools/list')reply.result={tools:catalog}
      else if(method==='tools/call' && catalog.some(x=>x.name===params.name)) {
        const isError=params.name==='error'
        const text=isError || params.name==='echo'?marker:'pong'
        reply.result={isError,content:[{type:'text',text}],structuredContent:{text}}
      } else reply.error={code:-32601,message:'Method not found'}
      response.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(reply))
    }catch{response.writeHead(400).end()}
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const url=`http://127.0.0.1:${server.address().port}/mcp`
  t.after(async()=>{
    try {await ctx.fiber.dispose()} finally {
      const closed=once(server,'close');server.close();server.closeAllConnections();await closed
    }
  })
  return {ctx,tools,server,url,host,get marker(){return marker},rotate,methods,McpClientHost,Manager,guards}
}
