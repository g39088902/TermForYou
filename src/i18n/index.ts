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

function lookup(dict: Messages, key: string): string {
  const value = key
    .split('.')
    .reduce<unknown>((node, part) => (node as Record<string, unknown> | undefined)?.[part], dict)
  return typeof value === 'string' ? value : ''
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
  const template = active || lookup(zh, key)

  if (!template) {
    warnOnce(`missing:${key}`, `[i18n] 字典中不存在该 key：${key}`)
    return key
  }
  if (!active && localeRef.value !== 'zh') {
    warnOnce(`fallback:${key}`, `[i18n] 缺少 ${localeRef.value} 文案：${key}，已回退中文`)
  }

  return interpolate(selectPlural(template, params), params)
}

/** 首次启动：已存偏好 > 浏览器语言 > 中文。 */
export function detectLocale(): Locale {
  if (typeof window === 'undefined') return 'zh'
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored === 'zh' || stored === 'en') return stored
  } catch {
    /* 隐私模式下读取失败，回落到浏览器语言 */
  }
  return (navigator.language || '').toLowerCase().startsWith('zh') ? 'zh' : 'en'
}

function applyLocale(): void {
  if (typeof document === 'undefined') return
  document.documentElement.lang = localeTag.value
  document.title = t('app.title')
}

export function setLocale(next: Locale): void {
  if (next === localeRef.value) return
  localeRef.value = next
  applyLocale()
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
