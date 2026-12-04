import { computed, readonly, ref } from 'vue'
import { zh } from './messages/zh'
import { en } from './messages/en'
import type { Locale, MessageKey, Messages } from './types'

export type { Locale, MessageKey } from './types'

/**
 * 轻量 i18n 核心。
 *
 * 为什么不用 vue-i18n：
 * - t() 必须是普通函数，才能在 workbenchStore.ts 的 showToast 等非 setup 上下文中直接调用；
 * - 字典 key 由 TS 推导成点路径联合类型，缺翻译会卡在 `pnpm run build`，不需要额外校验脚本；
 * - 整个应用只有中/英两种语言，不需要消息编译器、懒加载分包与复数规则引擎。
 *
 * 新增文案的正确姿势：先在 zh.ts 加 key，再补 en.ts（缺 key 编译期即报错）。
 */

export type MessageParams = Record<string, string | number>

const DICTS: Record<Locale, Messages> = { zh, en }
const LOCALE_TAG: Record<Locale, string> = { zh: 'zh-CN', en: 'en-US' }

/** 仅存的非敏感偏好之一，AGENTS.md 白名单已登记。 */
const STORAGE_KEY = 'termforyou_locale'

const localeRef = ref<Locale>('zh')

/** 对外只读，切换语言必须走 setLocale()，否则 <html lang> 与标题会失同步。 */
export const locale = readonly(localeRef)

export const localeTag = computed(() => LOCALE_TAG[localeRef.value])

const warned = new Set<string>()

function warnOnce(id: string, message: string): void {
  if (warned.has(id)) return
  warned.add(id)
  console.warn(message)
}

function lookup(dict: Messages, key: string): string | undefined {
  const value = key
    .split('.')
    .reduce<unknown>((node, part) => (node as Record<string, unknown> | undefined)?.[part], dict)
  return typeof value === 'string' ? value : undefined
}

/**
 * 计数文案：英文写成 `{n} host|{n} hosts`，按 n 选分支；中文不写竖线，原样返回。
 * 这样中文文案里不用凭空多出一份重复内容。
 */
function selectPlural(template: string, params?: MessageParams): string {
  if (!template.includes('|') || typeof params?.n !== 'number') return template
  const [one, other] = template.split('|')
  return params.n === 1 ? one : other
}

function interpolate(template: string, params?: MessageParams): string {
  if (!params) return template
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match
  )
}

/** 取当前语言文案。组件模板里直接调用即可获得响应式更新。 */
export function t(key: MessageKey, params?: MessageParams): string {
  const active = lookup(DICTS[localeRef.value], key)
  // 空字符串是合法译文（表示「这里不该有字」），只有 undefined 才算缺失。
  const template = active !== undefined ? active : lookup(zh, key)

  if (template === undefined) {
    warnOnce(`missing:${key}`, `[i18n] 字典中不存在该 key：${key}`)
    return key
  }
  if (active === undefined && localeRef.value !== 'zh') {
    warnOnce(`fallback:${key}`, `[i18n] 缺少 ${localeRef.value} 文案：${key}，已回退中文`)
  }

  return interpolate(selectPlural(template, params), params)
}

/**
 * 浏览器首选语言 → 本项目语言。
 * 主语言偏好优先（navigator.languages[0] 与 navigator.language 等价），
 * 只区分中文圈与其它：zh / zh-CN / zh-TW / zh-HK 一律归到 zh，其余归到 en。
 * index.html 里的预置脚本用同一套判定，改这里必须同步改那边。
 */
function browserLocale(): Locale {
  if (typeof navigator === 'undefined') return 'zh'
  const preferred = navigator.languages?.[0] || navigator.language || ''
  return preferred.toLowerCase().startsWith('zh') ? 'zh' : 'en'
}

/** 读取用户显式选择并持久化的语言；从未手动选过返回 null。 */
function storedLocale(): Locale | null {
  if (typeof window === 'undefined') return null
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return stored === 'zh' || stored === 'en' ? stored : null
  } catch {
    /* 隐私模式下读取失败，视为未选择 */
    return null
  }
}

/**
 * 首次启动：用户显式选择 > 浏览器语言。
 * 自动探测的结果**不写回** localStorage，这样用户没手动选过时会继续跟随浏览器语言；
 * 一旦手动选过，storedLocale() 命中，浏览器语言再怎么变都不会覆盖。
 */
export function detectLocale(): Locale {
  return storedLocale() ?? browserLocale()
}

function applyLocale(): void {
  if (typeof document === 'undefined') return
  document.documentElement.lang = localeTag.value
  document.title = t('app.title')
}

/**
 * 手动切语言。
 *
 * 注意：即使目标语言与当前一致也**必须**落盘 —— 用户点自己正在用的那个语言，
 * 就是一次显式选择，意味着「以后别跟着浏览器语言变了」。早期版本在这里
 * `if (next === localeRef.value) return` 直接返回，导致这种点击不留痕，下次启动又被浏览器语言覆盖。
 */
export function setLocale(next: Locale): void {
  const changed = next !== localeRef.value
  localeRef.value = next
  if (changed) applyLocale()
  try {
    localStorage.setItem(STORAGE_KEY, next)
  } catch {
    /* 隐私模式下不持久化，本次会话内仍然生效 */
  }
}

export function toggleLocale(): void {
  setLocale(localeRef.value === 'zh' ? 'en' : 'zh')
}

/** 在挂载应用之前调用，避免 <html lang> 与标题出现中文闪烁。 */
export function initLocale(): Locale {
  localeRef.value = detectLocale()
  applyLocale()
  return localeRef.value
}
