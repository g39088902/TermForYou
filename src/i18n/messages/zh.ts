/**
 * 中文文案主字典 —— 全站唯一的 key 类型来源。
 *
 * 约定：
 * 1. 本文件是 MessageKey 的类型基准，新增 key 必须先加在这里，再补 en.ts。
 * 2. 不要把远端数据（命令输出、文件路径、容器名、服务名、日志正文）写进字典，
 *    这些属于数据不属于 UI，翻译它们会破坏可复制的原始值。
 * 3. 计数类文案在英文里用 `{n} 单数|复数` 书写，中文忽略竖线部分即可（见 en.ts）。
 */
export const zh = {
  app: {
    title: 'TermForYou — 以终端为中心的可视化服务器管理面板'
  },

  common: {
    language: '界面语言',
    languageZh: '中文',
    languageEn: '英文'
  },

  nav: {
    ariaLabel: '全局最高层级功能视图导航',
    sectionLabel: '功能导航',
    menuAriaLabel: '主功能模块导航',
    hosts: '主机连接池',
    terminal: '终端工作台',
    commands: '历史命令',
    files: '文件管理',
    metrics: '性能与进程',
    docker: 'Docker 容器',
    systemd: '系统服务',
    cron: '计划任务',
    firewall: '防火墙安全',
    systemdRunning: '{n} 运行',
    firewallPending: '{n} 待放行',
    lockedHint: '未连接任何服务器，请先在主机连接池连接',
    noHostToast: '未连接任何服务器：请先在「主机连接池」选择并连接一台服务器'
  },

  topbar: {
    openHostPool: '打开主机连接池',
    pool: '主机池',
    closeSession: '关闭服务器会话标签',
    addServer: '连接更多服务器',
    noSession: '当前无活动会话',
    goConnect: '去连接服务器 →',
    themeLight: '当前：白天模式（点击切换为夜间模式）',
    themeDark: '当前：夜间模式（点击切换为自动跟随系统）',
    themeAutoDark: '当前：自动模式 · 跟随系统（当前夜间，点击切换为白天模式）',
    themeAutoLight: '当前：自动模式 · 跟随系统（当前白天，点击切换为白天模式）',
    srLight: '当前白天模式，点击切换为夜间模式',
    srDark: '当前夜间模式，点击切换为自动模式（跟随系统）',
    srAuto: '当前自动模式（跟随系统），点击切换为白天模式'
  },

  hosts: {
    title: '主机连接池',
    count: '{n} 台主机',

    autoProbe: {
      label: '自动探测 (30s)',
      onTitle: '自动探测已开启：每 30 秒静默全量探测开机状态与全页面系统指标',
      offTitle: '自动探测已停用：点击开启每 30 秒自动探测'
    },

    probeAll: {
      action: '全部探测',
      running: '正在并发探测中...',
      title: '立即并发探测主机池中所有服务器的开机与否状态及响应延迟'
    },

    add: {
      heading: '持久新增服务器至 ~/.ssh/config:',
      aliasPlaceholder: '别名 (如 HK-Edge-01)',
      userPlaceholder: '用户名 (root)',
      ipPlaceholder: '主机 IP / 域名',
      portPlaceholder: '端口 (22)',
      submit: '持久添加并连接',
      submitting: '正在持久化...',
      missingFields: '请填写服务器别名与 IP 地址'
    },

    authTag: {
      customKey: '密钥认证',
      password: '密码认证',
      defaultKey: '默认密钥',
      auto: '免密/密码认证',
      custom: '自定义新增'
    },

    power: {
      online: '已开机',
      offline: '已关机/离线',
      checking: '检测中...',
      unknown: '待检测',
      authFailed: '密码不对 · 未接通'
    },

    powerTitle: {
      online: '主机已开机 · 连通正常 (延迟 {ms}ms)',
      onlineDetail: '主机已开机 · SSH 端口活跃',
      latency: '往返延迟 {ms}ms',
      authFailed: '已开机 · 但因密码不对或身份认证被拒绝未接通 ({message})',
      authFailedBadge: '主机已开机 · 但因密码不对或未完成认证未接通 ({message})',
      offline: '已关机或网络不可达 ({message})',
      offlineFallback: '目标主机未开机或网络不可达',
      checking: '正在通过网络探测服务器开机状态...',
      probing: '正在探测开机状态与网络连通性...',
      unknown: '开机状态待检测',
      unprobed: '尚未执行开机状态检测'
    },

    osPending: '系统待探测',

    delete: {
      title: '持久删除此服务器配置 (从 ~/.ssh/config 与本地统计中彻底移除)',
      srLabel: '持久删除主机 {name}',
      confirm:
        '确定要彻底持久删除服务器「{name}」的配置吗？\n\n注意：此操作将直接同步修改本地 ~/.ssh/config 移除该 Host 块，并清理本地连接统计历史，此过程不可逆。'
    },

    connection: {
      count: '连接 {n} 次',
      never: '从未连接',
      neverTitle: '尚未连接过该服务器',
      lastAt: '最近连接时间: {time}'
    },

    time: {
      justNow: '刚刚',
      minutesAgo: '{n} 分钟前',
      hoursAgo: '{n} 小时前',
      daysAgo: '{n} 天前'
    },

    firewall: {
      label: '{backend}: {state}',
      stateOn: '防护中',
      stateOff: '未开启',
      titleOn: '宿主机底层防火墙: {backend} | 状态: 运行中且防护中',
      titleOff: '宿主机底层防火墙: {backend} | 状态: 未开启或已停止',
      unknown: '防火墙: 未检测',
      unknownTitle: '尚未探测该主机的防火墙组件及运行状态'
    },

    health: {
      cpu: 'CPU 负载',
      memory: '内存占用',
      disk: '磁盘使用'
    },

    cwd: {
      title: '当前终端工作目录: {path}',
      none: '尚未建立连接会话'
    },

    actions: {
      probeTitle: '探测开机状态与 SSH 连通性指标',
      probing: '探测中...',
      probeSr: '探测连通性',
      openWorkbench: '进入综合工作台'
    },

    authDenied: '密码错误或身份认证被拒绝 (Permission denied)',
    authFailedBanner: '密码错误或身份认证被拒绝，未接通系统',

    password: {
      title: '输入服务器 SSH 连接密码',
      trigger: '输入密码',
      target:
        '服务器「{name}」({user}@{ip}:{port}) 已开机，但因密码不匹配或未配置免密私钥而未接通。',
      hint: '请输入该主机的登录密码，TermForYou 将立即进行认证验证并同步宿主机全量系统数据：',
      placeholder: '请输入 SSH 用户密码',
      cancel: '取消',
      submit: '验证密码并接通',
      submitting: '正在验证连接...',
      empty: '请输入 SSH 密码',
      wrong: '密码仍不正确，请重新输入'
    },

    empty: {
      name: '未连接服务器',
      group: '未连接'
    }
  },

  files: {
    view: {
      aria: '文件目录展示区'
    },

    error: {
      listHttp: '读取目录失败 (HTTP {status})',
      accessPath: '无法访问路径: {path}',
      backendOffline: '无法连接后端服务读取远程目录'
    },

    panel: {
      aria: '文件管理功能面板',
      tabsAria: '文件管理功能',
      permission: '权限与归属管理',
      bookmarks: '高频目录书签',
      diskUsage: '目录体积分析',
      git: 'Git 状态'
    },

    browser: {
      dropHint: '松开鼠标立即通过 SFTP 上传至当前目录',
      upTitle: '返回上级目录 (..)',
      homeTitle: '进入用户家目录 (~)',
      refreshTitle: '刷新当前目录',
      pathEditTitle: '点击直接输入路径跳转',
      pathPlaceholder: '输入远程绝对路径，按回车跳转...',
      pathAria: '远程目录路径输入',
      searchPlaceholder: '过滤当前目录文件名...',
      searchAria: '过滤当前目录文件名',
      hiddenShownTitle: '当前已显示隐藏文件 (.dot)，点击隐藏',
      hiddenHiddenTitle: '当前已隐藏 .dot 文件，点击显示',
      hiddenLabel: '隐藏文件',
      newFile: '新建文件',
      newFolder: '新建文件夹',
      uploading: '上传中...',
      upload: 'SFTP 上传文件',
      sudoUpload: 'sudo 上传',
      sudoUploadTitle: '默认关闭；仅在需要写入受保护目录时显式启用',
      packOne: '打包「{name}」',
      packDefault: '一键打包 .tar.gz',
      totalItems: '共 {n} 项',
      selected: '已选择 {n} 项',
      selectionHint: '(Shift 范围多选 · Ctrl/⌘ 点选加减 · Ctrl/⌘+A 全选)',
      downloadOneTitle: '下载所选文件',
      downloadManyTitle: '将选中的多个项目自动打包为 .tar.gz 下载',
      batchDownload: '批量下载 ({n})',
      batchPack: '批量打包',
      batchPackTitle: '将选中的多个项目打包为 .tar.gz',
      batchDelete: '批量删除 ({n})',
      batchDeleteTitle: '批量删除选中的项目（支持 sudo 提权）',
      clearSelectionTitle: '取消选择 (Esc)',
      clear: '取消',
      listAria: '远程服务器文件列表',
      syncing: '正在同步远程目录 {path} ...',
      colPermission: '权限',
      colOwner: '所有者',
      colSize: '大小/时间',
      colName: '文件名 / 路径',
      colPermissionOct: '权限 (Octal)',
      colSizeTime: '大小 / 修改时间',
      colOps: '操作',
      selectAllTitle: '全选 / 取消全选 (快捷键: Ctrl/Cmd + A)',
      selectOne: '选择 {name}',
      parentRow: '.. (返回上级目录)',
      parentButton: '上级目录',
      openInEditorTitle: '点击在编辑器中打开此文件',
      symlinkTargetTitle: '符号链接指向: {target}',
      symlinkTitle: '符号链接',
      measuring: '测算中...',
      measuringTitle: '正在后台非阻塞测算中...',
      dirSizeTitle: '文件夹磁盘占用: {size} (点击重新测算)',
      remeasureTitle: '重新测算此目录占用',
      dirLabel: '目录',
      measureTitle: '异步测算此文件夹真实体积',
      measure: '测算',
      enter: '进入',
      edit: '编辑',
      extract: '解压',
      extractTitle: '解压到当前目录',
      downloadDirTitle: '将目录打包为 .tar.gz 下载',
      downloadFileTitle: '下载文件到本地',
      duplicateTitle: '在当前目录复制一份副本',
      renameTitle: '重命名或移动路径',
      deleteTitle: '删除此项目',
      emptyNoMatch: '未找到匹配「{query}」的文件',
      emptyDir: '当前目录为空',

      dialog: {
        newFile: '新建远程文件',
        newFolder: '新建远程文件夹',
        rename: '重命名或移动路径',
        delete: '确认删除远程项目',
        closeAria: '关闭弹窗',
        currentDir: '当前目录:',
        nameNewFile: '新文件名称（或相对/绝对路径）',
        nameNewFolder: '新文件夹名称（支持多级 a/b/c）',
        nameTarget: '目标新名称或完整路径',
        namePlaceholderFile: '例如: app.conf 或 scripts/deploy.sh',
        namePlaceholderDir: '例如: backups',
        initialMode: '初始权限 (Octal)',
        openAfterCreate: '创建后立即在右侧代码编辑器中打开',
        deleteOneDir: '确定要从远端服务器永久删除此目录及其所有子内容吗？',
        deleteOneFile: '确定要从远端服务器永久删除此文件吗？',
        deleteMany: '确定要永久删除以下选中的 {n} 个文件 / 目录吗？此操作不可逆！',
        tagDir: '目录',
        tagFile: '文件',
        sudo: '使用 sudo 提权执行此操作',
        cancel: '取消',
        confirmDelete: '确认永久删除',
        confirm: '确认执行'
      }
    },

    toast: {
      cwdChanged: '已切换远程工作目录至 {path}',
      dirMeasured: '已测算「{name}」真实占用: {size}',
      dirMeasureFailed: '测算「{name}」失败或超时',
      fileCreated: '已创建文件: {path}',
      fileCreateFailed: '新建文件失败',
      dirCreated: '已创建目录: {path}',
      dirCreateFailed: '新建目录失败',
      renamed: '已重命名至 {path}',
      renameFailed: '重命名失败',
      deleted: '已成功删除 {n} 个项目',
      deleteFailed: '删除失败',
      backendUnreachable: '操作失败：无法连接后端服务',
      packingSelected: '正在将选中的 {n} 个项目打包至 {path} ...',
      packed: '已成功打包生成: {path}',
      packFailed: '打包压缩失败',
      packBackendUnreachable: '打包失败：无法连接后端服务',
      downloadingSelected: '正在批量打包并下载选中的 {n} 个项目...',
      downloadFailed: '批量下载失败',
      downloadStarted: '批量下载已开始: {name}',
      downloadNetworkFailed: '批量下载失败：网络或连接异常',
      duplicated: '已创建副本: {path}',
      copyFailed: '复制文件失败',
      copyBackendUnreachable: '复制失败：无法连接后端服务',
      packing: '正在打包压缩 {path} ...',
      packOneDone: '已打包生成: {path}',
      extracting: '正在解压 {name} 至 {cwd} ...',
      extracted: '已解压 {name}',
      extractFailed: '解压失败',
      extractBackendUnreachable: '解压失败：无法连接后端服务',
      downloadDirStarted: '正在将目录「{name}」打包为 .tar.gz 下载...',
      downloadFileStarted: '开始下载文件: {name}',
      uploadAborted: '主机或目录已变化，已停止后续上传',
      uploading: '正在上传 {name} ({size}) -> {path} ...',
      uploadFailed: '上传 {name} 失败',
      uploadDone: '已成功上传 {n} 个文件至 {cwd}',
      uploadBackendUnreachable: '上传失败：无法连接后端服务',
      readFailed: '读取文件失败: {path}',
      fetchFailedCached: '拉取远程文件内容失败，显示本地缓存副本',
      noHostSave: '未连接服务器，无法保存文件',
      saved: '已成功保存远端文件: {path}',
      saveFailed: '保存失败: {path}',
      saveBackendUnreachable: '保存失败：无法连接后端服务'
    }
  },

  editor: {
    drawerAria: '内置代码与配置文件编辑器抽屉',
    title: '内置远程配置编辑器',
    reload: '重新拉取',
    reloadTitle: '从远端服务器重新拉取文件内容',
    closeAria: '关闭编辑器抽屉',
    sudoWrite: '使用 sudo tee 提权写入受保护文件',
    lines: '{n} 行',
    loading: '正在从远端服务器拉取真实文件内容...',
    contentAria: '远程文件内容编辑器',
    underlyingCommand: '底层指令:',
    close: '关闭',
    saveAndRestart: '保存并重启 {name}',
    saving: '正在写入远端...',
    save: '保存到远端服务器 (⌘S)',
    stubHeader: '# 自动加载远端文件: {path}\n# Host: {host} ({ip})\n'
  },

  permission: {
    aria: '权限与归属管理',
    title: '权限与归属管理 (chmod/chown)',
    target: '当前选中目标：',
    dir: '目录',
    role: '角色',
    read: '读(4)',
    write: '写(2)',
    exec: '执行(1)',
    owner: '所有者',
    group: '用户组',
    other: '其他',
    wordRead: '读',
    wordWrite: '写',
    wordExec: '执行',
    permAria: '{role}{action}权限',
    octal: '八进制值',
    symbolic: '符号表示',
    ownerLabel: '所有者 (Owner)',
    groupLabel: '用户组 (Group)',
    ownerAria: '文件所有者',
    groupAria: '文件用户组',
    recursive: '递归应用到子目录 (-R)',
    sudo: '使用 sudo 提权变更权限',
    applying: '正在应用权限...',
    apply: '应用权限变更到远端服务器',
    emptyNoTarget: '请在左侧文件列表中单击选择一个文件或目录以配置权限',
    toast: {
      updated: '已更新权限: {path} -> {octal}',
      failed: '修改文件权限失败',
      backendUnreachable: '修改权限失败：无法连接后端服务'
    }
  },

  bookmarks: {
    aria: '高频目录书签',
    title: '高频目录书签',
    addTitle: '将当前目录加入书签',
    add: '收藏当前',
    removeTitle: '移除此书签',
    defaults: {
      home: '用户家目录 (~)',
      root: '系统根目录 (/)',
      nginx: 'Nginx 配置目录',
      systemd: 'Systemd 单元目录',
      etc: '系统配置目录 (/etc)',
      log: '系统日志目录 (/var/log)',
      opt: '应用部署目录 (/opt)',
      tmp: '临时缓存目录 (/tmp)'
    },
    toast: {
      exists: '目录 {path} 已在收藏书签中',
      added: '已收藏目录书签: {path}',
      removed: '已移除书签: {path}'
    }
  },

  diskUsage: {
    aria: '目录体积分析',
    title: '目录体积分布 (ncdu)',
    rescanTitle: '重新扫描当前目录体积分布',
    scanning: '正在统计目录占用...',
    empty: '当前目录暂无体积数据',
    rescan: '重新扫描'
  },

  git: {
    aria: 'Git 状态',
    title: 'Git 状态',
    refreshTitle: '刷新 Git 状态',
    detecting: '正在检测 Git 仓库...',
    errorTitle: '无法读取 Git 状态',
    retry: '重试',
    noCommits: '尚未提交',
    changesAria: '未提交变更',
    changesTitle: '未提交变更',
    itemCount: '{n} 项',
    clean: '工作区干净',
    indexStatusTitle: '暂存区状态: {status}',
    worktreeStatusTitle: '工作区状态: {status}',
    truncatedChanges: '变更较多，当前仅展示前 {n} 项。',
    changeKind: {
      added: '新增',
      modified: '修改',
      deleted: '删除',
      renamed: '重命名',
      conflict: '冲突',
      typeChanged: '类型变化',
      unknown: '其他'
    },
    history: {
      aria: 'Git 提交历史图',
      title: '提交历史图',
      recent: '当前 HEAD 最近 {n} 条',
      loading: '正在读取提交历史...',
      empty: '仓库尚无提交',
      truncated: '历史记录较多，当前仅展示最近 {n} 条。'
    }
  },

  hud: {
    hostTitle: '系统内核: {kernel} | 运行时间: {uptime}',
    pending: '待检测',
    osProbePending: '待探测',
    osUnknown: '系统待检测',
    osTitle: '操作系统完整版本: {os}\n系统内核: {kernel}',
    cpuTitle: '点击查看性能与进程详情 (Load: {load})',
    diskTitle: '根分区已用 {used}GB / 共 {total}GB',
    diskTitleFallback: '点击进入文件管理',
    netTitle: '网络实时吞吐量 (基于 /proc/net/dev 差值计算)',
    pollTitle: '免 Agent 纳秒级采集：默认每 3 秒自动轮询更新，点击立即手动采样',
    disconnected: '待连线',
    polling: '3s 轮询',
    firewallState: '{backend}: {state}',
    firewallOn: '防护中',
    firewallOff: '未开启',
    firewallUnknown: '防火墙: 未检测',
    firewallTitleOn: '宿主机底层防火墙: {backend} | 状态: 运行中且生效\n点击直达防火墙管理与端口矩阵',
    firewallTitleOff: '宿主机底层防火墙: {backend} | 状态: 服务未激活或已停止\n点击直达防火墙管理与端口矩阵',
    firewallTitleNone: '尚未探测到防火墙状态',
    cwdTitle: '点击在文件管理全屏页打开该路径',
    reasonMetrics: '从顶部 Mini HUD 查看 CPU 与内存实时归因',
    reasonFiles: '从顶部 Mini HUD 检查目录磁盘占用',
    reasonFirewall: '从顶部 Mini HUD 检查防火墙与监听端口放行状态',
    reasonCwd: '在文件管理器打开当前终端工作目录 {path}'
  },

  toast: {
    closedAllSessions: '已关闭所有活动会话，返回主机连接池',
    jump: '已跨模块跳转：{reason}',

    host: {
      noneConnected: '请先在主机连接池中连接一台服务器',
      connected: '已成功连接至「{name}」({ip}) · 累计连接 {n} 次',
      deleteFailed: '删除服务器失败：后端接口响应异常 ({status})',
      deleteOffline: '无法连接后端服务，暂未能从本地配置文件中物理删除',
      deleted: '已持久彻底删除服务器「{name}」配置',
      added: '已持久添加主机「{alias}」至 ~/.ssh/config',
      probingAll: '正在并发探测全部 {n} 台服务器开机状态与全页面系统数据...',
      probeAllDone: '全量探测完成：{online} 台在线（已同步全页面数据），{offline} 台离线',
      probeAllDoneAuth:
        '全量探测完成：{online} 台连通正常，{authFailed} 台因密码不对未接通，{offline} 台离线',
      probeAllFailed: '探测失败：后端服务未响应',
      autoProbeOn: '已开启自动探测：每 30 秒自动探测全部服务器开机状态',
      autoProbeOff: '已停用自动探测',
      probingOne: '正在深度探测主机「{name}」开机状态及全页面数据...',
      probeAuthFailed: '探测提示:「{name}」已开机，但因密码不对未接通 (身份认证失败)',
      probeOk: '深度探测成功:「{name}」已开机 (响应 {ms}ms · CPU {cpu}%{os})',
      probeOffline: '探测完成:「{name}」未能连通 (目标可能关机或网络不可达)',
      passwordChecking: '正在验证「{name}」的新连接密码...',
      passwordBackend: '设置密码失败：后端服务异常',
      passwordRejected: '密码验证失败：服务器拒绝了该密码',
      passwordOk: '密码验证成功！已连通服务器「{name}」并同步全页面数据',
      passwordSubmitFailed: '提交密码失败：无法连接后端服务'
    }
  }
} as const
