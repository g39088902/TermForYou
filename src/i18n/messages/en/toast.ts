/** toast 域英文对照。结构由 en.ts 的 Messages 约束，缺 key 构建即失败。 */
export const toast = {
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
  },

  backendError: 'backend error',
  offline: 'backend unreachable',
  unknownError: 'unknown error',

  process: {
    readFailed: 'Could not read the process list',
    readRetry: 'Read failed, try again',
    signalSent: 'Sent {signal} to PID {pid}',
    actionFailed: 'Action failed: {message}',
    unconfirmed: 'Could not confirm the signal. Refresh the process list and try again.'
  },

  docker: {
    started: 'Container started',
    stopped: 'Container stopped',
    restarted: 'Container restarted',
    actionFailed: '{action} failed: {message}',
    unconfirmed: 'Could not confirm the {action} result for this container. Refresh and try again.',
    checkingDigest: 'Checking the remote image digest…',
    checkFailed: 'Could not check for image updates',
    checkFailedToast: 'Update check failed: {message}',
    newImage: 'A newer image is available — use "Update".',
    upToDate: 'This image is already up to date',
    checkDoneAvailable:
      'Check complete: {n} container has an update|Check complete: {n} containers have an update',
    checkDoneWithErrors:
      'Check complete: no updates found ({n} container failed|Check complete: no updates found ({n} containers failed)',
    checkDoneAllCurrent: 'Check complete: every container is up to date',
    timeout: 'Request timed out or the network failed',
    checkRetry: 'Update check failed, try again later',
    updateFailed: 'Could not update container {name}',
    updated: 'Updated to the latest version',
    alreadyLatest: 'Already up to date',
    updateDone: 'Container {name} is now on the latest image',
    updateUnconfirmed: 'Could not confirm the update for {name}. Refresh to check.',
    deleted: 'Deleted container {name}',
    deleteFailed: 'Delete failed: {message}'
  },

  systemd: {
    started: 'Service started',
    stopped: 'Service stopped',
    restarted: 'Service restarted',
    actionFailed: '{action} failed: {message}',
    unconfirmed: 'Could not confirm the {action} result for this service. Refresh and try again.'
  },

  firewall: {
    added: 'Firewall rule applied',
    addFailed: 'Could not add the rule: {message}',
    addUnconfirmed: 'Could not confirm that the rule was applied. Refresh the rule list and try again.',
    deleted: 'Firewall rule deleted',
    deleteFailed: 'Could not delete the rule: {message}',
    deleteUnconfirmed: 'Could not confirm the deletion. Refresh the rule list and try again.'
  },

  cron: {
    actionFailed: 'Crontab operation failed ({status})',
    offline: 'Backend unreachable — the crontab was not changed',
    written: 'Written to the remote crontab',
    enabled: 'Crontab task enabled',
    disabled: 'Crontab task disabled',
    dryRunOk: 'Dry run succeeded: {title}',
    dryRunExit: 'Dry run finished with exit code {code}: {title}',
    exitUnknown: 'unknown'
  },

  terminal: {
    executed: 'Ran in the terminal: {command}'
  },

  command: {
    derived:
      'Derived automatically by the AST skeleton algorithm from {n} historical run|Derived automatically by the AST skeleton algorithm from {n} historical runs',
    promoted: 'Added "{title}" to the command library'
  },

  theme: {
    switchedLight: 'Switched to: light mode',
    switchedDark: 'Switched to: dark mode',
    switchedAuto: 'Switched to: automatic · follow system (currently {period})',
    periodDark: 'dark',
    periodLight: 'light',
    labelLight: 'Light mode',
    labelDark: 'Dark mode',
    labelAuto: 'Automatic · follow system ({period})',
    periodCurrentDark: 'currently dark',
    periodCurrentLight: 'currently light',
    set: 'Appearance set to: {label}'
  },

  load: {
    processes: 'Could not read the process list from this server. Try again.',
    cron: 'Could not read the scheduled tasks from this server. Try again.',
    docker: 'Could not read the container list from this server. Try again.',
    systemd: 'Could not read the system services from this server. Try again.',
    firewall: 'Could not read the firewall rules from this server. Try again.',
    shellHistory: 'Could not read the shell history from this host. Try again.',
    shellHistoryNoHost: 'Select or connect a host first',
    shellHistoryFailed: 'Could not collect shell history (HTTP {status})',
    shellHistoryOffline: 'Backend unreachable — shell history was not collected'
  }
}
