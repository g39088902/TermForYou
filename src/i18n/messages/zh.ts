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
  }
} as const
