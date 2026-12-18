// Hybrid Vault: a management tab and one inline card per conversation request.
window.__ModuleLoader__.load({
  id: 'hybrid-vault',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const NS = 'hybrid-vault'

    const EN = {
      revokeFirst:'Revoke DSH access in the entry details first.',duplicateCheckFailed:'Duplicate check unavailable.',
      linked:'Linked',leaseNotice:'Vault locked. Linked services still have access.',endAccess:'End access',settings:'Vault settings',
      openPrivate:'Open',choosePrivate:'Choose entry',closePrivate:'Close',secretPlaceholder:'Secret value',passwordPlaceholder:'Password',
      tab: 'Vault',touchLabel:'Touch ID',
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
      touchUnavailable:'Unavailable. Requires Apple Silicon, macOS 13+ and a working Touch ID setup.',
      touchBeta:'Experimental', touchForget:'Remove saved enrollment',
      touchHint:'Unlock with your fingerprint or master password.',
      touchEnabled:'If fingerprints change, use your master password and set up Touch ID again.', touchDisabled:'Touch ID disabled.',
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
      databaseUrl:'Database connection URL',secretUrl:'Secret URL',privateKey:'Private key (PEM)',sshKey:'SSH private key',oauthToken:'OAuth token',webhookUrl:'Webhook URL',botToken:'Bot token',duplicates:'Duplicates',duplicateGroup:'Duplicate group',privateTitle:'Private view',privateHint:'Reveal or copy manually. The value stays out of chat.',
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
      revokeFirst:'Сначала отзовите доступ DSH в деталях записи.',duplicateCheckFailed:'Не удалось проверить дубликаты.',
      linked:'Привязано',leaseNotice:'Vault закрыт. Разрешённые сервисы ещё имеют доступ.',endAccess:'Завершить доступ',settings:'Настройки Vault',
      openPrivate:'Открыть',choosePrivate:'Выбрать запись',closePrivate:'Закрыть',secretPlaceholder:'Секретное значение',passwordPlaceholder:'Пароль',
      tab: 'Хранилище',touchLabel:'Touch ID',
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
      touchUnavailable:'Недоступно. Нужны Apple Silicon, macOS 13+ и настроенный Touch ID.',
      touchBeta:'Экспериментально', touchForget:'Удалить привязку Touch ID',
      touchHint:'Вход по отпечатку или мастер-паролю.',
      touchEnabled:'Если отпечатки изменятся, войдите по мастер-паролю и настройте Touch ID заново.', touchDisabled:'Touch ID отключён.',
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
      databaseUrl:'Строка подключения к БД',secretUrl:'Секретная ссылка',privateKey:'Приватный ключ (PEM)',sshKey:'Приватный ключ SSH',oauthToken:'Токен OAuth',webhookUrl:'Адрес вебхука',botToken:'Токен бота',duplicates:'Дубликаты',duplicateGroup:'Группа дублей',privateTitle:'Личный просмотр',privateHint:'Показать или скопировать значение можно только вручную. В чат оно не попадёт.',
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

    const ZH = {
      tab:'凭据库',title:'Hybrid Vault',settings:'凭据库设置',touchLabel:'触控 ID',
      revokeFirst:'请先在记录详情中撤销 DSH 的访问权限。',duplicateCheckFailed:'无法检查重复记录。',
      linked:'已关联',leaseNotice:'凭据库已锁定。已授权的服务仍可访问凭据。',endAccess:'终止访问',
      openPrivate:'打开',choosePrivate:'选择记录',closePrivate:'关闭',secretPlaceholder:'凭据内容',passwordPlaceholder:'密码',
      setupFirst:'请先设置凭据库，再保存第一条凭据。',upgradeFirst:'请先在“凭据库”选项卡中升级旧版凭据库。',
      switchForm:'切换模板会清空已输入的内容。继续吗？',lock:'锁定',locked:'凭据库已锁定',loading:'正在加载…',
      unlockHint:'解锁后即可查看凭据。',lockedAdd:'无需解锁即可添加凭据。查看或编辑已有记录前，请先解锁。',
      deviceHint:'旧版凭据库 · 使用本机密钥只能读取记录。',readOnly:'只读',unavailable:'无法打开凭据库。请检查文件或从备份恢复。',
      invalidPassword:'主密码错误或凭据库密钥已损坏。',mismatch:'两次输入的密码不一致。',
      auditError:'无法使用审计日志。请检查存储权限。',stale:'记录已更改。请关闭编辑器并重新打开记录。',
      staleRead:'记录已更改。请重新打开后再试。未显示或复制任何内容。',historyError:'聊天卡片历史记录不可用。你仍可在“凭据库”选项卡中管理凭据。',
      cardLoadError:'无法加载此卡片。请重试以查看状态。',requestDeleted:'记录已删除',duplicate:'名称已被占用。请使用其他名称或编辑已有记录。',
      invalidFields:'请填写名称和各字段的值。字段名称不能重复。',copy:'复制',copied:'已复制到系统剪贴板',copyError:'剪贴板不可用。请检查应用权限。',
      fieldKey:'键',custom:'自定义',extra:'添加字段',drop:'移除字段',multiline:'多行',fieldLabel:'字段标签',
      keep:'留空可保留原值。智能体可以看到名称和字段标签。',publicLabels:'智能体可以看到名称和字段标签。请勿在其中填写敏感信息。',
      noMatches:'没有匹配的凭据',removed:'已删除',clear:'清空搜索',access:'显示 15 秒',details:'详情',less:'收起',working:'正在处理…',
      unlock:'解锁',masterPassword:'主密码',confirmPassword:'确认密码',create:'创建凭据库',
      createHint:'请设置至少 8 个字符的主密码。系统不会保存主密码，忘记后无法找回。',noVault:'尚未创建凭据库',
      add:'添加凭据',edit:'编辑',remove:'删除',reveal:'显示内容',hide:'隐藏',security:'安全',migrate:'升级凭据库',
      migrateHint:'升级后，锁定时也能保存新凭据。请为新版凭据库设置并确认密码。旧版凭据库的备份将保留。',
      cleanup:'已停用钥匙串解锁，但未能移除旧的系统记录。',legacyRisk:'旧设备密钥仍可打开备份。请妥善保管密钥和备份。',
      keyOn:'启用钥匙串',keyOff:'断开钥匙串',keyOpen:'使用钥匙串解锁',keyError:'无法访问钥匙串。请使用主密码。',
      keyHint:'可选的 macOS 身份验证方式。仍可使用主密码。',keyMissing:'钥匙串需要受支持且已签名的 macOS 辅助程序。可使用主密码解锁。',
      touchOpen:'使用触控 ID 解锁',touchOn:'启用触控 ID',touchOff:'停用触控 ID',touchWait:'正在等待触控 ID 验证…',
      touchSetup:'设置触控 ID',touchFirst:'请先使用主密码解锁，再到凭据库设置中启用触控 ID。',
      origin:'仅允许此 HTTPS 来源（可选）',originError:'请输入不含路径、凭据或查询参数的 HTTPS 来源，例如 https://api.example.com。',
      clipFailed:'无法清空剪贴板。请手动清空。',touchUnavailable:'不可用。需要搭载 Apple 芯片的 Mac、macOS 13 或更高版本，且触控 ID 已设置并可用。',
      touchBeta:'实验性功能',touchForget:'移除已保存的触控 ID 绑定',touchHint:'使用指纹或主密码解锁。',
      touchEnabled:'如果指纹有变，请使用主密码解锁并重新设置触控 ID。',touchDisabled:'已停用触控 ID。',
      touchMissing:'已设置触控 ID，但在这台 Mac 上不可用。请使用主密码。',touchError:'触控 ID 解锁失败。请使用主密码。如果指纹有变，请重新设置触控 ID。',
      touchChangeError:'未能更改触控 ID 设置。主密码仍然有效。',upgraded:'凭据库已升级。现在锁定时也能保存凭据。',continuedFallback:'已保存。如有需要，请手动返回任务。',
      cancel:'取消',save:'保存',saving:'正在保存…',saved:'已保存',resumeTask:'继续',search:'搜索凭据',empty:'还没有凭据。请添加一条，或让智能体打开安全输入表单。',
      fieldTitle:'名称',fieldApiUrl:'API 地址',fieldApiKey:'API 密钥',databaseUrl:'数据库连接地址',secretUrl:'私密链接',privateKey:'私钥（PEM）',sshKey:'SSH 私钥',
      oauthToken:'OAuth 令牌',webhookUrl:'Webhook 地址',botToken:'机器人令牌',duplicates:'重复记录',duplicateGroup:'重复组',
      privateTitle:'私密查看',privateHint:'请手动显示或复制。凭据内容不会发送到聊天中。',fieldUsername:'用户名',fieldPassword:'密码',fieldValue:'值',
      template:'模板',templateKeyValue:'键值对',templateApiKey:'API 密钥',templateApiUrlKey:'API 地址和密钥',templateUsernamePassword:'用户名和密码',required:'必填',
      removeConfirm:'确定要删除此凭据吗？此操作无法撤销。',requestTitle:'安全输入',requestSave:'保存到凭据库',
      requestUnavailable:'此表单已失效。请让智能体创建新表单。',preparing:'正在准备安全表单…',requestDismissed:'已忽略',requestExpired:'表单已过期',retry:'重试',
      vaultLockedShort:'请在“凭据库”选项卡中解锁 Hybrid Vault。',insertFailed:'草稿已更改或输入框正忙。请重新打开选择器后再试。',
      done:'完成',dismiss:'忽略',error:'操作失败',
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
      .hv_welcome { box-sizing:border-box; width:calc(100% - 32px);max-width:var(--dsh-chat-content-width,760px);margin:6px auto; padding:10px 14px; gap:8px;overflow-wrap:anywhere; }
      .hv_shield_dock {
        --hv-inset:var(--dsh-composer-dock-inset,4px);
        box-sizing:border-box;flex:none;margin:0 auto;max-height:36vh;overflow:auto;overflow-wrap:anywhere;
        width:calc(100% - 2 * var(--dsh-composer-side-clearance,8px) - 4 * var(--hv-inset));
        max-width:calc(var(--dsh-composer-card-max-width,760px) - 4 * var(--hv-inset));
        border-radius:var(--dsw-radius-md,10px);background:var(--dsw-specific-menu,var(--dsw-alias-card-fill));
        --dsw-elevation-stroke-color:var(--dsw-alias-border-l1);box-shadow:var(--dsw-elevation-panel);
        backdrop-filter:var(--dsw-menu-backdrop-filter);color:var(--dsw-alias-label-primary);
      }
      .hv_shield_dock:has(.hv_receipt) { min-height:min(36px,36vh); }
      .hv_shield_dock .hv_receipt,.hv_shield_dock > .hv_line,.hv_shield_dock > .hv_bar {
        box-sizing:border-box;min-height:36px;margin:0;padding:4px 5px 4px 12px;border:0;gap:6px 10px;
      }
      .hv_shield_dock > div + div { border-top:1px solid var(--dsw-alias-border-l1); }
      .hv_shield_dock .hv_receipt strong { flex:1 1 92px;font-size:13px;line-height:24px; }
      .hv_shield_dock .hv_receipt > code { color:var(--dsw-alias-label-primary-dimmed); }
      .hv_shield_dock .hv_actions { margin-inline-start:auto;justify-content:flex-end; }
      .hv_shield_dock .hv_icon,.hv_shield_dock .hv_private_eye.hv_btn {
        display:inline-flex;align-items:center;justify-content:center;flex:none;width:28px;height:28px;
        padding:0;border:0;border-radius:999px;background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer;
      }
      .hv_shield_dock .hv_icon:enabled:hover,.hv_shield_dock .hv_private_eye.hv_btn:hover { background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary); }
      .hv_shield_dock .hv_icon.hv_delete:enabled:hover { color:var(--dsw-alias-state-error-primary); }
      .hv_shield_dock .hv_icon:focus-visible { outline:2px solid var(--dsw-alias-link);outline-offset:-2px; }
      .hv_shield_dock .hv_icon:disabled { opacity:.4;cursor:default; }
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
      .hv_settings_body > .hv_block + .hv_block { border-top:1px solid var(--dsw-alias-border-l1); padding-top:12px; }
      .hv_settings .hv_note { line-height:1.45; }
      .hv_settings .hv_switch + .hv_note { margin-top:4px; }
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
        return typeof snap==='string'?snap:String((snap && (snap.active || snap.id || snap.locale)) || 'en')
      } catch {
        return 'en'
      }
    }

    function uiLang(t) {
      const language=t.locale().toLowerCase().split(/[-_]/,1)[0]
      return language==='ru' || language==='zh' ? language : 'en'
    }

    function makeT(ctx) {
      const dictionaries={en:EN,ru:RU,zh:ZH}
      function t(key, fallback) {
        return dictionaries[uiLang(t)][key] || fallback || key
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
        shieldPolicy:null,configureShield:'request',saveShield:'request',editShield:'request',
        credentialStatus:'request',credentialAction:'request',pendingAccess:'request',finishAccess:'request',
        mcpInfo:'request',mcpConnect:'request',mcpDisconnect:'request',
        welcome:null, deferWelcome:null,
        save: 'entry',
        remove: 'request',
        reveal: 'request',duplicateGroups:null,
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
      const shieldListeners=new Set()
      let policy,policyVersion=0
      function updatePolicy(value) {
        if (typeof value?.enabled!=='boolean') return
        if (policy && ['enabled','autoSave','warn'].every(k=>policy[k]===value[k])) return
        policy=value
        for(const listener of shieldListeners)listener()
      }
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
        shieldSnapshot:()=>policy,
        onShield:fn=>{shieldListeners.add(fn);return ()=>shieldListeners.delete(fn)},
        refreshShield:async()=>{
          const current=++policyVersion
          const next=await call('shieldPolicy')
          if(current===policyVersion)updatePolicy(next)
        },
        configureShield:async request=>{
          const next=await call('configureShield',request)
          ++policyVersion;updatePolicy(next);return next
        },
        credentialStatus:request=>call('credentialStatus',request),credentialAction:request=>call('credentialAction',request),
        mcpInfo:request=>call('mcpInfo',request),mcpConnect:request=>call('mcpConnect',request),
        mcpDisconnect:request=>call('mcpDisconnect',request),
        pendingAccess:request=>call('pendingAccess',request),finishAccess:request=>call('finishAccess',request),
        saveShield:request=>call('saveShield',request),
        editShield:request=>call('editShield',request),
        choices: request => call('choices',request),
        selectRequest: request => formCall('selectRequest',request),
        save: (entry) => call('save', entry),
        remove: (id,revision) => call('remove', {id,revision}),
        reveal: (id,field,revision) => call('reveal', {id,field,revision}),
        duplicateGroups:()=>call('duplicateGroups'),
        dismissRequest: request => formCall('dismissRequest',request),
        pendingRequest: request => formCall('pendingRequest',request),
        submitRequest: request => formCall('submitRequest',request),
      }
    }

    function formatTime(value,t) {
      if (!value) return '—'
      const date = new Date(value)
      return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString(uiLang(t))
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
      if (/DSH_LINKED|Revoke DSH/i.test(`${error?.code} ${error?.message}`)) return t('revokeFirst')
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
    const secretShapes={'database-url':'databaseUrl','secret-url':'secretUrl','private-key':'privateKey','ssh-key':'sshKey','oauth-token':'oauthToken',webhook:'webhookUrl','bot-token':'botToken'}
    for (const key of Object.values(secretShapes))fieldKeys[key]=key
    function fieldLabel(t, item) {
      if (Object.values(secretShapes).includes(item.name))return t(item.name)
      if (Object.hasOwn(fieldKeys, item.name) && (!item.label || [EN,RU,ZH].some(dict=>dict[fieldKeys[item.name]]===item.label) || /^(Key|Value|API URL|API Key|Username|Password)$/i.test(item.label))) {
        return t(fieldKeys[item.name])
      }
      return item.label || item.name
    }
    const shapes = {
      'api-key': ['apiKey'], 'api-url-key': ['apiUrl', 'apiKey'], 'username-password': ['username', 'password'],
      'key-value': ['key', 'value'], ...Object.fromEntries(Object.entries(secretShapes).map(([k,v])=>[k,[v]])), custom: ['field1'],
    }
    function templateLabel(t, name) {
      if (Object.hasOwn(secretShapes,name))return t(secretShapes[name])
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
      zh:{
        favorites:'收藏',favorite:'已收藏',category:'分类',categories:'所有分类',tag:'标签',addTag:'+ 标签',removeTag:'移除标签',
        search:'按名称、类型、分类或标签搜索',expires:'有效期至（含当日，UTC）',expiry:'有效期',all:'不限有效期',soon:'30 天内到期',
        expired:'已过期',until:'有效期至',overdue:'已过期',clear:'重置',invalid:'请检查分类（最多 60 个字符）、标签（最多 10 个，每个最多 32 个字符）和日期。',
        generate:'生成密码',generated:'已生成 24 个字符的密码，未复制到剪贴板。',failed:'无法安全生成密码。请手动输入。',show:'显示密码 15 秒',hide:'隐藏密码',
      },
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
      if (['enabled','autoSave','warn'].some(k=>previous.shield?.[k]!==current.shield?.[k])) return current
      return ['touchAvailable','touchId','keychain','keychainAvailable','historyError','auditError','idleMinutes','watchAvailable','clipboardSeconds','hasLeases']
        .some(key=>previous[key]!==current[key]) ? current : previous
    }
    async function readCurrentField(api,entry,item,isCurrent,onStale) {
      let record
      try {record=await api.reveal(entry.id,item.name,entry.revision)} catch(error) {
        if (/STALE_ENTRY/.test(`${error?.code} ${error?.message}`)) {if(isCurrent())await onStale();return}
        throw error
      }
      if (!isCurrent()) return
      if (record.revision !== entry.revision) { await onStale(); return }
      if (typeof record.value !== 'string') throw Error('Invalid field')
      return record.value
    }
    const settingsText = {
      zh:{
        setup:'设置触控 ID',step:'第 1 步，共 2 步。先使用主密码解锁，再在这台 Mac 上确认触控 ID。',
        next:'解锁并继续',last:'第 2 步，共 2 步。启用触控 ID 并按 macOS 的提示操作。',
        idle:'自动锁定',minutes:'分钟',off:'关闭',on:'开启',after:'闲置多久后锁定',
        change:'更改主密码',current:'当前密码',nextPassword:'新密码',repeat:'确认新密码',
        hint:'密码至少需要 8 个字符。请保留旧密码，以便打开旧备份。',same:'新密码不能与当前密码相同。',
        updated:'主密码已更改。',failed:'无法确认密码是否已更改。请检查当前密码后重试。',idleFailed:'无法确认自动锁定间隔。请检查设置后重试。',
      },
      en:{
        setup:'Set up Touch ID', step:'Step 1 of 2. Unlock with your master password. Then confirm Touch ID on this Mac.',
        next:'Unlock and continue', last:'Step 2 of 2. Switch on Touch ID and follow the macOS prompt.',
        idle:'Auto-lock', minutes:'min', off:'off', on:'on', after:'Lock after inactivity',
        change:'Change master password', current:'Current password', nextPassword:'New password', repeat:'Confirm new password',
        hint:'Use at least 8 characters. Keep your old password for earlier backups.', same:'Choose a password different from your current one.',
        updated:'Master password changed.', failed:'Could not confirm the change. Check the current password and try again.',
        idleFailed:'Could not confirm the auto-lock interval. Check the setting and try again.'
      },
      ru:{
        setup:'Настройка Touch ID', step:'Шаг 1 из 2. Войдите по мастер-паролю, затем подтвердите настройку Touch ID на этом Mac.',
        next:'Войти и продолжить', last:'Шаг 2 из 2. Включите Touch ID и следуйте подсказкам macOS.',
        idle:'Автоблокировка', minutes:'мин', off:'выкл.', on:'вкл.', after:'Блокировка при бездействии',
        change:'Сменить мастер-пароль', current:'Текущий пароль', nextPassword:'Новый пароль', repeat:'Повторите пароль',
        hint:'От 8 символов. Для старых копий нужен прежний пароль.', same:'Новый пароль совпадает с текущим.',
        updated:'Мастер-пароль изменён.', failed:'Не удалось сменить пароль. Проверьте текущий пароль.',
        idleFailed:'Не удалось сохранить интервал блокировки.'
      },
    }
    function settingsLocale(t) { return settingsText[uiLang(t)] }
    const introText = {
      zh:{title:'设置 Hybrid Vault',why:'将密钥和密码保存在本机。聊天时只需选择记录，无需发送凭据本身。',
        later:'稍后设置',path:'随时可以在“凭据库”选项卡中继续设置。',safety:'请勿在聊天中发送主密码。仅在此表单中输入，并另行妥善保管。',
        ready:'凭据库已创建',offer:'要在这台 Mac 上启用实验性的触控 ID 解锁吗？仍可使用主密码。',skip:'暂不启用',done:'完成',enabled:'已启用触控 ID',
        next:'在凭据库中添加第一条记录，或返回请求卡片。换设备前，请在凭据库设置中创建备份。',
        exists:'凭据库已设置。请在“凭据库”选项卡中解锁。',fail:'无法确认是否已创建。请先查看“凭据库”选项卡再重试。',
        cancelled:'凭据库已创建。暂未启用触控 ID，稍后可在凭据库设置中启用。'},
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
    const intro=t=>introText[uiLang(t)]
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
      const org = organizeText[uiLang(t)]
      const [filters,setFilters] = React.useState({})
      const [today,setToday] = React.useState(()=>new Date().toISOString().slice(0,10))
      const [showDraftPassword,setShowDraftPassword] = React.useState(false)
      const [setupTouch,setSetupTouch] = React.useState(false)
      const [status, setStatus] = React.useState(null)
      const [entries, setEntries] = React.useState([])
      const [duplicateIds,setDuplicateIds]=React.useState(new Map())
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
        setPassword(''); setConfirm(''); setEntries([]); setDuplicateIds(new Map()); setNotice('')
      }, [redact])
      const refresh = React.useCallback(async () => {
        const check = ++generation.current
        redact()
        try {
          const state = await api.status()
          if (check !== generation.current) return
          const list = state.unlocked ? (await api.list()).entries : []
          let groups=[]
          if(state.unlocked && state.format===2 && list.length>1){
            try {groups=(await api.duplicateGroups()).groups}
            catch {
              const now=await api.status()
              if(!now.unlocked || now.accessEpoch!==state.accessEpoch)throw Error('VAULT_LOCKED')
              if(check===generation.current)setError(t('duplicateCheckFailed'))
            }
          }
          if (check !== generation.current) return
          if (visible.current !== state.unlocked) reset()
          visible.current = state.unlocked
          setStatus(state); setEntries(list);setDuplicateIds(new Map(groups.flatMap((group,i)=>group.map(id=>[id,i+1]))))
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
          label:template === 'custom' ? '' : t(fieldKeys[name]), sensitive:!['key','username','apiUrl'].includes(name), multiline:['privateKey','sshKey'].includes(name) })), values:{} }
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
              h('small',null,`${templateLabel(t,entry.template)} · ${formatTime(entry.updatedAt,t)}`),
              duplicateIds.has(entry.id) && h('small',{className:'hv_due'},`${t('duplicateGroup')} ${duplicateIds.get(entry.id)} · …${entry.id.slice(-6)}`),
              labels && h('small',null,labels),
              entry.expiresOn && h('small',{className:expiry==='expired'?'hv_expired':expiry?'hv_due':''},
                `${expiry==='expired'?org.overdue:org.until} ${entry.expiresOn} UTC`)),
            h('div', { className:'hv_bar' },
              button(t(expandedHere ? 'less':'details'),toggle,'small',{'aria-expanded':expandedHere}),
              canAdd && button(t('edit'),() => { closeEditor(); setDraft({ ...entry, values:{} }) },'small'),
              entry.linked ? h('span',{className:'hv_meta'},'DSH · ',t('linked')) : canAdd && button(t('remove'),() => { closeEditor(); setDeleting(entry.id) },'small danger'))),
          expandedHere && status.format===2 && ['api-key','api-url-key'].includes(entry.template) && h('div',{className:'hv_bar'},
            h(McpConnect,{api,t,id:entry.id,onChanged:refresh}),h(CredentialControl,{api,t,id:entry.id,onChanged:refresh})),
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
              button(t(shown ? 'hide':'reveal'),shown ? redact : event => privateClick(event) && run('show',() => readField(entry,item,false)), 'small',
                { title:t(shown ? 'hide':'access'), 'aria-label':`${t(shown ? 'hide':'access')}: ${label}` }),
              button(t('copy'),event => privateClick(event) && run('copy',() => readField(entry,item,true)),'small',{'aria-label':`${t('copy')}: ${label}`}))
          }))
      }
      function filterBar() {
        const categories=[...new Set([...entries.map(entry=>entry.category),filters.category].filter(Boolean))].sort((a,b)=>a.localeCompare(b))
        function change(patch) {closeEditor(); setFilters({...filters,...patch})}
        return h('div',{className:'hv_bar hv_filters'},
          button(`★ ${org.favorites}`,()=>change({favorite:!filters.favorite}),filters.favorite?'primary':'',{'aria-pressed':!!filters.favorite}),
          (duplicateIds.size>0 || filters.duplicates) && button(`${t('duplicates')} · ${duplicateIds.size}`,()=>change({duplicates:!filters.duplicates}),filters.duplicates?'primary':'',{'aria-pressed':!!filters.duplicates}),
          h('select',{className:'hv_input','aria-label':org.category,value:filters.category||'',disabled:pending,onChange:e=>change({category:e.target.value})},
            h('option',{value:''},org.categories),categories.map(c=>h('option',{key:c,value:c},c))),
          h('select',{className:'hv_input','aria-label':org.expiry,value:filters.expiry||'',disabled:pending,onChange:e=>change({expiry:e.target.value})},
            h('option',{value:''},org.all),h('option',{value:'soon'},org.soon),h('option',{value:'expired'},org.expired)),
          (query || filters.favorite || filters.category || filters.expiry || filters.duplicates) && button(org.clear,()=>{closeEditor();setFilters({});setQuery('')},'small'))
      }
      const shown = entries.filter(entry=>(!filters.duplicates || duplicateIds.has(entry.id)) && matchesOrganization(entry,templateLabel(t,entry.template),query,filters,today))
      if(filters.duplicates)shown.sort((a,b)=>duplicateIds.get(a.id)-duplicateIds.get(b.id))
      return h('section', { className:'hv_root', 'aria-busy':pending },
        welcomeStep && open && h(SetupDialog,{api,t,initial:welcomeStep,close:()=>{setWelcomeStep(null);void refresh()}}),
        h('div',{ className:'hv_line' },h('h2',null,t('title')),
          h('div',{className:'hv_bar'},
            canAdd && !draft && button(`+ ${t('add')}`,() => { closeEditor(); setDraft(newDraft('api-key')) },'primary'),
            open && button(t('lock'),() => run('lock',async () => { reset(); await api.lock(); await refresh() })))),
        errorBox(error), notice && h('div',{ className:'hv_notice',role:'status' },notice),
        status?.auditError && errorBox(t('auditError')),
        status?.historyError && errorBox(t('historyError')),
        !open && status?.hasLeases && h('div',{className:'hv_bar'},
          h('span',{className:'hv_meta'},t('leaseNotice')),
          button(t('endAccess'),()=>run('lock',async()=>{await api.lock();await refresh()}))),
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
      const monitoring=recoveryLabels[uiLang(t)]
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
      const summary=[showTouch && status.touchId?`${t('touchLabel')}: ${labels.on}`:null,`${labels.idle}: ${idleLabel(idle)}`].filter(Boolean).join(' · ')
      return h('section',{className:'hv_card hv_settings'},
        editable ? h('button',{type:'button',className:'hv_btn hv_line','aria-expanded':expanded,disabled:pending,
          onClick:()=>{resetSettings();setExpanded(!expanded)}},
          h('strong',null,t('settings')),h('span',{className:'hv_meta'},summary,' ',h('span',{'aria-hidden':true},expanded?'▴':'▾')))
          : h('h3',{className:'hv_row'},t('security')),
        (!editable || expanded) && h('div',{className:'hv_settings_body'},
        guide && showTouch && !status.touchId && h('div',{className:'hv_notice',role:'status'},labels.last),
        editable && h('div',{className:'hv_bar'},h('button',{
          ref:enableButton,type:'button',role:'switch','aria-checked':Boolean(status.touchId),'aria-label':t('touchLabel'),
          className:'hv_btn hv_switch',disabled:pending || !showTouch,onClick:()=>{
            resetSettings();void touch(status.touchId?'disable':'enable')
          },
        },h('span',{className:'hv_switch_track','aria-hidden':true}),busy==='touch'?t('working'):t('touchLabel')),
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
          h('p',{className:'hv_note'},status.watchAvailable?monitoring.watch:monitoring.noWatch),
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
        editable && !changing && h(ShieldSettings,{api,t,status,refresh,run,busy}),
        editable && !changing && h(RecoveryPanel,{key:status.vaultId,api,t,status,refresh,run,busy})))
    }

    const recoveryLabels={
      zh:{
        watch:'正在监测 Mac 睡眠和锁屏。离开前请手动锁定凭据库。',noWatch:'无法监测睡眠和锁屏。请手动锁定凭据库。',
        clipboard:'清空剪贴板',off:'从不',seconds:'秒',clipboardNote:'需要保持 DSH 窗口打开并允许访问剪贴板。不会清除剪贴板历史记录。',
        changed:'已保存剪贴板设置。',changeError:'无法保存剪贴板设置。',backup:'备份',download:'下载备份',choose:'导入',
        hint:'使用主密码加密。不包含触控 ID 和历史记录。',importHint:'请输入创建此备份时使用的主密码。',
        downloadError:'无法准备备份。请确认凭据库已解锁。',file:'.hvbackup 文件（最大 12 MiB）',fileError:'请选择大小不超过 12 MiB 的非空 .hvbackup 文件。',
        password:'备份主密码',verify:'验证备份',verifyError:'无法验证备份。请检查文件和密码。',verified:'备份验证成功。记录数：',confirm:'添加记录',
        warn:'不会覆盖已有记录，可能出现重复记录。请在 60 秒内确认。',expired:'确认已超时。请重新验证备份。',done:'已添加记录数：',
        importError:'无法确认是否已导入。请检查记录列表后再试。',renamed:'将重命名的记录数：',
        activity:'操作日志',refresh:'刷新',empty:'暂无操作记录。',activityError:'无法加载操作日志。',ok:'成功',failed:'失败',other:'凭据库事件',
        actions:{init:'创建凭据库',migrate:'升级凭据库',unlock:'解锁',lock:'锁定',save:'保存',remove:'删除',reveal:'访问凭据',use:'使用凭据',
          'approved-use':'已授权使用','lock-mode':'更改安全模式','write-attempt':'尝试写入',backup:'备份',restore:'从备份恢复',import:'导入',copy:'复制'},
      },
      ru:{
        renamed:'Будут переименованы: ',
        watch:'Vault отслеживает сон и блокировку Mac. Перед уходом заблокируйте Vault вручную.',
        noWatch:'Сон и блокировка экрана не отслеживаются. Блокируйте Vault вручную.',
        clipboard:'Очистка буфера обмена',off:'Не очищать',seconds:'с',
        clipboardNote:'Нужны открытое окно DSH и доступ к буферу. История копирования не очищается.',
        changed:'Настройка буфера сохранена.',changeError:'Не удалось сохранить настройку буфера.',
        backup:'Резервные копии',download:'Скачать копию',choose:'Импортировать',
        hint:'Копия зашифрована мастер-паролем. Без Touch ID и истории.',
        importHint:'Введите мастер-пароль, действовавший при создании копии.',
        downloadError:'Не удалось подготовить копию. Проверьте, что Vault открыт.',
        file:'Файл .hvbackup (до 12 МиБ)',fileError:'Выберите непустой файл .hvbackup размером до 12 МиБ.',
        password:'Мастер-пароль резервной копии',verify:'Проверить копию',verifyError:'Не удалось проверить копию. Проверьте файл и пароль.',
        verified:'Копия проверена. Записей:',confirm:'Добавить записи',
        warn:'Без перезаписи. Возможны дубликаты. На подтверждение — 60 секунд.',
        expired:'Срок подтверждения истёк. Проверьте копию повторно.',done:'Добавлено записей:',
        importError:'Импорт не подтверждён. Проверьте список записей перед повторной попыткой.',
        activity:'Журнал действий',refresh:'Обновить',empty:'В журнале пока нет записей.',activityError:'Не удалось загрузить журнал.',
        ok:'Успешно',failed:'Ошибка',other:'Событие Vault',
        actions:{init:'Создание Vault',migrate:'Обновление Vault',unlock:'Разблокировка',lock:'Блокировка',save:'Сохранение',
          remove:'Удаление',reveal:'Доступ к секрету',use:'Использование секрета','approved-use':'Разрешение на использование',
          'lock-mode':'Смена режима защиты','write-attempt':'Попытка записи',backup:'Резервная копия',restore:'Восстановление из копии',import:'Импорт',copy:'Копирование'},
      },
      en:{
        renamed:'Will be renamed: ',
        watch:'Mac sleep and screen lock monitoring is active. Lock Vault before leaving.',
        noWatch:'Screen lock and sleep detection unavailable. Lock Vault manually.',
        clipboard:'Clear clipboard',off:'Never',seconds:'s',
        clipboardNote:'Requires an open DSH window and clipboard access. Clipboard history remains.',
        changed:'Clipboard setting saved.',changeError:'Could not save the clipboard setting.',
        backup:'Backups',download:'Download backup',choose:'Import',
        hint:'Encrypted with your master password. Excludes Touch ID and history.',
        importHint:'Enter the master password used when you created this backup.',
        downloadError:'Could not prepare the backup. Check that the vault is unlocked.',
        file:'.hvbackup file (up to 12 MiB)',fileError:'Choose a nonempty .hvbackup file no larger than 12 MiB.',
        password:'Backup master password',verify:'Verify backup',verifyError:'Could not verify the backup. Check the file and password.',
        verified:'Backup verified. Entries:',confirm:'Add entries',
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
      const l=recoveryLabels[uiLang(t)]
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
          h('label',{className:'hv_bar'},l.clipboard,
            h('select',{className:'hv_input hv_idle',value:status.clipboardSeconds??0,disabled:pending || importing,
              onChange:event=>updateClipboard(Number(event.target.value))},
              intervals.map(seconds=>h('option',{key:seconds,value:seconds},seconds?`${seconds} ${l.seconds}`:l.off)))),
          status.clipboardSeconds>0 && h('p',{className:'hv_note'},l.clipboardNote)),
        h('div',{className:'hv_block'},h('strong',null,l.backup),!preview && h('p',{className:'hv_note'},importing?l.importHint:l.hint),
          !importing && h('div',{className:'hv_bar'},button(busy==='backup'?t('working'):l.download,download),button(l.choose,()=>resetImport(true))),
          importing && !preview && h('form',{className:'hv_block',autoComplete:'off',onSubmit:verify},
            h('label',{className:'hv_field'},l.file,h('input',{type:'file',accept:'.hvbackup',className:'hv_input',disabled:pending,onChange:chooseFile})),
            selected && h('span',{className:'hv_meta'},selected.name),
            field(l.password,password,setPassword,{required:true,sensitive:true,disabled:pending || !selected}),
            h('div',{className:'hv_bar'},button(busy==='previewBackup'?t('working'):l.verify,undefined,
              {type:'submit',className:'hv_btn primary',disabled:pending || !selected || !password}),button(t('cancel'),()=>resetImport()))),
          preview && h('div',{className:'hv_block'},h('strong',{role:'status'},`${l.verified} ${preview.count}`),
            h('span',{className:'hv_meta'},selected?.name,' · ',l.renamed,preview.renamed),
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
              h('span',null,Number.isFinite(Date.parse(at))?formatTime(at,t):'—'),
              h('span',null,Object.hasOwn(l.actions,action)?l.actions[action]:l.other),
              h('span',{className:ok===false?'hv_err':undefined},ok===true?l.ok:ok===false?l.failed:'—'))))))
    }

    // ── Secure form requested by the agent ──────────────────────────────────

    const cardLabels = {
      zh: {
        existing:'从凭据库选择',create:'输入新凭据',selected:'已选择',stale:'记录已更改',label:'匹配的记录',placeholder:'选择记录',choose:'选择',refresh:'刷新',
        empty:'没有匹配的记录。你可以输入新凭据。',reference:'点击“继续”后，智能体只会收到引用。使用凭据需另行授权。',
        resumeLocked:'要继续，请在“凭据库”选项卡中解锁，然后点击“刷新”。',manual:'无法自动继续。请手动返回任务。',
        unlock:'请在“凭据库”选项卡中解锁，然后点击“刷新”。',loadingError:'无法加载匹配的记录。请刷新或输入新凭据。',touchError:'凭据库仍处于锁定状态。请重试或打开“凭据库”选项卡。',
      },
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
    const cardText = t => cardLabels[uiLang(t)]

    // Like Deliverables, publish turn-local data from matched session events.
    // Never use tool arguments or a global pending list to construct a form.
    const turnKey = 'hybrid-vault-request'
    const requestDefinition = {
      kind: turnKey,
      match(event) {
        const data = event.data
        if (data?.turn == null) return null
        if (event.type === 'turn/start') return { id: String(data.turn), role: 'start' }
        if ((event.type === 'tool/call' && ['vault_request','vault_private_view'].includes(data.name) && data.callId)
          || (event.type === 'tool/result' && data.message?.source?.callId)) {
          return { id: String(data.turn), role: 'update' }
        }
        return null
      },
      start(_context, { event }) {
        return { turn: event.data.turn, calls: new Map(), ids: [] }
      },
      update({ state }, { event }) {
        const { data } = event
        if (event.type === 'tool/call') {
          return { ...state, calls: new Map(state.calls).set(data.callId,data.name) }
        }
        const message = data.message
        if (!message || message.isError || !state.calls.has(message.source.callId)) return state
        const result = requestFromBlock(message)
        const id = result?.requestId
        const privateView=state.calls.get(message.source.callId)==='vault_private_view'
        if(privateView && result?.entryId!==null && !/^sec_[0-9a-f]{24}$/.test(result?.entryId))return state
        if (result?.ok !== true || result.kind !== (privateView?'hybrid-vault-private-view':turnKey) || result.callId !== message.source.callId
          || (result.turn != null && result.turn !== state.turn) || !result.sessionId
          || typeof id !== 'string' || !id || state.ids.some((item) => item.id === id)) return state
        return { ...state, ids: [...state.ids, { id, sessionId: result.sessionId,privateView,entryId:privateView?result.entryId:null }] }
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
    function RequestPicker({api,t,id,sessionId,expiresAt,disabled,onSelect,onCancel}) {
      const text = cardText(t)
      const [view,setView] = React.useState({mode:'loading'})
      const [choice,setChoice] = React.useState('')
      const version = React.useRef(0)
      const lockedMode = React.useRef(false)
      React.useLayoutEffect(()=>{lockedMode.current=view.mode==='locked'},[view.mode])
      function reset(mode) {
        ++version.current
        setChoice('')
        setView({mode})
      }
      async function load() {
        if (Date.now() >= expiresAt) return
        reset('loading')
        const current = version.current
        const valid = () => current===version.current && Date.now()<expiresAt && !document.hidden && document.hasFocus()
        try {
          if (!valid()) return
          const status = await api.status()
          if (!valid()) return
          if (!status.unlocked) return setView({mode:'locked',touch:status.touchAvailable && status.touchId})
          const {entries} = await api.choices({id,sessionId})
          if (!valid()) return
          if (!Array.isArray(entries)) throw Error()
          setView({mode:'ready',entries:entries.map(({id,title,revision})=>({id,title,revision}))})
        } catch {
          if (valid()) setView({mode:'error'})
        } finally {
          if (current===version.current && !valid()) reset('hidden')
        }
      }
      React.useEffect(()=>{
        void load()
        const hide = () => { if (!lockedMode.current) reset('hidden') }
        const focus = () => { if (!document.hidden && !lockedMode.current) void load() }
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
      if (view.mode==='locked') return h(InlineUnlock,{api,t,onUnlocked:()=>void load(),onCancel})
      if (view.mode==='loading') return h('div',{role:'status'},t('loading'))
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
          api,t,id,sessionId,expiresAt:request.expiresAt,disabled,onCancel:()=>setPicking(false),onSelect:entry=>void run('selectRequest',entry)}))
        : h('div', { className: 'hv_form' }, request.fields.map((item) => {
          const sensitive = item.sensitive !== false
          const props = {
            className: item.multiline ? 'hv_area' : 'hv_input',
            value: values[item.name] ?? '', disabled, required: true,
            spellCheck: false, autoCorrect: 'off', autoCapitalize: 'none',
            autoComplete: sensitive ? 'new-password' : 'off',
            placeholder: request.template==='custom'?item.placeholder:item.placeholder==='Secret value'?t('secretPlaceholder'):item.placeholder==='Password'?t('passwordPlaceholder'):item.placeholder,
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

    // SHIELD_SOURCE_START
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
    const vaultMcpLabels={
      ru:{
        open:'Подключить MCP',close:'Закрыть',refresh:'Обновить',name:'Имя сервера',endpoint:'Адрес MCP',auth:'Авторизация',
        origin:'Разрешённый сервис',nameHint:'1–32 символа: a–z, 0–9, «-», «_». Начните с буквы.',
        urlHint:'HTTPS без пароля, параметров и фрагмента. Не вставляйте ключ в адрес.',
        invalid:'Проверьте имя и HTTPS-адрес.',wrongOrigin:'Адрес не совпадает с сервисом этой записи.',taken:'Имя уже занято.',
        saved:'Сохранено',
        approve:'Подключить и разрешить',remove:'Отключить',revoke:'Подтвердить отключение',
        grant:'Сервер получит этот ключ. До отзыва Vault разрешит все вызовы из любых чатов, включая изменения, без повторных вопросов.',
        lease:'После автоблокировки доступ может сохраняться до 8 часов с момента входа. Ручная блокировка завершает сеанс.',
        disconnect:'Отозвать доступ этого подключения? Запись останется в Vault, ключ на сервере не изменится.',
        linked:'Доступ разрешён. Подключение выполняет DSH.',removed:'Подключение удалено.',failed:'Результат не подтверждён. Обновите список перед повтором.'
      },
      en:{
        open:'Connect MCP',close:'Close',refresh:'Refresh',name:'Server name',endpoint:'MCP endpoint',auth:'Authentication',
        origin:'Allowed origin',nameHint:'1–32 characters: a–z, 0–9, “-”, “_”. Start with a letter.',
        urlHint:'HTTPS only. No credentials, query or fragment. Never include a key in the URL.',
        invalid:'Check the name and HTTPS endpoint.',wrongOrigin:'The endpoint does not match the record’s origin.',taken:'Name already in use.',
        saved:'Saved',
        approve:'Connect and allow',remove:'Disconnect',revoke:'Confirm disconnect',
        grant:'This server receives the key. Until revoked, Vault allows all calls from all chats, including changes, without further prompts.',
        lease:'Access may survive idle lock for up to 8 hours after sign-in. Manual lock ends the session.',
        disconnect:'Revoke this connection? The Vault record and the server key will remain unchanged.',
        linked:'Access granted. DSH handles the connection.',removed:'Connection removed.',failed:'Result not confirmed. Refresh the list before retrying.'
      },
      zh:{
        open:'连接 MCP',close:'关闭',refresh:'刷新',name:'服务器名称',endpoint:'MCP 地址',auth:'身份验证',
        origin:'允许的来源',nameHint:'使用 1–32 个字符，以小写字母开头，仅限 a–z、0–9、- 和 _。',
        urlHint:'仅支持 HTTPS。地址中不能包含凭据、查询参数或片段。请勿在地址中填写密钥。',
        invalid:'请检查名称和 HTTPS 地址。',wrongOrigin:'地址与这条记录允许的来源不符。',taken:'该名称已被使用。',
        saved:'已保存',
        approve:'连接并授权',remove:'断开连接',revoke:'确认断开',
        grant:'此服务器将收到密钥。在你撤销授权之前，Vault 允许在所有聊天中调用其全部工具，包括修改数据的操作，不再逐次询问。',
        lease:'自动锁定后仍可能继续访问，最长至解锁后 8 小时。手动锁定会结束会话。',
        disconnect:'要撤销此连接的访问权限吗？记录将保留在 Vault 中，服务器上的密钥不会改变。',
        linked:'已授权。DSH 将负责连接。',removed:'已断开连接。',failed:'无法确认操作结果，请刷新列表后再试。'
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
      const l=vaultMcpLabels[uiLang(t)]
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
      async function perform(action='load'){
        if (!live.current || pending.current || (action!=='load' && !view)) return
        if (action==='save' && !intent) return
        pending.current=true;setBusy(true);setOpen(true);setError('');setNotice('');setLocked(false)
        const current=++generation.current
        const active=()=>live.current && current===generation.current
        try {
          const state=await api.status()
          if (!active()) return
          if (!state?.unlocked) return unlock()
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
          setView(null);setIntent(null)
          setError(l.failed)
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
              h('span',{className:'hv_meta'},l.saved),button(l.remove,()=>plan(c,true),'danger')))),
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
    // SHIELD_SOURCE_END
    const shieldMessages={
      zh:{loading:'正在检查防护状态，请暂勿粘贴凭据。',unverified:'无法确认 Shield 状态。请勿粘贴凭据，请检查连接。',
        ambiguous:'可能包含敏感信息，已阻止粘贴。请使用凭据库或从原文中移除敏感信息。',scope:'无法确定目标输入框，已阻止粘贴。请使用“凭据库”选项卡。',
        unsafe:'未能阻止粘贴。请检查草稿，切勿发送。',waiting:'上一个请求尚未完成，已阻止本次粘贴。请稍后再试。',
        confirm:'检测到的凭据数量：',save:'保存并插入引用',saving:'正在保存到凭据库…',cancelled:'已取消粘贴。',
        failed:'无法确认是否已保存。请检查凭据库后重试。未插入原文。',changed:'已保存，但输入框内容已更改。未覆盖草稿。',retry:'插入引用',
        deleted:'记录已删除。如文本中仍有对应的引用，请手动移除。',dismiss:'关闭',blocked:'Shield 无法检查粘贴内容。请使用“凭据库”选项卡。'},
      ru:{loading:'Проверяю состояние защиты. Не вставляйте секреты.',
        unverified:'Статус Shield неизвестен. Не вставляйте секреты. Проверьте подключение.',
        ambiguous:'Возможен секрет. Вставка отменена. Сохраните данные через Vault или удалите их из исходного текста.',
        scope:'Вставка отменена: не удалось однозначно определить редактор. Используйте вкладку Vault.',
        unsafe:'Не удалось отменить вставку. Проверьте черновик и не отправляйте его.',
        waiting:'Вставка отменена: предыдущий запрос ещё не завершён. Повторите позже.',
        confirm:'Обнаружено секретов:',save:'Сохранить и вставить ссылки',saving:'Сохраняю в Vault…',
        cancelled:'Вставка отменена.',failed:'Сохранение не подтверждено. Проверьте Vault перед повтором. Исходный текст не вставлен.',
        changed:'Сохранено, но редактор изменился. Черновик не перезаписан.',retry:'Вставить ссылку',
        deleted:'Запись удалена. Если ссылка осталась в тексте, удалите её вручную.',
        dismiss:'Закрыть',blocked:'Shield не смог проверить вставку. Используйте вкладку Vault.'},
      en:{loading:'Checking protection. Do not paste secrets yet.',
        unverified:'Shield status unknown. Do not paste secrets. Check your connection.',
        ambiguous:'Possible secret. Paste blocked. Use Vault or remove sensitive data from the source.',
        scope:'Paste blocked: ambiguous editor. Use the Vault tab.',unsafe:'Paste could not be cancelled. Review your draft and do not send it.',
        waiting:'Paste blocked: another request is pending. Try again later.',confirm:'Detected secrets:',save:'Save and insert references',
        saving:'Saving to Vault…',cancelled:'Paste cancelled.',failed:'Save not confirmed. Check Vault before retrying. Original text was not inserted.',
        changed:'Saved, but the editor changed. Your draft was not overwritten.',retry:'Insert reference',
        deleted:'Entry deleted. Remove any remaining reference manually.',
        dismiss:'Close',blocked:'Shield could not check this paste. Use the Vault tab.'},
    }
    function shieldRequestId() {
      return 'req_'+Array.from(crypto.getRandomValues(new Uint8Array(12)),n=>n.toString(16).padStart(2,'0')).join('')
    }
    function shieldPaste(event,policy,scanner) {
      if (!policy?.enabled || !event.isTrusted || !['paste','beforeinput'].includes(event.type) ||
          (event.type==='beforeinput' && event.inputType!=='insertFromPaste')) return null
      let found
      try {
        const transfer=event.clipboardData ?? event.dataTransfer
        const text=transfer?.getData('text/plain') || (event.type==='beforeinput'?event.data:null)
        if (!text) return null
        found=scanner(text)
        if (!found || (found.ambiguous && !policy.warn)) return null
      } catch {found={blocked:true}}
      if (!event.cancelable) return {unsafe:true}
      event.preventDefault();event.stopImmediatePropagation()
      if (!event.defaultPrevented) return {unsafe:true}
      return found
    }
    async function saveAndReplace(api,job,stillCurrent) {
      const {entries}=await api.saveShield({requestId:job.requestId,items:job.found.items,suggestions:job.found.suggestions,confirmed:job.confirmed})
      if (!Array.isArray(entries) || entries.length!==job.found.items.length) throw Error('Invalid receipt')
      const safe=job.found.render(entries.map(e=>`[vault:${e.id}]`))
      let inserted=false
      try {inserted=stillCurrent() && job.actions.insertText(safe,job.span)===true} catch {}
      return {entries,inserted}
    }
    function shieldPanelVisible(error,message,count,rows) {
      return Boolean(error || message || count || rows.length)
    }
    function ShieldDock(props) {
      return h(ShieldSession,{...props,key:props.sessionId})
    }
    function ShieldSession({api,t,inputActions,sessionId,input}) {
      const l=shieldMessages[uiLang(t)]
      const policy=React.useSyncExternalStore(api.onShield,api.shieldSnapshot)
      const [error,setError]=React.useState(false)
      const [message,setMessage]=React.useState('')
      const [rows,setRows]=React.useState([])
      const [count,setCount]=React.useState(0)
      const root=React.useRef(null),live=React.useRef(false),pending=React.useRef(null),busy=React.useRef(false)
      const timer=React.useRef(null),actions=React.useRef(inputActions)
      React.useLayoutEffect(()=>{actions.current=inputActions},[inputActions])
      function cancel() {
        clearTimeout(timer.current);pending.current=null;setCount(0);setMessage('cancelled')
      }
      React.useEffect(()=>{
        let current=true
        const check=()=>api.refreshShield().then(()=>{if(current)setError(false)},()=>{if(current)setError(true)})
        void check();window.addEventListener('focus',check)
        const off=api.onSetup(check)
        return ()=>{current=false;off();window.removeEventListener('focus',check)}
      },[api])
      async function save(job) {
        if (!job || busy.current) return
        clearTimeout(timer.current);pending.current=null;setCount(0)
        busy.current=true;setMessage('saving')
        try {
          const result=await saveAndReplace(api,job,()=>live.current && root.current?.isConnected && !root.current.ownerDocument.hidden &&
            job.editor.getClientRects().length>0 && job.scope.contains(root.current) && job.scope.contains(job.editor) &&
            actions.current===job.actions && api.shieldSnapshot()?.enabled && job.editor.isConnected && root.current.ownerDocument===job.editor.ownerDocument)
          if (!live.current) return
          const incoming=result.entries.map((entry,i)=>({...entry,missed:!result.inserted,template:job.found.items[i].template,suggestion:job.found.suggestions?.[i]}))
          setRows(old=>[...incoming,...old.filter(r=>!incoming.some(e=>e.id===r.id))].slice(0,24))
          setMessage(result.inserted?'':'changed')
        } catch {if(live.current)setMessage('failed')}
        finally {busy.current=false}
      }
      React.useLayoutEffect(()=>{
        live.current=true
        return ()=>{live.current=false;pending.current=null;clearTimeout(timer.current)}
      },[])
      React.useLayoutEffect(()=>{
        if (!policy?.enabled || !sessionId) {if(pending.current)cancel();setRows(prev=>prev.length?[]:prev);return}
        const node=root.current,doc=node.ownerDocument,win=doc.defaultView
        let suppressed=false
        function handler(event) {
          if (event.defaultPrevented || !event.isTrusted || doc.hidden || !node.isConnected) return
          if (event.type==='beforeinput' && event.inputType!=='insertFromPaste') return
          const editor=event.composedPath().find(el=>el?.matches?.('[data-composer-input]'))
          if (!editor?.isContentEditable || !editor.contains(doc.activeElement)) return
          // A listener for another visible conversation must not process this editor.
          let scope=node.parentElement
          while(scope && !scope.querySelector('[data-composer-input]'))scope=scope.parentElement
          if (!scope?.contains(editor))return
          if (event.type==='beforeinput' && suppressed) {event.preventDefault();event.stopImmediatePropagation();return}
          const found=shieldPaste(event,policy,text=>scanShield(text,input?.draft?.slice(-512)||''))
          if (!found) return
          if (found.unsafe) {setMessage('unsafe');return}
          if (event.type==='paste') {suppressed=true;win.setTimeout(()=>{suppressed=false},0)}
          const editors=Array.from(scope.querySelectorAll('[data-composer-input]')).filter(el=>el.isContentEditable && el.getClientRects().length)
          if (editors.length!==1 || editors[0]!==editor || scope.querySelectorAll('[data-hv-shield]').length!==1) {setMessage('scope');return}
          if (found.blocked || found.ambiguous) {setMessage(found.blocked?'blocked':'ambiguous');return}
          if (busy.current || pending.current) {setMessage('waiting');return}
          try {
            const job={found,editor,scope,actions:inputActions,span:inputActions.captureInsertion(),requestId:shieldRequestId(),confirmed:false}
            if (policy.autoSave) void save(job)
            else {
              pending.current=job;setCount(found.items.length);setMessage('')
              timer.current=win.setTimeout(cancel,60000)
            }
          } catch {setMessage('blocked')}
        }
        const clear=()=>{if(pending.current)cancel()}
        win.addEventListener('paste',handler,true);win.addEventListener('beforeinput',handler,true)
        win.addEventListener('blur',clear);doc.addEventListener('visibilitychange',clear)
        return ()=>{
          win.removeEventListener('paste',handler,true);win.removeEventListener('beforeinput',handler,true)
          win.removeEventListener('blur',clear);doc.removeEventListener('visibilitychange',clear)
        }
      },[policy,inputActions,api,sessionId,input?.draft])
      if (!policy && !error) return h('div',{className:'hv_shield_dock hv_meta',role:'status'},l.loading)
      if (!policy?.enabled && !error) return null
      function insert(entry) {
        try {
          if (!inputActions.insertText(`[vault:${entry.id}]`,inputActions.captureInsertion())) throw Error()
          setRows(prev=>prev.map(r=>r.id===entry.id?{...r,missed:false}:r));setMessage('')
        } catch {setMessage('changed')}
      }
      // Keep the session anchor mounted for the next paste, but no idle UI or spacing.
      if (!shieldPanelVisible(error,message,count,rows)) return h('section',{ref:root,hidden:true,'data-hv-shield':''})
      return h('section',{ref:root,className:'hv_shield_dock','data-hv-shield':'', 'aria-label':'Vault Shield'},
        (error || !!message) && h('div',{className:'hv_line'},h('span',{role:'status',className:error?'hv_err':'hv_meta'},error?l.unverified:l[message]),
          !error && !count && !busy.current && shieldAction('close',l.dismiss,()=>setMessage(''))),
        count>0 && h('div',{className:'hv_bar'},`${l.confirm} ${count}`,
          h('button',{type:'button',className:'hv_btn primary',onClick:()=>{const job=pending.current;if(job){job.confirmed=true;void save(job)}}},l.save),
          h('button',{type:'button',className:'hv_btn',onClick:cancel},t('cancel'))),
        rows.map(entry=>h('div',{key:entry.id},h(ShieldReceipt,{api,t,entry,
          onChange:next=>setRows(prev=>prev.map(r=>r.id===entry.id?{...r,...next}:r)),
          onClose:()=>{setRows(prev=>prev.filter(r=>r.id!==entry.id));if(!busy.current&&!count)setMessage('')},
          onRemove:()=>{setRows(prev=>prev.filter(r=>r.id!==entry.id));setMessage('deleted')}}),
          entry.missed && h('button',{type:'button',className:'hv_btn',onClick:()=>insert(entry)},l.retry))))
    }
    function PrivateCard({api,t,id}) {
      const [closed,setClosed]=React.useState(false)
      if(closed)return null
      return h('section',{className:'hv_receipt'},h('strong',null,t('privateTitle'),id?' · …'+id.slice(-6):''),h('code',null,'••••••••'),
        h(PrivateView,{api,t,id,caption:t(id?'openPrivate':'choosePrivate')}),h('button',{type:'button',className:'hv_btn small',onClick:()=>setClosed(true)},t('closePrivate')),
        h('div',{className:'hv_hint hv_note'},t('privateHint')))
    }
    function RequestTail({ api, t, sessionId, turn, useChat }) {
      const ids = turn.data.get(turnKey)
      const latest = useChat(snapshot => snapshot.timeline.turnOrder.at(-1) === turn.turn)
      if (!sessionId || !ids?.length) return null
      return h(React.Fragment, null, ids.filter((entry) => entry.sessionId === sessionId).map(({ id,privateView,entryId }) =>
        privateView?h(PrivateCard,{key:`${sessionId}:${id}`,api,t,id:entryId}):h(RequestCard, { key: `${sessionId}:${id}`, api, t, id, sessionId, latest })))
    }

    return {
      inject: ['slots', 'connection', 'locale', 'uiConversation'],
      apply(ctx) {
        const style = document.createElement('style')
        style.dataset.plugin = 'hybrid-vault'
        style.textContent = CSS+privateViewCSS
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
          name:'conversation.input.dock',id:'hybrid-vault-access-090',order:29,
          inject:()=>({api,t}),
        },AccessDock))

        ctx.slots.inject('conversation.input.dock',()=>ctx.slots.register({
          name:'conversation.input.dock',id:'hybrid-vault-shield-compact',order:31,
          inject:()=>({api,t}),
        },ShieldDock))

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
