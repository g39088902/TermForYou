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
    passwordChecking: '正在验证「{name}」的新连接密码...',
    passwordBackend: '设置密码失败：后端服务异常',
    passwordRejected: '密码验证失败：服务器拒绝了该密码',
    passwordOk: '密码验证成功！已连通服务器「{name}」并同步全页面数据',
    passwordSubmitFailed: '提交密码失败：无法连接后端服务'
  }
} as const
