# TermForYou 国际化（中 / 英）实施计划与进度

> 面向接手的 AI Agent 与开发者。**规则**（怎么写文案、什么不许翻译）在 `AGENTS.md` 第 3.4 节，本文只讲**为什么这么设计、现在做到哪、下一步怎么切**。
>
> 最后更新：2026-12-04 · P3 已完成（基于 `bf31c15`）· 当前裸中文 **231 处 / 9 个 .vue 文件**（全部属于 P4）

---

## 0. 三十秒上手

```bash
pnpm run i18n:scan    # 看还有多少模板裸中文、在哪些文件
pnpm run build        # 字典结构校验：en 缺 key 或多 key 会直接失败
```

- 下一步是 **P4 业务视图**（`MetricsProcessView` 51 + `FirewallSecurityView` 45 打头）。
- 不要动 `src/i18n/index.ts` 的语言判定，除非明确要改产品行为——`index.html` 有一份同源判定，必须同步改。
- 改完必须 `pnpm run build` + 深浅主题截图，仓库无自动化测试。

---

## 1. 目标与不翻译边界

**目标**：全界面中英双语，切换即时生效（不刷新），偏好持久化，`<html lang>` 与页面标题同步。

**不翻译**（写进字典就是错）：

| 类别 | 例子 |
| :--- | :--- |
| 终端输出 | 远端 stdout / stderr、shell 回显 |
| 远端标识符 | 命令、文件路径与文件名、容器名、镜像名、systemd 单元名、cron 表达式 |
| 日志与正文 | `journalctl` 内容、Docker 日志、文件内容 |
| 原始指标值 | `en_US.UTF-8`、`nginx:1.25`、`/var/lib/docker` |

判断标准一句话：**这段文本能不能直接复制到终端或别处使用**。能，就是数据，别翻译。

---

## 2. 架构决策（含理由，别再重新论证）

| # | 决策 | 理由 |
| :--- | :--- | :--- |
| 1 | **自研 i18n 核心，不引入 vue-i18n** | `t()` 必须是普通函数，才能被 `workbenchStore.ts` 里 69 处 `showToast` 调用；vue-i18n 的 `useI18n()` 依赖 setup 上下文 |
| 2 | **key 类型由 zh 字典推导**，`en.ts` 声明为 `Messages` | 缺 key / 多 key 卡在 `vue-tsc`，不需要额外的 key 对等校验脚本 |
| 3 | **后端不存英文** | 服务端返回稳定 `code` + `params`，前端映射文案。避免「前端改了英文、后端还吐中文」的漂移，API / CLI 消费方也不受语言影响 |
| 4 | **字典按域拆分：`messages/{zh,en}/<域>.ts`，`zh.ts` / `en.ts` 只做汇总** | P0–P2 时单文件 150 条还能读；P3 结束已 392 条、521 行，再堆就找不到 key。域文件与 `zh.ts` 里的一行汇总一一对应，新增域只加一行 |
| 5 | **复数用竖线语法** `{n} host\|{n} hosts` | 中文无复数变化，写竖线是噪音；英文写两段，`t()` 按 `params.n` 选，实现 5 行 |
| 6 | **自动探测的语言不写盘** | 用户没手动选过就一直跟随浏览器；一旦手动点过（包括点自己正在用的语言）就锁定 |
| 7 | **toast 存字符串快照，不存 key+params** | 切换语言瞬间已弹出的 toast 会保持原语言（存活 2.5s）。改成 key+params 要污染 70 个调用点，收益为零 |

---

## 3. 代码地图

