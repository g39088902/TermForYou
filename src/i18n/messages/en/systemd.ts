/** systemd 域英文对照。结构由 en.ts 的 Messages 约束，缺 key 构建即失败。 */
export const systemd = {
  title: 'Systemd services',
  sudoTitle: 'Off by default; when checked, systemctl is run through sudo -n',
  refreshTitle: 'Refresh service list',
  filterAll: 'All ({n})',
  filterRunning: 'Running',
  filterFailed: 'Failed',
  loading: 'Reading the system services on this server…',
  retry: 'Retry',
  empty: 'No Systemd services found on this server, or systemctl is unavailable',
  noMatch: 'No services match the current filter',
  emptySelection: 'Pick a service on the left to see details and start or stop it',

  action: {
    restart: 'Restart',
    stop: 'Stop',
    start: 'Start'
  },

  verb: {
    start: 'start',
    stop: 'stop',
    restart: 'restart'
  },

  jumpDirReason: 'Open the working directory {dir} of service {name}',
  unitPath: 'Unit path:',
  noLogsBefore: 'No captured logs for this service yet. Run ',
  noLogsAfter: ' in a terminal.',

  confirm: {
    stopTitle: 'Stop this service?',
    restartTitle: 'Restart this service?',
    runBefore: 'This will run on the remote server:',
    runAfter: '. Continue?',
    cancel: 'Cancel',
    stop: 'Stop service',
    restart: 'Restart service'
  }
} as const
