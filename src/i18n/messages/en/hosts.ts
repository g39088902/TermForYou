/** hosts 域英文对照。结构由 en.ts 的 Messages 约束，缺 key 构建即失败。 */
export const hosts = {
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
}
