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
