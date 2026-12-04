/** cron 域中文文案（CronManagerView）。表达式、命令、脚本路径、日志属于远端数据，不翻译。 */
export const cron = {
  title: '计划任务管理',
  defaultTitle: '每日数据库备份',

  preset: {
    every5min: '每 5 分钟',
    hourly: '每小时整点',
    daily2: '每天 02:00',
    weeklySun: '每周日 03:30'
  },

  timezone: '服务器时区',
  timezoneReading: '读取中…',
  timezoneUnknown: '未知',
  timezoneShifted: '{delta}，时间已换算',
  timezoneNoConvert: '无法换算',
  deltaSlower: '比北京时间慢 {span}',
  deltaFaster: '比北京时间快 {span}',
  spanHours: '{n} 小时',
  spanMinutes: '{n} 分钟',
  serverLocalTime: '服务器本地时间',

  nameLabel: '任务名称',
  exprLabel: 'Cron 表达式 (分 时 日 月 周)',
  commandLabel: '执行命令',
  appendLogBefore: '输出追加到 ',
  writing: '写入中…',
  write: '写入 Crontab',

  tasksLoading: '正在读取计划任务…',
  retry: '重试',
  tasksEmpty: '当前服务器没有计划任务。',
  editScript: '编辑脚本',
  lastRun: '上次试运行 {time}',
  exitCode: '退出码 {code}',
  dryRun: '试运行',
  dryRunTitle: '立即执行一次该命令',
  enabled: '已启用',
  disabled: '已禁用',
  enableTitle: '点击启用',
  disableTitle: '点击禁用',

  field: {
    minute: '分钟',
    hour: '小时',
    day: '日',
    month: '月',
    weekday: '星期'
  },

  error: {
    emptyItem: '{field}字段存在空的取值项',
    unsupportedPiece: '{field}字段「{value}」格式不支持',
    stepPositive: '{field}字段的步长必须是正整数',
    stepRange: '{field}字段的步长 {step} 超出 {min}–{max} 范围',
    badRange: '{field}字段「{value}」不是合法区间',
    unrecognized: '{field}字段「{value}」无法识别',
    outOfRange: '{field}字段「{value}」超出 {min}–{max} 范围',
    reversed: '{field}字段「{value}」的起止顺序颠倒',
    empty: '表达式为空',
    fieldCount: '需要 5 段（分 时 日 月 周）',
    prefix: '表达式有误：{error}'
  },

  toast: {
    required: '任务名称、Cron 表达式和命令不能为空',
    invalid: 'Cron 表达式有误：{error}'
  },

  /** 自然语言描述器：时间部分。 */
  desc: {
    reboot: '系统启动时执行',
    everyMinute: '每分钟',
    everyNMinutes: '每 {n} 分钟',
    hourlyOnHour: '每小时整点',
    hourlyAtMinute: '每小时第 {minute} 分钟',
    hourlyAtMinutes: '每小时第 {minutes} 分钟',
    everyNHoursFrom: '从 {time} 起每 {n} 小时',
    everyNHoursAtMinute: '每 {n} 小时的第 {minute} 分钟',
    everyNMinutesFrom: '每小时从第 {minute} 分钟起每 {n} 分钟',
    atPoints: '{points}',
    compactPoints: '{hours} 点的第 {minutes} 分钟',
    rangeMinutes: '{scope}{start} 点至{shift}{end} 点，每 {n} 分钟',
    rangeHourly: '{scope}{start} 至{shift}{end} 之间每小时',
    rangeMinutesPlain: '{start} 点至 {end} 点，每 {n} 分钟',
    rangeHourlyPlain: '{start} 点至 {end} 点每小时{clock}',
    clockOnHour: '整点',
    clockAtMinute: '的第 {minute} 分钟',
    serverTimeCycle: '按服务器时间 {hour} 时 {minute} 分的周期'
  },

  /** 自然语言描述器：日期部分与句法拼接。 */
  date: {
    everyDay: '每天',
    everyNMonths: '每隔 {n} 个月',
    everyNMonthsFrom: '从 {month} 月起每隔 {n} 个月',
    inMonths: '每年 {months} 月',
    onDaysOfYearMonths: '每年 {months} 月的 {days} 日',
    everyNDaysInMonths: '每年 {months} 月每隔 {n} 天',
    everyNDays: '每隔 {n} 天',
    everyNDaysFrom: '从 {day} 号起每隔 {n} 天',
    everyNDaysBetween: '{from} 至 {to} 日之间每隔 {n} 天',
    onDays: '{days} 日',
    dayOfMonth: '每月 {day}',
    dayUnderMonth: '{month}的{day}',
    onDaysUnderMonth: '{month}的第 {days} 日',
    weekdaysUnderMonth: '{month}的{weekdays}',
    onWeekdaysInMonths: '每年 {months} 月的{weekdays}',
    everyWeekdays: '每{weekdays}',
    weekdayRange: '{from}至{to}',
    inMonthsSuffix: '（每年 {months} 月）',
    either: '{date}或{weekdays}',
    frequencySentence: '{date}{time}执行',
    clockSentence: '{date} {time}执行',
    phraseSentence: '{date} {time}执行',
    /** 时区落款；括号内叠加跨日说明。 */
    timezoneNote: '（{zone}{shift}）',
    zoneBeijing: '北京时间',
    zoneServer: '服务器本地时间',
    shiftNext: '次日',
    shiftPrev: '前一日',
    shiftPartial: '部分跨日'
  },

  listSeparator: '、',
  nextDayInline: '次日 ',
  noShiftInline: ' '
} as const
