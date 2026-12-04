import type { Messages } from '../types'
import { app } from './en/app'
import { common } from './en/common'
import { nav } from './en/nav'
import { topbar } from './en/topbar'
import { hosts } from './en/hosts'
import { files } from './en/files'
import { editor } from './en/editor'
import { permission } from './en/permission'
import { bookmarks } from './en/bookmarks'
import { diskUsage } from './en/diskUsage'
import { git } from './en/git'
import { hud } from './en/hud'
import { toast } from './en/toast'
import { docker } from './en/docker'
import { metrics } from './en/metrics'
import { firewall } from './en/firewall'
import { systemd } from './en/systemd'
import { cron } from './en/cron'
import { commands } from './en/commands'
import { terminal } from './en/terminal'

/**
 * 英文对照字典。类型为 `Messages`（由 zh.ts 结构推导），
 * 因此缺 key 或多 key 会在 `pnpm run build` 的 vue-tsc 阶段直接报错。
 *
 * 具体文案在 `messages/en/<域>.ts`，本文件只做汇总。
 * 计数文案用 `{n} singular|plural` 表达，t() 会按 params.n 选择；
 * 中文没有复数变化，所以 zh 侧不写竖线。
 */
export const en: Messages = {
  app,
  common,
  nav,
  topbar,
  hosts,
  files,
  editor,
  permission,
  bookmarks,
  diskUsage,
  git,
  hud,
  toast,
  docker,
  metrics,
  firewall,
  systemd,
  cron,
  commands,
  terminal
}
