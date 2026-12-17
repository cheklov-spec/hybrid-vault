    const vaultMcpLabels={
      ru:{
        open:'Подключить MCP',close:'Закрыть',refresh:'Обновить',name:'Имя сервера',endpoint:'Адрес MCP',auth:'Авторизация',
        origin:'Разрешённый сервис',nameHint:'1–32 символа: a–z, 0–9, «-», «_». Начните с буквы.',
        urlHint:'HTTPS без пароля, параметров и фрагмента. Не вставляйте ключ в адрес.',
        invalid:'Проверьте имя и HTTPS-адрес.',wrongOrigin:'Адрес не совпадает с сервисом этой записи.',taken:'Имя уже занято.',
        saved:'Сохранено',test:'Проверить',tested:'Доступных инструментов:',testFailed:'Проверка не удалась. Проверьте адрес и доступ.',
        approve:'Подключить и разрешить',remove:'Отключить',revoke:'Подтвердить отключение',
        grant:'Сервер получит этот ключ. До отзыва Vault разрешит все вызовы из любых чатов, включая изменения, без повторных вопросов.',
        lease:'После автоблокировки доступ может сохраняться до 8 часов с момента входа. Ручная блокировка завершает сеанс.',
        disconnect:'Отозвать доступ этого подключения? Запись останется в Vault, ключ на сервере не изменится.',
        linked:'Подключение сохранено. Проверьте доступ.',removed:'Подключение удалено.',failed:'Результат не подтверждён. Обновите список перед повтором.'
      },
      en:{
        open:'Connect MCP',close:'Close',refresh:'Refresh',name:'Server name',endpoint:'MCP endpoint',auth:'Authentication',
        origin:'Allowed origin',nameHint:'1–32 characters: a–z, 0–9, “-”, “_”. Start with a letter.',
        urlHint:'HTTPS only. No credentials, query or fragment. Never include a key in the URL.',
        invalid:'Check the name and HTTPS endpoint.',wrongOrigin:'The endpoint does not match the record’s origin.',taken:'Name already in use.',
        saved:'Saved',test:'Test',tested:'Available tools:',testFailed:'Test failed. Check the endpoint and access.',
        approve:'Connect and allow',remove:'Disconnect',revoke:'Confirm disconnect',
        grant:'This server receives the key. Until revoked, Vault allows all calls from all chats, including changes, without further prompts.',
        lease:'Access may survive idle lock for up to 8 hours after sign-in. Manual lock ends the session.',
        disconnect:'Revoke this connection? The Vault record and the server key will remain unchanged.',
        linked:'Connection saved. Test access to verify.',removed:'Connection removed.',failed:'Result not confirmed. Refresh the list before retrying.'
      },
    }
    function vaultMcpEndpoint(value) {
      if (typeof value!=='string' || value.length>2048 ||
          !/^https:\/\/[a-zA-Z0-9.-]+(?::[1-9][0-9]{0,4})?(?:\/[a-zA-Z0-9._~\/-]*)?$/.test(value) ||
          /(?:^|\/)\.{1,2}(?:\/|$)/.test(value)) return null
      try {
        const url=new URL(value)
        return url.host.toLowerCase()===value.slice(8).split('/')[0].replace(/:443$/,'').toLowerCase()?url:null
      } catch {return null}
    }
    function vaultMcpConnection(source) {
      const {name,endpoint,auth}=source??{}
      if (typeof name!=='string' || !/^[a-z][a-z0-9_-]{0,31}$/.test(name) || !vaultMcpEndpoint(endpoint) ||
          !['bearer','x-api-key'].includes(auth)) return null
      return {name,endpoint,auth}
    }
    function vaultMcpInfo(info,id,suggestion) {
      if (!info || info.id!==id || !Number.isSafeInteger(info.revision) || info.revision<1 || typeof info.title!=='string' ||
          !Array.isArray(info.connections)) throw Error('Invalid MCP info')
      const origin=info.origin?vaultMcpEndpoint(info.origin)?.origin:''
      if (origin===undefined) throw Error('Invalid MCP origin')
      const connections=info.connections.map(vaultMcpConnection)
      if (connections.some(c=>!c) || new Set(connections.map(c=>c.name)).size!==connections.length) throw Error('Invalid connections')
      const endpoint=[suggestion?.endpoint,info.endpoint].find(x=>{
        const url=vaultMcpEndpoint(x)
        return url && (!origin || url.origin===origin)
      })||''
      const name=[suggestion?.name,info.name].find(x=>typeof x==='string' && /^[a-z][a-z0-9_-]{0,31}$/.test(x) && !connections.some(c=>c.name===x))||''
      const auth=[suggestion?.auth,info.auth].find(x=>['bearer','x-api-key'].includes(x))||'bearer'
      return {title:info.title,revision:info.revision,origin,connections,draft:{name,endpoint,auth}}
    }
    function McpConnect(props) {
      return h(VaultMcpPanel,{...props,key:props.id})
    }
    function VaultMcpPanel({api,t,id,onChanged,suggestion}) {
      const l=vaultMcpLabels[t.locale().toLowerCase().startsWith('ru')?'ru':'en']
      const [open,setOpen]=React.useState(false),[locked,setLocked]=React.useState(false)
      const [view,setView]=React.useState(null),[intent,setIntent]=React.useState(null)
      const [busy,setBusy]=React.useState(false),[error,setError]=React.useState(''),[notice,setNotice]=React.useState('')
      const live=React.useRef(false),pending=React.useRef(false),generation=React.useRef(0)
      React.useEffect(()=>{live.current=true;return()=>{live.current=false;generation.current++}},[])
      function clear() {generation.current++;setView(null);setIntent(null);setError('');setNotice('')}
      function close(){clear();setLocked(false);setOpen(false)}
      function unlock(){clear();setLocked(true)}
      React.useEffect(()=>{
        if (!open || !view || busy || locked) return
        let timer,active=true
        async function check(){
          const current=generation.current
          const state=await api.status().catch(()=>null)
          if (!active || current!==generation.current || pending.current) return
          if (!state?.unlocked) unlock()
          else timer=setTimeout(check,1000)
        }
        timer=setTimeout(check,1000)
        return ()=>{active=false;clearTimeout(timer)}
      },[api,open,!!view,busy,locked])
      async function perform(action='load',target=null){
        if (!live.current || pending.current || (action!=='load' && !view)) return
        if (action==='save' && !intent) return
        pending.current=true;setBusy(true);setOpen(true);setError('');setNotice('');setLocked(false)
        const current=++generation.current
        const active=()=>live.current && current===generation.current
        try {
          const state=await api.status()
          if (!active()) return
          if (!state?.unlocked) return unlock()
          if (action==='test') {
            const result=await api.mcpTest({id,name:target.name,revision:view.revision})
            if (!Number.isSafeInteger(result?.count) || result.count<0) throw Error()
            if (active()) setNotice(`${target.name} · ${l.tested} ${result.count}`)
            return
          }
          if (action==='save') {
            const {name,endpoint,auth}=intent.target
            const args={id,name,revision:view.revision,confirmed:true}
            if (intent.remove) await api.mcpDisconnect(args)
            else {
              const saved=vaultMcpConnection(await api.mcpConnect({...args,endpoint,auth}))
              if (!saved || saved.name!==name || saved.auth!==auth || vaultMcpEndpoint(saved.endpoint).href!==vaultMcpEndpoint(endpoint).href) throw Error()
            }
            if (!active()) return
          }
          const info=vaultMcpInfo(await api.mcpInfo({id}),id,action==='load'?suggestion:null)
          if (!active()) return
          if (action==='save') {
            const found=info.connections.find(c=>c.name===intent.target.name)
            if (intent.remove?!!found:!found || found.auth!==intent.target.auth || vaultMcpEndpoint(found.endpoint).href!==vaultMcpEndpoint(intent.target.endpoint).href) throw Error()
            setNotice(intent.remove?l.removed:l.linked)
          }
          setView(info);setIntent(null)
          if (action==='save') await onChanged?.()
        } catch {
          if (!active()) return
          const state=await api.status().catch(()=>null)
          if (!active()) return
          if (!state?.unlocked) return unlock()
          if (action!=='test') {setView(null);setIntent(null)}
          setError(action==='test'?l.testFailed:l.failed)
        } finally {pending.current=false;if (live.current) setBusy(false)}
      }
      const button=(label,fn,variant='',disabled=false)=>h('button',{type:'button',className:`hv_btn ${variant}`,disabled:busy||disabled,onClick:fn},label)
      if (!open) return button(l.open,()=>void perform(),'small')
      const draft=view?.draft
      const candidate=vaultMcpConnection(draft)
      const problem=!candidate?l.invalid:view.origin && vaultMcpEndpoint(candidate.endpoint).origin!==view.origin?l.wrongOrigin:
        view.connections.some(c=>c.name===candidate.name)?l.taken:''
      function edit(k,v){setView({...view,draft:{...draft,[k]:v}});setNotice('');setError('')}
      function plan(target,remove){setNotice('');setError('');setIntent({target,remove})}
      const authLabel=auth=>auth==='bearer'?'Bearer':'X-API-Key'
      const details=target=>h('div',{style:{minWidth:0},dir:'ltr'},h('bdi',null,target.name),` · ${authLabel(target.auth)}`,
        h('div',{className:'hv_meta'},target.endpoint))
      const input=(key,label,max,placeholder)=>h('label',{className:'hv_field'},h('span',{className:'hv_label'},label),
        h('input',{type:key==='endpoint'?'url':'text',dir:'ltr',className:'hv_input',disabled:busy,maxLength:max,
          autoComplete:'off',spellCheck:false,autoCorrect:'off',autoCapitalize:'none',placeholder,value:draft[key],onChange:e=>edit(key,e.target.value)}))
      return h('section',{className:'hv_hint hv_block',style:{minWidth:0,overflowWrap:'anywhere'},'aria-label':l.open,'aria-busy':busy,
        onPaste:e=>e.stopPropagation(),onKeyDown:e=>{e.stopPropagation();if(e.key==='Escape'&&!busy){e.preventDefault();if(intent)setIntent(null);else close()}}},
        h('div',{className:'hv_line'},h('strong',null,l.open),button(l.close,close,'small')),
        busy && h('span',{role:'status'},t('working')),
        locked && h(InlineUnlock,{api,t,onUnlocked:()=>void perform(),onCancel:close}),
        errorBox(error),notice && h('div',{role:'status',className:'hv_notice'},notice),
        view && h(React.Fragment,null,
          h('div',null,h('bdi',null,view.title),' · ',h('code',{dir:'ltr'},id)),
          intent?h(React.Fragment,null,details(intent.target),
            h('p',{className:intent.remove?'hv_warn':'hv_note'},intent.remove?l.disconnect:l.grant),
            !intent.remove && h('p',{className:'hv_note'},l.lease),
            h('div',{className:'hv_bar'},button(intent.remove?l.revoke:l.approve,()=>void perform('save'),intent.remove?'danger':'primary'),button(t('cancel'),()=>setIntent(null))))
          :h(React.Fragment,null,
            view.connections.map(c=>h('div',{key:c.name,className:'hv_line'},details(c),h('div',{className:'hv_bar'},
              h('span',{className:'hv_meta'},l.saved),button(l.test,()=>void perform('test',c)),button(l.remove,()=>plan(c,true),'danger')))),
            h('div',{className:'hv_form'},input('name',l.name,32,'my-service'),
              h('label',{className:'hv_field'},h('span',{className:'hv_label'},l.auth),
                h('select',{className:'hv_input',disabled:busy,value:draft.auth,onChange:e=>edit('auth',e.target.value)},
                  ['bearer','x-api-key'].map(v=>h('option',{key:v,value:v},authLabel(v)))))),
            h('p',{className:'hv_note'},l.nameHint),input('endpoint',l.endpoint,2048,'https://example.org/mcp'),
            h('p',{className:'hv_note'},l.urlHint),view.origin && h('div',{className:'hv_meta'},l.origin,': ',h('bdi',null,view.origin)),
            draft.name && draft.endpoint && problem && errorBox(problem),
            h('div',{className:'hv_bar'},button(l.open,()=>plan(candidate,false),'primary',!!problem)))),
        !busy && !locked && !intent && button(l.refresh,()=>void perform(),'small'))
    }
