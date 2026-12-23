# TermForYou 服务器管理面板 — 产品需求文档 (PRD) 与技术架构设计

> [!IMPORTANT]
> **产品核心理念**：「以终端为中心的可视化运维工作台 (Terminal-Centric Visual Ops Workbench)」。不仅解决传统 Web 面板（如 1Panel、宝塔）操作路径长、终端体验割裂的问题，也弥补传统 SSH 客户端在系统服务、防火墙、计划任务和容器编排上缺乏深度可视化管理的短板。

---

## 一、 产品定位与核心设计哲学

### 1.1 产品形态
- **架构模式**：采用现代轻量级前后端解耦的**免 Agent (Agentless)** 架构。
  - **前端**：Vue 3 (Composition API) + Tailwind CSS v4 + TypeScript + `@xterm/xterm`（状态管理使用全局 `reactive` 单例，未引入 Pinia）。
  - **后端**：Python 3.10+ FastAPI + `OpenSSH`（无数据库，仅内存流转临时凭据与连接会话，主机来源为 `~/.ssh/config`；主机连接次数等统计存于浏览器 LocalStorage）。
  - **通讯**：WebSocket (PTY 交互流) + HTTP REST (配置感知、巡检指标、临时凭据、文件与容器操作)。
- **零 Agent 侵入**：目标 Linux 服务器无需安装任何常驻后台守护进程，通过标准 SSH 协议直连，利用远端 `python3` 脚本与批量命令解析器将 `systemctl`、`crontab`、`docker`、`ufw/iptables`、`ss/proc` 与文件系统转化为可视化界面。

### 1.2 核心设计哲学
1. **原生 SSH 配置感知与双向透明同步 (Native SSH First)**：
   - 直接以宿主机 `~/.ssh/config` 为唯一数据源，新增或修改主机直接写回原文件（严格遵循 `User` 在 `HostName` 之前的语法规范），与原生命令行及三方开发者工具保持 100% 互通。
2. **静默生效与无打扰原则 (Silent Quality)**：
   - 底层修复（如视口截断、浮点行高补偿、网络重连）静默生效，严禁在 UI 向用户展示自嗨式 Bug 修复告知条。
3. **拒绝冗余输入，聚焦终端与 AI Copilot (No Redundant CLI Inputs)**：
   - 用户在黑屏终端中敲击命令是最直接的交互习惯；终端外部严禁设计重复敲原生命令的独立输入框。
   - 外部辅助框唯一定位为**自然语言 AI Copilot**，承担“自然语言意图 → 运维命令生成 → 确认一键执行”的增量价值。

---

## 二、 核心功能模块与落地进展 (Feature Specs & Status)

> 标记说明：
> - `[✅ 已实现]`：功能已在当前代码库完整实现并通过测试验证。
> - `[⏳ 进行中]`：已完成原型、核心底座或基础功能，正在深化。
> - `[📋 规划中]`：下一阶段路线图功能。

### 2.1 终端命令行交互 (Terminal CLI)
| 功能点 | 详细需求说明 | 优先级 | 落地状态 |
| :--- | :--- | :--- | :--- |
| **真实 PTY 仿真与 WebSocket 通信** | 基于 `@xterm/xterm` + `FitAddon`，与后端 `OpenSSH` 建立双向 WebSocket 连接，支持完整 ANSI 256 色与 UTF-8（中文、Emoji、Nerd Fonts）。 | P0 | [✅ 已实现] |
| **自适应尺寸与末行防截断保护** | 监听容器与窗口 Resize，行数按真实 DOM 行高（≥ 18.5px）取整铺满可用高度，分数余量由状态栏/Copilot 栏吸收，并通过 `resize` 控制帧实时同步远端 Linux PTY。 | P0 | [✅ 已实现] |
| **多服务器会话管理** | 顶部 `TopSessionBar` 支持多主机 Tab 无缝切换、状态常驻与新建/关闭终端会话。 | P0 | [✅ 已实现] |
| **同窗口多终端分屏 (Split Pane)** | 支持单主机或多主机水平/垂直分屏与广播输入。 | P1 | [📋 规划中] |

