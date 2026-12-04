import { app } from './zh/app'
import { common } from './zh/common'
import { nav } from './zh/nav'
import { topbar } from './zh/topbar'
import { hosts } from './zh/hosts'
import { files } from './zh/files'
import { editor } from './zh/editor'
import { permission } from './zh/permission'
import { bookmarks } from './zh/bookmarks'
import { diskUsage } from './zh/diskUsage'
import { git } from './zh/git'
import { hud } from './zh/hud'
import { toast } from './zh/toast'
import { docker } from './zh/docker'
import { metrics } from './zh/metrics'
import { firewall } from './zh/firewall'
import { systemd } from './zh/systemd'
import { cron } from './zh/cron'
import { commands } from './zh/commands'
import { terminal } from './zh/terminal'

/**
 * 中文文案主字典 —— 全站唯一的 key 类型来源。
 *
 * 约定：
 * 1. 本文件只是汇总入口，具体文案在 `messages/zh/<域>.ts`；新增 key 先加域文件，再补 en 侧同名文件。
 * 2. 不要把远端数据（命令输出、文件路径、容器名、服务名、日志正文）写进字典，
 *    这些属于数据不属于 UI，翻译它们会破坏可复制的原始值。
 * 3. 计数类文案在英文里用 `{n} 单数|复数` 书写，中文忽略竖线部分即可（见 en.ts）。
 */
export const zh = {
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
} as const
