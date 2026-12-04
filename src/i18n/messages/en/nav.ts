/** nav 域英文对照。结构由 en.ts 的 Messages 约束，缺 key 构建即失败。 */
export const nav = {
  ariaLabel: 'Global primary view navigation',
  sectionLabel: 'Navigation',
  menuAriaLabel: 'Primary module navigation',
  hosts: 'Host Pool',
  terminal: 'Terminal',
  commands: 'Command History',
  files: 'Files',
  metrics: 'Metrics & Processes',
  docker: 'Docker',
  systemd: 'Services',
  cron: 'Scheduled Tasks',
  firewall: 'Firewall',
  systemdRunning: '{n} running',
  firewallPending: '{n} pending',
  lockedHint: 'No server connected. Connect one from the host pool first.',
  noHostToast: 'No server connected: pick and connect a server in the host pool first.'
}