### 2.2 自然语言 AI 命令生成 (AI Copilot)
| 功能点 | 详细需求说明 | 优先级 | 落地状态 |
| :--- | :--- | :--- | :--- |
| **自然语言意图输入底座** | 终端综合工作台底部专设 AI Copilot 操控条，支持自然语言提问（如“排查占用 80 端口的进程”、“清理无用 Docker 镜像”）。 | P0 | [✅ 已实现] |
| **AI 建议指令卡片与一键执行** | 生成命令后展示包含命令释义的建议卡片，支持直接一键【在终端执行】（通过 WebSocket 注入真实终端）。 | P0 | [✅ 已实现] |
| **DeepSeek 模型对接与浏览器本地密钥** | 未设置 Key 时提供按钮弹窗录入 DeepSeek API Key（仅保存在浏览器 LocalStorage，不进后端），由前端直接调用 `deepseek-flash`（关闭思考 + JSON 格式输出）并解析命令与说明。 | P1 | [✅ 已实现] |

### 2.3 主机感知与认证体系 (SSH Host Management)
| 功能点 | 详细需求说明 | 优先级 | 落地状态 |
| :--- | :--- | :--- | :--- |
| **`~/.ssh/config` 双向解析与持久化** | 自动读取本地配置，提取 Host、User、HostName、Port、IdentityFile；新增主机规范化写回文件（严格保证 `User` 在 `HostName` 之前）。 | P0 | [✅ 已实现] |
| **认证方式智能识别推导** | 动态三态识别：`custom_key`（特定密钥）、`default_key`（默认密钥/Agent 免密）、`password`（密码认证）。未探测前展示中性标签，握手后动态更新。 | P0 | [✅ 已实现] |
| **内存临时密码认证流** | 免密被拒时弹出输入框，提交至后端内存字典暂存并重试探测，成功后连通。后端重启即清除密码。私钥口令仅用于当前握手。 | P0 | [✅ 已实现] |
| **批量探针与周期探活** | 后端启动即探测全部主机，无页面时每 120 秒一次，有页面订阅时每 30 秒一次。所有页面共享单个后端进程的内存快照，保留单台即时探测。 | P0 | [✅ 已实现] |

### 2.4 常用命令与历史命令提炼 (Command Intelligence)
| 功能点 | 详细需求说明 | 优先级 | 落地状态 |
| :--- | :--- | :--- | :--- |
| **工作台集成侧边栏** | 终端综合工作台右侧内置「常用命令」与「历史提炼」双标签面板，支持按关键词快速检索。 | P0 | [✅ 已实现] |
| **一键注入与执行** | 常用命令与提炼项支持一键发送到活动终端黑屏中执行，或将提炼命令一键转为常用命令模板。 | P0 | [✅ 已实现] |
| **参数化模板卡片** | 支持 `{{变量名}}` 占位符解析，执行时弹出参数填写抽屉。 | P0 | [✅ 已实现] |
| **远端历史自动采集与聚类** | 通过前端启发式与正则对常见运维命令进行去噪、聚类与占位符提取。 | P0 | [✅ 已实现] |

