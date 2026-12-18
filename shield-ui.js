    const shieldUiText = {
      ru: {
        protect:'Проверять вставленный текст',
        hint:'Ручной ввод и файлы не проверяются. Shield может пропустить секрет.',
        off:'Секреты попадут в черновик без замены.',
        autoSave:'Сохранять автоматически',
        autoHint:'Даже если Vault закрыт. В чат вставляется ссылка.',
        confirmHint:'Перед сохранением Shield спросит разрешение.',
        warn:'Блокировать подозрительные вставки',
        warnHint:'Если Shield не уверен, вставка остановится.',
        warnOff:'При сомнении Shield вставит текст без замены.',
        changed:'Сохранено', settingsError:'Не удалось сохранить настройки Shield.',
        saved:'Сохранено в Vault', reused:'Уже в Vault', replace:'Новое значение (пусто — оставить текущее)',
        publicTitle:'Название видно агенту. Не включайте в него секрет.',
        revokeFirst:'Сначала отзовите доступ DSH.',existing:'Это существующая запись, а не новая копия. ',
        confirm:'Удалить запись из Vault? Ссылки на неё перестанут работать. Удаление не отзывает ключ на сервере.',
        locked:'Разблокируйте Vault, чтобы продолжить.',
        close:'Закрыть', closeHint:'Скрыть карточку, не удаляя запись',
        usePassword:'Войти по мастер-паролю', unlockTitle:'Разблокировать Hybrid Vault',
        privateInput:'Пароль вводится только в этом окне и не отправляется в чат.',
        passwordFailed:'Не удалось войти. Проверьте мастер-пароль.',
        noDialog:'Откройте вкладку Vault для разблокировки.',
        lockedAgain:'Vault заблокирован. Введённое значение очищено.',
        failed:'Не удалось подтвердить действие. Проверьте запись на вкладке Vault.',
        stale:'Запись изменена или удалена. Откройте актуальную версию на вкладке Vault.',
        touchFailed:'Touch ID не подтвердил вход. Повторите попытку или введите мастер-пароль.',
      },
      en: {
        protect:'Check pasted text',
        hint:'Typing and files are not checked. Shield can miss secrets.',
        off:'Pasted secrets enter the draft unmasked.',
        autoSave:'Save automatically',
        autoHint:'Saves even when locked. Chat gets a reference.',
        confirmHint:'Shield asks before saving.',
        warn:'Block suspicious pastes',
        warnHint:'Shield stops the paste if detection is uncertain.',
        warnOff:'Uncertain matches enter the draft unmasked.',
        changed:'Saved', settingsError:'Could not save Shield settings.',
        saved:'Saved in Vault', reused:'Already in Vault', replace:'New value (leave empty to keep the current value)',
        publicTitle:'The agent can see the name. Never put a secret in it.',
        revokeFirst:'Revoke DSH access first.',existing:'This is an existing entry, not a new copy. ',
        confirm:'Delete this Vault entry? Its references will stop working. This does not revoke the key on the server.',
        locked:'Unlock Vault to continue.',
        close:'Close', closeHint:'Hide this card without deleting the entry',
        usePassword:'Use master password', unlockTitle:'Unlock Hybrid Vault',
        privateInput:'Enter your password only in this window. It will not be sent to chat.',
        passwordFailed:'Could not unlock Vault. Check your master password.',
        noDialog:'Open the Vault tab to unlock.',
        lockedAgain:'Vault locked. Your unsaved value was cleared.',
        failed:'Could not confirm this action. Check the entry on the Vault tab.',
        stale:'Entry changed or deleted. Open the current version on the Vault tab.',
        touchFailed:'Touch ID did not confirm access. Try again or use your master password.',
      },
      zh: {
        protect:'检查粘贴的文本',
        hint:'Shield 不检查手动输入的内容或文件，也可能漏掉粘贴内容中的敏感信息。',
        off:'粘贴的敏感信息会原样出现在草稿中。',
        autoSave:'自动保存',
        autoHint:'即使 Vault 已锁定也能保存。聊天草稿中只会插入引用。',
        confirmHint:'Shield 会在保存前征求你的同意。',
        warn:'拦截可疑的粘贴内容',
        warnHint:'如果无法确定内容是否敏感，Shield 会阻止粘贴。',
        warnOff:'无法确定是否敏感的内容会原样出现在草稿中。',
        changed:'已保存',settingsError:'无法保存 Shield 设置。',
        saved:'已保存到 Vault',reused:'Vault 中已有此记录',replace:'新值（留空则保留原值）',
        publicTitle:'智能体可以看到名称，请勿在名称中填写敏感信息。',
        revokeFirst:'请先撤销 DSH 的访问权限。',existing:'这是已有的记录，并非新建的副本。',
        confirm:'要从 Vault 中删除这条记录吗？所有指向它的引用都将失效，但服务器上的密钥不会被撤销。',
        locked:'请解锁 Vault 后继续。',
        close:'关闭',closeHint:'隐藏卡片，保留记录',
        usePassword:'使用主密码',unlockTitle:'解锁 Hybrid Vault',
        privateInput:'请仅在此窗口输入主密码。密码不会发送到聊天中。',
        passwordFailed:'无法解锁 Vault，请检查主密码。',
        noDialog:'请打开 Vault 标签页进行解锁。',
        lockedAgain:'Vault 已锁定，未保存的输入已清除。',
        failed:'无法确认操作结果，请在 Vault 标签页中检查记录。',
        stale:'记录已更改或删除，请在 Vault 标签页中查看最新记录。',
        touchFailed:'Touch ID 验证未通过，请重试或使用主密码。',
      },
    }
    const shieldUiLocale = t => shieldUiText[uiLang(t)]

    function ShieldSettings({api,t,status,refresh,run,busy}) {
      const l=shieldUiLocale(t)
      const [feedback,setFeedback]=React.useState('')
      const options=status?.shield
      if (!status?.unlocked || !options) return null
      function toggle(name) {
        if (busy || (name!=='enabled' && !options.enabled)) return
        const next={enabled:!!options.enabled,autoSave:!!options.autoSave,warn:!!options.warn,[name]:!options[name]}
        void run('shield',async()=>{
          setFeedback('')
          try {
            const result=await api.configureShield(next)
            if (result?.[name]!==next[name]) throw Error()
            setFeedback('changed')
          } catch { setFeedback('settingsError') }
          finally { await refresh() }
        })
      }
      function control(name,label,note) {
        return h('div',{key:name},h('button',{
          type:'button',role:'switch','aria-checked':!!options[name],className:'hv_btn hv_switch',
          disabled:!!busy || (name!=='enabled' && !options.enabled),onClick:()=>toggle(name),
        },h('span',{className:'hv_switch_track','aria-hidden':true},null),label),
        h('p',{className:'hv_note'},note))
      }
      return h('section',{className:'hv_block','aria-label':'Vault Shield'},
        h('strong',null,'Vault Shield'),control('enabled',l.protect,options.enabled?l.hint:l.off),
        options.enabled && control('autoSave',l.autoSave,options.autoSave?l.autoHint:l.confirmHint),
        options.enabled && control('warn',l.warn,options.warn?l.warnHint:l.warnOff),
        feedback==='settingsError'?errorBox(l.settingsError):feedback && h('div',{className:'hv_notice',role:'status'},l.changed))
    }

    // No password in React state, parent forms, events sent to chat or callbacks.
    // The password input is only mounted inside the native modal dialog.
    function InlineUnlock({api,t,onUnlocked,onCancel}) {
      const l=shieldUiLocale(t)
      const [touch,setTouch]=React.useState(false)
      const [modal,setModal]=React.useState(false)
      const [busy,setBusy]=React.useState('')
      const [error,setError]=React.useState('')
      const dialog=React.useRef(null),input=React.useRef(null)
      const pending=React.useRef(false),live=React.useRef(false),finished=React.useRef(false)
      const unlocked=React.useRef(onUnlocked)
      React.useLayoutEffect(()=>{unlocked.current=onUnlocked},[onUnlocked])
      function clear() { if (input.current) input.current.value='' }
      function complete(explicit=false) {
        if (!live.current || finished.current) return
        finished.current=true;clear();setModal(false);setError('')
        unlocked.current(explicit)
      }
      React.useEffect(()=>{
        live.current=true
        let disposed=false, generation=0
        async function refresh() {
          if (disposed || pending.current || finished.current || document.hidden) return
          const current=++generation
          const state=await api.status().catch(()=>null)
          if (disposed || current!==generation || pending.current || finished.current) return
          if (state?.unlocked) return complete()
          setTouch(Boolean(state?.touchAvailable && state?.touchId))
        }
        void refresh()
        window.addEventListener('focus',refresh)
        return ()=>{disposed=true;live.current=false;window.removeEventListener('focus',refresh)}
      },[api])
      React.useLayoutEffect(()=>{
        if (!modal) return
        const node=dialog.current,field=input.current
        try {node.showModal();field.focus()}
        catch {clear();setModal(false);setError(l.noDialog);return}
        function redactPassword(){field.value=''}
        window.addEventListener('blur',redactPassword)
        document.addEventListener('visibilitychange',redactPassword)
        return ()=>{
          redactPassword()
          window.removeEventListener('blur',redactPassword)
          document.removeEventListener('visibilitychange',redactPassword)
          if (node.open) node.close()
        }
      },[modal,l])
      function dismiss() {
        if (pending.current) return
        clear();setError('');setModal(false)
      }
      async function unlock(method) {
        if (pending.current || finished.current) return
        if (method==='password' && (!dialog.current?.open || !input.current?.value)) {
          input.current?.focus();return
        }
        pending.current=true;setBusy(method);setError('')
        try {
          const result=method==='touch'?api.touchAccess('unlock'):api.unlock(input.current.value)
          clear()
          const state=await result
          if (!state?.unlocked) throw Error()
          complete(true)
        } catch {
          clear()
          if (live.current) setError(method==='touch'?l.touchFailed:l.passwordFailed)
        } finally {
          pending.current=false
          if (live.current) setBusy('')
        }
      }
      function stop(event){event.stopPropagation()}
      return h('div',{className:'hv_block','aria-busy':!!busy},
        h('p',{className:'hv_note'},l.locked),!modal && errorBox(error),
        h('div',{className:'hv_bar'},
          touch && h('button',{type:'button',className:'hv_btn hv_touch primary',disabled:!!busy,onClick:()=>void unlock('touch')},
            fingerprint(),t(busy==='touch'?'touchWait':'touchOpen')),
          h('button',{type:'button',className:touch?'hv_btn':'hv_btn primary',disabled:!!busy,
            onClick:()=>{setError('');setModal(true)}},l.usePassword),
          onCancel && h('button',{type:'button',className:'hv_btn',disabled:!!busy,onClick:()=>onCancel()},t('cancel'))),
        modal && h('dialog',{className:'hv_setup_dialog',ref:dialog,'aria-label':l.unlockTitle,
          onCancel:e=>{e.preventDefault();e.stopPropagation();dismiss()},onPaste:stop,onInput:stop,onKeyUp:stop,
          onKeyDown:e=>{
            e.stopPropagation()
            if (e.key==='Enter' && e.target===input.current && !e.nativeEvent.isComposing) {
              e.preventDefault();void unlock('password')
            }
          }},h('div',{className:'hv_card'},
            h('strong',null,l.unlockTitle),h('p',{className:'hv_note'},l.privateInput),
            h('label',{className:'hv_field'},h('span',{className:'hv_label'},t('masterPassword')),
              h('input',{ref:input,type:'password',form:'',autoComplete:'off',spellCheck:false,autoCorrect:'off',autoCapitalize:'none',
                className:'hv_input',disabled:!!busy})),
            errorBox(error),h('div',{className:'hv_bar'},
              h('button',{type:'button',className:'hv_btn primary',disabled:!!busy,onClick:()=>void unlock('password')},t(busy?'working':'unlock')),
              h('button',{type:'button',className:'hv_btn',disabled:!!busy,onClick:dismiss},t('cancel'))))))
    }

    function shieldAction(kind,label,onClick,disabled=false,title=label) {
      const path={
        edit:'M14 5l5 5M4 20l5-1L20 8a2.1 2.1 0 0 0 0-3l-1-1a2.1 2.1 0 0 0-3 0L5 15z',
        delete:'M3 6h18M9 6V3h6v3M5.5 6l1 13a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2l1-13M10 10v7m4-7v7',
        close:'M5 5l14 14M19 5L5 19',
      }[kind]
      return h('button',{type:'button',className:`hv_icon hv_${kind}`,title,'aria-label':label,disabled,onClick},
        h('svg',{width:16,height:16,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:1.75,strokeLinecap:'round',strokeLinejoin:'round','aria-hidden':true},h('path',{d:path})))
    }
    function ShieldReceipt(props) {
      const {id,revision}=props.entry
      const first=React.useRef({id,revision})
      return h(ShieldReceiptBody,{...props,key:`${id}:${revision}`,animate:first.current.id===id && first.current.revision===revision && !props.entry.reused})
    }
    function ShieldReceiptBody({api,t,entry,onChange,onRemove,onClose,animate}) {
      const l=shieldUiLocale(t)
      const [mode,setMode]=React.useState('')
      const [locked,setLocked]=React.useState(null)
      const [title,setTitle]=React.useState(entry.title)
      const [value,setValue]=React.useState('')
      const [error,setError]=React.useState('')
      const [busy,setBusy]=React.useState('')
      const pending=React.useRef(false)
      const live=React.useRef(false)
      React.useEffect(()=>{
        live.current=true
        const clear=()=>setValue('')
        window.addEventListener('blur',clear)
        document.addEventListener('visibilitychange',clear)
        return ()=>{
          live.current=false
          window.removeEventListener('blur',clear)
          document.removeEventListener('visibilitychange',clear)
        }
      },[])
      function close() {
        setMode('');setLocked(null);setTitle(entry.title);setValue('');setError('')
      }
      function requireAccess() {
        setValue('');setTitle(entry.title)
        setLocked(true)
      }
      async function credentialChanged() {
        if (!live.current || pending.current) return
        pending.current=true;setBusy('refresh');setError('')
        try {
          const {entries}=await api.list()
          if (!live.current) return
          const updated=entries.find(item=>item.id===entry.id)
          if (!updated || !Number.isSafeInteger(updated.revision) || updated.revision<entry.revision) return setError(l.stale)
          onChange({id:entry.id,title:updated.title,mask:entry.mask,revision:updated.revision})
        } catch { if(live.current)setError(l.failed) }
        finally {pending.current=false;if(live.current)setBusy('')}
      }
      // Check again at commit time. No edit or delete is replayed after an unlock.
      React.useEffect(()=>{
        if (!mode || locked || busy) return
        let cancelled=false,timer
        async function check() {
          const state=await api.status().catch(()=>null)
          if (cancelled || pending.current) return
          if (!state?.unlocked) {requireAccess();setError(l.lockedAgain)}
          else timer=setTimeout(check,1000)
        }
        timer=setTimeout(check,1000)
        return ()=>{cancelled=true;clearTimeout(timer)}
      },[api,mode,locked,busy,l])
      async function act(action) {
        if (pending.current) return
        pending.current=true;setBusy(action);setError('')
        if (action==='save') setValue('')
        try {
          if (action==='edit' || action==='delete') setMode(action)
          const state=await api.status()
          if (!live.current) return
          if (!state?.unlocked) {requireAccess();return}
          setLocked(null)
          if (action==='save' && mode==='edit') {
            const updated=await api.editShield({id:entry.id,revision:entry.revision,title:title.trim(),value})
            if (updated?.id!==entry.id || !Number.isSafeInteger(updated.revision) ||
                typeof updated.title!=='string' || typeof updated.mask!=='string') throw Error()
            if (live.current) {
              close()
              onChange({id:updated.id,title:updated.title,mask:updated.mask,revision:updated.revision})
            }
          } else if (action==='confirm' && mode==='delete') {
            await api.remove(entry.id,entry.revision)
            if (live.current) {close();onRemove()}
          }
        } catch (failure) {
          if (!live.current) return
          const reason=`${failure?.code} ${failure?.message}`
          if (/DSH_LINKED|Revoke DSH/i.test(reason)) {close();setError(l.revokeFirst)}
          else if (/STALE_ENTRY|NOT_FOUND|not found|record has changed/i.test(reason)) {close();setError(l.stale)}
          else if (/VAULT_LOCKED|vault is locked/i.test(reason)) {requireAccess();setError(l.lockedAgain)}
          else {close();setError(l.failed)}
        } finally {pending.current=false;if(live.current)setBusy('')}
      }
      function button(label,action,style='',disabled=false) {
        return h('button',{type:'button',className:`hv_btn ${style}`,disabled:!!busy || disabled,
          onClick:()=>action==='cancel'?close():void act(action)},label)
      }
      const cancel=button(t('cancel'),'cancel')
      const checking=busy==='edit' || busy==='delete'
      const changed=title.trim()!==entry.title || !!value
      return h('section',{className:'hv_receipt','aria-busy':!!busy},
        h('svg',{width:14,height:14,viewBox:'0 0 16 16',fill:'none',stroke:'currentColor',strokeWidth:1.35,strokeLinejoin:'round',
          style:{flex:'none',color:'var(--dsw-alias-label-tertiary)'},'aria-hidden':true},
          h('path',{d:'M8 1.25 14 3.5v4c0 3.35-2.45 5.85-6 7.25-3.55-1.4-6-3.9-6-7.25v-4Z'})),
        h('strong',{title:entry.title},entry.title),h('code',null,entry.mask),
        h('span',{className:'hv_notice hv_saved_badge',role:'status'},
          h('svg',{width:16,height:16,viewBox:'0 0 20 20',fill:'none',stroke:'currentColor',strokeWidth:1.9,strokeLinecap:'round',strokeLinejoin:'round','aria-hidden':true},
            h('circle',{cx:10,cy:10,r:8,opacity:0.45}),
            h('path',{className:animate?'hv_saved_check':undefined,pathLength:1,d:'M6 10l2.5 2.5L14 7'})),entry.reused?l.reused:l.saved),
        !mode && h('div',{className:'hv_bar hv_actions'},
          h(PrivateView,{api,t,id:entry.id}),
          entry.template==='api-key' && h(McpConnect,{api,t,id:entry.id,suggestion:entry.suggestion,onChanged:credentialChanged}),
          entry.template==='api-key' && !entry.suggestion && h(CredentialControl,{api,t,id:entry.id,onChanged:credentialChanged}),
          shieldAction('edit',t('edit'),()=>void act('edit'),!!busy),
          shieldAction('delete',t('remove'),()=>void act('delete'),!!busy),
          onClose && shieldAction('close',l.close,()=>onClose(),!!busy,l.closeHint)),
        error && h('div',{className:'hv_hint'},errorBox(error)),
        mode && h('div',{className:'hv_hint hv_block',onKeyDown:e=>{
          e.stopPropagation()
          if (!busy && e.key==='Escape') {e.preventDefault();close()}
        },onPaste:e=>e.stopPropagation()},
          checking?h('div',{role:'status'},t('working')):locked?h(InlineUnlock,{api,t,onUnlocked:()=>{setLocked(null);setError('')},onCancel:close})
          :mode==='delete'?h(React.Fragment,null,h('p',{className:'hv_note',role:'alert'},entry.reused?l.existing:'',l.confirm),
            h('div',{className:'hv_bar'},button(t('remove'),'confirm','danger'),cancel))
          :h('form',{className:'hv_form',autoComplete:'off',onSubmit:e=>{
            e.preventDefault();e.stopPropagation()
            if (title.trim() && changed && (!value || value.trim())) void act('save')
          }},field(t('fieldTitle'),title,setTitle,{maxLength:120,required:true,disabled:!!busy}),
            h('p',{className:'hv_note'},l.publicTitle),
            field(l.replace,value,setValue,{sensitive:true,multiline:['ssh-key','private-key'].includes(entry.template),disabled:!!busy,maxLength:65536}),
            h('div',{className:'hv_bar'},h('button',{type:'submit',className:'hv_btn primary',
              disabled:!!busy || !title.trim() || !changed || (!!value && !value.trim())},t(busy?'working':'save')),cancel))))
    }