| 文件 | 职责 | 改动注意 |
| :--- | :--- | :--- |
| `src/i18n/types.ts` | `Messages` / `MessageKey` 类型推导 | 递归展开嵌套结构为 `group.key` 联合类型 |
| `src/i18n/messages/zh.ts` | **主字典汇总入口，类型基准** | 只有 import 与 13 行按域汇总；新增域要在这里加一行 |
| `src/i18n/messages/zh/<域>.ts` | 各域中文文案（`hosts` / `files` / `editor` / `permission` / `bookmarks` / `diskUsage` / `git` / `hud` / `toast` / `app` / `common` / `nav` / `topbar`） | 新增 key 一律先加这里 |
| `src/i18n/messages/en.ts` | 英文汇总，声明为 `Messages` | 缺 key / 多 key 构建失败 |
| `src/i18n/messages/en/<域>.ts` | 与 zh 侧同名同域的英文对照 | 文件名必须与 zh 侧一一对应 |
| `src/i18n/index.ts` | `t()` / `setLocale()` / 语言判定 | 语言判定的注释写死了「index.html 有同源副本」 |
| `src/components/layout/LanguageSwitcher.vue` | 顶栏 `中 / EN` 分段控件 | `h-6 min-w-7` 与 28px 主题按钮等高 |
| `scripts/scan-hardcoded.mjs` | 扫 `<template>` 裸中文 | 默认只报告；`--fail` 才作为 CI 门禁 |
| `index.html` | 内联脚本预置 `<html lang>` | 复制了 `detectLocale()` 的判定，改一处必须改两处 |
| `AGENTS.md` §3.4 | 规则约束 | 新增约定的唯一登记处 |

### API 速查

```ts
import { t, locale, localeTag, setLocale, toggleLocale, initLocale } from '@/i18n'

t('hud.diskTitle', { used: 12, total: 40 }) // 插值；params.n 为数字时触发复数选择
locale.value                                 // 'zh' | 'en'（只读，响应式）
localeTag.value                              // 'zh-CN' | 'en-US'
setLocale('en')                              // 唯一合法切法，同步 lang / title / 持久化
```

`t()` 在模板里直接调用即获得响应式：任何读 `locale` 的渲染函数都会在切换时重算。
`showToast(t('toast.x', {...}))` 在调用瞬间求值，符合预期。

---

## 4. 进度看板

| 阶段 | 范围 | 状态 | 裸中文 |
| :--- | :--- | :--- | :--- |
| **P0** | 骨架：i18n 核心、locale 状态、切换器、构建校验、扫描脚本、AGENTS 规则 | ✅ 已完成 `c8fb2c2` | 426 |
| **P1** | 外壳：SidebarNav、TopSessionBar、MiniHudBar、跳转 toast | ✅ 已完成 `241dbec` | 383 |
| **P2** | 主机池：`HostsHubView` 53 + store 主机域 toast（连接/探测/密码/删除/自动探测） | ✅ 已完成 `83d5e96` | 330 |
| **P3** | 文件管理：`FileBrowserPane` 24、`PermissionOwnershipPanel` 29、`GitStatusPanel` 13、`FileEditorDrawer` 13、`GitHistoryGraph` 6、`DirectoryBookmarksPanel` 6、`DirectoryDiskUsagePanel` 5、`FileManagerSidePanel` 2、`FileManagerView` 1（外加 store 内文件域 toast 与 `filesError`） | ✅ 已完成 `84cff1b` | 231 |
| **P4** | 业务视图：`MetricsProcessView` 51、`FirewallSecurityView` 45、`DockerStudioView` 31、`TerminalWorkbenchView` 30、`SystemdManagerView` 21、`CommandIntelView` 20、`CronManagerView` 20、`RealXtermTerminal` 8、`DockerContainerDetails` 5 | ⬜ 待做 | 目标 0 |
| **P5** | 后端 `code` + `params` 化；WS `auth` 首帧带 `lang` | ⬜ 待做 | — |
| **P6** | `Intl` 时间/数字/体积；英文膨胀布局审计；PRD 与本文档收尾 | ⬜ 待做 | — |

### P2 落地要点（已完成）

`HostsHubView.vue` 归零，`workbenchStore.ts` 的 20 条主机域 `showToast` 改走 `t()`。有两个结构性改动，后续阶段会反复用到：

