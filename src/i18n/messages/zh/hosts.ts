/** hosts 域中文文案。key 类型由 zh.ts 汇总后推导，本文件不单独声明类型。 */
export const hosts = {
  title: '主机连接池',
  count: '{n} 台主机',

  autoProbe: {
    label: '自动探测 (30s)',
    onTitle: '自动探测已开启：每 30 秒静默全量探测开机状态与全页面系统指标',
    offTitle: '自动探测已停用：点击开启每 30 秒自动探测'
  },

  probeAll: {
    action: '全部探测',
    running: '正在并发探测中...',
    title: '立即并发探测主机池中所有服务器的开机与否状态及响应延迟'
  },

  add: {
    heading: '持久新增服务器至 ~/.ssh/config:',
    aliasPlaceholder: '别名 (如 HK-Edge-01)',
    userPlaceholder: '用户名 (root)',
    ipPlaceholder: '主机 IP / 域名',
    portPlaceholder: '端口 (22)',
    submit: '持久添加并连接',
    submitting: '正在持久化...',
    missingFields: '请填写服务器别名与 IP 地址'
  },

  authTag: {
    customKey: '密钥认证',
    password: '密码认证',
    defaultKey: '默认密钥',
    auto: '免密/密码认证',
    custom: '自定义新增'
  },

  power: {
    online: '已开机',
    offline: '已关机/离线',
    checking: '检测中...',
    unknown: '待检测',
    authFailed: '密码不对 · 未接通'
  },

  powerTitle: {
    online: '主机已开机 · 连通正常 (延迟 {ms}ms)',
    onlineDetail: '主机已开机 · SSH 端口活跃',
    latency: '往返延迟 {ms}ms',
    authFailed: '已开机 · 但因密码不对或身份认证被拒绝未接通 ({message})',
    authFailedBadge: '主机已开机 · 但因密码不对或未完成认证未接通 ({message})',
    offline: '已关机或网络不可达 ({message})',
    offlineFallback: '目标主机未开机或网络不可达',
    checking: '正在通过网络探测服务器开机状态...',
    probing: '正在探测开机状态与网络连通性...',
    unknown: '开机状态待检测',
    unprobed: '尚未执行开机状态检测'
  },

  osPending: '系统待探测',

  delete: {
    title: '持久删除此服务器配置 (从 ~/.ssh/config 与本地统计中彻底移除)',
    srLabel: '持久删除主机 {name}',
    confirm:
      '确定要彻底持久删除服务器「{name}」的配置吗？\n\n注意：此操作将直接同步修改本地 ~/.ssh/config 移除该 Host 块，并清理本地连接统计历史，此过程不可逆。'
  },

  connection: {
    count: '连接 {n} 次',
    never: '从未连接',
    neverTitle: '尚未连接过该服务器',
    lastAt: '最近连接时间: {time}'
  },

  time: {
    justNow: '刚刚',
    minutesAgo: '{n} 分钟前',
    hoursAgo: '{n} 小时前',
    daysAgo: '{n} 天前'
  },

  firewall: {
    label: '{backend}: {state}',
    stateOn: '防护中',
    stateOff: '未开启',
    titleOn: '宿主机底层防火墙: {backend} | 状态: 运行中且防护中',
    titleOff: '宿主机底层防火墙: {backend} | 状态: 未开启或已停止',
    unknown: '防火墙: 未检测',
    unknownTitle: '尚未探测该主机的防火墙组件及运行状态'
  },

  health: {
    cpu: 'CPU 负载',
    memory: '内存占用',
    disk: '磁盘使用'
  },

  cwd: {
    title: '当前终端工作目录: {path}',
    none: '尚未建立连接会话'
  },

  actions: {
    probeTitle: '探测开机状态与 SSH 连通性指标',
    probing: '探测中...',
    probeSr: '探测连通性',
    openWorkbench: '进入综合工作台'
  },

  authDenied: '密码错误或身份认证被拒绝 (Permission denied)',
  authFailedBanner: '密码错误或身份认证被拒绝，未接通系统',

  password: {
    title: '输入服务器 SSH 连接密码',
    trigger: '输入密码',
    target:
      '服务器「{name}」({user}@{ip}:{port}) 已开机，但因密码不匹配或未配置免密私钥而未接通。',
    hint: '请输入该主机的登录密码，TermForYou 将立即进行认证验证并同步宿主机全量系统数据：',
    placeholder: '请输入 SSH 用户密码',
    cancel: '取消',
    submit: '验证密码并接通',
    submitting: '正在验证连接...',
    empty: '请输入 SSH 密码',
    wrong: '密码仍不正确，请重新输入'
  },

  empty: {
    name: '未连接服务器',
    group: '未连接'
  }
} as const
