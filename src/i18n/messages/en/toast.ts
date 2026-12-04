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
  }
}
