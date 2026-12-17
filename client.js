// Hybrid Vault: a management tab and one inline card per conversation request.
window.__ModuleLoader__.load({
  id: 'hybrid-vault',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const NS = 'hybrid-vault'

    const EN = {
      tab: 'Vault',
      setupFirst:'Set up Vault to save your first secret.', upgradeFirst:'Upgrade the legacy vault on the Vault tab first.',
      switchForm:'Changing the template will clear what you entered. Continue?',
      title: 'Hybrid Vault',
      lock: 'Lock', locked: 'Vault locked', loading: 'Loading…',
      unlockHint: 'Unlock to view your secrets.', lockedAdd: 'You can add a new secret without unlocking. Unlock to view or edit saved records.',
      deviceHint: 'Legacy vault · Read-only access with the local device key.',
      readOnly: 'Read only', unavailable: 'Cannot open this vault. Check the file or restore a backup.',
      invalidPassword: 'Incorrect master password or damaged vault key.', mismatch: 'The passwords do not match.',
      auditError: 'The audit log is unavailable. Check storage permissions.', stale: 'This entry has changed. Close the editor and reopen it.',
      staleRead:'The entry changed. Reopen it and try again. Nothing was shown or copied.',
      historyError:'Chat card history is unavailable. You can still manage secrets on the Vault tab.',
      cardLoadError:'Could not load this card. Retry to check its status.', requestDeleted:'Entry deleted',
      duplicate: 'This name is in use. Choose another or edit the existing entry.',
      invalidFields: 'Enter a name and a value for each field. Field names must be distinct.',
      copy: 'Copy', copied: 'Copied to the system clipboard', copyError: 'Clipboard unavailable. Check app permissions.',
      fieldKey: 'Key', custom: 'Custom', extra: 'Add field', drop: 'Remove field', multiline: 'Multiline',
      fieldLabel: 'Field label', keep: 'Leave a value blank to keep it. Names and field labels are visible to the agent.',
      publicLabels: 'Names and field labels are visible to the agent. Do not put secrets in them.',
      noMatches: 'No matching secrets', removed: 'Deleted', clear: 'Clear search',
      access: 'Show for 15 seconds', details: 'Details', less: 'Close', working: 'Working…',
      unlock: 'Unlock',
      masterPassword: 'Master password',
      confirmPassword: 'Confirm password',
      create: 'Create vault',
      createHint: 'Choose a master password of at least 8 characters. There is no recovery: the password is not stored anywhere.',
      noVault: 'No vault yet',
      add: 'Add secret',
      edit: 'Edit',
      remove: 'Delete',
      reveal: 'Show value',
      hide: 'Hide',
      security:'Security', migrate:'Upgrade vault', migrateHint:'Enable saving new secrets while locked. Set and confirm a password for the new format. A backup of the old vault will be kept.',
      cleanup:'Keychain unlock is disabled, but the old system entry could not be removed.',
      legacyRisk:'Your old device key can still open the backup. Keep both in a secure place.',
      keyOn:'Enable Keychain', keyOff:'Disconnect Keychain', keyOpen:'Unlock with Keychain', keyError:'Keychain access unavailable. Use the master password.',
      keyHint:'Optional macOS authentication. Your master password remains available.', keyMissing:'Keychain requires a supported signed macOS helper. Password unlock is available.',
      touchOpen:'Unlock with Touch ID', touchOn:'Enable Touch ID', touchOff:'Disable Touch ID', touchWait:'Waiting for Touch ID…',
      touchSetup:'Set up Touch ID', touchFirst:'First unlock with your master password. Then switch on Touch ID in Vault settings.',
      origin:'Restrict to HTTPS origin (optional)', originError:'Enter an HTTPS origin without path, credentials or query, e.g. https://api.example.com.',
      clipFailed:'Clipboard could not be cleared. Clear it manually.',
      touchUnavailable:'Unavailable here. Experimental support requires native Apple Silicon Desktop, macOS 13+, an enrolled fingerprint and a working helper.',
      touchBeta:'Experimental', touchForget:'Remove saved enrollment',
      touchHint:'Use Touch ID on this Mac. Keep your master password: you’ll need it if your saved fingerprints change.',
      touchEnabled:'Touch ID is set up. If your fingerprints change, unlock with your master password, then disable and re-enable Touch ID.', touchDisabled:'Touch ID disabled.',
      touchMissing:'Touch ID is set up but unavailable on this Mac. Use your master password.', touchError:'Touch ID did not unlock the vault. Use your master password. If your fingerprints changed, set up Touch ID again.',
      touchChangeError:'Could not change the Touch ID setting. Your master password still works.',
      upgraded:'Vault upgraded. You can now save while locked.', continuedFallback:'Saved. Return to this task manually if needed.',
      cancel: 'Cancel',
      save: 'Save',
      saving: 'Saving…',
      saved: 'Saved', resumeTask: 'Continue',
      search: 'Search secrets',
      empty: 'No secrets yet. Add one, or let the agent open a secure form.',
      fieldTitle: 'Name',
      fieldApiUrl: 'API URL',
      fieldApiKey: 'API key',
      fieldUsername: 'Username',
      fieldPassword: 'Password',
      fieldValue: 'Value',
      template: 'Form',
      templateKeyValue: 'Key / value',
      templateApiKey: 'API key',
      templateApiUrlKey: 'API URL + key',
      templateUsernamePassword: 'Username + password',
      required: 'Required',
      removeConfirm: 'Delete this secret? This cannot be undone.',
      requestTitle: 'Secure input',
      requestSave: 'Save to vault',
      requestUnavailable: 'This form is no longer available. Ask the agent to create a new one.',
      preparing: 'Preparing a secure form…',
      requestDismissed: 'Dismissed', requestExpired: 'Form expired', retry: 'Retry',
      vaultLockedShort: 'Unlock Hybrid Vault in the Vault tab.',
      insertFailed: 'The draft changed or the composer is busy. Reopen the picker and try again.',
      done: 'Done',
      dismiss: 'Dismiss',
      error: 'Something went wrong',

    }

    const RU = {
      tab: 'Хранилище',
      setupFirst:'Настройте Vault, чтобы сохранить первый секрет.', upgradeFirst:'Обновите старый формат на вкладке «Хранилище».',
      switchForm:'При смене формы введённые значения будут очищены. Продолжить?',
      title: 'Hybrid Vault',
      lock: 'Заблокировать', locked: 'Хранилище заблокировано', loading: 'Загрузка…',
      unlockHint: 'Разблокируйте хранилище для просмотра записей.', lockedAdd: 'Новый секрет можно добавить без пароля. Для просмотра и изменения записей разблокируйте хранилище.',
      deviceHint: 'Старая версия хранилища · Ключ устройства даёт доступ только для чтения.',
      readOnly: 'Только чтение', unavailable: 'Не удалось открыть хранилище. Проверьте файл или восстановите резервную копию.',
      invalidPassword: 'Неверный мастер-пароль или повреждён ключ хранилища.', mismatch: 'Пароли не совпадают.',
      auditError: 'Журнал аудита недоступен. Проверьте права на запись.', stale: 'Запись изменилась. Закройте редактор и откройте запись заново.',
      staleRead:'Запись изменилась. Откройте её заново и повторите действие. Значение не показано и не скопировано.',
      historyError:'История карточек чата недоступна. Секретами по-прежнему можно управлять на вкладке Vault.',
      cardLoadError:'Не удалось загрузить карточку. Повторите запрос, чтобы проверить её статус.', requestDeleted:'Запись удалена',
      duplicate: 'Это название занято. Выберите другое или измените существующую запись.',
      invalidFields: 'Укажите название и заполните поля. Названия полей не должны повторяться.',
      copy: 'Копировать', copied: 'Скопировано в системный буфер обмена', copyError: 'Буфер обмена недоступен. Проверьте разрешения приложения.',
      fieldKey: 'Ключ', custom: 'Своя форма', extra: 'Добавить поле', drop: 'Убрать поле', multiline: 'Несколько строк',
      fieldLabel: 'Название поля', keep: 'Пустое поле сохранит прежнее значение. Название и подписи полей видны агенту.',
      publicLabels: 'Название и подписи полей видны агенту. Не указывайте в них секреты.',
      noMatches: 'Ничего не найдено', removed: 'Удалено', clear: 'Очистить поиск',
      access: 'Показать на 15 секунд', details: 'Подробнее', less: 'Свернуть', working: 'Подождите…',
      unlock: 'Разблокировать',
      masterPassword: 'Мастер-пароль',
      confirmPassword: 'Повторите пароль',
      create: 'Создать хранилище',
      createHint: 'Придумайте мастер-пароль не короче 8 символов. Восстановления нет: пароль нигде не хранится.',
      noVault: 'Хранилища ещё нет',
      add: 'Добавить секрет',
      edit: 'Изменить',
      remove: 'Удалить',
      reveal: 'Показать значение',
      hide: 'Скрыть',
      security:'Безопасность', migrate:'Обновить хранилище', migrateHint:'Чтобы добавлять секреты при блокировке, задайте и подтвердите пароль для нового формата. Резервная копия старого хранилища сохранится.',
      cleanup:'Вход через Связку ключей отключён, но старую системную запись удалить не удалось.',
      legacyRisk:'Старый ключ устройства по-прежнему открывает резервную копию. Храните их в защищённом месте.',
      keyOn:'Подключить Связку ключей', keyOff:'Отключить Связку ключей', keyOpen:'Открыть через Связку ключей', keyError:'Связка ключей недоступна. Используйте мастер-пароль.',
      keyHint:'Дополнительный вход через macOS. Мастер-пароль остаётся резервным способом.', keyMissing:'Для Связки ключей нужен подписанный компонент macOS. Доступен вход по паролю.',
      touchOpen:'Разблокировать через Touch ID', touchOn:'Включить Touch ID', touchOff:'Отключить Touch ID', touchWait:'Ожидаем Touch ID…',
      touchSetup:'Настроить Touch ID', touchFirst:'Сначала войдите по мастер-паролю. Затем включите Touch ID в настройках Vault.',
      origin:'Разрешённый HTTPS-сервис (необязательно)', originError:'Укажите HTTPS-адрес без пути, учётных данных и параметров, например https://api.example.com.',
      clipFailed:'Не удалось очистить буфер обмена. Очистите его вручную.',
      touchUnavailable:'Недоступно. Нужны Desktop для Apple Silicon, macOS 13+, настроенный отпечаток и рабочий компонент Vault.',
      touchBeta:'Экспериментально', touchForget:'Удалить привязку Touch ID',
      touchHint:'Используйте Touch ID на этом Mac. Сохраните мастер-пароль: он понадобится, если вы измените набор отпечатков.',
      touchEnabled:'Touch ID настроен. Если набор отпечатков изменится, войдите по мастер-паролю, затем отключите и снова включите Touch ID.', touchDisabled:'Touch ID отключён.',
      touchMissing:'Touch ID настроен, но недоступен на этом Mac. Используйте мастер-пароль.', touchError:'Не удалось разблокировать через Touch ID. Введите мастер-пароль. Если набор отпечатков изменился, настройте Touch ID заново.',
      touchChangeError:'Не удалось изменить настройку Touch ID. Мастер-пароль по-прежнему действует.',
      upgraded:'Хранилище обновлено. Теперь можно добавлять секреты при блокировке.', continuedFallback:'Сохранено. При необходимости продолжите задачу вручную.',
      cancel: 'Отмена',
      save: 'Сохранить',
      saving: 'Сохраняем…',
      saved: 'Сохранено', resumeTask: 'Продолжить',
      search: 'Поиск секретов',
      empty: 'Секретов пока нет. Добавьте вручную или попросите агента открыть защищённую форму.',
      fieldTitle: 'Название',
      fieldApiUrl: 'API URL',
      fieldApiKey: 'API-ключ',
      fieldUsername: 'Логин',
      fieldPassword: 'Пароль',
      fieldValue: 'Значение',
      template: 'Форма',
      templateKeyValue: 'Ключ / значение',
      templateApiKey: 'API-ключ',
      templateApiUrlKey: 'API URL + ключ',
      templateUsernamePassword: 'Логин + пароль',
      required: 'Обязательно',
      removeConfirm: 'Удалить секрет? Действие необратимо.',
      requestTitle: 'Безопасный ввод',
      requestSave: 'Сохранить в хранилище',
      requestUnavailable: 'Форма больше недоступна. Попросите агента создать новую.',
      preparing: 'Готовим защищённую форму…',
      requestDismissed: 'Отклонено', requestExpired: 'Срок действия формы истёк', retry: 'Повторить',
      vaultLockedShort: 'Откройте вкладку «Хранилище» и разблокируйте её.',
      insertFailed: 'Черновик изменился или композер занят. Откройте выбор заново и повторите.',
      done: 'Готово',
      dismiss: 'Отклонить',
      error: 'Произошла ошибка',

    }

    const CSS = `
      .hv_root, .hv_pending { color:var(--dsw-alias-label-primary); font-size:13px; line-height:1.5; box-sizing:border-box; overflow-wrap:anywhere; }
      .hv_root { width:100%; max-width:860px; height:100%; overflow:auto; margin:auto; padding:22px clamp(14px,4%,36px) 48px; isolation:isolate; }
      .hv_root > * + * { margin-top:14px; }
      .hv_root h2, .hv_root h3 { margin:0; font-weight:600; font-size:14px; }
      .hv_root h2 { font-size:19px; letter-spacing:-.4px; }
      .hv_bar, .hv_line { display:flex; align-items:center; flex-wrap:wrap; gap:8px; min-width:0; }
      .hv_line { justify-content:space-between; }
      .hv_card, .hv_pending, .hv_group { display:flex; flex-direction:column; gap:12px; min-width:0; padding:16px; border:1px solid var(--dsw-alias-border-l1); border-radius:var(--dsw-radius-lg,12px); background:var(--dsw-alias-card-fill); }
      .hv_group { padding:0; gap:0; }
      .hv_pending { margin:8px 0; }
      .hv_welcome { margin:6px 0; padding:10px 14px; gap:8px; }
      .hv_setup_dialog { color:var(--dsw-alias-label-primary); background:var(--dsw-alias-card-fill); border:0; border-radius:14px; width:min(420px,90vw); padding:0; max-height:85vh; overflow:auto; margin:auto; }
      .hv_setup_dialog::backdrop { background:color-mix(in srgb,var(--dsw-alias-label-primary) 24%,transparent); }
      .hv_setup_dialog .hv_card { padding:22px; }
      .hv_receipt { display:flex; align-items:center; gap:8px; padding:6px 10px; margin:6px 0; border-radius:8px; border:1px solid var(--dsw-alias-border-l1); font-size:12px; line-height:18px; }
      .hv_receipt strong { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-weight:500; }
      .hv_receipt span { flex:none; }
      .hv_receipt { flex-wrap:wrap; }
      .hv_receipt .hv_hint { flex-basis:100%; }
      .hv_auth { max-width:440px; margin:clamp(20px,7vh,80px) auto 0; }
      .hv_filters .hv_input { width:auto; max-width:100%; padding:6px 8px; font-size:12px; }
      .hv_filter_tags { display:flex; flex-wrap:wrap; gap:6px; }
      .hv_filter_tags .hv_bar { flex:1 1 152px; max-width:240px; flex-wrap:nowrap; gap:3px; }
      .hv_org { display:grid; gap:10px; min-width:0; border-top:1px solid var(--dsw-alias-border-l1); padding-top:10px; }
      .hv_name .hv_due { color:var(--dsw-alias-link); }
      .hv_name .hv_expired { color:var(--dsw-alias-state-error-primary); }
      .hv_card.hv_settings { padding:0; gap:0; }
      .hv_settings > .hv_btn { width:100%; padding:11px 14px; border:0; text-align:start; font-size:13px; }
      .hv_settings_body { display:grid; gap:12px; min-width:0; padding:0 14px 14px; }
      .hv_settings .hv_idle { width:auto; padding:5px 8px; }
      .hv_settings .hv_meta { font-weight:400; }
      .hv_btn.hv_touch { display:inline-flex; align-items:center; justify-content:center; gap:9px; min-height:44px; font-size:14px; }
      .hv_touch svg { flex:none; }
      .hv_switch { display:inline-flex; gap:9px; align-items:center; }
      .hv_switch_track { box-sizing:border-box; width:32px; height:18px; border-radius:12px; background:var(--dsw-alias-label-secondary); padding:3px; }
      .hv_switch_track::before { content:''; display:block; width:12px; height:12px; background:var(--dsw-alias-card-fill); border-radius:50%; }
      .hv_switch[aria-checked=true] .hv_switch_track { background:var(--dsw-alias-link); }
      .hv_switch[aria-checked=true] .hv_switch_track::before { transform:translateX(14px); }
      .hv_row { padding:12px 14px; min-width:0; }
      .hv_row + .hv_row { border-top:1px solid var(--dsw-alias-border-l1); }
      .hv_name { flex:1 1 170px; min-width:0; text-align:start; border:none; background:transparent; color:inherit; font:inherit; padding:0; cursor:pointer; }
      .hv_name strong,.hv_name small { display:block; overflow-wrap:anywhere; }
      .hv_name strong { font-weight:550; }
      .hv_name:hover strong { color:var(--dsw-alias-link); }
      .hv_name small,.hv_meta,.hv_note,.hv_label,.hv_empty { font-size:12px; color:var(--dsw-alias-label-secondary); }
      .hv_note { margin:0; }
      .hv_empty { padding:30px 12px; text-align:center; }
      .hv_value { margin-top:12px; display:flex; gap:10px; align-items:center; flex-wrap:wrap; }
      .hv_value code { display:block; white-space:pre-wrap; overflow-wrap:anywhere; font:12px var(--ds-font-family-code,monospace); max-height:8em; overflow:auto; }
      .hv_fill { min-width:0; flex:1 1 180px; }
      .hv_btn { color:var(--dsw-alias-label-primary); font:inherit; font-size:12px; line-height:18px; font-weight:500; cursor:pointer; border:1px solid var(--dsw-alias-border-l1); padding:6px 12px; background:transparent; border-radius:var(--dsw-radius-sm,7px); }
      .hv_btn.small { border-color:transparent; padding:4px 7px; }
      .hv_btn.primary { background:color-mix(in srgb,var(--dsw-alias-link) 10%,transparent); color:var(--dsw-alias-link); border-color:color-mix(in srgb,var(--dsw-alias-link) 32%,transparent); }
      .hv_btn.danger,.hv_err,.hv_warn { color:var(--dsw-alias-state-error-primary); }
      .hv_btn:not(.primary):enabled:hover { background:var(--dsw-alias-interactive-bg-hover); }
      .hv_btn.primary:enabled:hover { opacity:.84; }
      .hv_btn:disabled,.hv_input:disabled,.hv_area:disabled { opacity:.5; cursor:default; }
      .hv_form { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr)); gap:12px; align-items:end; }
      .hv_field { display:flex; flex-direction:column; gap:5px; font-size:13px; min-width:0; }
      .hv_field.wide { grid-column:1/-1; }
      .hv_input,.hv_area { box-sizing:border-box; min-width:0; width:100%; padding:8px 10px; border-radius:var(--dsw-radius-sm,7px); border:1px solid var(--dsw-alias-border-l1); background:var(--dsw-alias-card-fill); color:var(--dsw-alias-label-primary); font:inherit; }
      .hv_area { min-height:72px; resize:vertical; }
      .hv_input:focus,.hv_area:focus,.hv_btn:focus-visible,.hv_name:focus-visible { outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary)); outline-offset:1px; }
      .hv_notice,.hv_err,.hv_warn { font-size:12px; line-height:1.5; }
      .hv_notice { color:var(--dsw-alias-link); }
      .hv_block { display:grid; gap:7px; padding-top:10px; border-top:1px solid var(--dsw-alias-border-l1); }
      .hv_bar input[type=checkbox] { accent-color:var(--dsw-alias-state-business-primary); }
    `

    function localeId(ctx) {
      try {
        const snap = typeof ctx.locale.getLocale === 'function' ? ctx.locale.getLocale() : ctx.locale.getSnapshot()
        return String((snap && (snap.active || snap.id || snap.locale)) || 'en')
      } catch {
        return 'en'
      }
    }

    function makeT(ctx) {
      const dict = () => (localeId(ctx).toLowerCase().startsWith('ru') ? RU : EN)
      function t(key, fallback) {
        return dict()[key] || fallback || key
      }
      t.locale=()=>localeId(ctx)
      return t
    }

    function makeApi(ctx) {
      // The Host methods are plain JavaScript without Typert compiler metadata,
      // so the Gateway's SRC fallback uses each method's single parameter name
      // as the wire field inside `args`. Keep this map in sync with
      // lib/remote.mjs: renaming a Host parameter breaks the panel.
      const WIRE = {
        status: null,
        init: 'password',
        unlock: 'password',
        lock: null,
        list: null,
        migrate: 'password', keyAccess:'action', touchAccess:'action',
        changePassword:'request', setIdle:'minutes', choices:'request', selectRequest:'request',
        activity:null, backup:null, previewBackup:'request', importBackup:'request', setClipboard:'seconds',
        welcome:null, deferWelcome:null,
        save: 'entry',
        remove: 'request',
        reveal: 'request',
        dismissRequest: 'request',
        pendingRequest: 'request',
        submitRequest: 'request',
        resumeRequest: 'request',
      }

      function call(method, value) {
        const field = WIRE[method]
        const args = field && value !== undefined ? { [field]: value } : {}
        return ctx.connection.rpc.call('/api', `hybridVault/${method}`, { args }).then(
          (response) => {
            if (response && response.ok) return response.value
            const error = new Error(response?.error?.message ?? 'hybrid vault remote call failed')
            error.code = response?.error?.code ?? 'REMOTE_FAILED'
            throw error
          },
          (failure) => {
            const text = String(failure?.message ?? failure ?? '')
            if (/404/.test(text)) {
              const error = new Error(text)
              error.code = 'HOST_NOT_LOADED'
              throw error
            }
            throw failure
          },
        )
      }

      // Share only terminal UI metadata across remounts, never input values.
      const receipts = new Map()
      const listeners = new Set()
      const setupListeners=new Set()
      function notifySetup() { for (const listener of setupListeners) listener() }
      function publish(key,receipt) {
        receipts.set(key,receipt)
        for (const listener of listeners) listener()
      }
      // Revalidate metadata without replaying a write. Never let a delayed
      // refresh bring back a form or a previously consumed Continue button.
      async function refreshReceipt({sessionId,id}) {
        const key = JSON.stringify([sessionId,id])
        const prior = receipts.get(key)
        if (!prior?.canResume) return
        const {request:row} = await call('pendingRequest',{sessionId,id})
        if (receipts.get(key)!==prior) return
        if (row?.id===id && row.status==='expired') {
          publish(key,{...prior,canResume:false,manual:true})
          return
        }
        if (row?.id!==id || row.sessionId!==sessionId || row.status!=='completed') throw Error('Invalid receipt')
        if (row.deleted || !row.canResume) publish(key,{...prior,canResume:false,deleted:row.deleted===true,stale:row.stale===true})
        else if (!!row.needsUnlock!==!!prior.needsUnlock) publish(key,{...prior,needsUnlock:!!row.needsUnlock})
      }
      async function formCall(method, args) {
        const key = JSON.stringify([args.sessionId,args.id])
        if (receipts.has(key)) return {request:receipts.get(key)}
        let response
        try { response = await call(method,args) }
        catch (failure) {
          if (method === 'pendingRequest') throw failure
          const check = await call('pendingRequest',{sessionId:args.sessionId,id:args.id})
          if (check.request?.status==='pending') throw failure
          response = check
        }
        const row = response?.request
        if (!receipts.has(key) && row?.id===args.id && row.sessionId===args.sessionId &&
            ['completed','dismissed'].includes(row.status)) {
          publish(key,{id:row.id,status:row.status,title:row.title,
            ...(row.selected===true?{selected:true}:{}),...(row.needsUnlock?{needsUnlock:true}:{}),...(row.stale?{stale:true}:{}),
            ...(row.deleted===true?{deleted:true}:row.canResume===true?{canResume:true}:{})})
        }
        return receipts.has(key) ? {request:receipts.get(key)} : response
      }
      return {
        subscribe: listener => { listeners.add(listener); return () => listeners.delete(listener) },
        receipt: (sessionId,id) => receipts.get(JSON.stringify([sessionId,id])),
        refreshReceipt,
        async resumeRequest({sessionId,id}) {
          const key = JSON.stringify([sessionId,id])
          const receipt = receipts.get(key)
          if (!receipt?.canResume || receipt.status !== 'completed') return
          publish(key,{...receipt,canResume:false})
          const result = await call('resumeRequest',{sessionId,id}).catch(()=>null)
          if (!result?.continued) {
            const {request:row} = await call('pendingRequest',{sessionId,id}).catch(()=>({}))
            const deleted = row?.id===id && row.sessionId===sessionId && row.status==='completed' && row.deleted===true
            const stale=row?.id===id && row.sessionId===sessionId && row.stale===true
            if (row?.id===id && row.sessionId===sessionId && row.needsUnlock && row.canResume) publish(key,{...receipt,needsUnlock:true})
            else publish(key,{...receipt,canResume:false,deleted,stale,manual:!deleted && !stale})
          }
        },
        status: () => call('status'),
        welcome:()=>call('welcome'),
        deferWelcome:async()=>{await call('deferWelcome');notifySetup()},
        onSetup:fn=>{setupListeners.add(fn);return ()=>setupListeners.delete(fn)},
        init: async password=>{
          try { return await call('init',password) }
          finally { notifySetup() }
        },
        unlock: (password) => call('unlock', password),
        lock: () => call('lock'),
        list: () => call('list'),
        migrate: password => call('migrate',password), keyAccess: action => call('keyAccess',action),
        touchAccess: action => call('touchAccess',action),
        changePassword: request => call('changePassword',request),
        setIdle: minutes => call('setIdle',minutes),
        activity:()=>call('activity'), backup:()=>call('backup'),
        previewBackup:request=>call('previewBackup',request), importBackup:request=>call('importBackup',request),
        setClipboard:seconds=>call('setClipboard',seconds),
        choices: request => call('choices',request),
        selectRequest: request => formCall('selectRequest',request),
        save: (entry) => call('save', entry),
        remove: (id,revision) => call('remove', {id,revision}),
        reveal: (id,field) => call('reveal', {id,field}),
        dismissRequest: request => formCall('dismissRequest',request),
        pendingRequest: request => formCall('pendingRequest',request),
        submitRequest: request => formCall('submitRequest',request),
      }
    }

    function formatTime(value) {
      if (!value) return '—'
      const date = new Date(value)
      return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString()
    }

    /** Text carried by a settled tool result, whichever shape the record has. */
    function resultText(block) {
      if (!block || typeof block !== 'object') return ''
      const content = block.content ?? block.result?.content ?? block.output?.content
      if (Array.isArray(content)) {
        return content
          .map((part) => (part && typeof part === 'object' && part.type === 'text' ? String(part.text ?? '') : ''))
          .join('')
      }
      if (typeof content === 'string') return content
      if (typeof block.resultText === 'string') return block.resultText
      return ''
    }

    function parsedJson(text) {
      if (typeof text !== 'string' || text.trim() === '') return undefined
      try {
        return JSON.parse(text)
      } catch {
        return undefined
      }
    }

    /** Everything the form needs from the recorded `vault_request` call. */
    function requestFromBlock(block) {
      const direct = parsedJson(resultText(block))
      if (direct && typeof direct === 'object' && direct.requestId) return direct
      // The tool result is JSON text; some records nest it under `result`.
      const nested = parsedJson(resultText(block?.result))
      if (nested && typeof nested === 'object' && nested.requestId) return nested
      return undefined
    }

    function historyUnavailable(error) {
      return /HISTORY_UNAVAILABLE|history (is )?unavailable/i.test(`${error?.code} ${error?.message}`)
    }
    function errorText(error, t) {
      if (/INVALID_ORIGIN|invalid origin/i.test(`${error?.code} ${error?.message}`)) return t('originError')
      // Do not display server text, paths or values supplied by the transport.
      const message = `${error?.code} ${error?.message}`
      if (historyUnavailable(error)) return t('historyError')
      if (/VAULT_LOCKED|vault is locked/i.test(message)) return t('vaultLockedShort')
      if (/BAD_PASSWORD|invalid master password/i.test(message)) return t('invalidPassword')
      if (/AUDIT_FAILED|unable to (audit|record)/i.test(message)) return t('auditError')
      if (/CORRUPT|DEVICE_KEY_FAILED|damaged|legacy device key/i.test(message)) return t('unavailable')
      if (/STALE|NOT_FOUND|changed|record not found/i.test(message)) return t('stale')
      if (/DUPLICATE|name already/i.test(message)) return t('duplicate')
      if (/INVALID_FIELDS|INVALID_VALUE/.test(message)) return t('invalidFields')
      return t('error')
    }

    const fieldKeys = { key:'fieldKey', value:'fieldValue', apiUrl:'fieldApiUrl', apiKey:'fieldApiKey', username:'fieldUsername', password:'fieldPassword' }
    function fieldLabel(t, item) {
      if (Object.hasOwn(fieldKeys, item.name) && (!item.label || /^(Key|Value|API URL|API Key|Username|Password)$/i.test(item.label))) {
        return t(fieldKeys[item.name])
      }
      return item.label || item.name
    }
    const shapes = {
      'api-key': ['apiKey'], 'api-url-key': ['apiUrl', 'apiKey'], 'username-password': ['username', 'password'],
      'key-value': ['key', 'value'], custom: ['field1'],
    }
    function templateLabel(t, name) {
      const keys = { 'api-key':'templateApiKey', 'api-url-key':'templateApiUrlKey', 'username-password':'templateUsernamePassword', 'key-value':'templateKeyValue', custom:'custom' }
      return t(Object.hasOwn(keys, name) ? keys[name] : 'custom')
    }
    function errorBox(text) {
      return text ? h('div', { className:'hv_err', role:'alert' }, text) : null
    }

    // ── Vault tab ───────────────────────────────────────────────────────────
    function field(label, value, onChange, options = {}) {
      const { sensitive = false, multiline = false, disabled, required, maxLength, key, autoComplete } = options
      const props = {
        className: multiline ? 'hv_area' : 'hv_input', value: value ?? '', disabled, required, maxLength, ref:options.inputRef,
        autoComplete: autoComplete || (sensitive ? 'new-password' : 'off'), autoCapitalize:'none', autoCorrect:'off', spellCheck:false,
        onChange: event => onChange(event.target.value),
      }
      if (!multiline) props.type = sensitive ? 'password' : 'text'
      else if (sensitive) props.style = { WebkitTextSecurity:'disc' }
      return h('label', { className:'hv_field', key }, h('span', { className:'hv_label' }, label),
        h(multiline ? 'textarea' : 'input', props))
    }

    function fingerprint() {
      return h('svg',{viewBox:'0 0 24 24',width:26,height:26,fill:'none',stroke:'currentColor',strokeWidth:1.55,strokeLinecap:'round','aria-hidden':true},
        h('path',{d:'M5 5a10 10 0 0 1 14 0 M2 13v-1a10 10 0 0 1 1-4 M22 13v-1a10 10 0 0 0-1-4 M4 17c1-2 1-3 1-5a7 7 0 0 1 14 0c0 3 .5 4 1 5 M6 20c1.5-2 2-5 2-8a4 4 0 0 1 8 0c0 4 1 6 2 8 M9 22c2-3 3-6 3-10 M13 21l1-3'}))
    }
    // Keep only a digest until expiry. Never overwrite unrelated clipboard content.
    let clipboardGeneration=0
    async function scheduleClear(value,seconds,onFailure) {
      const current=++clipboardGeneration
      if (![30,60].includes(seconds)) return
      const digest=text=>crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))
      const expected=new Uint8Array(await digest(value))
      value=null
      setTimeout(async()=>{
        if (current!==clipboardGeneration) return
        try {
          const actual=new Uint8Array(await digest(await navigator.clipboard.readText()))
          if (current===clipboardGeneration && expected.every((n,i)=>n===actual[i])) await navigator.clipboard.writeText('')
        } catch { onFailure() }
      },seconds*1000)
    }
    const comparable = title => title.trim().normalize('NFKC').toLowerCase()
    const organizeText = {
      ru:{
        favorites:'Избранное', favorite:'В избранном', category:'Категория', categories:'Все категории',
        tag:'Тег', addTag:'+ Тег', removeTag:'Убрать тег', search:'Поиск по названию, типу, категории и тегам',
        expires:'Действует по (включительно, UTC)', expiry:'Срок действия', all:'Любой срок',
        soon:'Истекают в ближайшие 30 дней', expired:'Истекли', until:'До конца дня', overdue:'Срок истёк', clear:'Сбросить',
        invalid:'Проверьте категорию (до 60 знаков), теги (до 10 по 32 знака) и дату.',
        generate:'Создать пароль', generated:'Создан пароль из 24 символов. Он не скопирован.',
        failed:'Не удалось безопасно создать пароль. Введите его вручную.', show:'Показать пароль на 15 с', hide:'Скрыть пароль',
      },
      en:{
        favorites:'Favorites', favorite:'Favorite', category:'Category', categories:'All categories',
        tag:'Tag', addTag:'+ Tag', removeTag:'Remove tag', search:'Search by title, type, category or tag',
        expires:'Valid through (inclusive, UTC)', expiry:'Expiration', all:'Any expiration',
        soon:'Expires within 30 days', expired:'Expired', until:'Valid through', overdue:'Expired', clear:'Reset',
        invalid:'Check category (up to 60 characters), tags (up to 10, 32 characters each), and date.',
        generate:'Generate password', generated:'Generated a 24-character password. It was not copied.',
        failed:'Could not securely generate a password. Enter one manually.', show:'Show password for 15 s', hide:'Hide password',
      },
    }
    function organizationFields({favorite=false,category='',tags=[],expiresOn=''}) {
      if (typeof favorite!=='boolean' || typeof category!=='string' || category.length>60 || /\p{Cc}/u.test(category) ||
          !Array.isArray(tags) || tags.length>10 || tags.some(tag=>typeof tag!=='string' || tag.length>32 || /\p{Cc}/u.test(tag)) ||
          typeof expiresOn!=='string' || (expiresOn && (!/^\d{4}-\d{2}-\d{2}$/.test(expiresOn) || !Number.isFinite(Date.parse(expiresOn)) ||
          new Date(expiresOn).toISOString().slice(0,10)!==expiresOn))) return null
      return {favorite,category:category.trim(),tags:[...new Set(tags.map(tag=>tag.trim()).filter(Boolean))],expiresOn}
    }
    function expiryState(date,today) {
      if (!date) return ''
      if (date<today) return 'expired'
      return Date.parse(date)-Date.parse(today)<=30*86400000?'soon':''
    }
    function matchesOrganization(entry,template,query,filters,today) {
      if (filters.favorite && !entry.favorite) return false
      if (filters.category && entry.category!==filters.category) return false
      if (filters.expiry && expiryState(entry.expiresOn,today)!==filters.expiry) return false
      return comparable([entry.title,template,entry.category,...(entry.tags||[])].join(' ')).includes(comparable(query))
    }
    function generatePassword() {
      const groups=['ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz','0123456789','!@#$%&*+-=?_']
      const alphabet=groups.join(''), limit=256-256%alphabet.length
      // Reject biased bytes and entire candidates missing any required class.
      const bytes=new Uint8Array(64)
      try {
        for (let attempt=0;attempt<32;attempt++) {
          globalThis.crypto.getRandomValues(bytes)
          let candidate=''
          for (const byte of bytes) {
            if (byte<limit) candidate+=alphabet[byte%alphabet.length]
            if (candidate.length===24) break
          }
          if (candidate.length===24 && groups.every(group=>[...candidate].some(c=>group.includes(c)))) return candidate
        }
        throw Error('Randomness unavailable')
      } finally { bytes.fill(0) }
    }
    function generatedDraft(prev,password) {
      if (prev?.template!=='username-password' || prev.values.password) return prev
      return {...prev,values:{...prev.values,password}}
    }
    // Passive probes must never invoke touchAccess, read entries or clear a draft.
    function syncCapabilities(previous,current) {
      if (!previous || previous.unlocked!==current.unlocked || previous.vaultId!==current.vaultId) return previous
      return ['touchAvailable','touchId','keychain','keychainAvailable','historyError','auditError','idleMinutes','watchAvailable','clipboardSeconds']
        .some(key=>previous[key]!==current[key]) ? current : previous
    }
    async function readCurrentField(api,entry,item,isCurrent,onStale) {
      const record = await api.reveal(entry.id,item.name)
      if (!isCurrent()) return
      if (record.revision !== entry.revision) { await onStale(); return }
      if (typeof record.value !== 'string') throw Error('Invalid field')
      return record.value
    }
    const settingsText = {
      en:{
        setup:'Set up Touch ID', step:'Step 1 of 2. Unlock with your master password. Then confirm Touch ID on this Mac.',
        next:'Unlock and continue', last:'Step 2 of 2. Switch on Touch ID and follow the macOS prompt.',
        idle:'Auto-lock', minutes:'min', off:'off', on:'on', after:'Lock after inactivity',
        change:'Change master password', current:'Current master password', nextPassword:'New master password', repeat:'Confirm new password',
        hint:'Use at least 8 characters. Keep your old password for earlier backups.', same:'Choose a password different from your current one.',
        updated:'Master password changed.', failed:'Could not confirm the change. Check the current password and try again.',
        idleFailed:'Could not confirm the auto-lock interval. Check the setting and try again.'
      },
      ru:{
        setup:'Настройка Touch ID', step:'Шаг 1 из 2. Войдите по мастер-паролю, затем подтвердите настройку Touch ID на этом Mac.',
        next:'Войти и продолжить', last:'Шаг 2 из 2. Включите Touch ID и следуйте подсказкам macOS.',
        idle:'Автоблокировка', minutes:'мин', off:'выкл.', on:'вкл.', after:'Блокировать при бездействии через',
        change:'Сменить мастер-пароль', current:'Текущий мастер-пароль', nextPassword:'Новый мастер-пароль', repeat:'Повторите новый пароль',
        hint:'Минимум 8 символов. Для старых резервных копий сохраните прежний пароль.', same:'Новый пароль должен отличаться от текущего.',
        updated:'Мастер-пароль изменён.', failed:'Не удалось подтвердить смену пароля. Проверьте текущий пароль и повторите попытку.',
        idleFailed:'Не удалось подтвердить интервал автоблокировки. Проверьте настройку и повторите попытку.'
      },
    }
    function settingsLocale(t) { return t.locale().toLowerCase().startsWith('ru') ? settingsText.ru : settingsText.en }
    const introText = {
      ru:{title:'Настроить Hybrid Vault',why:'Храните ключи и пароли на этом устройстве. В чате можно выбрать запись вместо отправки секрета.',
        later:'Позже',path:'Продолжить можно в любой момент на вкладке Vault.',
        safety:'Не отправляйте мастер-пароль сообщением. Введите его только в этой форме и сохраните отдельно.',
        ready:'Хранилище создано',offer:'Включить экспериментальный вход через Touch ID на этом Mac? Мастер-пароль останется резервным способом входа.',
        skip:'Не сейчас',done:'Готово',enabled:'Touch ID включён',next:'Добавьте первую запись на вкладке Vault или вернитесь к карточке запроса. Для переноса на другое устройство создайте копию в настройках Vault.',
        exists:'Vault уже настроен. Откройте вкладку Vault для входа.',fail:'Не удалось подтвердить создание. Проверьте вкладку Vault перед повторной попыткой.',
        cancelled:'Хранилище создано. Touch ID не подключён — его можно включить позже в настройках Vault.'},
      en:{title:'Set up Hybrid Vault',why:'Keep keys and passwords on this device. Choose a record in chat instead of sending a secret.',
        later:'Later',path:'You can always finish setup in the Vault tab.',
        safety:'Never send your master password as a message. Enter it only in this form and keep it separately.',
        ready:'Vault created',offer:'Enable experimental Touch ID unlock on this Mac? Your master password will still work.',
        skip:'Not now',done:'Done',enabled:'Touch ID enabled',next:'Add your first entry in Vault or return to the request card. Create a backup in Vault settings before moving devices.',
        exists:'Vault is already set up. Open the Vault tab to unlock it.',fail:'Could not confirm setup. Check the Vault tab before retrying.',
        cancelled:'Your vault is ready. Touch ID was not enabled. You can enable it later in Vault settings.'},
    }
    const intro=t=>introText[t.locale().toLowerCase().startsWith('ru')?'ru':'en']
    function touchMode(state) {
      if (!state?.exists || state.format!==2 || state.keychain || state.touchAvailable!==true) return 'hidden'
      return state.touchId?'unlock':'setup'
    }
    function setupStep(state) {
      if (!state?.exists || !state.unlocked || state.format!==2) return 'existing'
      if (!state.touchAvailable) return 'ready'
      return state.touchId?'enabled':'offer'
    }
    // A native modal outside the message editor. No input, draft or session API.
    function SetupDialog({api,t,close,initial='password'}) {
      const l=intro(t), dialog=React.useRef(null), running=React.useRef(false)
      const [step,setStep]=React.useState(initial), [busy,setBusy]=React.useState(false)
      const [error,setError]=React.useState(''), [password,setPassword]=React.useState(''), [again,setAgain]=React.useState('')
      React.useEffect(()=>{
        const node=dialog.current
        const clear=()=>{setPassword('');setAgain('')}
        node.showModal()
        window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear)
        return ()=>{window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear);node.close()}
      },[])
      async function submit(event) {
        event.preventDefault();event.stopPropagation()
        if (running.current) return
        const creating=step==='password'
        if (creating && password.length<8) return setError(t('createHint'))
        if (creating && password!==again) return setError(t('mismatch'))
        running.current=true;setBusy(true);setError('');setPassword('');setAgain('')
        try {
          if (creating) {
            const state=await api.status()
            if (state.exists || state.state!=='absent') return setStep('existing')
            await api.init(password)
            setStep(setupStep(await api.status()))
          } else if (step==='offer') {
            const state=await api.touchAccess('enable')
            if (!state.touchId) throw Error()
            setStep('enabled')
          }
        } catch {
          if (creating) {
            const state=await api.status().catch(()=>null)
            if (state?.exists) setStep('existing'); else setError(l.fail)
          } else {setStep('ready');setError(l.cancelled)}
        } finally { running.current=false;setBusy(false) }
      }
      const creating=step==='password', offer=step==='offer'
      return h('dialog',{className:'hv_setup_dialog',ref:dialog,'aria-label':l.title,
        onCancel:e=>{e.preventDefault();if(!running.current)close()},onKeyDown:e=>e.stopPropagation(),onPaste:e=>e.stopPropagation()},
        h('form',{className:'hv_card',autoComplete:'off',onSubmit:submit,'aria-busy':busy},
          h('strong',{role:'status'},creating?l.title:step==='existing'?l.exists:`✓ ${step==='enabled'?l.enabled:l.ready}`),
          creating?h(React.Fragment,null,h('p',{className:'hv_note'},l.safety),h('p',{className:'hv_note'},t('createHint')),
            field(t('masterPassword'),password,setPassword,{sensitive:true,required:true,disabled:busy}),
            field(t('confirmPassword'),again,setAgain,{sensitive:true,required:true,disabled:busy}))
            :step!=='existing' && h('p',{className:'hv_note'},offer?l.offer:l.next),
          errorBox(error),h('div',{className:'hv_bar'},
            (creating||offer) && h('button',{type:'submit',className:'hv_btn primary'+(offer?' hv_touch':''),disabled:busy || (creating&&(!password||!again))},
              offer&&fingerprint(),t(busy?'working':creating?'create':'touchOn')),
            h('button',{type:'button',className:'hv_btn',disabled:busy,onClick:close},creating?t('cancel'):offer?l.skip:l.done))))
    }
    function Welcome({api,t}) {
      const [show,setShow]=React.useState(false),[modal,setModal]=React.useState(false)
      const l=intro(t)
      React.useEffect(()=>{
        let live=true,rev=0
        const check=()=>{const n=++rev;void api.welcome().then(r=>{if(live&&n===rev)setShow(r?.offer===true)},()=>{if(live&&n===rev)setShow(false)})}
        check();const off=api.onSetup(check);window.addEventListener('focus',check)
        return ()=>{live=false;off();window.removeEventListener('focus',check)}
      },[api])
      if(modal)return h(SetupDialog,{api,t,close:()=>setModal(false)})
      if(!show)return null
      return h('section',{className:'hv_card hv_welcome'},h('div',{className:'hv_line'},
        h('strong',null,'Hybrid Vault'),h('div',{className:'hv_bar'},
          h('button',{type:'button',className:'hv_btn primary',onClick:()=>setModal(true)},l.title),
          h('button',{type:'button',className:'hv_btn',onClick:()=>{setShow(false);void api.deferWelcome().catch(()=>setShow(true))}},l.later))),
        h('p',{className:'hv_note'},l.why,' ',l.path))
    }
    function VaultPanel({ api, t }) {
      const [welcomeStep,setWelcomeStep]=React.useState(null)
      const settings = settingsLocale(t)
      const org = t.locale().toLowerCase().startsWith('ru') ? organizeText.ru : organizeText.en
      const [filters,setFilters] = React.useState({})
      const [today,setToday] = React.useState(()=>new Date().toISOString().slice(0,10))
      const [showDraftPassword,setShowDraftPassword] = React.useState(false)
      const [setupTouch,setSetupTouch] = React.useState(false)
      const [status, setStatus] = React.useState(null)
      const [entries, setEntries] = React.useState([])
      const [busy, setBusy] = React.useState('')
      const [error, setError] = React.useState('')
      const [notice, setNotice] = React.useState('')
      const [password, setPassword] = React.useState('')
      const [confirm, setConfirm] = React.useState('')
      const [query, setQuery] = React.useState('')
      const [expanded, setExpanded] = React.useState(null)
      const [revealed, setRevealed] = React.useState(null)
      const [deleting, setDeleting] = React.useState(null)
      const [draft, setDraft] = React.useState(null)
      const passwordInput = React.useRef(null)
      const generation = React.useRef(0)
      const readGeneration = React.useRef(0)
      const active = React.useRef(false)
      const visible = React.useRef(false)
      const pending = busy !== ''
      const open = status?.unlocked === true
      React.useEffect(()=>{if(!open)setWelcomeStep(null)},[open])
      const legacy = status?.lockMode === 'device'
      const canAdd = status?.canWrite && !legacy && (open || status.format === 2)
      React.useEffect(()=>{
        if (!open) return
        const tick=()=>setToday(new Date().toISOString().slice(0,10))
        tick()
        const timer=setTimeout(tick,Math.max(1,Date.parse(today)+86400000-Date.now()))
        window.addEventListener('focus',tick)
        return ()=>{clearTimeout(timer);window.removeEventListener('focus',tick)}
      },[open,today])
      React.useEffect(()=>{
        if (!showDraftPassword) return
        const timer=setTimeout(()=>setShowDraftPassword(false),15000)
        return ()=>clearTimeout(timer)
      },[showDraftPassword])
      React.useEffect(()=>{
        if (open || !setupTouch) return
        if (touchMode(status)!=='setup') {setSetupTouch(false);return}
        passwordInput.current?.focus()
      },[setupTouch,open,status?.touchAvailable,status?.touchId])

      const redact = React.useCallback(() => {
        readGeneration.current++
        setShowDraftPassword(false)
        setRevealed(null)
      }, [])
      const reset = React.useCallback(() => {
        redact()
        setExpanded(null); setDeleting(null); setDraft(null); setQuery(''); setFilters({})
        setPassword(''); setConfirm(''); setEntries([]); setNotice('')
      }, [redact])
      const refresh = React.useCallback(async () => {
        const check = ++generation.current
        redact()
        try {
          const state = await api.status()
          if (check !== generation.current) return
          const list = state.unlocked ? (await api.list()).entries : []
          if (check !== generation.current) return
          if (visible.current !== state.unlocked) reset()
          visible.current = state.unlocked
          setStatus(state); setEntries(list)
        } catch (failure) {
          if (check !== generation.current) return
          visible.current = false; reset(); setStatus(null); setError(errorText(failure,t))
        }
      }, [api, t, reset, redact])
      React.useEffect(() => {
        void refresh()
        const hide = () => { redact(); setPassword(''); setConfirm('') }
        window.addEventListener('blur', hide)
        document.addEventListener('visibilitychange', hide)
        return () => {
          generation.current++
          readGeneration.current++
          window.removeEventListener('blur', hide)
          document.removeEventListener('visibilitychange', hide)
        }
      }, [refresh, redact])
      // Check idle expiry even while an operation is pending. A passive probe
      // failure while already locked must not discard a new entry in progress.
      const hasStatus = Boolean(status)
      React.useEffect(() => {
        if (!hasStatus) return
        let live = true, timer, checking = false
        const delay = open ? 1000 : 5000
        async function check() {
          if (!live || checking) return
          checking = true
          clearTimeout(timer)
          const before = generation.current
          try {
            const current = await api.status()
            if (!live || before!==generation.current) return
            if (open && !current.unlocked) {
              generation.current++
              visible.current = false; reset(); setStatus(current); setError('')
            } else if (!active.current) setStatus(previous=>syncCapabilities(previous,current))
          } catch {
            if (live && open && before===generation.current) {
              generation.current++; visible.current = false; reset(); setStatus(null); setError(t('error'))
            }
          } finally {
            checking = false
            if (live) timer = setTimeout(check, delay)
          }
        }
        timer = setTimeout(check,delay)
        window.addEventListener('focus',check)
        return () => { live = false; clearTimeout(timer); window.removeEventListener('focus',check) }
      }, [api, hasStatus, open, reset, t])
      React.useEffect(() => {
        if (!revealed) return
        const timer = setTimeout(redact, 15000)
        return () => clearTimeout(timer)
      }, [revealed, redact])

      async function run(label, action) {
        if (active.current) return
        active.current = true
        setBusy(label); setError(''); setNotice(''); redact()
        try { await action() }
        catch (failure) { setError(errorText(failure,t)); await refresh() }
        finally { active.current = false; setBusy('') }
      }
      function button(label, onClick, variant = '', options = {}) {
        return h('button', { type:'button', className:`hv_btn ${variant}`, disabled:pending, onClick, ...options }, label)
      }
      function onSubmit(fn) {
        return event => { event.preventDefault(); event.stopPropagation(); if (!pending) void fn() }
      }
      function submit(label, disabled = false) {
        return button(pending && busy !== 'touch' ? t('working') : label, undefined, 'primary', { type:'submit', disabled:pending || disabled })
      }
      function touch(action) {
        return run('touch', async () => {
          setPassword(''); setConfirm(''); setDraft(null); setDeleting(null); setExpanded(null)
          try {
            const result = await api.touchAccess(action)
            if (action === 'unlock' ? !result?.unlocked : result?.touchId !== (action === 'enable')) throw Error()
          } catch {
            await refresh()
            setError(t(action === 'unlock' ? 'touchError' : 'touchChangeError'))
            return
          }
          await refresh()
          if (action === 'disable') setNotice(t('touchDisabled'))
        })
      }
      function auth() {
        const create = !status.exists
        const noPassword = legacy && !create
        const mode=touchMode(status)
        const enrolled=mode==='unlock'
        const setup=setupTouch && mode==='setup'
        return h('form', { className:'hv_card hv_auth', autoComplete:'off', onSubmit:onSubmit(() => run('auth', async () => {
          if (create && password.length < 8) return setError(t('createHint'))
          if (create && password !== confirm) return setError(t('mismatch'))
          try { if (create) await api.init(password); else await api.unlock(noPassword ? '' : password) }
          finally { setPassword(''); setConfirm('') }
          await refresh()
          if (create) setWelcomeStep(setupStep(await api.status()))
        })) },
        h('h3', null, setup ? settings.setup : t(create ? 'noVault' : 'locked')),
        h('p', { className:'hv_note',role:'status' }, setup ? settings.step : t(create ? 'createHint' : noPassword ? 'deviceHint' : canAdd ? 'lockedAdd' : 'unlockHint')),
        !setup && mode!=='hidden' && h(React.Fragment,null,
          button(h(React.Fragment,null,fingerprint(),t(busy==='touch'?'touchWait':enrolled?'touchOpen':'touchSetup')),
            () => { if (enrolled) return touch('unlock'); setSetupTouch(true); setError('') }, 'primary hv_touch',
            {disabled:pending}),
          !enrolled && h('p',{className:'hv_note',role:'status'},t('touchFirst'))),
        !noPassword && field(t('masterPassword'), password, setPassword, { inputRef:passwordInput,required:true, sensitive:true, disabled:pending, autoComplete:create ? 'new-password' : 'current-password' }),
        create && field(t('confirmPassword'), confirm, setConfirm, { required:true, sensitive:true, disabled:pending }),
        submit(setup ? settings.next : t(create ? 'create' : 'unlock'), !noPassword && !password),
        setup && button(t('cancel'),closeEditor))
      }
      function closeEditor() {
        setPassword(''); setConfirm(''); setSetupTouch(false)
        setDraft(null); setDeleting(null); setExpanded(null); setError(''); setNotice(''); redact()
      }
      function newDraft(template, previous = {}) {
        const {title='',favorite=false,category='',tags=[],expiresOn=''}=previous
        return { title, favorite, category, tags, expiresOn, template, fields:shapes[template].map(name => ({ name,
          label:template === 'custom' ? '' : t(fieldKeys[name]), sensitive:!['key','username','apiUrl'].includes(name), multiline:false })), values:{} }
      }
      function duplicate(list) {
        return list.some(item => item.id !== draft.id && comparable(item.title) === comparable(draft.title))
      }
      async function save() {
        const list = open ? (await api.list()).entries : []
        if (duplicate(list)) { setEntries(list); return setError(t('duplicate')) }
        const fields = draft.fields.map(item => ({ ...item, label:item.label.trim() }))
        if (!draft.title.trim() || fields.some(item => !item.label || (!draft.id && !draft.values[item.name]?.trim()))
          || new Set(fields.map(item => comparable(item.label))).size !== fields.length) return setError(t('invalidFields'))
        const values = Object.fromEntries(fields.map(({name}) => [name, draft.values[name] ?? '']))
        const origin=['api-key','api-url-key'].includes(draft.template)?{allowedOrigin:(draft.allowedOrigin || '').trim()}:{}
        const organization=organizationFields(draft)
        if (!organization) return setError(org.invalid)
        await api.save({ ...(draft.id ? { id:draft.id, revision:draft.revision } : {}), ...organization, ...origin, title:draft.title.trim(), template:draft.template, fields, values })
        closeEditor(); setQuery(''); setFilters({}); await refresh(); setNotice(t('saved'))
      }
      function organizationEditor(patch) {
        const tags=draft.tags || []
        return h('div',{className:'hv_org'},
          h('label',{className:'hv_bar'},h('input',{type:'checkbox',disabled:pending,checked:!!draft.favorite,
            onChange:e=>patch({favorite:e.target.checked})}),`★ ${org.favorites}`),
          h('div',{className:'hv_form'},
            field(org.category,draft.category||'',category=>patch({category}),{disabled:pending,maxLength:60}),
            h('label',{className:'hv_field'},h('span',{className:'hv_label'},org.expires),
              h('input',{className:'hv_input',type:'date',max:'9999-12-31',disabled:pending,value:draft.expiresOn||'',onChange:e=>patch({expiresOn:e.target.value})}))),
          h('div',{className:'hv_filter_tags'},tags.map((tag,i)=>h('div',{className:'hv_bar',key:i},
            h('input',{className:'hv_input',disabled:pending,maxLength:32,value:tag,'aria-label':`${org.tag} ${i+1}`,placeholder:org.tag,
              onChange:e=>patch({tags:tags.map((v,j)=>i===j?e.target.value:v)})}),
            button('×',()=>patch({tags:tags.filter((_,j)=>i!==j)}),'small',{'aria-label':`${org.removeTag} ${i+1}`}))),
            tags.length<10 && button(org.addTag,()=>patch({tags:[...tags,'']}))))
      }
      function passwordEditor(item) {
        const value=draft.values.password||''
        function generate() {
          if (value || active.current) return
          try {
            const password=generatePassword()
            setDraft(prev=>generatedDraft(prev,password))
            setShowDraftPassword(false);setError('');setNotice(org.generated)
          } catch { setError(org.failed) }
        }
        return h('div',{className:'hv_block',key:item.name,onBlur:e=>{
          if (!e.relatedTarget?.nodeType || !e.currentTarget.contains(e.relatedTarget)) setShowDraftPassword(false)
        }},
          field(fieldLabel(t,item),value,password=>{
            setNotice(''); if (!password) setShowDraftPassword(false)
            setDraft(prev=>prev && {...prev,values:{...prev.values,password}})
          },{sensitive:!showDraftPassword,autoComplete:'new-password',disabled:pending,required:!draft.id}),
          h('div',{className:'hv_bar'},button(org.generate,generate,'',{disabled:pending || !!value}),
            button(showDraftPassword?org.hide:org.show,()=>setShowDraftPassword(!showDraftPassword),'small',
              {disabled:pending || !value,'aria-pressed':showDraftPassword})))
      }
      function editor() {
        const custom = draft.template === 'custom'
        const patch = change => setDraft(prev => prev && ({ ...prev, ...change }))
        const update = (index, change) => patch({ fields:draft.fields.map((item,i) => i === index ? {...item,...change} : item) })
        const conflict = open && duplicate(entries)
        return h('form', { className:'hv_card', onSubmit:onSubmit(() => run('save', save)), autoComplete:'off' },
          h('h3', null, draft.id ? t('edit') : t('add')),
          h('div', { className:'hv_form' },
            field(t('fieldTitle'), draft.title, title => patch({ title }), { required:true, disabled:pending, maxLength:200 }),
            h('label', { className:'hv_field' }, h('span', { className:'hv_label' }, t('template')),
              h('select', { className:'hv_input', disabled:pending || Boolean(draft.id), value:draft.template,
                onChange:event => {
                  if (!Object.values(draft.values).some(Boolean) || window.confirm(t('switchForm'))) {
                    redact(); setNotice(''); setDraft(newDraft(event.target.value,draft))
                  }
                } },
              Object.keys(shapes).map(key => h('option',{ key, value:key },templateLabel(t,key)))))),
          conflict && !error && errorBox(t('duplicate')),
          ['api-key','api-url-key'].includes(draft.template) && field(t('origin'),draft.allowedOrigin||'',allowedOrigin=>patch({allowedOrigin}),{disabled:pending,maxLength:512}),
          h('p', { className:'hv_note' }, t(draft.id ? 'keep' : 'publicLabels')),
          draft.fields.map((item,index) => draft.template==='username-password' && item.name==='password' ? passwordEditor(item) : h('div', { className:'hv_block', key:item.name },
            custom && field(`${t('fieldLabel')} ${index+1}`, item.label, label => update(index,{ label }), { disabled:pending, required:true, maxLength:120 }),
            field(custom ? t('fieldValue') : fieldLabel(t,item), draft.values[item.name] ?? '', value => patch({ values:{...draft.values,[item.name]:value} }),
              { sensitive:item.sensitive !== false, multiline:item.multiline, disabled:pending, required:!draft.id }),
            custom && !draft.id && h('label', { className:'hv_bar hv_meta' },
              h('input',{ type:'checkbox', disabled:pending || Boolean(draft.values[item.name]), checked:item.multiline,
                onChange:event => update(index,{ multiline:event.target.checked }) }),t('multiline')))),
          custom && !draft.id && h('div',{className:'hv_bar'},draft.fields.length === 1
            ? button(t('extra'),() => patch({ fields:[...draft.fields,{ name:'field2', label:'', sensitive:true, multiline:false }] }))
            : button(t('drop'),() => patch({ fields:draft.fields.slice(0,1), values:{field1:draft.values.field1} }))),
          organizationEditor(patch),
          h('div', { className:'hv_bar' },submit(t('save'),conflict),button(t('cancel'),closeEditor)))
      }
      async function readField(entry, item, copy) {
        const check = readGeneration.current
        const isCurrent = () => check === readGeneration.current && visible.current
        const value = await readCurrentField(api,entry,item,isCurrent,async()=>{
          setExpanded(null); setError(t('staleRead')); await refresh()
        })
        if (value === undefined || !isCurrent()) return
        if (copy) {
          try {
            await navigator.clipboard.writeText(value); setNotice(t('copied'))
            const failed=()=>setError(t('clipFailed'))
            void scheduleClear(value,status.clipboardSeconds,failed).catch(failed)
          }
          catch { setError(t('copyError')) }
        } else setRevealed({ id:entry.id, name:item.name, value })
      }
      function row(entry) {
        const expandedHere = expanded === entry.id
        const toggle = () => { closeEditor(); if (!expandedHere) setExpanded(entry.id) }
        const name = entry.title || templateLabel(t,entry.template)
        const expiry=expiryState(entry.expiresOn,today)
        const labels=[entry.category,...(entry.tags||[]).map(tag=>'#'+tag)].filter(Boolean).join(' · ')
        return h('article', { key:entry.id, className:'hv_row' },
          h('div', { className:'hv_line' },
            h('button', { type:'button', className:'hv_name', 'aria-expanded':expandedHere, onClick:toggle, disabled:pending },
              h('strong',null,entry.favorite && h('span',{'aria-label':org.favorite,role:'img'},'★ '),name),
              h('small',null,`${templateLabel(t,entry.template)} · ${formatTime(entry.updatedAt)}`),
              labels && h('small',null,labels),
              entry.expiresOn && h('small',{className:expiry==='expired'?'hv_expired':expiry?'hv_due':''},
                `${expiry==='expired'?org.overdue:org.until} ${entry.expiresOn} UTC`)),
            h('div', { className:'hv_bar' },
              button(t(expandedHere ? 'less':'details'),toggle,'small',{'aria-expanded':expandedHere}),
              canAdd && button(t('edit'),() => { closeEditor(); setDraft({ ...entry, values:{} }) },'small'),
              canAdd && button(t('remove'),() => { closeEditor(); setDeleting(entry.id) },'small danger'))),
          deleting === entry.id && h('div', { className:'hv_value', role:'alert' },
            h('strong', {className:'hv_fill'},t('removeConfirm')),
            button(t('remove'),() => run('remove',async () => {
              const { entries:list } = await api.list()
              if (list.find(item => item.id === entry.id)?.revision !== entry.revision) {
                setEntries(list); setDeleting(null); return setError(t('stale'))
              }
              await api.remove(entry.id,entry.revision); setDeleting(null); await refresh(); setNotice(t('removed'))
            }),'danger'),button(t('cancel'),closeEditor)),
          expandedHere && entry.fields.map(item => {
            const shown = revealed?.id === entry.id && revealed.name === item.name
            const label = fieldLabel(t,item)
            return h('div', { key:item.name, className:'hv_value' },
              h('div', { className:'hv_fill' },h('span',{className:'hv_meta'},label),h('code',null,shown ? revealed.value : '••••••••')),
              button(t(shown ? 'hide':'reveal'),shown ? redact : () => run('show',() => readField(entry,item,false)), 'small',
                { title:t(shown ? 'hide':'access'), 'aria-label':`${t(shown ? 'hide':'access')}: ${label}` }),
              button(t('copy'),() => run('copy',() => readField(entry,item,true)),'small',{'aria-label':`${t('copy')}: ${label}`}))
          }))
      }
      function filterBar() {
        const categories=[...new Set([...entries.map(entry=>entry.category),filters.category].filter(Boolean))].sort((a,b)=>a.localeCompare(b))
        function change(patch) {closeEditor(); setFilters({...filters,...patch})}
        return h('div',{className:'hv_bar hv_filters'},
          button(`★ ${org.favorites}`,()=>change({favorite:!filters.favorite}),filters.favorite?'primary':'',{'aria-pressed':!!filters.favorite}),
          h('select',{className:'hv_input','aria-label':org.category,value:filters.category||'',disabled:pending,onChange:e=>change({category:e.target.value})},
            h('option',{value:''},org.categories),categories.map(c=>h('option',{key:c,value:c},c))),
          h('select',{className:'hv_input','aria-label':org.expiry,value:filters.expiry||'',disabled:pending,onChange:e=>change({expiry:e.target.value})},
            h('option',{value:''},org.all),h('option',{value:'soon'},org.soon),h('option',{value:'expired'},org.expired)),
          (query || filters.favorite || filters.category || filters.expiry) && button(org.clear,()=>{closeEditor();setFilters({});setQuery('')},'small'))
      }
      const shown = entries.filter(entry=>matchesOrganization(entry,templateLabel(t,entry.template),query,filters,today))
      return h('section', { className:'hv_root', 'aria-busy':pending },
        welcomeStep && open && h(SetupDialog,{api,t,initial:welcomeStep,close:()=>{setWelcomeStep(null);void refresh()}}),
        h('div',{ className:'hv_line' },h('h2',null,t('title')),
          h('div',{className:'hv_bar'},
            canAdd && !draft && button(`+ ${t('add')}`,() => { closeEditor(); setDraft(newDraft('api-key')) },'primary'),
            open && button(t('lock'),() => run('lock',async () => { reset(); await api.lock(); await refresh() })))),
        errorBox(error), notice && h('div',{ className:'hv_notice',role:'status' },notice),
        status?.auditError && errorBox(t('auditError')),
        status?.historyError && errorBox(t('historyError')),
        !status && (error ? button(t('retry'),() => run('refresh',refresh)) : h('p',{className:'hv_note'},t('loading'))),
        status?.state === 'corrupt' ? errorBox(t('unavailable')) : status && !open && !draft && auth(),
        draft && canAdd && editor(),
        status?.exists && status.state !== 'corrupt' && !draft && (open || status.format === 2) &&
          h(SecurityPanel,{key:open?'open':'locked',api,t,status,refresh,run,busy,touch,setupTouch,setSetupTouch}),
        open && !draft && h(React.Fragment,null,
          !canAdd && h('p',{className:'hv_note'},t('readOnly')),
          h('div',{className:'hv_bar'},h('div',{className:'hv_fill'},h('input',{ type:'search', className:'hv_input', placeholder:org.search,
            'aria-label':org.search, value:query, onChange:event => { setQuery(event.target.value); closeEditor() } })),
            h('span',{className:'hv_meta'},`${shown.length} / ${entries.length}`)),
          filterBar(),
          shown.length ? h('div',{className:'hv_group'},shown.map(row)) : h('div',{className:'hv_empty'},t(entries.length ? 'noMatches':'empty'))))
    }

    function SecurityPanel({api,t,status,refresh,run,busy,touch,setupTouch,setSetupTouch}) {
      const labels=settingsLocale(t)
      const editable=status.unlocked && status.format===2
      const [expanded,setExpanded]=React.useState(setupTouch)
      const [changing,setChanging]=React.useState(false)
      const [current,setCurrent]=React.useState('')
      const [password,setPassword]=React.useState('')
      const [again,setAgain]=React.useState('')
      const [message,setMessage]=React.useState('')
      const [error,setError]=React.useState('')
      const enableButton=React.useRef(null)
      const [guide,setGuide]=React.useState(setupTouch)
      const focusSetup=React.useRef(setupTouch)
      const pending=Boolean(busy)
      const legacy=status.format===1
      const clear=React.useCallback(()=>{setCurrent('');setPassword('');setAgain('')},[])
      function resetSettings() {
        clear();setChanging(false);setError('');setMessage('');setSetupTouch(false);setGuide(false)
      }
      React.useEffect(()=>{
        if (!editable || pending || !focusSetup.current) return
        focusSetup.current=false
        enableButton.current?.focus()
      },[editable,pending])
      React.useEffect(()=>{
        if (editable && setupTouch) setSetupTouch(false)
      },[editable,setupTouch,setSetupTouch])
      React.useEffect(()=>{
        window.addEventListener('blur',clear)
        document.addEventListener('visibilitychange',clear)
        return ()=>{window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear)}
      },[clear])
      const intervals=[1,5,10,15,30,60]
      const idle=status.idleMinutes
      const idleLabel=n=>n===0?labels.off:Number.isFinite(n)?`${n} ${labels.minutes}`:'—'
      function updateIdle(minutes) {
        if (!editable || pending || !intervals.includes(minutes) || minutes===idle) return
        resetSettings()
        void run('idle',async()=>{
          try {
            const result=await api.setIdle(minutes)
            if (result?.idleMinutes!==minutes) throw Error()
            setMessage(`${labels.idle}: ${idleLabel(minutes)}`)
          } catch {setError(labels.idleFailed)}
          finally {await refresh()}
        })
      }
      function changePassword(event) {
        event.preventDefault(); event.stopPropagation()
        if (!editable || pending || !current) return
        if (password.length<8) return setError(t('createHint'))
        if (password!==again) return setError(t('mismatch'))
        if (password===current) return setError(labels.same)
        void run('password',async()=>{
          setError('');setMessage('');clear()
          try {
            const result=await api.changePassword({current,next:password})
            if (!result?.unlocked) throw Error()
            setChanging(false);setMessage(labels.updated)
          } catch (failure) {
            const text=errorText(failure,t)
            setError(text===t('error')?labels.failed:text)
          } finally {await refresh()}
        })
      }
      async function change(action) {
        if (busy) return
        if (legacy && (password.length<8 || password!==again)) return setMessage(t(password.length<8?'createHint':'mismatch'))
        await run('security',async()=>{
          setMessage('')
          try {
            const result=legacy ? await api.migrate(password) : await api.keyAccess(action)
            setMessage(t(result.cleanupRequired?'cleanup':legacy?'upgraded':'saved'))
          } catch {setMessage(t(legacy?'error':'keyError'))}
          finally {setPassword('');setAgain('');await refresh()}
        })
      }
      if (!status.unlocked && (status.touchId || !status.keychain || !status.keychainAvailable)) return null
      const showTouch=editable && touchMode(status)!=='hidden'
      const showKey=!status.touchId && status.keychainAvailable
      const action=!status.unlocked?'unlock':status.keychain?'disable':'enable'
      const summary=[showTouch && status.touchId?`Touch ID: ${labels.on}`:null,`${labels.idle}: ${idleLabel(idle)}`].filter(Boolean).join(' · ')
      return h('section',{className:'hv_card hv_settings'},
        editable ? h('button',{type:'button',className:'hv_btn hv_line','aria-expanded':expanded,disabled:pending,
          onClick:()=>{resetSettings();setExpanded(!expanded)}},
          h('strong',null,t.locale().toLowerCase().startsWith('ru')?'Настройки Vault':'Vault settings'),h('span',{className:'hv_meta'},summary,' ',h('span',{'aria-hidden':true},expanded?'▴':'▾')))
          : h('h3',{className:'hv_row'},t('security')),
        (!editable || expanded) && h('div',{className:'hv_settings_body'},
        guide && showTouch && !status.touchId && h('div',{className:'hv_notice',role:'status'},labels.last),
        editable && h('div',{className:'hv_bar'},h('button',{
          ref:enableButton,type:'button',role:'switch','aria-checked':Boolean(status.touchId),'aria-label':'Touch ID',
          className:'hv_btn hv_switch',disabled:pending || !showTouch,onClick:()=>{
            resetSettings();void touch(status.touchId?'disable':'enable')
          },
        },h('span',{className:'hv_switch_track','aria-hidden':true}),busy==='touch'?t('working'):'Touch ID'),
          h('span',{className:'hv_meta'},t('touchBeta')),
          !showTouch && status.touchId && h('button',{className:'hv_btn',type:'button',disabled:pending,
            onClick:()=>{resetSettings();void touch('disable')}},t('touchForget'))),
        editable && !status.keychain && h('p',{className:'hv_note'},t(showTouch?(status.touchId?'touchEnabled':'touchHint'):(status.touchId?'touchMissing':'touchUnavailable'))),
        (legacy || showKey || status.keychain) && h('p',{className:'hv_note'},t(legacy?'migrateHint':showKey?'keyHint':'keyMissing')),
        status.lockMode==='device' && h('p',{className:'hv_warn'},t('legacyRisk')),
        legacy && h('div',{className:'hv_form'},
          field(t('masterPassword'),password,setPassword,{sensitive:true,disabled:pending}),
          field(t('confirmPassword'),again,setAgain,{sensitive:true,disabled:pending})),
        (legacy || showKey) && h('div',{className:'hv_bar'},h('button',{
          type:'button',className:'hv_btn',disabled:pending,onClick:()=>{if (!legacy) resetSettings();void change(action)},
        },t(busy==='security'?'working':legacy?'migrate':action==='unlock'?'keyOpen':action==='disable'?'keyOff':'keyOn'))),
        editable && h('div',{className:'hv_block'},
          h('div',{className:'hv_line'},
            h('label',{className:'hv_bar'},labels.after,
              h('select',{className:'hv_input hv_idle',value:idle??'',disabled:pending || changing,onChange:event=>updateIdle(Number(event.target.value))},
                !intervals.includes(idle) && h('option',{value:idle??'',disabled:true},idleLabel(idle)),
                intervals.map(n=>h('option',{key:n,value:n},idleLabel(n))))),
            !changing && h('button',{type:'button',className:'hv_btn',disabled:pending,onClick:()=>{resetSettings();setChanging(true)}},labels.change)),
          changing && h('form',{className:'hv_block',autoComplete:'off',onSubmit:changePassword},
            h('strong',null,labels.change),h('p',{className:'hv_note'},labels.hint),
            h('div',{className:'hv_form'},
              field(labels.current,current,setCurrent,{required:true,sensitive:true,disabled:pending,autoComplete:'current-password'}),
              field(labels.nextPassword,password,setPassword,{required:true,sensitive:true,disabled:pending}),
              field(labels.repeat,again,setAgain,{required:true,sensitive:true,disabled:pending})),
            h('div',{className:'hv_bar'},
              h('button',{type:'submit',className:'hv_btn primary',disabled:pending || !current || !password || !again},t(busy==='password'?'working':'save')),
              h('button',{type:'button',className:'hv_btn',disabled:pending,onClick:resetSettings},t('cancel'))))),
        errorBox(error),message && h('div',{className:'hv_notice',role:'status'},message),
        editable && !changing && h(RecoveryPanel,{key:status.vaultId,api,t,status,refresh,run,busy})))
    }

    const recoveryLabels={
      ru:{
        watch:'При блокировке Mac и переходе в сон Vault блокируется автоматически.',
        noWatch:'Отслеживание блокировки экрана и сна недоступно. Блокируйте Vault вручную.',
        clipboard:'Очищать буфер после копирования',off:'Не очищать',seconds:'с',
        clipboardNote:'Очистка не гарантирована: оставьте окно DSH открытым и разрешите доступ к буферу. История менеджеров буфера не очищается.',
        changed:'Настройка буфера сохранена.',changeError:'Не удалось сохранить настройку буфера.',
        backup:'Резервная копия',download:'Скачать зашифрованную копию',choose:'Импорт из копии',
        hint:'Для импорта нужен открытый Vault и мастер-пароль на момент создания копии. Touch ID и история в копию не входят.',
        downloadError:'Не удалось подготовить копию. Проверьте, что Vault открыт.',
        file:'Файл .hvbackup (до 12 МиБ)',fileError:'Выберите непустой файл .hvbackup размером до 12 МиБ.',
        password:'Мастер-пароль резервной копии',verify:'Проверить копию',verifyError:'Не удалось проверить копию. Проверьте файл и пароль.',
        verified:'Копия проверена. Записей:',confirm:'Импортировать как новые записи',
        warn:'Существующие записи не изменятся. Возможны дубликаты. Подтвердите импорт в течение 60 секунд.',
        expired:'Срок подтверждения истёк. Проверьте копию повторно.',done:'Добавлено записей:',
        importError:'Импорт не подтверждён. Проверьте список записей перед повторной попыткой.',
        activity:'Журнал действий',refresh:'Обновить',empty:'В журнале пока нет записей.',activityError:'Не удалось загрузить журнал.',
        ok:'Успешно',failed:'Ошибка',other:'Событие Vault',
        actions:{init:'Создание Vault',migrate:'Обновление Vault',unlock:'Разблокировка',lock:'Блокировка',save:'Сохранение',
          remove:'Удаление',reveal:'Доступ к секрету',use:'Использование секрета','approved-use':'Разрешение на использование',
          'lock-mode':'Смена режима защиты','write-attempt':'Попытка записи',backup:'Резервная копия',restore:'Восстановление из копии',import:'Импорт',copy:'Копирование'},
      },
      en:{
        watch:'Vault locks automatically when this Mac sleeps or its screen locks.',
        noWatch:'Screen lock and sleep detection unavailable. Lock Vault manually.',
        clipboard:'Clear clipboard after copying',off:'Never',seconds:'s',
        clipboardNote:'Clearing is best effort. Keep the DSH window open and allow clipboard access. Clipboard manager history is not erased.',
        changed:'Clipboard setting saved.',changeError:'Could not save the clipboard setting.',
        backup:'Backup',download:'Download encrypted backup',choose:'Import from backup',
        hint:'Import requires an unlocked vault and the master password used when the backup was created. Touch ID and history are excluded.',
        downloadError:'Could not prepare the backup. Check that the vault is unlocked.',
        file:'.hvbackup file (up to 12 MiB)',fileError:'Choose a nonempty .hvbackup file no larger than 12 MiB.',
        password:'Backup master password',verify:'Verify backup',verifyError:'Could not verify the backup. Check the file and password.',
        verified:'Backup verified. Entries:',confirm:'Import as new entries',
        warn:'Existing entries will not change. Duplicates are possible. Confirm within 60 seconds.',
        expired:'Confirmation expired. Verify the backup again.',done:'Entries added:',
        importError:'Import not confirmed. Check the entry list before trying again.',
        activity:'Activity log',refresh:'Refresh',empty:'No activity yet.',activityError:'Could not load activity.',
        ok:'Success',failed:'Failed',other:'Vault event',
        actions:{init:'Vault created',migrate:'Vault upgraded',unlock:'Unlock',lock:'Lock',save:'Save',remove:'Delete',
          reveal:'Secret access',use:'Secret use','approved-use':'Use approved','lock-mode':'Security mode changed',
          'write-attempt':'Write attempt',backup:'Backup',restore:'Restore from backup',import:'Import',copy:'Copy'},
      },
    }
    function RecoveryPanel({api,t,status,refresh,run,busy}) {
      const l=recoveryLabels[t.locale().toLowerCase().startsWith('ru')?'ru':'en']
      const [events,setEvents]=React.useState(null)
      const [importing,setImporting]=React.useState(false)
      const [selected,setSelected]=React.useState(null)
      const [password,setPassword]=React.useState('')
      const [preview,setPreview]=React.useState(null)
      const [notice,setNotice]=React.useState('')
      const [error,setError]=React.useState('')
      const token=React.useRef(null)
      const pending=Boolean(busy)
      const intervals=[0,30,60]
      const limit=12*1024*1024
      function resetImport(open=false) {
        token.current=null; setPreview(null); setSelected(null); setPassword(''); setImporting(open)
        setError('');setNotice('')
      }
      React.useEffect(()=>{
        const clear=()=>setPassword('')
        window.addEventListener('blur',clear)
        document.addEventListener('visibilitychange',clear)
        return ()=>{
          token.current=null
          window.removeEventListener('blur',clear)
          document.removeEventListener('visibilitychange',clear)
        }
      },[])
      React.useEffect(()=>{
        if (!preview) return
        const timer=setTimeout(()=>{
        if (token.current) { token.current=null;setPreview(null);setPassword('');setError(l.expired) }
        },Math.max(0,preview.until-Date.now()))
        return ()=>clearTimeout(timer)
      },[preview,l])
      function perform(name,failed,task) {
        if (pending || !status.unlocked) return
        void run(name,async()=>{
          setNotice('');setError('');setPassword('')
          try { await task() }
          catch { setError(failed) }
          finally { await refresh() }
        })
      }
      function updateClipboard(seconds) {
        if (!intervals.includes(seconds)) return
        perform('clipboard',l.changeError,async()=>{
          const result=await api.setClipboard(seconds)
          if (result?.clipboardSeconds!==seconds) throw Error()
          setNotice(l.changed)
        })
      }
      function download() {
        perform('backup',l.downloadError,async()=>{
          const {data}=await api.backup()
          if (typeof data!=='string' || !data) throw Error()
          const blob=new Blob([data],{type:'application/json'})
          if (blob.size>limit) throw Error()
          const link=document.createElement('a')
          const url=URL.createObjectURL(blob)
          try {
            link.href=url; link.download=`Hybrid-Vault-${new Date().toISOString().slice(0,10)}.hvbackup`
            link.click()
          } finally { setTimeout(()=>URL.revokeObjectURL(url),30000) }
        })
      }
      function chooseFile(event) {
        const file=event.target.files?.[0]
        setSelected(null); setPassword(''); setError(''); setNotice('')
        if (!file) return
        if (!/\.hvbackup$/i.test(file.name) || !file.size || file.size>limit) {
          event.target.value='';setError(l.fileError);return
        }
        setSelected(file)
      }
      function verify(event) {
        event.preventDefault();event.stopPropagation()
        if (!selected || !password || preview) return
        perform('previewBackup',l.verifyError,async()=>{
          const data=await selected.text()
          const {count,token:value,renamed}=await api.previewBackup({data,password})
          if (!Number.isSafeInteger(count) || count<0 || typeof value!=='string' || !value) throw Error()
          token.current=value
          setPreview({count,renamed,until:Date.now()+60000})
        })
      }
      function confirmImport() {
        if (!preview?.count || !token.current) return
        if (Date.now()>=preview.until) {resetImport(true);setError(l.expired);return}
        perform('importBackup',l.importError,async()=>{
          const value=token.current
          resetImport();setEvents(null)
          const {count}=await api.importBackup({token:value})
          if (count!==preview.count) throw Error()
          setNotice(`${l.done} ${count}`)
        })
      }
      function loadActivity() {
        perform('activity',l.activityError,async()=>{
          const result=await api.activity()
          if (!Array.isArray(result?.events)) throw Error()
          setEvents(result.events)
        })
      }
      const button=(label,onClick,options={})=>h('button',{type:'button',className:'hv_btn',disabled:pending,onClick,...options},label)
      return h(React.Fragment,null,
        h('div',{className:'hv_block'},
          h('p',{className:'hv_note'},status.watchAvailable?l.watch:l.noWatch),
          h('label',{className:'hv_bar'},l.clipboard,
            h('select',{className:'hv_input hv_idle',value:status.clipboardSeconds??0,disabled:pending || importing,
              onChange:event=>updateClipboard(Number(event.target.value))},
              intervals.map(seconds=>h('option',{key:seconds,value:seconds},seconds?`${seconds} ${l.seconds}`:l.off)))),
          h('p',{className:'hv_note'},l.clipboardNote)),
        h('div',{className:'hv_block'},h('strong',null,l.backup),h('p',{className:'hv_note'},l.hint),
          !importing && h('div',{className:'hv_bar'},button(busy==='backup'?t('working'):l.download,download),button(l.choose,()=>resetImport(true))),
          importing && !preview && h('form',{className:'hv_block',autoComplete:'off',onSubmit:verify},
            h('label',{className:'hv_field'},l.file,h('input',{type:'file',accept:'.hvbackup',className:'hv_input',disabled:pending,onChange:chooseFile})),
            selected && h('span',{className:'hv_meta'},selected.name),
            field(l.password,password,setPassword,{required:true,sensitive:true,disabled:pending || !selected}),
            h('div',{className:'hv_bar'},button(busy==='previewBackup'?t('working'):l.verify,undefined,
              {type:'submit',className:'hv_btn primary',disabled:pending || !selected || !password}),button(t('cancel'),()=>resetImport()))),
          preview && h('div',{className:'hv_block'},h('strong',{role:'status'},`${l.verified} ${preview.count}`),
            h('span',{className:'hv_meta'},selected?.name,' · ',l===recoveryLabels.ru?'Будут переименованы: ':'Will be renamed: ',preview.renamed),
            preview.count>0 && h('p',{className:'hv_note'},l.warn),
            h('div',{className:'hv_bar'},preview.count>0 && button(l.confirm,confirmImport,{className:'hv_btn primary'}),button(t('cancel'),()=>resetImport()))),
          busy==='importBackup' && h('span',{role:'status'},t('working'))),
        errorBox(error),notice && h('div',{className:'hv_notice',role:'status'},notice),
        h('div',{className:'hv_block'},
          h('div',{className:'hv_bar'},button(l.activity,()=>events?setEvents(null):loadActivity(),{'aria-expanded':Boolean(events),disabled:pending || importing}),
            events && button(l.refresh,loadActivity,{disabled:pending || importing})),
          events && !events.length && h('p',{className:'hv_note'},l.empty),
          events?.length>0 && h('div',{style:{maxHeight:'16rem',overflow:'auto'}},events.map(({at,action,ok},i)=>
            h('div',{className:'hv_line hv_meta',key:i},
              h('span',null,Number.isFinite(Date.parse(at))?formatTime(at):'—'),
              h('span',null,Object.hasOwn(l.actions,action)?l.actions[action]:l.other),
              h('span',{className:ok===false?'hv_err':undefined},ok===true?l.ok:ok===false?l.failed:'—'))))))
    }

    // ── Secure form requested by the agent ──────────────────────────────────

    const cardLabels = {
      ru: {
        existing:'Выбрать из хранилища', create:'Ввести новые данные', selected:'Выбрано', stale:'Запись изменена',
        label:'Подходящие записи', placeholder:'Выберите запись', choose:'Выбрать', refresh:'Обновить',
        empty:'Нет подходящих записей. Можно ввести новые данные.',
        reference:'Агент получит ссылку после нажатия «Продолжить». Для использования потребуется отдельное разрешение.',
        resumeLocked:'Чтобы продолжить, разблокируйте хранилище во вкладке Vault и нажмите «Обновить».',
        manual:'Не удалось продолжить автоматически. Вернитесь к задаче вручную.',
        unlock:'Разблокируйте хранилище во вкладке Vault и нажмите «Обновить».',
        loadingError:'Не удалось получить список записей. Обновите список или введите новые данные.',
        touchError:'Хранилище не разблокировано. Повторите попытку или откройте вкладку Vault.',
      },
      en: {
        existing:'Choose from Vault', create:'Enter new details', selected:'Selected', stale:'Entry changed',
        label:'Matching entries', placeholder:'Choose an entry', choose:'Select', refresh:'Refresh',
        empty:'No matching entries. You can enter new details instead.',
        reference:'Continue sends the agent a reference. Using the secret requires separate approval.',
        resumeLocked:'To continue, unlock the vault in the Vault tab and click Refresh.',
        manual:'Could not resume automatically. Continue the task manually.',
        unlock:'Unlock the vault in the Vault tab and click Refresh.',
        loadingError:'Could not load matching entries. Refresh or enter new details.',
        touchError:'The vault is still locked. Try again or open the Vault tab.',
      },
    }
    const cardText = t => t.locale().toLowerCase().startsWith('ru') ? cardLabels.ru : cardLabels.en

    // Like Deliverables, publish turn-local data from matched session events.
    // Never use tool arguments or a global pending list to construct a form.
    const turnKey = 'hybrid-vault-request'
    const requestDefinition = {
      kind: turnKey,
      match(event) {
        const data = event.data
        if (data?.turn == null) return null
        if (event.type === 'turn/start') return { id: String(data.turn), role: 'start' }
        if ((event.type === 'tool/call' && data.name === 'vault_request' && data.callId)
          || (event.type === 'tool/result' && data.message?.source?.callId)) {
          return { id: String(data.turn), role: 'update' }
        }
        return null
      },
      start(_context, { event }) {
        return { turn: event.data.turn, calls: new Set(), ids: [] }
      },
      update({ state }, { event }) {
        const { data } = event
        if (event.type === 'tool/call') {
          return { ...state, calls: new Set(state.calls).add(data.callId) }
        }
        const message = data.message
        if (!message || message.isError || !state.calls.has(message.source.callId)) return state
        const result = requestFromBlock(message)
        const id = result?.requestId
        if (result?.ok !== true || result.kind !== turnKey || result.callId !== message.source.callId
          || (result.turn != null && result.turn !== state.turn) || !result.sessionId
          || typeof id !== 'string' || !id || state.ids.some((item) => item.id === id)) return state
        return { ...state, ids: [...state.ids, { id, sessionId: result.sessionId }] }
      },
      buildLocationData({ state }, scope, previous) {
        if (scope !== 'turn' || !state?.ids.length) return null
        if (previous?.turn === state.turn && previous.value === state.ids) return previous
        return { kind: 'turn', turn: state.turn, key: turnKey, value: state.ids }
      },
    }

    function RequestCard({ api, t, id, sessionId, latest }) {
      const settled = React.useSyncExternalStore(api.subscribe, () => api.receipt(sessionId,id))
      const text = cardText(t)
      const [syncError,setSyncError] = React.useState('')
      React.useEffect(()=>{
        if (!latest || !settled?.canResume) return
        let live=true, checking=false
        async function sync() {
          if (checking) return
          checking=true
          try {
            await api.refreshReceipt({sessionId,id})
            if (live) setSyncError('')
          } catch (failure) {
            if (live) setSyncError(cardLoadError(failure,t))
          } finally { checking=false }
        }
        void sync()
        window.addEventListener('focus',sync)
        return ()=>{live=false;window.removeEventListener('focus',sync)}
      },[api,t,id,sessionId,latest,settled?.canResume])
      if (settled) return h('div', {className:'hv_receipt',role:'status','aria-live':'polite'},
        h('strong',null,settled.title || t('requestTitle')),
        settled.deleted ? h('span',{className:'hv_meta'},t('requestDeleted'))
          : settled.stale ? h('span',{className:'hv_meta'},text.stale)
          : settled.status==='completed' ? h('span',{className:'hv_notice'},'✓ ',settled.selected ? text.selected : t('saved'))
          : h('span',{className:'hv_meta'},t('requestDismissed')),
        latest && settled.canResume && !settled.deleted && !settled.stale && (syncError || settled.needsUnlock ? h(React.Fragment,null,
          syncError ? errorBox(syncError) : h('div',{className:'hv_hint'},text.resumeLocked),
          h('button',{type:'button',className:'hv_btn',onClick:()=>void api.refreshReceipt({sessionId,id})
            .then(()=>setSyncError(''),failure=>setSyncError(cardLoadError(failure,t)))},syncError?t('retry'):text.refresh))
          : h('button',{type:'button',className:'hv_btn',onClick:()=>void api.resumeRequest({sessionId,id})},t('resumeTask'))),
        settled.manual && !settled.deleted && !settled.stale && h('div',{className:'hv_hint'},settled.selected ? text.manual : t('continuedFallback')))
      return h(RequestEditor,{api,t,id,sessionId})
    }

    function cardLoadError(failure,t) {
      return t(historyUnavailable(failure)?'historyError':'cardLoadError')
    }

    // Keep titles and revisions local to the open picker. Never fetch values or
    // retain the selected title in a receipt, the chat log or the form draft.
    function RequestPicker({api,t,id,sessionId,expiresAt,disabled,onSelect}) {
      const text = cardText(t)
      const [view,setView] = React.useState({mode:'loading'})
      const [choice,setChoice] = React.useState('')
      const version = React.useRef(0)
      const touching = React.useRef(false)
      function reset(mode) {
        ++version.current
        setChoice('')
        setView({mode})
      }
      async function load(unlock=false) {
        if (touching.current || Date.now() >= expiresAt) return
        reset(unlock?'touch':'loading')
        const current = version.current
        const valid = () => current===version.current && Date.now()<expiresAt && !document.hidden && document.hasFocus()
        try {
          if (unlock) {
            touching.current=true
            await api.touchAccess('unlock')
          }
          if (!valid()) return
          const status = await api.status()
          if (!valid()) return
          if (!status.unlocked) return setView({mode:'locked',touch:status.touchAvailable && status.touchId})
          const {entries} = await api.choices({id,sessionId})
          if (!valid()) return
          if (!Array.isArray(entries)) throw Error()
          setView({mode:'ready',entries:entries.map(({id,title,revision})=>({id,title,revision}))})
        } catch {
          if (valid()) setView({mode:'error',touchFailed:unlock})
        } finally {
          if (unlock) touching.current=false
          if (current===version.current && !valid()) reset('hidden')
        }
      }
      React.useEffect(()=>{
        void load()
        const hide = () => { if (!touching.current) reset('hidden') }
        const focus = () => { if (!document.hidden) void load() }
        const visibility = () => document.hidden ? hide() : focus()
        window.addEventListener('blur',hide)
        window.addEventListener('focus',focus)
        document.addEventListener('visibilitychange',visibility)
        return ()=>{
          ++version.current
          window.removeEventListener('blur',hide)
          window.removeEventListener('focus',focus)
          document.removeEventListener('visibilitychange',visibility)
        }
      },[api,id,sessionId,expiresAt])
      React.useEffect(()=>{
        if (view.mode!=='ready') return
        const current=version.current
        let timer, live=true
        async function check() {
          try {
            const state=await api.status()
            if (!live || current!==version.current) return
            if (!state.unlocked) {
              reset('locked')
              setView({mode:'locked',touch:state.touchAvailable && state.touchId})
            } else timer=setTimeout(check,1000)
          } catch { if (live && current===version.current) reset('error') }
        }
        timer=setTimeout(check,1000)
        return ()=>{live=false;clearTimeout(timer)}
      },[api,view])
      if (view.mode==='loading' || view.mode==='touch') return h('div',{role:'status'},t(view.mode==='touch'?'touchWait':'loading'))
      const selected=view.entries?.find(entry=>entry.id===choice)
      return h('div',{className:'hv_block'},
        view.entries?.length ? h(React.Fragment,null,
          h('label',{className:'hv_field'},h('span',{className:'hv_label'},text.label),
            h('select',{className:'hv_input',disabled,value:choice,onChange:event=>setChoice(event.target.value)},
              h('option',{value:'',disabled:true},text.placeholder),
              view.entries.map(entry=>h('option',{key:entry.id,value:entry.id},`${entry.title} · ${entry.id.slice(-6)}`)))),
          h('p',{className:'hv_note'},text.reference))
        : h('p',{className:'hv_note',role:'status'},view.mode==='ready'?text.empty:view.mode==='error'?
          (view.touchFailed?text.touchError:text.loadingError):view.mode==='locked'?text.unlock:text.label),
        h('div',{className:'hv_bar'},
          view.touch && h('button',{type:'button',className:'hv_btn hv_touch primary',disabled,onClick:()=>void load(true)},fingerprint(),t('touchOpen')),
          Boolean(view.entries?.length) && h('button',{type:'button',className:'hv_btn primary',disabled:disabled || !selected,
            onClick:()=>{if (selected && Date.now()<expiresAt) onSelect(selected)}},text.choose),
          h('button',{type:'button',className:'hv_btn',disabled,onClick:()=>void load()},text.refresh)))
    }
    function RequestEditor({ api, t, id, sessionId }) {
      const [setup,setSetup]=React.useState(false)
      const [request, setRequest] = React.useState(null)
      const [values, setValues] = React.useState({})
      const [busy, setBusy] = React.useState('')
      const [error, setError] = React.useState('')
      const [blocked, setBlocked] = React.useState(false)
      const [canChoose,setCanChoose] = React.useState(false)
      const [picking,setPicking] = React.useState(false)
      const text=cardText(t)
      const running = React.useRef(false)
      const generation = React.useRef(0)

      async function run(method,entry) {
        if (running.current || (request && request.status !== 'pending')) return
        running.current = true
        const current = ++generation.current
        setBusy(method)
        setError('')
        try {
          const args = { id, sessionId }
          if (method === 'submitRequest') args.values = values
          if (method === 'selectRequest') { args.entryId=entry.id; args.revision=entry.revision }
          const { request: next } = await api[method](args)
          if (generation.current !== current) return
          if (next?.id !== id || !['pending', 'completed', 'dismissed', 'expired'].includes(next.status)) {
            throw new Error('Invalid request status')
          }
          if (next.status === 'pending') {
            if (!Array.isArray(next.fields) || !next.fields.length || next.fields.length > 2) throw new Error('Invalid fields')
            const status = await api.status()
            if (generation.current !== current) return
            setCanChoose(status.format===2 && status.canWrite && !status.historyError)
            setBlocked(status.historyError ? 'historyError' : status.canWrite ? false : !status.exists ? 'setupFirst' : status.state==='corrupt' ? 'unavailable' : status.lockMode==='device' ? 'upgradeFirst' : 'vaultLockedShort')
          } else setValues({})
          setRequest(next)
        } catch (failure) {
          if (generation.current !== current) return
          // Never display raw transport errors: they can include request data.
          if (method==='selectRequest') setPicking(false)
          if (historyUnavailable(failure)) setBlocked('historyError')
          else if (method!=='selectRequest' && /VAULT_LOCKED|vault is locked/i.test(`${failure?.code} ${failure?.message}`)) setBlocked('vaultLockedShort')
          else if (/REQUEST_NOT_FOUND|REQUEST_EXPIRED|not found or expired/i.test(`${failure?.code} ${failure?.message}`)) {
            setValues({})
            setRequest({ status: 'expired', title: request?.title })
          } else if (method==='pendingRequest') setBlocked('cardLoadError')
          else setError(errorText(failure,t))
        } finally {
          if (generation.current === current) {
            running.current = false
            setBusy('')
          }
        }
      }

      React.useEffect(() => {
        void run('pendingRequest')
        const sync = () => { if (!running.current) void run('pendingRequest') }
        const off=api.onSetup(sync)
        window.addEventListener('focus',sync)
        return () => { off(); window.removeEventListener('focus',sync); ++generation.current; running.current = false }
      }, [api, id, sessionId])

      React.useEffect(() => {
        if (request?.status !== 'pending') return
        const timer = setTimeout(() => {
          setPicking(false); setValues({})
          if (!running.current) setRequest(prev => prev?.status === 'pending' ? {...prev,status:'expired'} : prev)
        }, Math.max(0,request.expiresAt-Date.now()))
        return () => clearTimeout(timer)
      }, [request,busy])
      const title = request?.title || t('requestTitle')
      const receipt = { completed: 'saved', dismissed: 'requestDismissed', expired: 'requestExpired' }[request?.status]
      if (receipt) return h('div', { className: 'hv_bar', role: 'status' },
        h('strong', null, title),
        h('span', { className: request.status === 'completed' ? 'hv_notice' : 'hv_meta' }, request.selected ? text.selected : t(request.continued===false?'continuedFallback':receipt)))

      const disabled = busy !== ''
      const retry = h('button', { type: 'button', className: 'hv_btn', disabled,
        onClick: () => run('pendingRequest') }, t('retry'))
      if (!request) return h('div', { className: 'hv_bar', role: 'status' },
        error || blocked ? h(React.Fragment, null, error || t(blocked), retry) : t('preparing'))

      if (setup) return h(SetupDialog,{api,t,close:()=>{setSetup(false);void run('pendingRequest')}})
      const choosing=canChoose && picking
      const canSave = !blocked && !choosing && request.fields.every(({ name }) => typeof values[name] === 'string' && values[name].trim())
      return h('form', {
        className: 'hv_pending', autoComplete: 'off', 'aria-busy': disabled,
        onSubmit(event) {
          event.preventDefault()
          event.stopPropagation()
          if (canSave) void run('submitRequest')
        },
      },
      h('strong', null, title),
      typeof request.reason==='string' && request.reason && h('p',{className:'hv_note',style:{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}},request.reason),
      !blocked && canChoose && h('div',{className:'hv_bar'},h('button',{type:'button',className:'hv_btn',disabled,onClick:()=>{
        if (!choosing && Object.values(values).some(Boolean) && !window.confirm(t('switchForm'))) return
        setValues({}); setError(''); setPicking(!choosing)
      }},choosing?text.create:text.existing)),
      errorBox(error),
        blocked ? h('div', { className: 'hv_bar', role: 'status' }, t(blocked),
          blocked==='setupFirst' && h('button',{type:'button',className:'hv_btn primary',disabled,onClick:()=>setSetup(true)},intro(t).title),retry)
        : choosing ? (busy==='selectRequest' ? h('div',{role:'status'},t('working')) : h(RequestPicker,{
          api,t,id,sessionId,expiresAt:request.expiresAt,disabled,onSelect:entry=>void run('selectRequest',entry)}))
        : h('div', { className: 'hv_form' }, request.fields.map((item) => {
          const sensitive = item.sensitive !== false
          const props = {
            className: item.multiline ? 'hv_area' : 'hv_input',
            value: values[item.name] ?? '', disabled, required: true,
            spellCheck: false, autoCorrect: 'off', autoCapitalize: 'none',
            autoComplete: sensitive ? 'new-password' : 'off',
            placeholder: item.placeholder,
            onChange(event) {
              const value = event.target.value
              setValues((prev) => ({ ...prev, [item.name]: value }))
            },
          }
          if (!item.multiline) props.type = sensitive ? 'password' : 'text'
          else if (sensitive) props.style = { WebkitTextSecurity: 'disc' }
          return h('label', { className: 'hv_field', key: item.name },
            h('span', { className: 'hv_label' }, fieldLabel(t, item)),
            h(item.multiline ? 'textarea' : 'input', props))
        })),
      h('div', { className: 'hv_bar' },
        !blocked && !choosing && h('button', { type: 'submit', className: 'hv_btn primary', disabled: disabled || !canSave },
          busy === 'submitRequest' ? t('saving') : t('requestSave')),
        h('button', { className: 'hv_btn', type: 'button', disabled,
          onClick: () => run('dismissRequest') }, t('dismiss'))))
    }

    function RequestTail({ api, t, sessionId, turn, useChat }) {
      const ids = turn.data.get(turnKey)
      const latest = useChat(snapshot => snapshot.timeline.turnOrder.at(-1) === turn.turn)
      if (!sessionId || !ids?.length) return null
      return h(React.Fragment, null, ids.filter((entry) => entry.sessionId === sessionId).map(({ id }) =>
        h(RequestCard, { key: `${sessionId}:${id}`, api, t, id, sessionId, latest })))
    }

    return {
      inject: ['slots', 'connection', 'locale', 'uiConversation'],
      apply(ctx) {
        const style = document.createElement('style')
        style.dataset.plugin = 'hybrid-vault'
        style.textContent = CSS
        document.head.appendChild(style)
        ctx.effect(() => () => style.remove())

        const t = makeT(ctx)
        const api = makeApi(ctx)

        ctx.slots.inject('conversation.view', () => ctx.slots.register({
          name: 'conversation.view',
          id: 'hybrid-vault',
          order: 72,
          label: () => t('tab'),
          inject: () => ({ api, t }),
        }, VaultPanel))

        ctx.uiConversation.events.register(requestDefinition)

        ctx.slots.inject('conversation.input.dock',()=>ctx.slots.register({
          name:'conversation.input.dock',id:'hybrid-vault-welcome',order:30,
          inject:()=>({api,t}),
        },Welcome))

        ctx.slots.inject('conversation.chat.turnTail', () => ctx.slots.register({
          name: 'conversation.chat.turnTail',
          id: 'hybrid-vault-pending',
          order: 20,
          label: () => t('requestTitle'),
          inject: () => ({ api, t }),
        }, RequestTail))
      },
    }
  },
})
