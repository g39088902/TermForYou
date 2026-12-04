/** cron 域英文对照。结构由 en.ts 的 Messages 约束，缺 key 构建即失败。 */
export const cron = {
  title: 'Scheduled tasks',
  defaultTitle: 'Nightly database backup',

  preset: {
    every5min: 'Every 5 min',
    hourly: 'Hourly on the hour',
    daily2: 'Daily at 02:00',
    weeklySun: 'Sundays at 03:30'
  },

  timezone: 'Server timezone',
  timezoneReading: 'reading…',
  timezoneUnknown: 'unknown',
  timezoneShifted: '{delta} — times converted',
  timezoneNoConvert: 'No conversion',
  deltaSlower: '{span} behind Beijing time',
  deltaFaster: '{span} ahead of Beijing time',
  spanHours: '{n}h',
  spanMinutes: '{n}m',
  serverLocalTime: 'server local time',

  nameLabel: 'Task name',
  exprLabel: 'Cron expression (min hour day month weekday)',
  commandLabel: 'Command',
  appendLogBefore: 'Append output to ',
  writing: 'Writing…',
  write: 'Write to crontab',

  tasksLoading: 'Reading scheduled tasks…',
  retry: 'Retry',
  tasksEmpty: 'This server has no scheduled tasks.',
  editScript: 'Edit script',
  lastRun: 'Last dry run {time}',
  exitCode: 'Exit code {code}',
  dryRun: 'Dry run',
  dryRunTitle: 'Run this command once now',
  enabled: 'Enabled',
  disabled: 'Disabled',
  enableTitle: 'Click to enable',
  disableTitle: 'Click to disable',

  field: {
    minute: 'minute',
    hour: 'hour',
    day: 'day',
    month: 'month',
    weekday: 'weekday'
  },

  error: {
    emptyItem: 'The {field} field has an empty item',
    unsupportedPiece: 'The {field} field does not support "{value}"',
    stepPositive: 'The {field} field step must be a positive integer',
    stepRange: 'The {field} field step {step} is outside {min}–{max}',
    badRange: 'The {field} field value "{value}" is not a valid range',
    unrecognized: 'The {field} field value "{value}" cannot be parsed',
    outOfRange: 'The {field} field value "{value}" is outside {min}–{max}',
    reversed: 'The {field} field value "{value}" starts after it ends',
    empty: 'The expression is empty',
    fieldCount: 'Needs 5 fields (min hour day month weekday)',
    prefix: 'Invalid expression: {error}'
  },

  toast: {
    required: 'Task name, cron expression and command are all required',
    invalid: 'Invalid cron expression: {error}'
  },

  /** Natural-language describer: time part. */
  desc: {
    reboot: 'runs at system boot',
    everyMinute: 'every minute',
    everyNMinutes: 'every {n} minutes',
    hourlyOnHour: 'every hour on the hour',
    hourlyAtMinute: 'every hour at minute {minute}',
    hourlyAtMinutes: 'every hour at minutes {minutes}',
    everyNHoursFrom: 'every {n} hours starting at {time}',
    everyNHoursAtMinute: 'every {n} hours at minute {minute}',
    everyNMinutesFrom: 'every {n} minutes from minute {minute} of each hour',
    atPoints: '{points}',
    compactPoints: 'minute {minutes} of hours {hours}',
    rangeMinutes: '{scope}every {n} minutes from {start}:00 to {end}:00{shift}',
    rangeHourly: '{scope}hourly from {start} to {end}{shift}',
    rangeMinutesPlain: 'every {n} minutes from {start}:00 to {end}:00',
    rangeHourlyPlain: 'hourly from {start} to {end}{clock}',
    clockOnHour: '',
    clockAtMinute: ' at minute {minute}',
    serverTimeCycle: 'a server-time cycle at {hour}:{minute}'
  },

  /** Natural-language describer: date part and sentence assembly. */
  date: {
    everyDay: 'every day',
    everyNMonths: 'every {n} months',
    everyNMonthsFrom: 'every {n} months from {month}',
    inMonths: 'every day in {months}',
    onDaysOfYearMonths: 'on day {days} of {months}',
    everyNDaysInMonths: 'every {n} days in {months}',
    everyNDays: 'every {n} days',
    everyNDaysFrom: 'every {n} days from day {day}',
    everyNDaysBetween: 'every {n} days between day {from} and day {to}',
    onDays: 'on day {days} of every month',
    dayOfMonth: '{day}',
    dayUnderMonth: '{month}, {day}',
    onDaysUnderMonth: 'on day {days} of {month}',
    weekdaysUnderMonth: '{weekdays} of {month}',
    onWeekdaysInMonths: 'every {weekdays} in {months}',
    everyWeekdays: 'every {weekdays}',
    weekdayRange: '{from}–{to}',
    inMonthsSuffix: ' in {months}',
    either: '{date} or {weekdays}',
    frequencySentence: '{date}, {time}',
    clockSentence: '{date} at {time}',
    phraseSentence: '{date}, {time}',
    timezoneNote: ' ({zone}{shift})',
    zoneBeijing: 'Beijing time',
    zoneServer: 'server local time',
    shiftNext: ', next day',
    shiftPrev: ', previous day',
    shiftPartial: ', partly across days'
  },

  listSeparator: ', ',
  nextDayInline: ' (next day)',
  noShiftInline: ''
} as const
