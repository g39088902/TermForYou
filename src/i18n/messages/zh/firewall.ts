/** firewall 域中文文案（FirewallSecurityView）。规则内容、端口、CIDR、容器名属于远端数据，不翻译。 */
export const firewall = {
  title: '端口监听与防火墙对照 ({backend})',
  backendPending: '待探测',
  statusRunning: '服务运行中',
  statusStopped: '未开启 / 已停止',
  statusUnknown: '未检测',
  subtitle: '实时比对本地服务监听端口与防火墙规则放行状态。',
  sshProtected: '保护规则：当前 SSH 端口 (:{port}) 保持锁定放行',
  refresh: '刷新',
  noPorts: '暂无监听端口数据，请先探测或刷新当前主机。',
  processLabel: '进程:',
  badgeAllowed: '已监听 & 已放行',
  badgeBlocked: '已监听但被拦截',
  badgeUnmatched: '已监听 · 规则未匹配',
  jumpToProcess: '跳转定位该进程/容器',
  jumpPortReason: '从防火墙端口 :{port} 反查进程 {name} (PID {pid})',
  allowPort: '放行端口',
  portRequired: '请输入端口号或端口段',

  add: {
    title: '新增入站防火墙规则 (实时生成底层 {backend} 命令)',
    sudoBefore: '使用',
    sudoAfter: '提权执行',
    port: '端口 / 端口段',
    portPlaceholder: '如 8080 或 8000:8010',
    protocol: '协议类型',
    source: '授权来源 IP / CIDR',
    sourcePlaceholder: '0.0.0.0/0 或指定网段',
    action: '策略动作',
    actionAllow: 'ALLOW (允许入站)',
    actionDeny: 'DENY (丢弃拦截)',
    actionReject: 'REJECT (拒绝响应)',
    comment: '规则业务备注',
    preview: '[>_ 预览底层命令] ',
    applying: '应用中...',
    apply: '立即应用规则'
  },

  rules: {
    loading: '正在读取远端防火墙规则...',
    retry: '重试读取',
    empty: '当前主机暂未检测到激活的入站防火墙规则（非 root 用户运行 ufw 时可能需要更高权限查看，或当前防火墙未配置规则）。',
    aria: '防火墙入站规则列表',
    colPort: '端口 / 协议',
    colAction: '动作',
    colSource: '来源 IP / CIDR',
    colProcess: '关联监听进程 (点击直达)',
    colComment: '规则备注说明',
    colOps: '操作',
    labelSource: '来源网段',
    labelProcess: '关联监听进程',
    labelComment: '备注',
    noListener: '当前无服务监听此端口',
    delete: '删除',
    jumpListenReason: '从防火墙规则反查监听进程 {name}'
  },

  delete: {
    title: '确认删除防火墙规则？',
    description: '将从目标主机 ({backend}) 永久移除以下规则：',
    sshWarning:
      '警告：该规则涉及当前主机 SSH 管理端口 (:{port})，删除后若无其他放行规则可能导致当前 SSH 连接中断或无法重连！',
    cancel: '取消',
    confirm: '确认删除'
  }
} as const
