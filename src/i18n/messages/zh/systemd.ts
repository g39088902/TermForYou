/** systemd 域中文文案（SystemdManagerView）。服务名、Unit 路径、日志正文属于远端数据，不翻译。 */
export const systemd = {
  title: 'Systemd 系统服务',
  sudoTitle: '默认关闭；勾选后使用 sudo -n 执行 systemctl 启停/重启',
  refreshTitle: '刷新服务列表',
  filterAll: '全部 ({n})',
  filterRunning: '运行中',
  filterFailed: '异常退出',
  loading: '正在读取当前服务器的系统服务…',
  retry: '重试',
  empty: '当前服务器未发现 Systemd 服务或不支持 systemctl',
  noMatch: '当前筛选条件下无匹配服务',
  emptySelection: '请从左侧列表选择一个系统服务以查看详情与执行启停操作',

  action: {
    restart: '重启',
    stop: '停止',
    start: '启动'
  },

  verb: {
    start: '启动',
    stop: '停止',
    restart: '重启'
  },

  jumpDirReason: '打开服务 {name} 的工作目录 {dir}',
  unitPath: 'Unit 路径:',
  noLogsBefore: '当前服务暂无采集日志，可在终端执行 ',
  noLogsAfter: ' 查看。',

  confirm: {
    stopTitle: '确认停止服务',
    restartTitle: '确认重启服务',
    runBefore: '将在远端服务器执行',
    runAfter: '。确定继续吗？',
    cancel: '取消',
    stop: '确认停止',
    restart: '确认重启'
  }
} as const