1. **`ServerHost.tags` 拆成 `authTag` + `keyFiles`**。原先 `tags` 里混着「默认密钥」这类**已翻译的中文文案**和密钥文件名，模板还靠 `tag === '默认密钥'` 做分支——一切英文就全断。现在 `authTag` 存 `HostAuthTag` code（`custom_key` / `password` / `default_key` / `auto` / `custom`），文案在 `hosts.authTag.*` 里映射；`keyFiles` 只放文件名，属于远端数据，永不翻译。**任何「先拼好文案再塞进 state」的写法都是同一个坑**，P3/P4 遇到 `reloadServiceHint`、docker 动作标签时要按同样方式处理。
2. **`group` 存路径不存描述**。原来写死 `'~/.ssh/config 本地配置'`，现在就是 `'~/.ssh/config'`（常量 `LOCAL_SSH_CONFIG_GROUP`）。路径是数据，不需要翻译。
3. **空态对象必须用函数产出**。`emptyHost()` 里调 `t()`，不能写成模块级 `const`——那样会在 import 时求值，切语言后名字永远停在首次渲染的语言。

### P3 落地要点（已完成）

文件管理 9 个组件归零（231 处剩余全部属于 P4），`workbenchStore.ts` 的文件域 toast 与 `filesError` 一并迁移。三个容易复发的点：

1. **书签只存路径，不存 label**。`DirectoryBookmarksPanel` 原来把「用户家目录 (~)」这类中文写进 `localStorage.termforyou_file_bookmarks`，切英文永远残留中文。现在持久化结构只有 `{ path, custom }`，默认路径查 `bookmarks.defaults.*` 映射，自定义书签直接显示路径末段（数据，不翻译）。读取旧数据时 `label` 字段被直接丢弃，不需要迁移脚本。**任何「用户可收藏/可命名」的列表都要按这个模式设计**。
2. **表格窄屏列名走 `:style` 绑定**。`<table style="--label-2: '权限'">` 是给 `style.css` 的 `.table-wrapper td::before` 喂 `content`，必须带引号。改成 `:style="tableLabels"`（computed 返回 `'--label-2': "'权限'"`）才能跟随语言切换。P4 的 `MetricsProcessView` / `FirewallSecurityView` / `DockerStudioView` 有同样的内联 `--label-*`。
3. **`store.filesError` 是写时翻译的快照**。它是拼接好的字符串，切语言不会跟着变，只在下次刷新目录时重建。判断标准：**错误态是短暂且必然被刷新覆盖的，可以接受快照；像书签这种长期留存的数据不行**。

顺带修掉两个既有缺陷：`DirectoryDiskUsagePanel` 用了 `<Loader2>` 但没 import（加载中的转圈从来没渲染过）；英文搜索框占位符在 `w-44` 下被截断，改为 `w-52` + 缩短文案。

### P5 后端清单

`backend/main.py` 与 `metrics_collector.py` 共约 80 处含中文的用户可见回执（`message` / `detail` / WS 提示），典型：

- `未找到主机: {alias}` → `host.not_found`
- `已{启动|停止|重启}容器 {name}` → `docker.action_ok` + `params.action`
- `已写入 / 已启用 / 已禁用远端 Crontab` → `cron.write_ok` / `cron.toggle_ok`
- WS 终端里 6 条 ANSI 彩色提示（`正在连接…`、`认证失败…`）**只能由服务端决定语言**，所以 `auth` 帧要加可选 `lang`

约定：`message` 字段保留作降级（未迁移端点仍显示中文），新增 `code` + `params`；前端优先用 `code` 映射。

---

## 5. 已知坑（踩过的，别再踩一次）

