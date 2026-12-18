    const credentialText={
      ru:{
        open:'Доступ DSH',close:'Закрыть',refresh:'Обновить',service:'Сервис',mode:'Режим доступа',
        states:{vault:'Только в Vault',linked:'Привязано',missing:'Ссылка в DSH отсутствует',conflict:'Ссылка не совпадает. Можно отозвать локальный доступ.'},
        active:'Доступ активен',inactive:'Доступ не активен',
        session:'После автоблокировки доступ сохраняется до 8 часов с момента входа. Ручная блокировка завершает сеанс.',
        unlocked:'Для использования ключа Vault должен быть открыт.',
        empty:'Нужен разрешённый сервис с адресом, привязанным к этой записи.',ineligible:'Запись не подходит для новой привязки.',
        reference:'Сервис будет получать этот ключ для всех операций во всех чатах, включая изменения, без повторных вопросов Vault. Доступ действует до отзыва. В DSH — только ссылка.',
        link:'Подключить',restore:'Восстановить ссылку',update:'Подключить без повторных запросов',remove:'Отозвать доступ',
        confirm:'Разрешить доступ',revoke:'Подтвердить отзыв',removal:'Отключить сервис от этой записи? Ключ останется в Vault и на сервере.',
        failed:'Не удалось проверить результат. Обновите статус.',updated:'Привязка сохранена.',removed:'Доступ отозван.'
      },
      en:{
        open:'DSH access',close:'Close',refresh:'Refresh',service:'Service',mode:'Access mode',
        states:{vault:'Vault only',linked:'Linked',missing:'DSH reference missing',conflict:'Reference mismatch. You can revoke local access.'},
        active:'Access active',inactive:'Access inactive',
        session:'Access survives idle lock for up to 8 hours after sign-in. Manual lock ends the session.',
        unlocked:'Vault must be unlocked to use the key.',
        empty:'Choose an allowed service and bind its address to this record.',ineligible:'This record is not eligible for a new link.',
        reference:'Until revoked, the service receives this key for all operations in all chats, including changes, without further Vault prompts. DSH stores only a reference.',
        link:'Connect',restore:'Restore reference',update:'Connect without repeated prompts',remove:'Revoke access',
        confirm:'Allow access',revoke:'Confirm revocation',removal:'Disconnect this service? The key stays in Vault and on the server.',
        failed:'Could not verify the result. Refresh the status.',updated:'Link saved.',removed:'Access revoked.'
      },
      zh:{
        open:'DSH 访问权限',close:'关闭',refresh:'刷新',service:'服务',mode:'访问模式',
        states:{vault:'仅保存在 Vault 中',linked:'已关联',missing:'DSH 中缺少引用',conflict:'引用不匹配。你可以撤销本地访问权限。'},
        active:'访问权限已生效',inactive:'访问权限未生效',
        session:'自动锁定后仍可继续访问，最长至解锁后 8 小时。手动锁定会结束会话。',
        unlocked:'使用此密钥时，Vault 必须处于解锁状态。',
        empty:'请选择允许访问的服务，并将其地址与这条记录关联。',ineligible:'这条记录目前无法关联新服务。',
        reference:'在你撤销授权之前，此服务会收到密钥，用于所有聊天中的全部操作，包括修改数据。Vault 不会再次询问。DSH 仅保存引用。',
        link:'连接',restore:'恢复引用',update:'连接并不再询问',remove:'撤销访问权限',
        confirm:'允许访问',revoke:'确认撤销',removal:'要断开此服务的连接吗？Vault 和服务器上的密钥都将保留。',
        failed:'无法确认操作结果，请刷新状态。',updated:'已保存关联。',removed:'已撤销访问权限。'
      },
    }

    // Whitelist the owner-only fields displayed here. Never retain credential payloads or render a raw reference.
    function credentialView(record,id) {
      if (record?.id!==id || !Number.isSafeInteger(record.revision) || record.revision<1 ||
          typeof record.title!=='string' || !Array.isArray(record.connections)) throw Error('Invalid status')
      const seen=new Set()
      const connections=record.connections.map(({consumer,label,endpoint,state,mode,active,removed})=>{
        if (typeof consumer!=='string' || !consumer || seen.has(consumer) || typeof label!=='string' || !label ||
            typeof endpoint!=='string' || !endpoint || !Object.hasOwn(credentialText.en.states,state) ||
            (state==='linked' && !['trusted','trusted-open','session','unlocked','ask'].includes(mode))) throw Error('Invalid service')
        seen.add(consumer)
        return {consumer,label,endpoint,state,removed:!!removed,mode,active:active===true}
      })
      return {title:record.title,revision:record.revision,proof:typeof record.proof==='string'?record.proof:'',eligible:record.eligible===true,canLease:record.canLease===true,connections}
    }

    function CredentialControl(props) {
      return h(CredentialPanel,{...props,key:props.id})
    }
    function CredentialPanel({api,t,id,onChanged}) {
      const l=credentialText[uiLang(t)]
      const [open,setOpen]=React.useState(false),[locked,setLocked]=React.useState(false)
      const [view,setView]=React.useState(null),[intent,setIntent]=React.useState('')
      const [consumer,setConsumer]=React.useState('')
      const [busy,setBusy]=React.useState(false),[error,setError]=React.useState(''),[notice,setNotice]=React.useState('')
      const live=React.useRef(false),pending=React.useRef(false),epoch=React.useRef(0)
      React.useEffect(()=>{live.current=true;return()=>{live.current=false;epoch.current++}},[])
      function reset() {
        ++epoch.current;setView(null);setIntent('');setError('');setNotice('');setConsumer('')
      }
      function close() {reset();setOpen(false);setLocked(false)}
      function requireUnlock() {reset();setLocked(true)}
      function selectService(service) {
        setConsumer(service?.consumer||'');setIntent('');setNotice('');setError('')
      }
      React.useEffect(()=>{
        if (!open || locked || busy || !view) return
        let disposed=false,timer
        const check=async()=>{
          const current=epoch.current
          const state=await api.status().catch(()=>null)
          if (disposed || pending.current || current!==epoch.current) return
          if (!state?.unlocked) requireUnlock()
          else timer=setTimeout(check,1000)
        }
        timer=setTimeout(check,1000)
        return ()=>{disposed=true;clearTimeout(timer)}
      },[api,open,locked,busy,view])
      const service=view?.connections.find(item=>item.consumer===consumer)
      const linked=service?.state==='linked',missing=service?.state==='missing'
      const writable=!!view?.proof && !!service && !service.removed && service.state!=='conflict'
      const mode=view?.canLease?'trusted':'trusted-open'
      const canLink=writable && view.eligible && (!linked || !['trusted','trusted-open'].includes(service.mode))
      const canRemove=!!view?.proof && (linked || missing || service?.state==='conflict')
      async function load(action='') {
        if (!live.current || pending.current) return
        if (action && (intent!==action || !(action==='link'?canLink:action==='remove' && canRemove))) return
        pending.current=true;setOpen(true);setBusy(true);setLocked(false);reset()
        const current=epoch.current
        const valid=()=>live.current && current===epoch.current
        try {
          const state=await api.status()
          if (!valid()) return
          if (!state?.unlocked) return requireUnlock()
          const result=action?await api.credentialAction({id,revision:view.revision,proof:view.proof,consumer,action,
            mode:action==='remove'?service.mode:mode,confirmed:true}):await api.credentialStatus({id})
          if (!valid()) return
          const next=credentialView(result,id)
          const updated=next.connections.find(item=>item.consumer===consumer)
          setView(next);selectService(updated||next.connections[0])
          if (action==='link' && updated?.state==='linked' && updated.mode===mode) setNotice(l.updated)
          else if (action==='remove' && (!updated || updated.state==='vault')) setNotice(l.removed)
          else if (action) setError(l.failed)
          if (action) await onChanged?.()
        } catch (failure) {
          if (!valid()) return
          if (/VAULT_LOCKED|vault is locked/i.test(`${failure?.code} ${failure?.message}`)) requireUnlock()
          else {setView(null);setError(l.failed)}
        } finally {pending.current=false;if(live.current)setBusy(false)}
      }
      const button=(label,click,variant='')=>h('button',{type:'button',className:`hv_btn ${variant}`,disabled:busy,onClick:click},label)
      function plan(action) {setNotice('');setError('');setIntent(action)}
      if (!open) return button(l.open,()=>void load(),'small')
      return h('section',{className:'hv_hint hv_block','aria-label':l.open,'aria-busy':busy,style:{minWidth:0,overflowWrap:'anywhere'}},
        h('div',{className:'hv_line'},h('strong',null,l.open),button(l.close,close,'small')),
        busy && h('div',{role:'status'},t('working')),
        locked && h(InlineUnlock,{api,t,onUnlocked:()=>void load(),onCancel:close}),
        errorBox(error),notice && h('div',{className:'hv_notice',role:'status'},notice),
        view && h(React.Fragment,null,
          h('strong',null,view.title),
          !service ? h('p',{className:'hv_note'},l.empty) : h(React.Fragment,null,
            view.connections.length>1 ? h('label',{className:'hv_field'},h('span',{className:'hv_label'},l.service),
              h('select',{className:'hv_input',value:consumer,disabled:!!intent,onChange:e=>selectService(view.connections.find(item=>item.consumer===e.target.value))},
                view.connections.map(item=>h('option',{key:item.consumer,value:item.consumer},item.label)))) : h('strong',null,service.label),
            h('div',{className:'hv_meta',dir:'ltr'},service.endpoint),
            h('div',{role:'status',className:service.state==='conflict'||missing?'hv_warn':'hv_meta'},
              l.states[service.state],linked?' · '+(service.active?l.active:l.inactive):''),
            writable && intent!=='remove' && view.eligible && h('p',{className:'hv_note'},view.canLease && (canLink || service.mode==='trusted')?l.session:l.unlocked),
            !view.eligible && h('p',{className:'hv_note'},l.ineligible),
            intent && h('p',{className:intent==='remove'?'hv_warn':'hv_note',role:'status'},intent==='remove'?l.removal:l.reference),
            intent ? h('div',{className:'hv_bar'},
              button(intent==='link'?l.confirm:l.revoke,()=>void load(intent),intent==='link'?'primary':'danger'),button(t('cancel'),()=>plan('')))
              :h('div',{className:'hv_bar'},canLink && button(linked?l.update:missing?l.restore:l.link,()=>plan('link')),
                canRemove && button(l.remove,()=>plan('remove'),'danger')))),
        !busy && !locked && !intent && h('div',{className:'hv_bar'},button(l.refresh,()=>void load(),'small')))
    }
