    const privateViewCSS=`
      .hv_saved_badge { display:inline-flex;align-items:center;gap:5px; }
      @keyframes hv_draw_tick { from {stroke-dashoffset:1} to {stroke-dashoffset:0} }
      @media (prefers-reduced-motion:no-preference) {
        .hv_saved_check { stroke-dasharray:1;animation:hv_draw_tick 480ms ease-out 1; }
      }
      .hv_private_eye { display:inline-flex;align-items:center;justify-content:center;gap:5px; }
      .hv_private_dialog .hv_private_value { white-space:pre-wrap;overflow-wrap:anywhere;resize:vertical;min-height:4em;max-height:30vh;font:13px/1.5 var(--ds-font-family-code,monospace); }
      .hv_private_dialog .hv_private_value[hidden] {display:none;}
    `
    const privateText={
      ru:{open:'Личный просмотр',show:'Показать на 15 с',field:'Поле',note:'Значение отобразится на экране, но не отправится в чат.',
        record:'Запись',choose:'Выберите запись',empty:'В хранилище нет записей.',visible:'Показано на 15 с',
        failed:'Не удалось открыть поле. Проверьте запись в Vault.',stale:'Запись изменилась. Откройте её заново.',closed:'Закрыть'},
      en:{open:'Private view',show:'Show for 15 s',field:'Field',note:'The value appears on screen but is not sent to chat.',
        record:'Entry',choose:'Choose an entry',empty:'No entries in Vault.',visible:'Visible for 15 s',
        failed:'Could not open this field. Check the entry in Vault.',stale:'Entry changed. Open it again.',closed:'Close'},
      zh:{open:'私密查看',show:'显示 15 秒',field:'字段',note:'内容会显示在屏幕上，但不会发送到聊天中。',
        record:'记录',choose:'选择记录',empty:'Vault 中暂无记录。',visible:'将在 15 秒后隐藏',
        failed:'无法打开此字段，请在 Vault 中检查记录。',stale:'记录已更改，请重新打开。',closed:'关闭'},
    }
    function privateClick(event) {
      return event?.isTrusted===true && event.type==='click' && event.nativeEvent?.isTrusted!==false
    }
    function privateEntry(entries,id) {
      const entry=entries.find(e=>e.id===id)
      if (!entry || !Number.isSafeInteger(entry.revision) || !Array.isArray(entry.fields) || !entry.fields.length) throw Error('Unavailable')
      return {id,title:entry.title,revision:entry.revision,fields:entry.fields.map(({name,label})=>({name,label}))}
    }
    // Return only a decision. A field value never travels through chat state, callbacks or logs.
    async function privateAction(event,action,api,entry,name,current,field,write) {
      if (!privateClick(event) || !current() || !entry?.fields.some(f=>f.name===name) || !['show','copy'].includes(action)) return 'ignored'
      const state=await api.status()
      if (!current()) return 'ignored'
      if (!state?.unlocked) return 'locked'
      const item=await api.reveal(entry.id,name,entry.revision)
      if (!current()) return 'ignored'
      if (item?.revision!==entry.revision || typeof item.value!=='string') return 'stale'
      const fresh=await api.status()
      if (!current()) return 'ignored'
      if (!fresh?.unlocked || fresh.vaultId!==state.vaultId || fresh.accessEpoch!==state.accessEpoch) return 'locked'
      if (fresh.openRevision!==state.openRevision) return 'stale'
      if (action==='show') {field.value=item.value;return 'shown'}
      await write(item.value,fresh.clipboardSeconds)
      return 'copied'
    }
    function PrivateView(props) {
      return h(PrivateViewBody,{...props,key:props.id})
    }
    function PrivateViewBody({api,t,id,onClose,caption}) {
      const l=privateText[uiLang(t)]
      const [opened,setOpened]=React.useState(false),[entry,setEntry]=React.useState(null)
      const [choices,setChoices]=React.useState(null)
      const [locked,setLocked]=React.useState(false),[busy,setBusy]=React.useState(false)
      const [name,setName]=React.useState(''),[shown,setShown]=React.useState(false)
      const [error,setError]=React.useState(''),[notice,setNotice]=React.useState('')
      const dialog=React.useRef(null),field=React.useRef(null),timer=React.useRef(null)
      const sequence=React.useRef(0),working=React.useRef(false)
      function hide() {
        ++sequence.current;clearTimeout(timer.current)
        if(field.current)field.current.value=''
        working.current=false;setBusy(false);setShown(false);setNotice('')
      }
      function close(){hide();setEntry(null);setChoices(null);setName('');setError('');setLocked(false);setOpened(false);onClose?.()}
      function requireUnlock(){hide();setEntry(null);setChoices(null);setName('');setError('');setLocked(true)}
      function choose(meta){hide();setError('');setEntry(meta);setName(meta?.fields[0].name??'')}
      async function load() {
        hide();setLocked(false);setError('')
        const check=sequence.current
        try {
          const state=await api.status()
          if(check!==sequence.current)return
          if(!state?.unlocked)return requireUnlock()
          const {entries}=await api.list()
          if(check!==sequence.current)return
          if(id==null)setChoices(entries.map(e=>privateEntry([e],e.id)))
          else choose(privateEntry(entries,id))
        } catch { if(check===sequence.current)setError(l.failed) }
      }
      React.useLayoutEffect(()=>{
        if(!opened)return
        const node=dialog.current
        try {node.showModal()} catch {setOpened(false);setError(l.failed);return}
        void load()
        const clear=()=>{if(field.current)hide()}
        window.addEventListener('blur',clear)
        document.addEventListener('visibilitychange',clear)
        return ()=>{
          ++sequence.current;clearTimeout(timer.current);working.current=false
          window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear)
          if(field.current)field.current.value=''
          if(node.open)node.close()
        }
      },[opened,api,id])
      React.useEffect(()=>{
        if(!opened || (!entry && !choices))return
        let live=true,watch
        async function poll(){
          const state=await api.status().catch(()=>null)
          if(!live)return
          if(!state?.unlocked)return requireUnlock()
          watch=setTimeout(poll,750)
        }
        watch=setTimeout(poll,750)
        return ()=>{live=false;clearTimeout(watch)}
      },[api,opened,entry,choices])
      async function act(event,action) {
        if(!privateClick(event)||working.current||!field.current||!entry)return
        hide();setError('');working.current=true;setBusy(true)
        const check=sequence.current
        const current=()=>check===sequence.current && dialog.current?.open && !!field.current && !document.hidden && document.hasFocus()
        async function copy(value,seconds){
          await navigator.clipboard.writeText(value)
          const failed=()=>{if(current())setError(t('clipFailed'))}
          void scheduleClear(value,seconds,failed).catch(failed)
        }
        try {
          const result=await privateAction(event,action,api,entry,name,current,field.current,copy)
          if(!current())return
          if(result==='locked')return requireUnlock()
          if(result==='stale'){hide();setEntry(null);setChoices(null);setError(l.stale);return}
          if(result==='shown'){setShown(true);timer.current=setTimeout(hide,15000)}
          if(result==='copied')setNotice(t('copied'))
        } catch {if(current()){hide();setError(action==='copy'?t('copyError'):l.failed)}}
        finally {if(check===sequence.current){working.current=false;setBusy(false)}}
      }
      const stop=e=>e.stopPropagation()
      const block=e=>{e.preventDefault();e.stopPropagation()}
      return h(React.Fragment,null,
        h('button',{type:'button',className:'hv_btn small hv_private_eye',title:l.open,'aria-label':l.open,'aria-haspopup':'dialog',
          onClick:e=>{if(privateClick(e)){setError('');setOpened(true)}}},
          h('svg',{width:18,height:18,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:1.75,'aria-hidden':true},
            h('path',{d:'M2 12Q12 -3 22 12Q12 27 2 12Z'}),h('circle',{cx:12,cy:12,r:3})),caption||null),
        !opened && errorBox(error),
        opened && h('dialog',{className:'hv_setup_dialog hv_private_dialog',ref:dialog,'aria-label':l.open,
          onCancel:e=>{block(e);close()},onKeyDown:stop,onKeyUp:stop,onPaste:stop,onCopy:block,onCut:block,onDragStart:block},
          h('div',{className:'hv_card'},h('div',{className:'hv_line'},h('strong',null,l.open),
            h('button',{type:'button',className:'hv_btn small',onClick:close},l.closed)),
            errorBox(error),notice&&h('p',{className:'hv_notice',role:'status'},notice),
            choices && (choices.length?h('label',{className:'hv_field'},l.record,
              h('select',{className:'hv_input',disabled:busy,value:entry?.id??'',onChange:e=>choose(choices.find(item=>item.id===e.target.value)??null)},
                h('option',{value:'',disabled:true},l.choose),
                choices.map(item=>h('option',{key:item.id,value:item.id},`${item.title} · ${item.id.slice(-6)}`))))
              :h('p',{className:'hv_note'},l.empty)),
            locked?h(InlineUnlock,{api,t,onUnlocked:()=>void load(),onCancel:close})
            :entry?h(React.Fragment,null,
              !choices && h('bdi',null,entry.title),h('p',{className:'hv_note',role:'status'},shown?l.visible:l.note),
              h('label',{className:'hv_field'},l.field,h('select',{className:'hv_input',disabled:busy,value:name,
                onChange:e=>{hide();setError('');setName(e.target.value)}},entry.fields.map(f=>h('option',{key:f.name,value:f.name},fieldLabel(t,f))))),
              h('textarea',{ref:field,hidden:!shown,readOnly:true,spellCheck:false,autoComplete:'off',form:'',translate:'no',
                className:'hv_area hv_private_value','aria-label':fieldLabel(t,entry.fields.find(f=>f.name===name))}),
              h('div',{className:'hv_bar'},
                h('button',{type:'button',className:'hv_btn primary',disabled:busy,onClick:e=>shown?hide():void act(e,'show')},shown?t('hide'):l.show),
                h('button',{type:'button',className:'hv_btn',disabled:busy,onClick:e=>void act(e,'copy')},t('copy'))))
            :!error&&!choices&&h('p',{role:'status'},t('loading')))))
    }
