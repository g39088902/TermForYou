/** toast 域中文文案。key 类型由 zh.ts 汇总后推导，本文件不单独声明类型。 */
export const toast = {
  closedAllSessions: '已关闭所有活动会话，返回主机连接池',
  jump: '已跨模块跳转：{reason}',

  host: {
    noneConnected: '请先在主机连接池中连接一台服务器',
    connected: '已成功连接至「{name}」({ip}) · 累计连接 {n} 次',
    deleteFailed: '删除服务器失败：后端接口响应异常 ({status})',
    deleteOffline: '无法连接后端服务，暂未能从本地配置文件中物理删除',
    deleted: '已持久彻底删除服务器「{name}」配置',
    addFailed: '无法保存 SSH 配置，请检查别名、主机地址、用户名和端口',
    added: '已持久添加主机「{alias}」至 ~/.ssh/config',
    probingAll: '正在并发探测全部 {n} 台服务器开机状态与全页面系统数据...',
    probeAllDone: '全量探测完成：{online} 台在线（已同步全页面数据），{offline} 台离线',
    probeAllDoneAuth:
      '全量探测完成：{online} 台连通正常，{authFailed} 台因密码不对未接通，{offline} 台离线',
    probeAllFailed: '探测失败：后端服务未响应',
    autoProbeOn: '已开启自动探测：每 30 秒自动探测全部服务器开机状态',
    autoProbeOff: '已停用自动探测',
    probingOne: '正在深度探测主机「{name}」开机状态及全页面数据...',
    probeAuthFailed: '探测提示:「{name}」已开机，但因密码不对未接通 (身份认证失败)',
    probeOk: '深度探测成功:「{name}」已开机 (响应 {ms}ms · CPU {cpu}%{os})',
    probeOffline: '探测完成:「{name}」未能连通 (目标可能关机或网络不可达)',
    passwordChecking: '正在验证「{name}」的 SSH 凭据…',
    passwordBackend: '后端服务异常，无法认证',
    passwordRejected: 'SSH 认证失败',
    passwordOk: '已连接「{name}」',
    passwordSubmitFailed: '无法连接后端服务'
  },

  backendError: '后端服务异常',
  offline: '无法连接后端服务',
  unknownError: '未知错误',

  process: {
    readFailed: '无法读取进程列表',
    readRetry: '读取失败，请重试',
    signalSent: '已向 PID {pid} 发送 {signal}',
    actionFailed: '操作失败：{message}',
    unconfirmed: '未能确认信号发送结果，请刷新进程状态后再操作'
  },

  docker: {
    started: '容器已启动',
    stopped: '容器已停止',
    restarted: '容器已重启',
    actionFailed: '{action}失败：{message}',
    unconfirmed: '未能确认容器{action}结果，请刷新状态后再操作',
    checkingDigest: '正在检查远程镜像摘要…',
    checkFailed: '检查镜像更新失败',
    checkFailedToast: '检查更新失败：{message}',
    newImage: '检测到新版本镜像，可点击「一键更新」',
    upToDate: '当前镜像已是最新版本',
    checkDoneAvailable: '检查完成：发现 {n} 个容器有新版本可用',
    checkDoneWithErrors: '检查完成：暂未发现新版本（{n} 个容器检查失败）',
    checkDoneAllCurrent: '检查完成：所有容器均为最新版本',
    timeout: '请求超时或网络异常',
    checkRetry: '检查镜像更新失败，请稍后重试',
    updateFailed: '更新容器 {name} 失败',
    updated: '已更新至最新版本',
    alreadyLatest: '当前已是最新版本',
    updateDone: '容器 {name} 已更新至最新镜像',
    updateUnconfirmed: '未能确认容器 {name} 更新结果，请刷新状态后查看',
    deleted: '已删除容器 {name}',
    deleteFailed: '删除失败：{message}'
  },

  systemd: {
    started: '服务已启动',
    stopped: '服务已停止',
    restarted: '服务已重启',
    actionFailed: '{action}失败：{message}',
    unconfirmed: '未能确认服务{action}结果，请刷新状态后再操作'
  },

  firewall: {
    added: '防火墙规则已应用',
    addFailed: '添加规则失败：{message}',
    addUnconfirmed: '未能确认防火墙规则应用结果，请刷新规则列表后再操作',
    deleted: '防火墙规则已删除',
    deleteFailed: '删除规则失败：{message}',
    deleteUnconfirmed: '未能确认防火墙规则删除结果，请刷新规则列表后再操作'
  },

  cron: {
    actionFailed: 'Crontab 操作失败 ({status})',
    offline: '未能连接后端服务，Crontab 状态未改变',
    written: '已写入远端 Crontab',
    enabled: '已启用远端 Crontab 任务',
    disabled: '已禁用远端 Crontab 任务',
    dryRunOk: '试运行成功：{title}',
    dryRunExit: '试运行结束，退出码 {code}：{title}',
    exitUnknown: '未知'
  },

  terminal: {
    executed: '已在终端执行: {command}'
  },

  command: {
    derived: '由 AST 骨架算法从 {n} 次历史执行记录中自动提炼',
    promoted: '已将「{title}」加入常用命令库！'
  },

  theme: {
    switchedLight: '已切换至：白天模式 (Light)',
    switchedDark: '已切换至：夜间模式 (Dark)',
    switchedAuto: '已切换至：自动模式 · 跟随系统 (当前为{period})',
    periodDark: '夜间',
    periodLight: '白天',
    labelLight: '白天模式 (Light)',
    labelDark: '夜间模式 (Dark)',
    labelAuto: '自动模式 · 跟随系统 ({period})',
    periodCurrentDark: '当前夜间',
    periodCurrentLight: '当前白天',
    set: '外观模式已设为：{label}'
  },

  load: {
    processes: '未能读取当前服务器的进程列表，请重试',
    cron: '未能读取当前服务器的计划任务，请重试',
    docker: '未能读取当前服务器的容器列表，请重试',
    systemd: '未能读取当前服务器的系统服务列表，请重试',
    firewall: '未能读取当前服务器的防火墙规则，请重试',
    shellHistory: '未能读取当前主机的 Shell 历史记录，请重试',
    shellHistoryNoHost: '请先选择或连接一台主机',
    shellHistoryFailed: '采集 Shell 历史失败 (HTTP {status})',
    shellHistoryOffline: '未能连接后端服务，Shell 历史采集失败'
  }
} as const
