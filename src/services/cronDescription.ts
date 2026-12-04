import { locale, localeTag, t } from '@/i18n'
import type { MessageKey } from '@/i18n/types'

/**
 * Cron 表达式解析与自然语言描述。
 *
 * 从 `CronManagerView` 抽出来的原因有两条：
 * 1. 描述器要同时产出中英两种句法，混在 .vue 里会把模板挤到看不见；
 * 2. 纯函数便于用 node 直接跑一批表达式核对输出，不需要启动浏览器。
 *
 * 所有文案走 `t()`，因此任何读本模块的 `computed` 都会在切换语言时重算。
 */

export const BEIJING_UTC_OFFSET = 480

const pad2 = (value: number) => String(value).padStart(2, '0')

/** 解析 `+0800` / `+08:00` 形式的偏移，返回分钟数；无法解析时返回 null。 */
export function parseUtcOffset(text?: string | null): number | null {
  if (!text) return null
  const match = /^([+-])(\d{2}):?(\d{2})$/.exec(text.trim())
  if (!match) return null
  const minutes = Number(match[2]) * 60 + Number(match[3])
  return match[1] === '-' ? -minutes : minutes
}

export function formatUtcOffset(minutes: number): string {
  const sign = minutes < 0 ? '-' : '+'
  const abs = Math.abs(minutes)
  return `UTC${sign}${pad2(Math.floor(abs / 60))}:${pad2(abs % 60)}`
}

/** 月份与星期的字母别名：crontab 允许 `JAN`、`MON-FRI` 这类写法，解析前先归一化成数字。 */
const MONTH_NAMES: Record<string, number> = {
  jan: 1,
  feb: 2,
  mar: 3,
  apr: 4,
  may: 5,
  jun: 6,
  jul: 7,
  aug: 8,
  sep: 9,
  oct: 10,
  nov: 11,
  dec: 12
}
const WEEKDAY_NAMES: Record<string, number> = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 }

const CRON_ALIASES: Record<string, string> = {
  '@hourly': '0 * * * *',
  '@daily': '0 0 * * *',
  '@midnight': '0 0 * * *',
  '@weekly': '0 0 * * 0',
  '@monthly': '0 0 1 * *',
  '@yearly': '0 0 1 1 *',
  '@annually': '0 0 1 1 *'
}

interface CronFieldSpec {
  labelKey: MessageKey
  min: number
  max: number
  names?: Record<string, number>
}

interface CronFieldResult {
  values: number[]
  normalized: string
}

type CronParseResult =
  | { kind: 'reboot' }
  | {
      kind: 'fields'
      minute: CronFieldResult
      hour: CronFieldResult
      day: CronFieldResult
      month: CronFieldResult
      weekday: CronFieldResult
    }
  | { kind: 'error'; error: string }

/**
 * 校验并展开单个 cron 字段。
 *
 * 支持 `*`、单值、`a-b` 区间、`* /n` 步长、`a/n`（从 a 到字段上界）、`a-b/n` 和逗号列表；
 * 字母别名（`mon`、`jan` 等）先换成数字。任何越界、空项、非法步长都返回错误，
 * 避免把 `99` 这类非法值悄悄取模成一个看起来合法的时间。
 */
function parseCronField(raw: string, spec: CronFieldSpec): CronFieldResult | { error: string } {
  const { labelKey, min, max, names } = spec
  const label = t(labelKey)
  // 只替换真正能识别的别名，其余字母原样保留，交给后续语法校验拒绝。
  const normalized = names
    ? raw.replace(/[a-z]+/g, (token) => (names[token] === undefined ? token : String(names[token])))
    : raw
  const values = new Set<number>()
  for (const piece of normalized.split(',')) {
    if (!piece) return { error: t('cron.error.emptyItem', { field: label }) }
    const [base, stepText, ...extra] = piece.split('/')
    if (extra.length) return { error: t('cron.error.unsupportedPiece', { field: label, value: piece }) }
    let step = 1
    if (stepText !== undefined) {
      if (!/^\d+$/.test(stepText) || Number(stepText) < 1) {
        return { error: t('cron.error.stepPositive', { field: label }) }
      }
      step = Number(stepText)
      if (step > max) return { error: t('cron.error.stepRange', { field: label, step, min, max }) }
    }
    let start: number
    let end: number
    if (base === '*') {
      start = min
      end = max
    } else if (base.includes('-')) {
      const [from, to, ...rest] = base.split('-')
      if (rest.length || !/^\d+$/.test(from) || !/^\d+$/.test(to)) {
        return { error: t('cron.error.badRange', { field: label, value: base }) }
      }
      start = Number(from)
      end = Number(to)
    } else if (/^\d+$/.test(base)) {
      start = Number(base)
      // crontab 里 `a/n` 表示「从 a 开始到字段上界，步长 n」。
      end = stepText === undefined ? start : max
    } else {
      return { error: t('cron.error.unrecognized', { field: label, value: base }) }
    }
    if (start < min || start > max || end < min || end > max) {
      return { error: t('cron.error.outOfRange', { field: label, value: base, min, max }) }
    }
    if (end < start) return { error: t('cron.error.reversed', { field: label, value: base }) }
    for (let value = start; value <= end; value += step) values.add(value)
  }
  return { values: Array.from(values).sort((a, b) => a - b), normalized }
}

