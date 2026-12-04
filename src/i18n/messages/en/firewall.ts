/** firewall 域英文对照。结构由 en.ts 的 Messages 约束，缺 key 构建即失败。 */
export const firewall = {
  title: 'Listening ports vs. firewall ({backend})',
  backendPending: 'not probed',
  statusRunning: 'Service running',
  statusStopped: 'Disabled / stopped',
  statusUnknown: 'Not detected',
  subtitle: 'Live comparison of locally listening ports against firewall allow rules.',
  sshProtected: 'Protection: SSH port (:{port}) stays open',
  refresh: 'Refresh',
  noPorts: 'No listening ports yet. Probe or refresh this host first.',
  processLabel: 'Process:',
  badgeAllowed: 'Listening & allowed',
  badgeBlocked: 'Listening but blocked',
  badgeUnmatched: 'Listening · no matching rule',
  jumpToProcess: 'Locate this process/container',
  jumpPortReason: 'Trace port :{port} back to process {name} (PID {pid})',
  allowPort: 'Allow port',
  portRequired: 'Enter a port or port range',

  add: {
    title: 'Add inbound firewall rule (generates the underlying {backend} command live)',
    sudoBefore: 'Run with elevated',
    sudoAfter: '',
    port: 'Port / range',
    portPlaceholder: 'e.g. 8080 or 8000:8010',
    protocol: 'Protocol',
    source: 'Source IP / CIDR',
    sourcePlaceholder: '0.0.0.0/0 or a specific subnet',
    action: 'Action',
    actionAllow: 'ALLOW (accept inbound)',
    actionDeny: 'DENY (drop silently)',
    actionReject: 'REJECT (respond with refusal)',
    comment: 'Rule note',
    preview: '[>_ underlying command] ',
    applying: 'Applying...',
    apply: 'Apply rule now'
  },

  rules: {
    loading: 'Reading remote firewall rules...',
    retry: 'Retry',
    empty:
      'No active inbound firewall rules were detected on this host (viewing ufw rules as a non-root user may need more privileges, or the firewall has no rules configured).',
    aria: 'Inbound firewall rules',
    colPort: 'Port / protocol',
    colAction: 'Action',
    colSource: 'Source IP / CIDR',
    colProcess: 'Listening process (click to open)',
    colComment: 'Rule note',
    colOps: 'Actions',
    labelSource: 'Source subnet',
    labelProcess: 'Listening process',
    labelComment: 'Note',
    noListener: 'Nothing is listening on this port',
    delete: 'Delete',
    jumpListenReason: 'Trace firewall rule back to listening process {name}'
  },

  delete: {
    title: 'Delete this firewall rule?',
    description: 'The following rule will be permanently removed from the target host ({backend}):',
    sshWarning:
      'Warning: this rule covers the SSH management port (:{port}) of the current host. Deleting it without another allow rule can drop or lock you out of this SSH session.',
    cancel: 'Cancel',
    confirm: 'Delete rule'
  }
} as const
