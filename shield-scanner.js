// Pure client fragment. Unknown or partially understood credentials must never
// yield a partially redacted message. Offsets refer to the original UTF-16 text.
function scanShield(text,requestHint='') {
  if (typeof text!=='string') return null
  const blocked={blocked:true},ambiguous={ambiguous:true}
  if (text.length>131072) return blocked
  if (!text.trim()) return null
  const ref=/^\[vault:sec_[0-9a-f]{24}\]$/
  const placeholder=/^(?:\$\{[A-Za-z_][\w.-]*\}|\$[A-Za-z_][\w]*|<(?:(?:your[-_])?(?:api[-_]?key|token|password|secret))>|YOUR_(?:API_)?(?:KEY|TOKEN|PASSWORD|SECRET)(?:_HERE)?|\*{3,}|•{3,}|REDACTED)$/i
  const known=/(?:sk-(?:ant-|proj-)?[a-zA-Z0-9_-]{16,}|gh[pousr]_[a-zA-Z0-9]{16,}|github_pat_[a-zA-Z0-9_]{16,}|glpat-[a-zA-Z0-9_-]{16,}|npm_[a-zA-Z0-9]{16,}|xox[baprs]-[a-zA-Z0-9-]{16,}|AIza[a-zA-Z0-9_-]{30,}|eyJ[a-zA-Z0-9_-]{6,512}\.[a-zA-Z0-9_-]{6,}\.[a-zA-Z0-9_-]{6,})/
  const risky=/(?:-----BEGIN [A-Z0-9 ]{0,32}PRIVATE KEY-----|\b(?:AKIA|ASIA)[A-Z0-9]{16}\b|\bBearer\s+\S|\bBasic\s+[A-Za-z0-9+/]{8,}|(?:api[_-]?key|token|password|passwd|secret|private[_-]?key|authorization|cookie|credential|signature|pwd)["']?\s*[:=]\s*\S|:\/\/[^\s"'<>/]*@|[?&](?:key|auth|code|sig|access|client_id)=|\d{7,12}:[A-Za-z0-9_-]{30,})/i
  const unsafe=s=>known.test(s) || risky.test(s)
  const fail=()=>{throw new Error('Unsupported credential syntax')}
  const items=[],ranges=[],residual=[]
  const brands={crm:'CRM',notion:'Notion',figma:'Figma',github:'GitHub',githubcopilot:'GitHub',gitlab:'GitLab',slack:'Slack',openai:'OpenAI',anthropic:'Anthropic',npm:'npm',linear:'Linear',google:'Google',hapy:'Hapy',telegram:'Telegram',hilight:'Hilight',deepseek:'DeepSeek',jira:'Jira',supabase:'Supabase',cloudflare:'Cloudflare'}
  // Titles may be visible to the agent. Only use a short hostname label,
  // a known brand or a known issuer. Never interpolate arbitrary prose.
  function service(origin,server) {
    const labels=(origin||'').slice(8).split(':')[0].split('.').slice(0,-1)
    const generic=/^(?:api\d*|mcp|http|www\d*|gateway|server|app|auth|oauth|proxy|tools|prod|dev|staging|test|demo|example|internal|local|com|co|net|org|v\d+)$/
    for (const part of labels) {
      const label=part.replace(/^(?:mcp|api)-/,'').replace(/-(?:mcp|api)$/,'')
      if (generic.test(label) || !/^[a-z]{2,20}$/.test(label) || /^[a-f]{12,}$/.test(label)) continue
      return Object.hasOwn(brands,label)?brands[label]:label[0].toUpperCase()+label.slice(1)
    }
    const alias=(server||'').toLowerCase().replace(/^mcp[-_.]/,'').replace(/[-_.]mcp$/,'')
    if(Object.hasOwn(brands,alias))return brands[alias]
    return ''
  }
  function hintedService(s) {
    const names=new Set()
    for(const match of s.slice(-512).toLowerCase().matchAll(/(?:^|[\s:«"'(])([a-z]{2,24})(?=$|[\s:.,»"')])/g)) {
      if(Object.hasOwn(brands,match[1]))names.add(brands[match[1]])
    }
    return names.size===1?[...names][0]:''
  }
  const hint=hintedService(requestHint+' '+text.slice(0,512).split(/[\[{\n]/,1)[0])
  function brand(name,value) {
    const lower=name.toLowerCase().split(/[-_.]/,1)[0]
    if (Object.hasOwn(brands,lower)) return brands[lower]
    if (/^(?:gh[pousr]_|github_pat_)/.test(value)) return 'GitHub'
    if (/^glpat-/.test(value)) return 'GitLab'
    if (/^npm_/.test(value)) return 'npm'
    if (/^sk-ant-/.test(value)) return 'Anthropic'
    if (/^sk-proj-/.test(value)) return 'OpenAI'
    if (/^xox[baprs]-/.test(value)) return 'Slack'
    if (/^AIza/.test(value)) return 'Google'
    return ''
  }
  function kindOf(name) {
    const key=name.replace(/([a-z])([A-Z])/g,'$1_$2').toLowerCase().replace(/-/g,'_')
    if (key==='authorization' || key==='proxy_authorization') return 'authorization'
    if (/(?:^|_)(?:password|passwd|pwd|passphrase)$/.test(key)) return 'password'
    if (/(?:^|_)(?:secret|secret_access_key|secret_key)$/.test(key)) return 'secret'
    if (/(?:^|_)(?:api_?key|token|access_?token|refresh_?token|auth_?token)$/.test(key)) return 'token'
    if (/(?:^|_)(?:private_?key|cookie|credentials?|auth|signature|pass)$/.test(key) || /_key$/.test(key)) return 'unsupported'
    return ''
  }
  const opaque=s=>known.test(s) || /^[a-f0-9]{12,}$/i.test(s) || /[a-z]{19,}/i.test(s) ||
    (s.length>=12 && /\d/.test(s) && /[a-z]/i.test(s))
  // Whole credentials never contribute titles, endpoints or suggestions. Also
  // check for repeated fragments outside the ranges being replaced.
  const parts=new Set()
  function whole(value,template,title,start,end) {
    if (value.length>65536 || value.includes('[vault:')) fail()
    let index=items.findIndex(i=>i.value===value)
    if(index<0) {
      if(items.length>=8) fail()
      const n=items.filter(i=>i.template===template).length
      index=items.push({template,title:n?`${title} · ${n+1}`:title,value,allowedOrigin:'',category:template==='database-url'?'Database':template==='secret-url'?'URLs':'Keys'})-1
    } else if(items[index].template!==template) fail()
    ranges.push({index,start,end,prefix:''})
  }
  const pemMarker=/-----[ \t]*(?:BEGIN|END) [A-Z0-9 ]{0,32}PRIVATE KEY/i
  function pem(value,start,end) {
    const lines=value.replace(/\r?\n$/,'').split(/\r?\n/)
    const label=/^-----BEGIN ((?:(?:RSA|EC|DSA|ENCRYPTED|OPENSSH) )?PRIVATE KEY)-----$/.exec(lines.shift())?.[1]
    if (!label || lines.pop()!==`-----END ${label}-----` || !lines.length || !lines.every(line=>/^[A-Za-z0-9+/]+={0,2}$/.test(line))) fail()
    const body=lines.join('')
    if (body.length<16 || !/^[A-Za-z0-9+/]+={0,2}$/.test(body)) fail()
    parts.add(body)
    whole(value,label.startsWith('OPENSSH ')?'ssh-key':'private-key',label.startsWith('OPENSSH ')?'SSH Private Key':'Private Key',start,end)
  }
  const uriStart=/^(?:https?|postgres(?:ql)?|mysql|mongodb(?:\+srv)?|rediss?):\/\//i
  const botToken=/^\d{7,12}:[A-Za-z0-9_-]{30,}$/
  function specialized(value,name,start,end) {
    if(ref.test(value)||placeholder.test(value))return false
    if(botToken.test(value)) {
      whole(value,'bot-token','Telegram Bot Token',start,end);return true
    }
    if(/^(?:[\w.-]+[_-])?(?:oauth[_-]?token|refresh[_-]?token)$/i.test(name)) {
      if(!/^[A-Za-z0-9._~+\/-]{12,}={0,3}$/.test(value))fail()
      whole(value,'oauth-token','OAuth Token',start,end);return true
    }
    if(/^https:\/\//i.test(value) && (/(?:^|[_-])webhook(?:[_-]?url)?$/i.test(name) || /^https:\/\/(?:hooks\.slack\.com\/services\/|(?:canary\.|ptb\.)?discord(?:app)?\.com\/api\/webhooks\/)/i.test(value))) {
      if(/[\s<>"'`\\]/.test(value))fail()
      for(const part of value.slice(8).split(/[\/?&=]/).slice(1))if(part.length>=8)parts.add(part)
      whole(value,'webhook','Webhook URL',start,end);return true
    }
    return false
  }
  const uriKey=/^(?:(?:access|refresh|auth|api|id|private)[_-]?)?(?:token|key|password|passwd|secret|auth|authorization|signature|sig|bearer|pwd|code|credential)$/i
  function sensitiveURI(value) {
    if (!uriStart.test(value))return false
    const match=/^([^:]+):\/\/([^/?#]+)([^?#]*)(?:\?([^#]*))?(?:#(.*))?$/.exec(value)
    if(!match || /[\s"'<>\\`$]|%(?![\da-f]{2})/i.test(value))fail()
    const [,scheme,host,path,query='',fragment]=match
    const db=!/^https?$/i.test(scheme)
    const secrets=[]
    if (host.includes('@')) {
      const user=/^([^@]*):([^@]+)@[^@]+$/.exec(host)
      if (!user) fail()
      secrets.push(user[2])
    }
    for (const pair of query.split(/[&;]/)) {
      const pos=pair.indexOf('=')
      const key=decodeURIComponent(pos<0?pair:pair.slice(0,pos))
      if(uriKey.test(key)||kindOf(key)||/^(?:client_secret|x-amz-signature|x-goog-signature|access|authkey|pat|jwt|apikey)$/i.test(key)) {
        if(pos<0 || pos===pair.length-1)fail()
        secrets.push(pair.slice(pos+1))
      }
    }
    const segments=decodeURIComponent(path).split('/')
    for(let i=0;i<segments.length;i++) if(uriKey.test(segments[i])) {
      if(!segments[i+1])fail()
      secrets.push(segments[++i])
    }
    if(!secrets.length) {
      if (unsafe(value) || unsafe(decodeURIComponent(value)) || segments.some(opaque)) fail()
      return false
    }
    if (fragment!==undefined || secrets.length>8 || known.test(host.split('@').at(-1))) fail()
    for(const s of secrets) {
      const decoded=decodeURIComponent(s)
      if (!decoded || placeholder.test(decoded) || /[\p{C}]/u.test(decoded))fail()
      parts.add(s);parts.add(decoded)
    }
    return db?'database-url':'secret-url'
  }
  function protectURI(value,start,end) {
    const template=sensitiveURI(value)
    if(!template)return false
    whole(value,template,template==='database-url'?'Database Connection':'Secret URL',start,end)
    return true
  }
  function httpsOrigin(url) {
    if (url===undefined) return ''
    if (typeof url!=='string' || url.length>2048 || unsafe(url)) fail()
    if (url.slice(8).split('/').slice(1).some(s=>opaque(s)||/^(?:token|secret|password|api[-_]?key|bearer)$/i.test(s))) fail()
    const m=/^https:\/\/([a-z0-9.-]+)(?::([1-9][0-9]{0,4}))?(?:\/[a-z0-9._~-]{0,24})*$/i.exec(url)
    if (!m || m[1].length>253 || Number(m[2])>65535 || /(?:^|\/)\.{1,2}(?:\/|$)/.test(url) ||
        m[1].split('.').some(s=>!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(s))) fail()
    return 'https://'+m[1].toLowerCase()+(m[2] && m[2]!=='443'?':'+m[2]:'')
  }
  // A suggestion is presentation data, not permission to connect. Only the
  // exact server object owning a single recognized HTTP header may supply it.
  function suggestServer(node,ctx,first) {
    if (!ctx.origin || ranges.length!==first+1 || ['env','command','args','mcpServers'].some(k=>Object.hasOwn(node,k)) ||
        (node.url!==undefined && node.serverUrl!==undefined) ||
        [node.type,node.transport].some(v=>v!==undefined && !['http','streamable-http','streamableHttp'].includes(v))) return
    const headers=node.headers
    if (!headers || typeof headers!=='object' || Array.isArray(headers)) return
    const entries=Object.entries(headers).filter(([key])=>!['accept','content-type'].includes(key.toLowerCase()))
    if (entries.length!==1) return
    const [key,raw]=entries[0],range=ranges[first],item=items[range.index]
    const auth=key.toLowerCase()==='authorization'?'bearer':key.toLowerCase()==='x-api-key'?'x-api-key':null
    if (!auth || item.allowedOrigin!==ctx.origin || item.template!=='api-key' || raw!==range.prefix+item.value ||
        (auth==='bearer'?!/^bearer[ \t]+$/i.test(range.prefix):!!range.prefix)) return
    const url=node.url??node.serverUrl
    const path=url.slice(8).replace(/^[^/]*/,'')||'/'
    // Never suggest opaque path tokens or token-like server aliases. Preserve
    // the path literally: lowercasing or decoding it changes the recipient.
    if (path.includes('//')) return
    const labels=ctx.origin.slice(8).split(':')[0].split('.')
    if (labels.length<2 || !/^[a-z]{2,}$/.test(labels.at(-1)) || labels.some(opaque)) return
    const alias=ctx.name.trim().toLowerCase().replace(/[ ._-]+/g,'-')
    const fallback=labels.slice(0,-1).find(s=>!['mcp','api','www','gateway','proxy'].includes(s))
    const name=[alias,fallback].find(s=>s && /^[a-z][a-z0-9-]{0,31}$/.test(s) && !opaque(s) && !s.endsWith('-'))
    if (name) range.suggestion={name,endpoint:ctx.origin+path,auth}
  }
  function add(value,kind,name,start,end,prefix='',context={}) {
    if (kind==='authorization') {
      const m=/^(Bearer[ \t]+)(\S+)$/i.exec(value)
      if (!m) fail()
      prefix+=m[1]; value=m[2];kind='token'
    }
    if (ref.test(value) || placeholder.test(value)) return
    if (!value || kind==='unsupported' || value.length>8192 || /[\p{C}]|\[vault:|\$\{|:\/\//u.test(value)) fail()
    const custom=kind==='password' || kind==='secret'
    if (custom ? value.trim().length<8 : !/^[a-zA-Z0-9._~+\/-]{12,}={0,3}$/.test(value)) fail()
    const template=custom?'custom':'api-key'
    const category=context.mcp?'MCP':custom?(kind==='password'?'Passwords':'Secrets'):'API'
    const vendor=service(context.origin,context.name)||brand(context.name||name,value)||hint
    const label=kind==='password'?'Password':kind==='secret'?'Secret':'API Token'
    const isMcp=context.mcp || (!vendor?false:/(?:^|\s)mcp(?:\s|$)/i.test(requestHint))
    const title=[vendor,isMcp?'MCP':'',isMcp && vendor && !custom?'':label].filter(Boolean).join(' ')
    const allowedOrigin=custom?'':context.origin||''
    let index=items.findIndex(i=>i.value===value)
    if (index!==-1) {
      if (items[index].allowedOrigin!==allowedOrigin || items[index].template!==template) fail()
    } else {
      if (items.length>=8) fail()
      const n=items.filter(item=>item.title===title || item.title.startsWith(title+' · ')).length
      index=items.push({title:n?`${title} · ${n+1}`:title,category:isMcp?'MCP':category,allowedOrigin,template,value})-1
    }
    ranges.push({start,end,index,prefix})
  }
  // Validate JSON once, then walk lexical tokens to retain whitespace, escape
  // semantics and key order, and reject duplicate keys that JSON.parse hides.
  function jsonPart(raw,offset) {
    const doc=JSON.parse(raw)
    const token=/\s*("(?:[^"\\]|\\.)*"|[{}\[\]:,]|[^\s,\]}:]+)/gy
    function next() {
      const match=token.exec(raw)
      if (!match) fail()
      return {raw:match[1],start:offset+token.lastIndex-match[1].length,end:offset+token.lastIndex}
    }
    function walk(node,name,ctx,depth) {
      if (depth>48) fail()
      const t=next(),kind=kindOf(name)
      if (t.raw==='{' || t.raw==='[') {
        const first=ranges.length
        if (kind && kind!=='unsupported' && !ctx.servers) fail()
        const array=t.raw==='[',seen=new Set()
        if (array && name.toLowerCase()==='args' && node.some(s=>typeof s==='string' &&
            /(?:^|\s)--?(?:[\w-]+-)?(?:token|secret|password|passwd|api[-_]?key|authorization|auth|credentials?)(?:[=\s]|$)/i.test(s))) fail()
        let context=ctx
        if (!array && name.toLowerCase()==='mcpservers') context={servers:true}
        else if (!array && (ctx.servers || Object.hasOwn(node,'headers') || Object.hasOwn(node,'env'))) {
          if (node.url!==undefined && node.serverUrl!==undefined) httpsOrigin(node.serverUrl)
          const url=node.url ?? node.serverUrl
          if (typeof url==='string' && sensitiveURI(url)) {
            if (node.headers || node.env || node.command || node.args || (node.url && node.serverUrl)) fail()
            context={mcp:true}
          } else context={mcp:true,name:ctx.servers?name:'',origin:httpsOrigin(url)}
        }
        if (raw.slice(token.lastIndex).trimStart()[0]===(array?']':'}')) {next();return}
        for(let i=0;;i++) {
          const key=array?String(i):JSON.parse(next().raw)
          if (!array && next().raw!==':') fail()
          const folded=key.toLowerCase()
          if (seen.has(folded) || ['__proto__','prototype','constructor'].includes(key) || unsafe(key)) fail()
          seen.add(folded);residual.push(key)
          walk(node[key],key,context,depth+1)
          if (next().raw!==',') break
        }
        if (!array && (ctx.servers && depth===2 || depth===0) && context.mcp) suggestServer(node,context,first)
        return
      }
      if (kind && typeof node!=='string') fail()
      if (typeof node!=='string') return
      if (pemMarker.test(node)) pem(node,t.start+1,t.end-1)
      else if (specialized(node,name,t.start+1,t.end-1) || protectURI(node,t.start+1,t.end-1)) return
      else if (kind) add(node,kind,name,t.start+1,t.end-1,'',ctx)
      else if (unsafe(node) || (name.toLowerCase()==='key' && node.length>=16)) fail()
      else residual.push(node)
    }
    walk(doc,'',{},0)
  }
  // Deliberately narrow command grammar, no shell execution or expansion.
  // Quoted headers can appear before or after a single HTTP endpoint.
  const flag=/(?:^|\s)(?:--(?:header|token|access-token|api-key|password|secret|auth)|-H)(?:[=\s"']|$)/i
  function command(line,start) {
    if (!flag.test(line))return false
    const prefix=/^(?:(?:[\w.-]+[ \t]+)?mcp[ \t]+(?:add|connect)|npx[ \t]+(?:-y[ \t]+)?mcp-remote)[ \t]+/i.exec(line)
    if (!prefix)fail()
    if (/[`$;|<>\\&]/.test(line))fail()
    const args=/[ \t]*(--[\w-]+=)?(?:"([^"\r\n]*)"|'([^'\r\n]*)'|([^\s"']+))(?=[ \t]|$)/gy
    const words=[]
    args.lastIndex=prefix[0].length
    while(args.lastIndex<line.length) {
      const m=args.exec(line)
      if(!m || words.length>64)fail()
      if(m[1])words.push({value:m[1].slice(0,-1)})
      const value=m[2]??m[3]??m[4]
      words.push({value,pos:start+args.lastIndex-value.length-(m[4]===undefined?1:0)})
    }
    let url,alias='',origin=''
    const fields=[]
    for(let i=0;i<words.length;i++) {
      const {value}=words[i]
      if(value==='--header'||value==='-H') {
        const h=words[++i],m=/^(Authorization|x-api-key)[ \t]*:[ \t]*(.+)$/i.exec(h?.value||'')
        if(!m || !Number.isInteger(h.pos))fail()
        fields.push({name:m[1],data:m[2],pos:h.pos+h.value.length-m[2].length})
      } else if(value==='--token'||value==='--access-token'||value==='--api-key') {
        const v=words[++i]
        if(!Number.isInteger(v?.pos) || v.value.startsWith('-'))fail()
        fields.push({name:'token',data:v.value,pos:v.pos})
      } else if(value==='--transport'||value==='--scope'||value==='-s') {
        if(!/^(?:http|streamable-http|local|user|project)$/.test(words[++i]?.value||''))fail()
      } else if(/^https:\/\//i.test(value)&&!url) {
        url=value; origin=httpsOrigin(value)
      } else if(!alias && /^[a-z][a-z0-9_-]{0,31}$/i.test(value) && !opaque(value)) alias=value
      else fail()
    }
    if(!url || !fields.length)fail()
    const first=ranges.length,ctx={origin,name:alias,mcp:true}
    for(const f of fields)add(f.data,kindOf(f.name),f.name,f.pos,f.pos+f.data.length,'',ctx)
    if(fields.length===1 && fields[0].name!=='token')suggestServer({url,headers:{[fields[0].name]:fields[0].data}},ctx,first)
    return true
  }
  function linePart(raw,offset) {
    let skip=0
    // Keep source offsets exact. Only CLI whitespace continuations are allowed.
    const joined=raw.replace(/[ \t]\\\r?\n/g,s=>' '.repeat(s.length))
    for (const match of joined.matchAll(/[^\r\n]+/g)) {
      if(match.index<skip)continue
      const line=match[0].trim()
      if (!line) continue
      const start=offset+match.index+match[0].indexOf(line)
      if (pemMarker.test(line)) {
        const m=/^(?:(?:export[ \t]+)?[\w.-]+[ \t]*=[ \t]*(["']))?(-----BEGIN [A-Z0-9 ]{0,32}PRIVATE KEY-----)$/.exec(line)
        if (!m)fail()
        const pos=start-offset+line.length-m[2].length
        const marker=m[2].replace('BEGIN','END'),end=raw.indexOf(marker,pos+m[2].length)
        if(end===-1)fail()
        const to=end+marker.length
        skip=to+(m[1]?1:0)
        if ((m[1] && raw[to]!==m[1]) || (skip<raw.length && !/^[ \t]*(?:\r?\n|$)/.test(raw.slice(skip))))fail()
        pem(raw.slice(pos,to),offset+pos,offset+to)
        continue
      }
      if(command(line,start))continue
      if (raw.slice(start-offset,start-offset+line.length)!==line)fail()
      const assignment=/^(?:export[ \t]+)?([\w.-]+)[ \t]*[:=][ \t]*(.*)$/i.exec(line)
      const name=assignment?.[1]||'',kind=kindOf(name)
      const rhs=assignment && !uriStart.test(line)?assignment[2]:line
      const quoted=/^["']/.test(rhs) && rhs[0]===rhs.at(-1)
      const candidate=quoted?rhs.slice(1,-1):rhs
      const pos=start+line.length-rhs.length+Number(quoted)
      if(specialized(line,'',start,start+line.length) || specialized(candidate,name,pos,pos+candidate.length) || protectURI(candidate,pos,pos+candidate.length))continue
      if(!uriStart.test(candidate) && !kind) {
        const urls=[...line.matchAll(/\b(?:https?|postgres(?:ql)?|mysql|mongodb(?:\+srv)?|rediss?):\/\/[^\s"'<>`]+/gi)]
        if (urls.some(u=>sensitiveURI(u[0])))fail()
      }
      if (kind) {
        let value=assignment[2],pos=start+line.length-value.length
        // Quoted dotenv values are accepted only when no escaping, interpolation
        // or trailing comment needs interpretation. Preserve the quotes exactly.
        if (/^["']/.test(value)) {
          if (value.at(-1)!==value[0] || value.slice(1,-1).includes(value[0]) || value.includes('\\')) fail()
          value=value.slice(1,-1);pos++
        } else if (kind!=='authorization' && /[\s#'"\\;]/.test(value)) fail()
        add(value,kind,name,pos,pos+value.length)
      } else if (/^Bearer[ \t]/i.test(line)) add(line,'authorization','',start,start+line.length)
      else if (known.test(line) && known.exec(line)[0]===line) add(line,'token','',start,start+line.length)
      else if (unsafe(line) || /(?:private[_-]?key|token|secret|password|api[_-]?key|auth)[\w.-]{0,64}[ \t]*[:=]/i.test(line)) fail()
    }
  }
  try {
    const first=text.search(/[\[{]/),last=Math.max(text.lastIndexOf('}'),text.lastIndexOf(']'))
    if (first!==-1 && last>first && /^(?:\{\s*"|\[\s*\{)/.test(text.slice(first))) {
      linePart(text.slice(0,first),0)
      jsonPart(text.slice(first,last+1),first)
      linePart(text.slice(last+1),last+1)
    } else linePart(text,0)
    if (!items.length) return null
    const chunks=[]
    let pos=0
    for (const {start,end,prefix,index} of ranges) {
      if (start<pos) fail()
      chunks.push(text.slice(pos,start)+prefix,index);pos=end
    }
    chunks.push(text.slice(pos))
    // Includes decoded JSON scalar/key copies as well as unchanged raw text.
    // Refuse the entire paste on a stray copy, even if the primary field is safe.
    const rest=[...chunks.filter(s=>typeof s==='string'),...residual,...items.flatMap(i=>[i.title,i.category,i.allowedOrigin,i.template])].join('\0')
    if (items.some(i=>rest.includes(i.value)) || [...parts].some(fragment=>rest.includes(fragment))) fail()
    const count=items.length
    const suggestions=items.map((_,index)=>{
      const occurrences=ranges.filter(r=>r.index===index)
      if (occurrences.length!==1 || !occurrences[0].suggestion) return null
      const proposal=occurrences[0].suggestion
      if (items.some(i=>[proposal.name,proposal.endpoint].some(s=>s.toLowerCase().includes(i.value.toLowerCase())))) return null
      if (ranges.some(r=>r!==occurrences[0] && r.suggestion &&
          (r.suggestion.endpoint===proposal.endpoint || r.suggestion.name===proposal.name))) return null
      return proposal
    })
    return {items,suggestions,render(refs) {
      if (!Array.isArray(refs) || refs.length!==count || Array.from(refs).some(s=>typeof s!=='string' || !ref.test(s))) throw new Error('Invalid Vault references')
      return chunks.map(x=>typeof x==='number'?refs[x]:x).join('')
    }}
  } catch {
    // warn=false may allow a single low-confidence value, never a partial save.
    if(!items.length && /^\s*(?:[\w.-]+[ \t]*[:=][ \t]*|Bearer[ \t]+)[a-z0-9_.-]{1,11}\s*$/i.test(text))return ambiguous
    return blocked
  }
}