/** 解析整条表达式：特殊别名单独处理，5 段字段逐一校验。 */
function parseCronExpression(expression: string): CronParseResult {
  const expr = expression.trim().toLowerCase()
  if (!expr) return { kind: 'error', error: t('cron.error.empty') }
  if (expr === '@reboot') return { kind: 'reboot' }
  const fields = (CRON_ALIASES[expr] || expr).split(/\s+/)
  if (fields.length !== 5) return { kind: 'error', error: t('cron.error.fieldCount') }
  const [minute, hour, day, month, weekday] = fields
  const results = [
    parseCronField(minute, { labelKey: 'cron.field.minute', min: 0, max: 59 }),
    parseCronField(hour, { labelKey: 'cron.field.hour', min: 0, max: 23 }),
    parseCronField(day, { labelKey: 'cron.field.day', min: 1, max: 31 }),
    parseCronField(month, { labelKey: 'cron.field.month', min: 1, max: 12, names: MONTH_NAMES }),
    parseCronField(weekday, { labelKey: 'cron.field.weekday', min: 0, max: 7, names: WEEKDAY_NAMES })
  ]
  const failed = results.find((item) => 'error' in item)
  if (failed && 'error' in failed) return { kind: 'error', error: failed.error }
  const [minuteResult, hourResult, dayResult, monthResult, weekdayResult] = results as CronFieldResult[]
  return {
    kind: 'fields',
    minute: minuteResult,
    hour: hourResult,
    day: dayResult,
    month: monthResult,
    weekday: weekdayResult
  }
}

export function isInvalidExpression(expression: string): boolean {
  return parseCronExpression(expression).kind === 'error'
}

/** 返回本地化后的错误说明；表达式合法时返回 null。用于提交前的本地拦截。 */
export function cronErrorMessage(expression: string): string | null {
  const parsed = parseCronExpression(expression)
  return parsed.kind === 'error' ? parsed.error : null
}

/**
 * 月份名用 Intl 取英文缩写（`Mar`）；中文直接用数字，`月` 字由模板句子补，
 * 否则 `Intl` 的 `3月` 会和句子里的 ` 月` 叠成「3月 月」。
 */
function monthLabel(month: number): string {
  if (locale.value === 'zh') return String(month)
  return new Intl.DateTimeFormat(localeTag.value, { month: 'short' }).format(new Date(2024, month - 1, 1))
}

function weekdayLabel(weekday: number): string {
  // 2024-01-07 是周日，用它做锚点，weekday 0…6 依次向后偏移。
  // 中文用缩写（周一），英文用全称（Monday）：`Every Monday` 比 `Every Mon` 更像人话。
  const style = locale.value === 'zh' ? 'short' : 'long'
  return new Intl.DateTimeFormat(localeTag.value, { weekday: style }).format(new Date(2024, 0, 7 + weekday))
}

/** 星期按「周一…周日」排序，连续段合并成「周一至周五」 / `Mon–Fri`。 */
function describeWeekdays(values: number[]): string {
  // 0 和 7 都表示周日，统一换算成 7 排到一周末尾。
  const keys = Array.from(new Set(values.map((value) => (value % 7 === 0 ? 7 : value % 7)))).sort((a, b) => a - b)
  const parts: string[] = []
  let index = 0
  while (index < keys.length) {
    let end = index
    while (end + 1 < keys.length && keys[end + 1] === keys[end] + 1) end += 1
    parts.push(
      end > index
        ? t('cron.date.weekdayRange', {
            from: weekdayLabel(keys[index] % 7),
            to: weekdayLabel(keys[end] % 7)
          })
        : weekdayLabel(keys[index] % 7)
    )
    index = end + 1
  }
  return parts.join(t('cron.listSeparator'))
}