### 2.5 深度探针与非侵入式指标全景巡检 (Metrics & Inspection)
| 功能点 | 详细需求说明 | 优先级 | 落地状态 |
| :--- | :--- | :--- | :--- |
| **单会话批量指令巡检** | 探针接通后，后端通过一次 SSH 会话批量执行标准 Linux 命令并以分隔符切分，避免多次握手开销。 | P0 | [✅ 已实现] |
| **Mini HUD 极简微缩状态条** | 全局顶部常驻当前主机的 CPU、内存利用率进度条、延迟与状态指示。 | P0 | [✅ 已实现] |
| **性能与进程监控 (P2)** | CPU/内存利用率（含应用独占内存与 PageCache/Buffers 真实拆分）、Top 运行进程表（PID、User、CPU%、MEM%、命令）、监听端口列表反查。 | P0 | [✅ 已实现] |
| **进程管理操作 (P2)** | `/proc` 真实进程快照（按自启动平均 CPU 排序前 100 项，`ss` 可选补充监听端口），5 秒/手动刷新；SIGTERM/SIGKILL 确认后经 SSH 真实发送，sudo 默认关闭。PID 与启动标识校验，支持时使用 pidfd；拒绝 PID 1、僵尸和当前操作祖先进程。同 PID 操作互斥，信号发送后刷新实际状态，切换服务器和过期回包隔离；已移除演示进程。 | P0 | [✅ 已实现] |
| **系统服务巡检 (P6)** | 解析 Systemd 核心服务（Running/Failed 状态、是否开机自启），实装启停/重启后端接口（`POST /api/v1/ssh/systemd/{host_alias}/services/{service}/action`，显式 sudo 开关，无自动提权），左侧栏实时展示运行中服务数量。 | P0 | [✅ 已实现] |
| **Docker 容器概况 (P5)** | 获取真实容器列表、运行状态、镜像名称、端口映射；支持真实启动/停止、确认后的删除/重启、镜像新版本检查与一键更新（沿用原容器网络、端口、数据卷、环境变量与重启策略重建，失败自动回滚），以及页面内容器 Exec 终端。停止前确认，同容器操作互斥，完成后刷新真实状态；启停/重启/更新/Exec 的 sudo 默认关闭。点击 Exec 后页面滚到顶部终端；列表展示网络模式、重启策略与健康状态，支持展开运行参数；已移除 docker run 命令输入、解析及部署面板。 | P0 | [✅ 已实现] |
| **Docker 运行参数 (P5)** | 单次批量 `docker inspect` 采集真实网络模式与 IPv4/IPv6、重启策略/重试次数/重启计数、健康状态、创建/启动/退出时间、退出码与 OOM、CPU/内存限制及绑核、运行用户/特权/只读根文件系统、挂载读写属性和 Compose 项目/服务。摘要常显、参数按容器展开，host/none 模式有说明；区分端口发布与仅暴露，停止容器保留配置的映射；不采集环境变量、启动参数与任意标签。 | P0 | [✅ 已实现] |
| **安全与防火墙全景 (P8)** | 探测 UFW / Firewalld / Iptables 规则，提供监听端口与防火墙放行状态对照，并支持真实增删防火墙规则（`/api/v1/ssh/firewall/{host_alias}/rules`、`/rules/delete`，默认关闭 `sudo` 提权、删除带确认与 SSH 防锁死提醒）。 | P0 | [✅ 已实现] |
| **计划任务概况 (P7)** | 提取系统与当前用户 Crontab 任务项。 | P0 | [✅ 已实现] |
| **全屏文件管理器与代码编辑 (P3)** | 左右两格文件管理：左侧为完整目录浏览、文件新建/重命名/删除/下载/解压缩与上传；右侧标签切换权限与归属、高频目录书签、目录体积分析，以及仅 Git 工作树可见的 Git 状态（当前分支、未提交变更、当前 HEAD 提交历史图）。Git 通过只读聚合接口 `/api/v1/ssh/files/{host_alias}/git/status` 采集，不执行 diff 或写操作；内置轻量代码编辑器抽屉支持显式 sudo 提权保存。 | P0 | [✅ 已实现] |

---

## 三、 UI/UX 架构与视觉规范

### 3.1 窗口与布局架构
- **TopSessionBar**：会话切换枢纽，展示各主机别名、IP、连通状态指示器。
- **Mini HUD**：紧随其下的窄栏微缩监控指标。
- **左侧导航栏 (Sidebar)**：覆盖 P0 主机池、P1 工作台至 P8 各子模块。
- **主舞台 (Main Stage)**：
  - **P1 终端工作台**：终端居左下置 AI Copilot，常用/提炼侧边栏居右；
  - **P2~P8 专业可视化页**：专业图表与数据网格。
- **终端入口**：SSH 交互集中在 P1 终端工作台。
- **顶部悬浮 Toast**：操作反馈弹窗置于顶部正中，彻底杜绝遮挡终端下半区与光标视界。

