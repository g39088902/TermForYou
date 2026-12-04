/** metrics 域中文文案（MetricsProcessView）。进程名、PID、端口、路径均为远端数据，不翻译。 */
export const metrics = {
  cpuTitle: 'CPU 多核实时负载矩阵',
  loadAvgLabel: 'Load Avg (1/5/15m):',

  memoryTitle: '物理内存与 Swap 交换分区',
  memoryUsedLabel: '已用物理内存 (Used + Buffers/Cache)',
  appMemory: '应用独占 {gb} GB',
  appMemoryTitle: '应用独占内存: {gb} GB',
  appMemoryTitleBare: '应用独占内存',
  cacheMemory: 'PageCache / Buffers {gb} GB',
  cacheMemoryTitle: 'PageCache / Buffers: {gb} GB',
  swapLabel: 'Swap 交换分区',
  memoryFootnote: '进程 CPU 为自启动以来的平均占用；RSS 为当前驻留内存',

  ioTitle: '磁盘 I/O 与实时网络吞吐',
  rootPartition: '根分区 / ({percent})',
  diskUsageTitle: '磁盘用量 / 总量 (根分区 /)',
  diskUsed: '已占用: {value}',
  diskAvailable: '剩余: {value} GB 可用',
  netUp: '网卡上行 (TX)',
  netDown: '网卡下行 (RX)',
  diskRead: '磁盘读取 (Read)',
  diskWrite: '磁盘写入 (Write)',
  tagNetwork: '网络',
  tagIo: 'I/O',
  agentFreeNote: '免 Agent 实时差值推算',
  analyzeDirs: '分析大目录占用 →',
  jumpAnalyzeReason: '从性能监控跳转文件管理器分析大文件占用',

  table: {
    title: '交互式进程监控与端口反查表 (支持一键跳转防火墙 / 文件目录 / Systemd / 容器)',
    subtitle: '按 CPU 平均占用展示前 100 项，每 5 秒刷新；信号发送成功不代表进程已退出。',
    sudo: '使用 sudo',
    refresh: '刷新',
    onlyListening: '仅看含监听端口进程 (ss -tulnp)',
    searchPlaceholder: '过滤 PID / 进程名 / 端口 (如 8080)...',
    loading: '正在读取进程列表…',
    noMatch: '没有匹配的进程',
    empty: '当前没有可显示的进程',
    colPid: 'PID / 进程名',
    colCpu: 'CPU% / 内存 (RSS)',
    colPort: '监听端口 & 防火墙联动',
    colCwd: '工作目录 (CWD) & 托管归属',
    colSignal: '信号管控',
    labelCpu: 'CPU/内存',
    labelPort: '监听端口与防火墙',
    labelCwd: '跨模块直达'
  },

  stateTitle: '进程状态 {state}；已运行 {uptime}',
  firewallUnknown: '放行状态未知',
  noListening: '无网络监听',
  firewallAllowed: '防火墙已放行',
  firewallDenied: '未放行 · 一键去放行 →',
  firewallDeniedTitle: '点击跳转到防火墙页面并自动预填放行该端口',
  jumpAllowReason: '为进程 {name} (PID {pid}) 放行端口 {port}',
  jumpFirewallReason: '查看端口 {port} 的防火墙放行策略',
  jumpCwdReason: '打开进程 {name} 的工作目录 {cwd}',
  jumpSystemdReason: '从进程 PID {pid} 跳转管理 Systemd 服务 {unit}',
  jumpDockerReason: '从进程 PID {pid} 跳转管理所属 Docker 容器',
  jumpContainer: '跳转容器详情',

  signalAriaTerm: '向 {name} PID {pid} 发送 SIGTERM',
  signalAriaKill: '向 {name} PID {pid} 发送 SIGKILL',
  signalSending: '发送中…',
  signalTerm: '优雅停止 (15)',
  signalKill: '强杀 (9)',

  confirm: {
    kill:
      '确认在服务器「{host}」强制终止 {name} (PID {pid})？\n强杀可能造成未保存的数据丢失。托管服务可能自动重启。{sudo}',
    stop:
      '确认在服务器「{host}」请求停止 {name} (PID {pid})？\n将发送 SIGTERM；进程可自行处理或忽略该信号。托管服务可能自动重启。{sudo}',
    sudoNote: '\n本次操作使用 sudo。'
  }
} as const
