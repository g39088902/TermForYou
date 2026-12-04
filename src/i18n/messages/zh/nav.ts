/** nav 域中文文案。key 类型由 zh.ts 汇总后推导，本文件不单独声明类型。 */
export const nav = {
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
} as const