1. **英文比中文长 30–60%**：侧边栏 `w-52`、表格 `whitespace-nowrap` 表头、徽章会挤。用 `min-w-*` + 允许增长，禁止加固定宽度硬撑。
2. **大小写敏感匹配**：文件搜索、主机过滤用的是 `includes`，英文模式下必须 `toLowerCase()`，否则输入 `docker` 搜不到 `Docker`。
3. **复数**：`{n} 个容器` / `{n} 台在线` 直译会变成 `1 containers`。一律 `t(key, { n })` + 竖线语法，不要每处自己写三元。
4. **cron 自然语言生成器**（`CronManagerView`）：`describeCron` / `describeDayShift` / 时区换算 / 星期名是**中文句法**，不是字符串替换，需要独立的英文分支。P4 里单独估时。
5. **`{{ t(...) }}` 多行插值**：Vue 的 whitespace condense 会吞掉换行，但复杂文案塞进模板会变难读。多参数时收进 `computed`（见 `MiniHudBar` 的 `firewallBadge`）。
6. **终端区域不要动**：`AGENTS.md` 3.2 强制 `LANG=en_US.UTF-8`，与界面语言无关。终端里只有服务端自己生成的提示句需要翻译，远端输出永远不翻。
7. **LocalStorage 白名单**：新增任何持久化 key 前先改 `AGENTS.md` §1.1，否则违反零凭据红线。当前 i18n 只允许 `termforyou_locale`。
8. **首帧语言**：`index.html` 内联脚本与 `detectLocale()` 是两份实现。改了判定逻辑（比如新增 `ja`），两处都要改，否则刷新瞬间 `<html lang>` 会闪错。
9. **复数只认参数名 `n`**：`selectPlural()` 仅在 `params.n` 是数字时才按竖线选分支。写成 `{count} connection|{count} connections` 会把竖线原样吐到界面上。计数参数一律命名 `n`（如 `t('toast.host.connected', { name, ip, n: count })`）。
10. **ESLint/TS 看不见的文案残留**：`pnpm run i18n:scan` 只扫 `.vue` 的 `<template>`，**扫不到 `.ts`、也扫不到 `<script setup>` 里的 `showToast`**。文件域已在 P3 清零，剩下的是 `workbenchStore.ts` 里进程 / Docker / Systemd / Cron / 防火墙 / 主题相关的 `showToast`，P4 收尾时必须单独 grep 中文过一遍。组件内的 `title`、`aria-label` 同理，别只盯着 `<template>` 的文字节点。
11. **新增一个「域」要改三处**：`messages/zh/<域>.ts`、`messages/en/<域>.ts`、两个汇总入口各加一行。只写域文件不加汇总，`t()` 会提示 key 不存在（类型上直接报错，不会静默失败）。

---

## 6. 单页迁移流程（下一个会话照这个做）

以已完成的 `HostsHubView.vue` / 文件管理 9 件套为范本（P4 建议从 `MetricsProcessView.vue` 开始）：

1. `pnpm run i18n:scan` 拿到该文件的行号清单。
2. 在 `messages/zh/<域>.ts` 新增 key（文件管理用 `files.ts`，主机池用 `hosts.ts`），按「卡片 / 表单 / 空态 / 弹窗」分组，key 用语义而非拼音（`hosts.add.aliasPlaceholder`、`hosts.empty.name`）。**要开新域时**：新增 `messages/zh/<新域>.ts` + `messages/en/<新域>.ts`，再到 `zh.ts` / `en.ts` 各加一行汇总，否则 key 不进 `MessageKey`。
3. `en.ts` 同步补齐——**先写 en 再改模板**，否则中途构建失败会堆一堆错误。
4. 模板替换：静态文本 → `{{ t('hosts.x') }}`；`title` / `aria-label` / `placeholder` → `:title="t('hosts.x')"`；带变量的 → `t('hosts.x', { name })`。
5. `pnpm run build` 零错误。
6. `pnpm run i18n:scan` 确认该文件归零。
7. 起 `pnpm run dev`，切到 EN 截图，检查换行/截断；再切深色看对比度。
8. 一个阶段一个 commit（`feat(i18n): ...`），提交信息里带上本阶段裸中文数的前后变化。

**不要在模板里堆长三元**：状态灯 tooltip、徽章 tooltip 这类四五个分支的文案，收进 `script` 里的普通函数（见 `HostsHubView` 的 `powerTitle` / `onlineBadgeTitle` / `firewallTitle`），模板只留一次调用。函数在渲染时执行，照样跟随语言切换。

**不要跨阶段摸鱼**：把 P4 的 key 塞进 P2 的 commit，会让 review 无法判断阶段是否完成。

---

## 7. 验收清单

- [ ] `pnpm run build` 零错误
- [ ] `pnpm run i18n:scan` 中本阶段文件归零（终端输出除外）
- [ ] 中英各走一遍：连接主机 → 终端 → 文件 → Docker → Cron → 防火墙
- [ ] 浅 / 深 × 中 / 英 4 张截图无溢出、无截断、无对比度问题
- [ ] 切换语言不刷新页面，`<html lang>` 与标题同步变化
- [ ] 刷新后语言偏好保留
- [ ] 没有把远端数据（容器名、路径、命令）写进字典
