/** metrics 域英文对照。结构由 en.ts 的 Messages 约束，缺 key 构建即失败。 */
export const metrics = {
  cpuTitle: 'Per-core CPU load matrix',
  loadAvgLabel: 'Load avg (1/5/15m):',

  memoryTitle: 'Physical memory & swap',
  memoryUsedLabel: 'Memory in use (used + buffers/cache)',
  appMemory: 'App {gb} GB',
  appMemoryTitle: 'App-exclusive memory: {gb} GB',
  appMemoryTitleBare: 'App-exclusive memory',
  cacheMemory: 'PageCache / buffers {gb} GB',
  cacheMemoryTitle: 'PageCache / buffers: {gb} GB',
  swapLabel: 'Swap',
  memoryFootnote: 'Process CPU is averaged since start; RSS is current resident memory',

  ioTitle: 'Disk I/O & live network throughput',
  rootPartition: 'Root partition / ({percent})',
  diskUsageTitle: 'Disk used / total (root partition /)',
  diskUsed: 'Used: {value}',
  diskAvailable: 'Free: {value} GB',
  netUp: 'Network TX',
  netDown: 'Network RX',
  diskRead: 'Disk read',
  diskWrite: 'Disk write',
  tagNetwork: 'net',
  tagIo: 'I/O',
  agentFreeNote: 'Live deltas, no agent',
  analyzeDirs: 'Analyze large directories →',
  jumpAnalyzeReason: 'Open the file manager from Metrics to find large directories',

  table: {
    title: 'Live process monitor with port lookup (jump to firewall / files / Systemd / containers)',
    subtitle:
      'Top 100 processes by average CPU, refreshed every 5s. A signal being sent does not mean the process exited.',
    sudo: 'Use sudo',
    refresh: 'Refresh',
    onlyListening: 'Only processes with listening ports (ss -tulnp)',
    searchPlaceholder: 'Filter PID / name / port (e.g. 8080)...',
    loading: 'Reading the process list…',
    noMatch: 'No matching processes',
    empty: 'No processes to show',
    colPid: 'PID / process',
    colCpu: 'CPU% / memory (RSS)',
    colPort: 'Listening port & firewall',
    colCwd: 'Working dir (CWD) & owner',
    colSignal: 'Signals',
    labelCpu: 'CPU and memory',
    labelPort: 'Port and firewall',
    labelCwd: 'Jump targets'
  },

  stateTitle: 'Process state {state}; uptime {uptime}',
  firewallUnknown: 'Firewall status unknown',
  noListening: 'No listening socket',
  firewallAllowed: 'Allowed by firewall',
  firewallDenied: 'Blocked · allow it →',
  firewallDeniedTitle: 'Jump to the firewall page with this port pre-filled',
  jumpAllowReason: 'Allow port {port} for process {name} (PID {pid})',
  jumpFirewallReason: 'View the firewall policy for port {port}',
  jumpCwdReason: 'Open the working directory {cwd} of process {name}',
  jumpSystemdReason: 'Manage the Systemd unit {unit} from PID {pid}',
  jumpDockerReason: 'Manage the owning Docker container from PID {pid}',
  jumpContainer: 'Open container details',

  signalAriaTerm: 'Send SIGTERM to {name} PID {pid}',
  signalAriaKill: 'Send SIGKILL to {name} PID {pid}',
  signalSending: 'Sending…',
  signalTerm: 'Graceful stop (15)',
  signalKill: 'Force kill (9)',

  confirm: {
    kill:
      'Force-kill {name} (PID {pid}) on "{host}"?\nUnsaved data may be lost. Supervised services may restart automatically.{sudo}',
    stop:
      'Request stop of {name} (PID {pid}) on "{host}"?\nSIGTERM will be sent; the process may handle or ignore it. Supervised services may restart automatically.{sudo}',
    sudoNote: '\nThis operation uses sudo.'
  }
} as const
