# TermForYou

> 以终端为中心的轻量服务器可视化运维工作台。直接读取本机 `~/.ssh/config`，免 Agent，SSH 凭据不落盘。
>
> A terminal-centric, lightweight server console. It runs off your local `~/.ssh/config`, installs nothing on the targets, and never persists SSH credentials.

## 核心特性 · Features

- **终端优先 · Terminal-first**：`@xterm/xterm` + 后端 `OpenSSH` PTY，经 WebSocket 实时直连。<br>
  A real PTY over WebSocket — no polling, no fake console.
- **原生 SSH 配置 · Native SSH config**：`~/.ssh/config` 是唯一主机来源，新增 / 删除主机直接写回该文件。<br>
  `~/.ssh/config` is the only host source; adding and deleting writes straight back to it.
- **SSH 凭据零落盘 · No SSH credential storage**：SSH 密码只进后端内存，重启即失效；后端无数据库。连接次数这类统计留在浏览器 localStorage。<br>
  SSH passwords live in backend memory and die on restart; the backend has no database. Connection stats stay in browser localStorage.
- **免 Agent 运维 · Agentless ops**：单次 SSH 会话批量采集性能与进程、文件、Docker、Systemd、Cron、防火墙；历史命令在前端做启发式提炼，AI Copilot 由 DeepSeek 生成命令（自备 Key，浏览器直连）。<br>
  One SSH session covers metrics, processes, files, Docker, Systemd, Cron and firewall state. Shell history is mined heuristically; the AI Copilot generates commands through DeepSeek (bring your own key, called straight from the browser).
- **中英双语 · Bilingual UI**：中 / EN 即时切换，不刷新页面，偏好持久化。<br>
  Instant zh / en switching without a reload; the choice is remembered.
- **深浅双主题 · Light & dark**：Tailwind CSS v4，跟随系统偏好，可手动切换。<br>
  Follows the system theme, manually overridable.

## 架构 · Architecture

```text
Vue 3 + Vite + Tailwind v4 + xterm.js   (:5173)
  ├─ HTTP REST  → FastAPI  http://127.0.0.1:8000/api/v1/ssh/*
  └─ WebSocket  → FastAPI  ws://127.0.0.1:8000/ws/terminal/{host_alias}
                      └─ OpenSSH → remote Linux (PTY / batched commands)
```

后端地址在前端写死为 `http://127.0.0.1:8000`，需监听该地址。<br>
The backend URL is hardcoded to `http://127.0.0.1:8000`, so bind it there.

## 环境要求 · Requirements

- Node.js 20+ / pnpm；Python 3.10+
- 后端运行在 macOS 或 Linux，需在启动后端的 PATH 中提供支持 ControlMaster 的 OpenSSH 客户端。用 `ssh -V` 检查版本，特殊算法需本机客户端支持。<br>
  Run the backend on macOS or Linux with a ControlMaster-capable OpenSSH client on PATH. Check the client version with `ssh -V` and ensure it supports your host’s algorithms.
- 远端 Linux，需有 `python3`（巡检与文件管理依赖）；`sudo` 相关功能需免密 sudo 或交互授权；Docker / ufw 仅在远端已安装时才有数据。<br>
  Remote Linux with `python3`. `sudo` features need passwordless sudo or interactive auth; Docker / ufw data only appears when installed.

## 快速启动 · Quick start

```bash
# 后端 · backend
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --host 127.0.0.1 --port 8000 --reload

# 前端 · frontend（另开终端，仓库根目录 / new terminal, repo root）
pnpm install
pnpm run dev        # http://localhost:5173
pnpm run build      # 类型检查 + 生产构建 / typecheck + production build
pnpm run i18n:scan  # 扫描模板里的裸中文 / list untranslated template strings
```

## 项目结构 · Layout

```text
backend/
  main.py               FastAPI 路由 / routes + terminal WebSocket
  native_ssh.py         OpenSSH ControlMaster、PTY 和命令通道 / SSH sessions
  ssh_askpass.py        本机 Unix socket 凭据传递 / in-memory credential helper
  metrics_collector.py  单会话批量采集、文件与 Docker 操作 / collection + file/Docker ops
  probe_service.py      连通性与认证方式探测 / reachability and auth probing
  process_manager.py    进程列表与信号脚本 / process list and signal scripts
  git_service.py        只读 Git 状态与历史 / read-only git status and history
  ssh_config_parser.py  ~/.ssh/config 读写 / read + write
  models.py             Pydantic 模型 / Pydantic models
src/
  views/                P0 主机池 ~ P8 功能页 / P0 hosts → P8 feature pages
  components/           layout、terminal、file-manager、docker
  composables/          useGitStatus
  i18n/                 typed zh/en 字典与 t() / dictionaries and t()
  services/             命令提炼、Git API / command extractor, git API
  stores/workbenchStore.ts   全局 reactive 状态与全部 API 调用 / state + all API calls
  types/                TypeScript 类型 / TypeScript types
docs/PRD.md             产品范围与进度 / scope and progress
docs/I18N_PLAN.md       双语实施计划与看板 / bilingual rollout plan
docs/FEATURE_INTEGRATION_STATUS.md  前后端联调状态 / wiring status
AGENTS.md               开发规范与架构红线 / conventions and red lines
```

## 安全须知 · Security

- 本工具面向**本机单用户**：后端无登录鉴权、CORS 全放开。只监听 `127.0.0.1`，不要暴露到公网。<br>
  **Single-user, localhost only.** No auth and permissive CORS — never expose it publicly.
- OpenSSH 强制检查主机密钥。首次连接前请在本机用 `ssh <别名>` 核对服务器指纹，确认可信后再连接。跳板机需支持无交互认证。<br>
  Verify new host fingerprints independently before accepting them with `ssh <alias>`. Jump hosts need non-interactive authentication.
- DeepSeek API Key 以明文存在浏览器 localStorage，只在本机使用；共用电脑时记得清除。<br>
  The DeepSeek API key is stored in plain text in browser localStorage. Clear it on shared machines.
- 文件、Docker、进程、服务、Cron、防火墙都是真实远端写操作，删除不可逆。<br>
  File, Docker, process, service, Cron and firewall actions are real remote writes. Deletes are irreversible.

## 许可 · License

计划采用 MIT，仓库暂未附带 `LICENSE` 文件。<br>
MIT intended; no `LICENSE` file yet.
