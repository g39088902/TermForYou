import type { Messages } from '../types'

/**
 * 英文对照字典。类型为 `Messages`（由 zh.ts 结构推导），
 * 因此缺 key 或多 key 会在 `pnpm run build` 的 vue-tsc 阶段直接报错。
 *
 * 计数文案用 `{n} singular|plural` 表达，t() 会按 params.n 选择；
 * 中文没有复数变化，所以 zh.ts 里不写竖线。
 */
export const en: Messages = {
  app: {
    title: 'TermForYou — Terminal-centric visual server console'
  },

  common: {
    language: 'Interface language',
    languageZh: 'Chinese',
    languageEn: 'English'
  },

  nav: {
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
  },

  topbar: {
    openHostPool: 'Open host pool',
    pool: 'Hosts',
    closeSession: 'Close server session tab',
    addServer: 'Connect another server',
    noSession: 'No active session',
    goConnect: 'Connect a server →',
    themeLight: 'Light mode. Click to switch to dark mode.',
    themeDark: 'Dark mode. Click to follow the system theme.',
    themeAutoDark: 'Auto · follows system (dark now). Click to pin light mode.',
    themeAutoLight: 'Auto · follows system (light now). Click to pin light mode.',
    srLight: 'Light mode. Activate to switch to dark mode.',
    srDark: 'Dark mode. Activate to follow the system theme.',
    srAuto: 'Auto mode following the system theme. Activate to pin light mode.'
  },

  hud: {
    hostTitle: 'Kernel: {kernel} | Uptime: {uptime}',
    pending: 'unknown',
    osProbePending: 'not probed',
    osUnknown: 'Not detected',
    osTitle: 'Full OS version: {os}\nKernel: {kernel}',
    cpuTitle: 'Open metrics and processes (Load: {load})',
    diskTitle: 'Root partition: {used} GB of {total} GB used',
    diskTitleFallback: 'Open the file manager',
    netTitle: 'Live network throughput (derived from /proc/net/dev deltas)',
    pollTitle: 'Agentless sampling: polls every 3s by default, click to sample now',
    disconnected: 'offline',
    polling: '3s poll',
    firewallState: '{backend}: {state}',
    firewallOn: 'active',
    firewallOff: 'inactive',
    firewallUnknown: 'Firewall: not detected',
    firewallTitleOn: 'Host firewall: {backend} | active and enforcing\nClick to open firewall management',
    firewallTitleOff: 'Host firewall: {backend} | inactive or stopped\nClick to open firewall management',
    firewallTitleNone: 'Firewall status has not been probed yet',
    cwdTitle: 'Open this path in the file manager',
    reasonMetrics: 'Inspect live CPU and memory attribution from the Mini HUD',
    reasonFiles: 'Inspect directory disk usage from the Mini HUD',
    reasonFirewall: 'Inspect firewall and listening-port state from the Mini HUD',
    reasonCwd: 'Open the terminal working directory {path} in the file manager'
  },

  toast: {
    closedAllSessions: 'All sessions closed, back to the host pool',
    jump: 'Jumped across modules: {reason}'
  }
}