### 3.2 WCAG AAA 高对比度双主题设计
- **浅色模式 (Light Mode)**：以柔和浅灰底搭配深黑/高对比度深色文字与边框，杜绝浅灰白字导致的视觉疲劳。
- **深色模式 (Dark Mode)**：深邃纯净底色搭配高亮荧光对比色。
- **状态徽章规范**：
  - **成功/连通 (Emerald)**：`bg-emerald-500/15 text-emerald-700`（深色: `text-emerald-300`）
  - **警告/密码认证 (Amber)**：`bg-amber-500/15 text-amber-800`（深色: `text-amber-200`）
  - **危险/离线 (Rose)**：`bg-rose-500/15 text-rose-700`（深色: `text-rose-300`）
  - **信息/特定密钥 (Sky/Indigo)**：`bg-sky-500/15 text-sky-700`（深色: `text-sky-300`）

---

## 四、 通信协议与 API 接口规范

### 4.1 核心 RESTful API 端点清单
| 端点 | 方法 | 职责说明 | 落地状态 |
| :--- | :--- | :--- | :--- |
| `/api/v1/ssh/hosts` | `GET` | 读取 `~/.ssh/config`，返回按连接频次排序的主机列表与元数据 | [✅ 已实现] |
| `/api/v1/ssh/hosts` | `POST` | 新增主机写入 `~/.ssh/config`（User 在 HostName 前） | [✅ 已实现] |
| `/api/v1/ssh/hosts/{host_alias}` | `DELETE` | 从 `~/.ssh/config` 中移除指定主机块 | [✅ 已实现] |
| `/api/v1/ssh/probe/{host_alias}` | `POST` | 触发单台主机连通性与认证方式探测 | [✅ 已实现] |
| `/api/v1/ssh/probe-all` | `POST` | 读取最近一次批量探测缓存，首次启动等待首轮完成 | [✅ 已实现] |
| `/ws/probes` | `WS` | 订阅时立即发送已有快照，后续每轮成功后推送，最后一个页面断开后恢复 120 秒间隔 | [✅ 已实现] |
| `/api/v1/ssh/credentials/{host_alias}` | `POST` | 提交 `password` 字段及可选 `kind`（默认 `password`，私钥口令为 `passphrase`），触发重探 | [✅ 已实现] |
| `/api/v1/ssh/inspect/{host_alias}` | `GET` | 获取单台主机全量巡检数据（进程、Docker、服务等） | [✅ 已实现] |
| `/api/v1/ssh/metrics/{host_alias}` | `GET` | 轻量获取单台主机当前 CPU/内存等性能指标 | [✅ 已实现] |
| `/api/v1/ssh/files/{host_alias}/list` | `GET` | 远端目录文件与文件夹列表查询 | [✅ 已实现] |
| `/api/v1/ssh/files/{host_alias}/content` | `GET`/`PUT` | 远端文件内容读取与保存（支持 sudo tee 写入） | [✅ 已实现] |
| `/api/v1/ssh/files/{host_alias}/chmod` | `POST` | 批量/递归修改远端文件权限与所有者 | [✅ 已实现] |
| `/api/v1/ssh/processes/{host_alias}` | `GET` | 真实进程快照，返回 `processes`（包含 `identity` 启动标识），空列表/失败独立处理 | [✅ 已实现] |
| `/api/v1/ssh/processes/{host_alias}/kill` | `POST` | JSON `{pid, signal: "SIGTERM" 或 "SIGKILL", identity, sudo: false}`，PID ≥ 2，核对启动身份并发送信号，显式 sudo，无自动提权；发送成功不等同退出 | [✅ 已实现] |
| `/api/v1/ssh/docker/{host_alias}/containers/{container}` | `DELETE` | 删除指定 Docker 容器（带名称正则校验） | [✅ 已实现] |
| `/api/v1/ssh/docker/{host_alias}/containers/{container}/action` | `POST` | 启动/停止指定容器，JSON `{action: "start" 或 "stop", sudo: false}`；参数白名单校验，经 SSH 执行真实命令，无自动提权回退 | [✅ 已实现] |
| `/api/v1/ssh/docker/{host_alias}/containers/{container}/restart` | `POST` | 重启指定容器，JSON `{sudo: false}`；名称/ID 校验，无自动提权回退，返回真实命令结果 | [✅ 已实现] |
| `/api/v1/ssh/docker/{host_alias}/check-updates` | `POST` | 主终端每次 SSH 连接成功后后台检查一次全部容器（含已停止），仅发现更新时提示当前主机，结果显示在 Docker 页。可手动复查单个或全部容器（仅比对镜像摘要，不拉取镜像），JSON `{container?: string, sudo: false}` | [✅ 已实现] |
| `/api/v1/ssh/docker/{host_alias}/containers/{container}/update` | `POST` | 拉取最新镜像并沿用原容器网络、端口、数据卷、环境变量与重启策略重建容器（启动失败自动回滚），JSON `{sudo: false}` | [✅ 已实现] |

