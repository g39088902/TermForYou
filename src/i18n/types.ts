import { zh } from './messages/zh'

export type Locale = 'zh' | 'en'

/** 把 `as const` 得到的字面量类型放宽为 string，供英文字典做结构约束。 */
type DeepString<T> = {
  [K in keyof T]: T[K] extends string ? string : DeepString<T[K]>
}

/** 字典结构（叶子一律为 string）。en.ts 必须完全匹配该结构。 */
export type Messages = DeepString<typeof zh>

/** 把嵌套字典展开成 `group.key` 点路径联合类型，t() 只接受这些合法 key。 */
type Leaves<T, Prefix extends string = ''> = {
  [K in keyof T & string]: T[K] extends string
    ? `${Prefix}${K}`
    : Leaves<T[K], `${Prefix}${K}.`>
}[keyof T & string]

export type MessageKey = Leaves<Messages>