/** 多个时间点跨日情况不一致时给出「部分跨日」，避免只标注其中一种。 */
function describeDayShift(shifts: number[]): string {
  const unique = Array.from(new Set(shifts))
  if (unique.length === 1) {
    if (unique[0] === 0) return ''
    return unique[0] > 0 ? t('cron.date.shiftNext') : t('cron.date.shiftPrev')
  }
  return t('cron.date.shiftPartial')
}

export function describeCron(expression: string, offsetMinutes: number | null): string {
  const parsed = parseCronExpression(expression)
  if (parsed.kind === 'reboot') return capitalize(t('cron.desc.reboot'))
  if (parsed.kind === 'error') return t('cron.error.prefix', { error: parsed.error })

  const minute = parsed.minute.normalized
  const hour = parsed.hour.normalized
  const month = parsed.month.normalized
  const day = parsed.day.normalized
  const monthValues = parsed.month.values
  const dayValues = parsed.day.values
  const weekdayValues = parsed.weekday.values

  // 时区未知时不做换算，文案明确标注为服务器本地时间，避免假装是北京时间。
  const convertible = offsetMinutes !== null
  const shiftDelta = convertible ? BEIJING_UTC_OFFSET - (offsetMinutes as number) : 0
  /** 服务器本地时刻 → 北京时间；dayShift 表示换算后落在次日（1）或前一日（-1）。 */
  const shiftClock = (hourValue: number, minuteValue: number) => {
    const total = hourValue * 60 + minuteValue + shiftDelta
    const normalized = ((total % 1440) + 1440) % 1440
    return {
      text: `${pad2(Math.floor(normalized / 60))}:${pad2(normalized % 60)}`,
      dayShift: Math.floor(total / 1440)
    }
  }
  const shiftMinute = (minuteValue: number) => (((minuteValue + shiftDelta) % 60) + 60) % 60
  const listSep = t('cron.listSeparator')
  let dayNote = ''
  let fixedClock = false
  let frequencyTime = false

  let time = ''
  if (minute === '*' && hour === '*') {
    time = t('cron.desc.everyMinute')
    frequencyTime = true
  } else if (hour === '*' && /^\*\/\d+$/.test(minute)) {
    time = t('cron.desc.everyNMinutes', { n: minute.slice(2) })
    frequencyTime = true
  } else if (hour === '*' && minute === '0') {
    // 整点按小时循环，整小时偏移下与北京时间的整点一致；半小时时区（如 +05:30）才需要换算分钟。
    const shifted = shiftMinute(0)
    time =
      shifted === 0 ? t('cron.desc.hourlyOnHour') : t('cron.desc.hourlyAtMinute', { minute: pad2(shifted) })
    frequencyTime = true
  } else if (hour === '*' && /^\d+(,\d+)*$/.test(minute)) {
    const minutes = minute
      .split(',')
      .map((value) => shiftMinute(Number(value)))
      .sort((a, b) => a - b)
      .map(pad2)
    time = t('cron.desc.hourlyAtMinutes', { minutes: minutes.join(listSep) })
    frequencyTime = true
  } else if (/^(\d+)\/(\d+)$/.test(hour) && /^\d+$/.test(minute)) {
    const [, start, step] = /^(\d+)\/(\d+)$/.exec(hour) ?? []
    const shifted = shiftClock(Number(start), Number(minute))
    fixedClock = true
    time = t('cron.desc.everyNHoursFrom', { time: shifted.text, n: step })
  } else if (/^\*\/\d+$/.test(hour) && /^\d+$/.test(minute)) {
    time = t('cron.desc.everyNHoursAtMinute', {
      n: hour.slice(2),
      minute: pad2(shiftMinute(Number(minute)))
    })
    frequencyTime = true
  } else if (/^(\d+)\/(\d+)$/.test(minute) && hour === '*') {
    const [, start, step] = /^(\d+)\/(\d+)$/.exec(minute) ?? []
    time = t('cron.desc.everyNMinutesFrom', { minute: pad2(shiftMinute(Number(start))), n: step })
    frequencyTime = true
  } else if (/^\d+(,\d+)*$/.test(hour) && /^\d+(,\d+)*$/.test(minute)) {
    const hours = hour.split(',').map(Number)
    const minutes = minute.split(',').map(Number)
    // 逐个组合成完整时间点，避免拼出「09:00、30」这类歧义串；同时换算为北京时间。
    const points = hours.flatMap((h) => minutes.map((m) => shiftClock(h, m)))
    fixedClock = true
    dayNote = describeDayShift(points.map((point) => point.dayShift))
    // 只有整小时偏移才能把小时、分钟拆开紧凑展示；半小时时区会丢掉分钟相位，必须逐点列出。
    if (hours.length * minutes.length > 6 && shiftDelta % 60 === 0) {
      const hourText = Array.from(new Set(points.map((point) => point.text.slice(0, 2)))).join(listSep)
      const minuteText = Array.from(new Set(points.map((point) => point.text.slice(3))))
        .sort((a, b) => Number(a) - Number(b))
        .join(listSep)
      time = t('cron.desc.compactPoints', { hours: hourText, minutes: minuteText })
    } else {
      time = t('cron.desc.atPoints', { points: points.map((point) => point.text).join(listSep) })
    }
  } else if (/^(\d+)-(\d+)$/.test(hour) && /^\*\/\d+$/.test(minute)) {
    // 小时区间 + 分钟步长：换算区间两端，跨零点时明确标注「次日」。
    const [, startHour, endHour] = /^(\d+)-(\d+)$/.exec(hour) ?? []
    const step = minute.slice(2)
    if (convertible) {
      const start = shiftClock(Number(startHour), 0)
      const end = shiftClock(Number(endHour), 0)
      // 服务器与北京时间一致时不再重复标注口径，时区栏已说明。
      const scope = shiftDelta === 0 ? '' : `${t('cron.date.zoneBeijing')} `
      const shift = end.dayShift > start.dayShift ? t('cron.nextDayInline') : t('cron.noShiftInline')
      time = t('cron.desc.rangeMinutes', {
        scope,
        start: start.text.slice(0, 2),
        end: end.text.slice(0, 2),
        shift,
        n: step
      })
    } else {
      time = t('cron.desc.rangeMinutesPlain', { start: startHour, end: endHour, n: step })
      fixedClock = true
    }
  } else if (/^(\d+)-(\d+)$/.test(hour) && /^\d+$/.test(minute)) {
    // 小时区间 + 固定分钟：区间内每小时执行一次。
    const [, startHour, endHour] = /^(\d+)-(\d+)$/.exec(hour) ?? []
    if (convertible) {
      const start = shiftClock(Number(startHour), Number(minute))
      const end = shiftClock(Number(endHour), Number(minute))
      const scope = shiftDelta === 0 ? '' : `${t('cron.date.zoneBeijing')} `
      const shift = end.dayShift > start.dayShift ? t('cron.nextDayInline') : t('cron.noShiftInline')
      time = t('cron.desc.rangeHourly', { scope, start: start.text, end: end.text, shift })
    } else {
      const clock =
        Number(minute) === 0
          ? t('cron.desc.clockOnHour')
          : t('cron.desc.clockAtMinute', { minute: pad2(Number(minute)) })
      time = t('cron.desc.rangeHourlyPlain', { start: startHour, end: endHour, clock })
      fixedClock = true
    }
  } else {
    time = t('cron.desc.serverTimeCycle', { hour, minute })
  }

  // 日期部分：用展开后的取值判断是否构成限定，`1-31`、`0-7` 这类全量写法不该被当成限定。
  const monthLimited = monthValues.length < 12
  const dayLimited = dayValues.length < 31
  const weekdayLimited = new Set(weekdayValues.map((value) => value % 7)).size < 7

  const monthStep = /^\*\/(\d+)$/.exec(month)
  const monthOffsetStep = /^(\d+)\/(\d+)$/.exec(month)
  const dayStep = /^\*\/(\d+)$/.exec(day)
  const dayOffsetStep = /^(\d+)\/(\d+)$/.exec(day)
  const dayRangeStep = /^(\d+)-(\d+)\/(\d+)$/.exec(day)

  const monthList = monthLimited && !monthStep && !monthOffsetStep
  const monthsText = monthValues.map(monthLabel).join(listSep)
  const daysText = dayValues.join(listSep)

  let schedule = t('cron.date.everyDay')
  if (monthStep) {
    schedule = t('cron.date.everyNMonths', { n: monthStep[1] })
  } else if (monthOffsetStep) {
    schedule = t('cron.date.everyNMonthsFrom', { month: monthLabel(Number(monthOffsetStep[1])), n: monthOffsetStep[2] })
  }
  // 月份是「步长/起点」形态时，日期部分要挂在它后面，不能直接覆盖掉。
  const monthPrefix = monthLimited && !monthList ? schedule : ''
  if (dayLimited) {
    const stepLike = Boolean(dayStep || dayOffsetStep || dayRangeStep)
    if (stepLike) {
      const dayPhrase = dayStep
        ? t('cron.date.everyNDays', { n: dayStep[1] })
        : dayOffsetStep
          ? t('cron.date.everyNDaysFrom', { day: dayOffsetStep[1], n: dayOffsetStep[2] })
          : t('cron.date.everyNDaysBetween', {
              from: dayRangeStep![1],
              to: dayRangeStep![2],
              n: dayRangeStep![3]
            })
      if (monthPrefix) schedule = t('cron.date.dayUnderMonth', { month: monthPrefix, day: dayPhrase })
      else if (monthList) schedule = dayPhrase + t('cron.date.inMonthsSuffix', { months: monthsText })
      else schedule = t('cron.date.dayOfMonth', { day: dayPhrase })
    } else if (monthPrefix) {
      schedule = t('cron.date.onDaysUnderMonth', { month: monthPrefix, days: daysText })
    } else if (monthList) {
      // 直接罗列展开后的月份，`1-6/2` 才不会退化成 1 到 6 月。
      schedule = t('cron.date.onDaysOfYearMonths', { months: monthsText, days: daysText })
    } else {
      schedule = t('cron.date.dayOfMonth', { day: t('cron.date.onDays', { days: daysText }) })
    }
  } else if (monthList) {
    schedule = t('cron.date.inMonths', { months: monthsText })
  }
  if (weekdayLimited) {
    const weekdays = describeWeekdays(weekdayValues)
    // crontab 里月份与星期是「与」，日与星期同时限定时才是「或」。
    if (!monthLimited && !dayLimited) {
      schedule = t('cron.date.everyWeekdays', { weekdays })
    } else if (dayLimited) {
      schedule = t('cron.date.either', { date: schedule, weekdays: t('cron.date.everyWeekdays', { weekdays }) })
    } else if (monthPrefix) {
      schedule = t('cron.date.weekdaysUnderMonth', { month: monthPrefix, weekdays })
    } else {
      schedule = t('cron.date.onWeekdaysInMonths', { months: monthsText, weekdays })
    }
  }
  const hasDateRestriction = monthLimited || dayLimited || weekdayLimited
  // 只有落款了绝对时刻才需要注明时区口径；跨日说明只在存在日期限定时有意义（「每天」本身不受影响）。
  let timezoneNote = ''
  if (fixedClock) {
    if (!convertible) {
      timezoneNote = t('cron.date.timezoneNote', { zone: t('cron.date.zoneServer'), shift: '' })
    } else if (shiftDelta !== 0) {
      timezoneNote = t('cron.date.timezoneNote', {
        zone: t('cron.date.zoneBeijing'),
        shift: hasDateRestriction ? dayNote : ''
      })
    }
  }
  if (!hasDateRestriction && frequencyTime) return capitalize(`${time}${timezoneNote}`)
  // 「at 09:00」用 clock 句式；「hourly from 22:00 to 23:00」这类短语用逗号句式，避免拼出 at hourly。
  const isClock = /^\d{1,2}:\d{2}$/.test(time)
  const sentenceKey: MessageKey = isClock
    ? 'cron.date.clockSentence'
    : frequencyTime
      ? 'cron.date.frequencySentence'
      : 'cron.date.phraseSentence'
  const sentence = t(sentenceKey, { date: schedule, time })
  return capitalize(`${sentence}${timezoneNote}`)
}

/** 英文句子首字母大写；中文无副作用。 */
function capitalize(text: string): string {
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : text
}
