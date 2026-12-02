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
  }
}
