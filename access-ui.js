    const accessLabels={
      ru:{title:'Нужен доступ к Vault',note:'После входа запрос продолжится. Для нового подключения понадобится одно согласие.',
        discover:'После входа DSH запросит список инструментов сервера.',list:'Показать агенту названия подключений. При разблокировке DSH восстановит разрешённые подключения.',
        next:'Продолжить',cancel:'Отмена',ready:'Vault открыт. Продолжить запрос?',failed:'Не удалось подтвердить запрос. Проверьте его статус в чате.'},
      en:{title:'Vault access required',note:'Unlock to resume. A new connection requires one approval.',
        discover:'After unlock, DSH requests the server tool list.',list:'Show connection names to the agent. Unlocking lets DSH restore approved connections.',
        next:'Continue',cancel:'Cancel',ready:'Vault is unlocked. Continue the request?',failed:'Could not confirm the request. Check its status in chat.'},
      zh:{title:'需要访问 Vault',note:'解锁后将继续请求。首次连接需要你授权一次。',
        discover:'解锁后，DSH 将向服务器请求工具列表。',list:'向智能体显示连接名称。解锁后，DSH 会恢复已授权的连接。',
        next:'继续',cancel:'取消',ready:'Vault 已解锁。要继续此请求吗？',failed:'无法确认请求，请在聊天中查看其状态。'},
    }
    function AccessDock({api,t,sessionId}) {
      const [request,setRequest]=React.useState(null)
      React.useEffect(()=>{
        if (!sessionId) return
        let live=true,timer,checking=false
        async function poll() {
          if (!live || checking) return
          clearTimeout(timer)
          if (document.hidden) return
          checking=true
          let delay=4000
          try {
            const next=await api.pendingAccess({sessionId})
            if (!live) return
            if (next?.id) delay=1500
            setRequest(prev=>next?.id ? prev?.id===next.id ? prev : {...next,sessionId} : null)
          } catch {
            if (live) setRequest(null)
            delay=8000
          } finally {
            checking=false
            if (live && !document.hidden) timer=setTimeout(poll,delay)
          }
        }
        void poll()
        window.addEventListener('focus',poll)
        document.addEventListener('visibilitychange',poll)
        return ()=>{live=false;clearTimeout(timer);window.removeEventListener('focus',poll);document.removeEventListener('visibilitychange',poll)}
      },[api,sessionId])
      if (!sessionId || request?.sessionId!==sessionId) return null
      return h(AccessPrompt,{key:request.id,api,t,request,close:()=>setRequest(prev=>prev?.id===request.id?null:prev)})
    }
    function AccessPrompt({api,t,request,close}) {
      const l=accessLabels[uiLang(t)]
      const [ready,setReady]=React.useState(false),[busy,setBusy]=React.useState(false),[error,setError]=React.useState(false)
      const submitting=React.useRef(false)
      async function finish(approved,explicit=false) {
        if (submitting.current || (approved && !ready && !explicit)) return
        submitting.current=true;setBusy(true);setError(false)
        try {
          const result=await api.finishAccess({id:request.id,sessionId:request.sessionId,approved})
          if(approved && !result)throw Error()
          close()
        } catch {setError(true);setReady(false)}
        finally {submitting.current=false;setBusy(false)}
      }
      return h('section',{className:'hv_card hv_welcome','aria-busy':busy},
        h('strong',null,l.title,' · ',request.label),request.endpoint && h('code',null,request.endpoint),
        h('p',{className:'hv_note'},request.discover?l.discover:request.endpoint?l.note:l.list),error && errorBox(l.failed),
        busy ? h('span',{role:'status'},t('working')) : !ready ? h(InlineUnlock,{
          api,t,onUnlocked:explicit=>explicit?void finish(true,true):setReady(true),onCancel:()=>void finish(false),
        }) : h('div',{className:'hv_bar'},h('span',{role:'status'},l.ready),
          h('button',{type:'button',className:'hv_btn primary',onClick:()=>void finish(true)},l.next),
          h('button',{type:'button',className:'hv_btn',onClick:()=>void finish(false)},l.cancel)))
    }
