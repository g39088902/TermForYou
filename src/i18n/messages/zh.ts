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
    jump: '已跨模块跳转：{reason}'
  }
} as const