### 4.2 WebSocket 协议规范 (`/ws/terminal/{host_alias}`)
- **连接建立与认证首帧**：前端发起握手后 10 秒内发送认证帧：
  ```json
  {
    "action": "auth",
    "payload": { "cols": 120, "rows": 34, "term": "xterm-256color", "password": "..." }
  }
  ```
  首帧可带 `password` 或 `passphrase`。认证失败时 `auth_required.code` 指示所需凭据类型。探测接口使用 `auth_kind` 返回相同类型。
  后端按别名建立前台 OpenSSH ControlMaster。终端通过本地 PTY 与 `ssh -tt` 连接，命令、监控与文件流使用独立的非 PTY 通道。后端退出、主机配置或凭据更新时回收主连接。SSH_ASKPASS 通过私有 Unix socket 获取凭据，环境变量只传递路径。
- **容器 Exec**：首帧可携带 `docker_container`（容器 ID/名称）与 `sudo`（默认 `false`）。后端校验后直接在 PTY 执行 `docker exec -it -- <container> /bin/sh`；失败或退出即结束会话。容器须运行且包含 `/bin/sh`，sudo 使用 `sudo -n`，不会询问或保存提权密码。
- **会话就绪**：PTY 成功创建后回传 `{ "action": "ready" }`，前端据此点亮连接状态。客户端先发送 `auth`，再发送尺寸同步帧；远端环境设置 `LANG=en_US.UTF-8`。
- **尺寸同步帧**：
  ```json
  { "action": "resize", "payload": { "cols": 120, "rows": 36 } }
  ```
  后端接收后通过 `TIOCSWINSZ` 和 `SIGWINCH` 驱动远端 Linux 内核刷新。
- **输入输出数据流**：客户端发送 `action: "stdin"`，服务端回传 `action: "stdout"` / `action: "stderr"` / `action: "auth_required"`。

---

## 五、 研发路线图与后续规划 (Milestones & Roadmap)

### 阶段一：核心基座与终端交互闭环 [✅ 已全部交付]
- [x] FastAPI + OpenSSH 异步后端脚手架搭建。
- [x] 原生 `~/.ssh/config` 双向解析与规整持久化。
- [x] 基于 xterm.js 的真实 WebSocket PTY 终端通信与 ANSI 渲染。
- [x] 终端自适应尺寸解算与末行防截断数学安全边界保护。
- [x] 智能认证方式推导（特定密钥/默认密钥/密码认证）与内存临时密码流。
- [x] 单会话批量全量指令巡检（CPU、内存、进程、Docker、Systemd、防火墙、Crontab、文件管理）。
- [x] 自然语言 AI Copilot 命令输入底座与建议卡片展开。
- [x] WCAG AAA 浅色/深色双主题高对比度适配。

### 阶段二：AI Copilot 深度赋能与智能参数化 [进行中]
- [x] 前端直连大模型接口（已对接 DeepSeek `deepseek-flash`，关闭思考、JSON 结构化输出，Key 仅存浏览器 LocalStorage，不进后端）。
- [x] 结合当前主机的 OS 类型（Ubuntu/CentOS/Alpine）与当前目录为 Copilot 注入系统上下文，生成更加精准的命令。
- [ ] 历史命令后端自动归档挖掘与模板化推荐引擎。

### 阶段三：安全加固与高级交互能力 [规划中]
- [x] 通过 OpenSSH 严格校验 `known_hosts`，首次信任由用户在本机 SSH 客户端完成。
- [ ] SFTP 大文件分块上传与断点续传队列管理。
- [ ] 终端多分屏（水平/垂直 Split Pane）与多终端广播输入。
