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

  hosts: {
    title: 'Host Pool',
    count: '{n} host|{n} hosts',

    autoProbe: {
      label: 'Auto probe (30s)',
      onTitle:
        'Auto probe is on: silently probes power state and page metrics for every host every 30s',
      offTitle: 'Auto probe is off. Click to probe every host every 30s.'
    },

    probeAll: {
      action: 'Probe all',
      running: 'Probing all hosts...',
      title: 'Immediately probe every host for power state and response latency in parallel'
    },

    add: {
      heading: 'Persist a new server to ~/.ssh/config:',
      aliasPlaceholder: 'Alias (e.g. HK-Edge-01)',
      userPlaceholder: 'User (root)',
      ipPlaceholder: 'Host IP / domain',
      portPlaceholder: 'Port (22)',
      submit: 'Add and connect',
      submitting: 'Persisting...',
      missingFields: 'Enter the host alias and IP address'
    },

    authTag: {
      customKey: 'Key auth',
      password: 'Password',
      defaultKey: 'Default key',
      auto: 'Key / password',
      custom: 'Manually added'
    },

    power: {
      online: 'Online',
      offline: 'Offline',
      checking: 'Checking...',
      unknown: 'Not probed',
      authFailed: 'Auth failed'
    },

    powerTitle: {
      online: 'Host is up · reachable (latency {ms}ms)',
      onlineDetail: 'Host is up · SSH port is open',
      latency: 'round-trip {ms}ms',
      authFailed: 'Host is up · not connected: password rejected or authentication refused ({message})',
      authFailedBadge: 'Host is up · not connected: password rejected or authentication incomplete ({message})',
      offline: 'Powered off or unreachable ({message})',
      offlineFallback: 'Target host is off or unreachable',
      checking: 'Probing host power state over the network...',
      probing: 'Probing power state and network reachability...',
      unknown: 'Power state not probed yet',
      unprobed: 'Power state has never been probed'
    },

    osPending: 'OS not probed',

    delete: {
      title: 'Permanently delete this host (removes it from ~/.ssh/config and local stats)',
      srLabel: 'Permanently delete host {name}',
      confirm:
        'Permanently delete the configuration for "{name}"?\n\nThis rewrites the local ~/.ssh/config to drop the Host block and clears the local connection stats. It cannot be undone.'
    },

    connection: {
      count: 'Connected {n} time|Connected {n} times',
      never: 'Never connected',
      neverTitle: 'This host has never been connected',
      lastAt: 'Last connected: {time}'
    },

    time: {
      justNow: 'just now',
      minutesAgo: '{n} min ago',
      hoursAgo: '{n} h ago',
      daysAgo: '{n} d ago'
    },

    firewall: {
      label: '{backend}: {state}',
      stateOn: 'active',
      stateOff: 'inactive',
      titleOn: 'Host firewall: {backend} | active and enforcing',
      titleOff: 'Host firewall: {backend} | inactive or stopped',
      unknown: 'Firewall: not detected',
      unknownTitle: 'This host firewall has not been probed yet'
    },

    health: {
      cpu: 'CPU load',
      memory: 'Memory',
      disk: 'Disk'
    },

    cwd: {
      title: 'Current terminal working directory: {path}',
      none: 'No active session'
    },

    actions: {
      probeTitle: 'Probe power state and SSH reachability',
      probing: 'Probing...',
      probeSr: 'Probe reachability',
      openWorkbench: 'Open workbench'
    },

    authDenied: 'Permission denied',
    authFailedBanner: 'Password or authentication rejected. Host not reachable.',

    password: {
      title: 'Enter the SSH password for this server',
      trigger: 'Enter password',
      target:
        'Server "{name}" ({user}@{ip}:{port}) is up but not connected: the password did not match and no usable key was found.',
      hint: 'Enter the login password. TermForYou will verify it and sync all system data for this host:',
      placeholder: 'SSH password',
      cancel: 'Cancel',
      submit: 'Verify and connect',
      submitting: 'Verifying...',
      empty: 'Enter the SSH password',
      wrong: 'Still incorrect, try again'
    },

    empty: {
      name: 'No server connected',
      group: 'Not connected'
    }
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
    jump: 'Jumped across modules: {reason}',

    host: {
      noneConnected: 'Connect a server from the host pool first',
      connected:
        'Connected to "{name}" ({ip}) · {n} connection|Connected to "{name}" ({ip}) · {n} connections',
      deleteFailed: 'Could not delete the host: backend returned an unexpected response ({status})',
      deleteOffline: 'Backend unreachable — nothing was removed from the local config file',
      deleted: 'Permanently deleted the configuration for "{name}"',
      added: 'Added "{alias}" to ~/.ssh/config',
      probingAll:
        'Probing {n} server for power state and full-page data...|Probing {n} servers for power state and full-page data...',
      probeAllDone: 'Probe complete: {online} online (all page data synced), {offline} offline',
      probeAllDoneAuth:
        'Probe complete: {online} reachable, {authFailed} auth failed, {offline} offline',
      probeAllFailed: 'Probe failed: the backend did not respond',
      autoProbeOn: 'Auto probe enabled: every host is probed every 30s',
      autoProbeOff: 'Auto probe disabled',
      probingOne: 'Deep-probing "{name}" for power state and full-page data...',
      probeAuthFailed: 'Probe result: "{name}" is up but authentication failed',
      probeOk: 'Deep probe succeeded: "{name}" is up (RTT {ms}ms · CPU {cpu}%{os})',
      probeOffline: 'Probe finished: "{name}" is unreachable (host may be off or the network is down)',
      passwordChecking: 'Verifying the new password for "{name}"...',
      passwordBackend: 'Could not set the password: backend error',
      passwordRejected: 'Password rejected by the server',
      passwordOk: 'Password verified. "{name}" is connected and all page data is synced.',
      passwordSubmitFailed: 'Could not submit the password: backend unreachable'
    }
  }
}
