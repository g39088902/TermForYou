import { reactive, computed, watch } from 'vue'
import { t } from '@/i18n'
import type { MessageKey } from '@/i18n/types'
import type {
  PageId,
  ServerHost,
  SavedSnippet,
  ExtractedCommandCluster,
  FileEntry,
  DiskUsageItem,
  ProcessItem,
  ProcessSignal,
  ProcessActionResponse,
  CronTaskItem,
  ServerTimezone,
  SystemdServiceItem,
  SystemdServiceAction,
  SystemdActionResponse,
  DockerContainerItem,
  DockerActionResponse,
  DockerContainerAction,
  DockerContainerUpdateInfo,
  DockerCheckUpdatesResponse,
  DockerUpdateResponse,
  FirewallRuleItem,
  FirewallRuleCreatePayload,
  FirewallRuleDeletePayload,
  FirewallActionResponse,
  ShellHistoryResponse,
  CrossModuleLinkPayload
} from '@/types'
import { extractParameterizedClusters, computeCommandPrefixStats } from '@/services/commandExtractor'

export const store = reactive({
  // 当前主页面路由 (默认进入主机连接池页面)
  activePage: 'P0_HOSTS' as PageId,

  // 色彩模式状态 ('light dark' 跟随系统 | 'light' 白天模式 | 'dark' 暗黑模式)
  colorSchemePref: (typeof window !== 'undefined'
    ? (localStorage.getItem('color-scheme') as 'light' | 'dark' | null) ?? 'light dark'
    : 'light dark') as 'light dark' | 'light' | 'dark',
  systemIsDark:
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : true,

  // 已打开的服务器会话 Tabs (初始未连接任何服务器)
  openHostIds: [] as string[],
  activeHostId: '',

  // 终端自动同步文件管理器路径 (Follow CWD)
  followCwd: true,

  // 跨模块跳转上下文胶囊横幅
  lastJumpContext: null as CrossModuleLinkPayload | null,

  // 全局 Toast 通知
  toastMessage: '' as string,

  // 右侧文件代码编辑器抽屉状态
  editorDrawer: {
    open: false,
    loading: false,
    saving: false,
    filePath: '',
    content: '',
    sudoWrite: false,
    reloadServiceHint: ''
  },

  // 远程文件管理加载状态与目录体积分析 (ncdu)
  filesLoading: false,
  filesError: '' as string,
  showHiddenFiles: true,
  dirDiskUsage: {
    loading: false,
    cwd: '',
    totalBytes: 0,
    items: [] as DiskUsageItem[]
  },
  dirSizes: {} as Record<string, number>, // 缓存各目录绝对路径对应的真实磁盘占用 (bytes)
  calculatingDirs: [] as string[], // 当前正在单独计算体积的目录路径

  // 服务器主机池 (初始为空，从后端 ~/.ssh/config 异步加载真实配置)
  hosts: [] as ServerHost[],

  // 主机连接池开机状态与探测控制
  autoProbeEnabled: typeof window !== 'undefined'
    ? localStorage.getItem('termforyou_auto_probe') !== 'false'
    : true,
  isProbingAll: false,

  // 原始历史命令池（从远端 Shell 历史采集，支持 AST 骨架提炼与前缀分布统计）
  rawHistoryLines: [] as string[],
  shellHistorySource: '',
  shellHistoryLoading: false,
  shellHistoryError: '',

  // 常用命令库 (Snippets)
  savedSnippets: [] as SavedSnippet[],

  // 远程文件列表（初始为空，从远端主机 SFTP/SSH 实时拉取）
  files: [] as FileEntry[],

  // Only actual process snapshots may be used as signal targets.
  processes: [] as ProcessItem[],
  processesLoading: false,
  processesError: '',
  processActions: {} as Record<string, ProcessSignal>,

  // 当前服务器的计划任务；切换时清空，等待真实巡检结果。
  cronTasks: [] as CronTaskItem[],
  cronTasksLoading: false,
  cronTasksError: '',
  // 服务器时区；crontab 按服务器本地时间触发，视图据此换算北京时间。
  serverTimezone: null as ServerTimezone | null,

  // Systemd 系统服务列表
  systemdServices: [] as SystemdServiceItem[],
  systemdServicesLoading: false,
  systemdServicesError: '',
  systemdServiceActions: {} as Record<string, SystemdServiceAction>,

  // Docker 容器列表
  dockerContainers: [] as DockerContainerItem[],
  dockerContainersLoading: false,
  dockerContainersError: '',
  dockerContainerActions: {} as Record<string, DockerContainerAction>,
  dockerUpdateStatus: {} as Record<string, DockerContainerUpdateInfo>,
  dockerCheckingHosts: new Set<string>(),

  // 防火墙规则列表
  firewallRules: [] as FirewallRuleItem[],
  firewallRulesLoading: false,
  firewallRulesError: '',
  firewallMutating: false,
  firewallDeletingId: ''
})

/**
 * 未连接任何主机时的占位对象。
 * 必须是函数：文案依赖当前语言，模块加载时求值会在切换语言后永久停在旧语言。
 */
function emptyHost(): ServerHost {
  return {
    id: '',
    name: t('hosts.empty.name'),
    ip: '--',
    port: 22,
    user: '--',
    group: t('hosts.empty.group'),
    status: 'unconnected',
    authTag: 'auto',
    metricsStatus: 'idle',
    connectionCount: 0
  }
}

// 计算当前用户是否已连接任何服务器
export const hasConnectedHost = computed<boolean>(() => {
  return store.openHostIds.length > 0 && !!store.activeHostId
})

// 计算当前激活的服务器对象 (若未连接，安全回退至空对象避免空指针)
export const currentHost = computed<ServerHost>(() => {
  if (!store.activeHostId) {
    return store.hosts[0] ?? emptyHost()
  }
  return store.hosts.find((h) => h.id === store.activeHostId) ?? store.hosts[0] ?? emptyHost()
})

// 实时运行 AST 骨架聚类提炼引擎
export const extractedClusters = computed<ExtractedCommandCluster[]>(() => {
  return extractParameterizedClusters(store.rawHistoryLines)
})

// 命令前缀分布统计
export const prefixStats = computed(() => {
  return computeCommandPrefixStats(store.rawHistoryLines)
})

// 触发全局轻提示
export function showToast(msg: string) {
  store.toastMessage = msg
  setTimeout(() => {
    if (store.toastMessage === msg) {
      store.toastMessage = ''
    }
  }, 3600)
}

// 核心：跨模块上下文跳转动作
export function navigateWithContext(payload: CrossModuleLinkPayload) {
  if (!hasConnectedHost.value && payload.targetPage !== 'P0_HOSTS') {
    showToast(t('toast.host.noneConnected'))
    store.activePage = 'P0_HOSTS'
    return
  }

  store.lastJumpContext = payload
  store.activePage = payload.targetPage

  if (payload.openPath) {
    currentHost.value.currentCwd = payload.openPath
    fetchRemoteDirectory(payload.openPath)
  }

  if (payload.editFilePath) {
    openFileInEditor(payload.editFilePath)
  }

  showToast(t('toast.jump', { reason: payload.reason }))
}

export interface BackendSshHost {
  id: string
  host_alias: string
  hostname: string
  user: string
  port: number
  identity_files: string[]
  proxy_jump?: string | null
  auth_hint: string
}

const HOST_STATS_STORAGE_KEY = 'termforyou_host_stats'

/**
 * 主机来源分组标签。直接展示路径本身——它是数据不是 UI 文案，
 * 之前写成「~/.ssh/config 本地配置」把中文混进了数据字段，切英文后会残留。
 */
const LOCAL_SSH_CONFIG_GROUP = '~/.ssh/config'

interface LocalHostStat {
  connectionCount: number
  lastConnectedAt?: number
}

function loadHostStatsMap(): Record<string, LocalHostStat> {
  try {
    const raw = localStorage.getItem(HOST_STATS_STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function saveHostStatsMap(stats: Record<string, LocalHostStat>) {
  try {
    localStorage.setItem(HOST_STATS_STORAGE_KEY, JSON.stringify(stats))
  } catch {
    // 忽略浏览器存储异常
  }
}

function sortHostsByStats() {
  store.hosts.sort((a, b) => {
    const countDiff = (b.connectionCount ?? 0) - (a.connectionCount ?? 0)
    if (countDiff !== 0) return countDiff
    return (b.lastConnectedAt ?? 0) - (a.lastConnectedAt ?? 0)
  })
}

// 用户手动连接某台服务器：记录至浏览器 LocalStorage 并按连接次数降序重排
export async function connectHost(hostId: string) {
  const host = store.hosts.find((h) => h.id === hostId)
  if (!host) return

  // 1. 记录连接次数与最后连接时间到浏览器 LocalStorage
  const nextCount = (host.connectionCount || 0) + 1
  const nowTs = Math.floor(Date.now() / 1000)
  host.connectionCount = nextCount
  host.lastConnectedAt = nowTs

  const stats = loadHostStatsMap()
  stats[hostId] = {
    connectionCount: nextCount,
    lastConnectedAt: nowTs
  }
  saveHostStatsMap(stats)

  // 2. 重新按用户手动连接的次数降序排序 (若次数相同按最后连接时间降序)
  sortHostsByStats()

  // 3. 打开会话标签并切换至终端工作台
  if (!store.openHostIds.includes(hostId)) {
    store.openHostIds.push(hostId)
  }
  const hostChanged = store.activeHostId !== hostId
  store.activeHostId = hostId
  store.activePage = 'P1_WORKBENCH'

  // 4. 立即启动该主机的性能采集、全景数据探测与定时轮询
  startMetricsPolling()
  if (!hostChanged) void inspectHost(hostId)
  showToast(t('toast.host.connected', { name: host.name, ip: host.ip, n: host.connectionCount || 1 }))
}

// 从本地 Python 后端加载真实 ~/.ssh/config 主机列表 (按连接次数降序)
/**
 * 根据探测/认证真实结果，动态将模糊的“免密/密码认证”更名为“密码认证”或“默认密钥”
 */
export function updateHostAuthTags(host: ServerHost, authMethod?: string, hasPassword = false) {
  if (authMethod) {
    host.authMethod = authMethod as any
  }
  if (hasPassword) {
    host.hasCustomPassword = true
  }

  // 1. 若在 ~/.ssh/config 明确指定了密钥路径，保持专属密钥标签
  if (host.identityFiles && host.identityFiles.length > 0) {
    host.authTag = 'custom_key'
    host.keyFiles = host.identityFiles.map((k) => k.split('/').pop() || k)
    return
  }
  // 密钥文件已从 ~/.ssh/config 移除时不能留下上一轮的残留文件名
  host.keyFiles = []

  // 2. 未指定密钥时，根据真实探测结果动态更名
  const isPassword =
    host.authFailed ||
    authMethod === 'password' ||
    host.hasCustomPassword ||
    host.authMethod === 'password'

  if (isPassword) {
    host.authTag = 'password'
  } else if (
    authMethod === 'default_key' ||
    host.authMethod === 'default_key' ||
    (host.powerStatus === 'online' && !host.authFailed)
  ) {
    // 目标在线且非密码认证，说明系统通过全局默认私钥或 ssh-agent 成功免密接通
    host.authTag = 'default_key'
  } else {
    // 离线或尚未探测时保留默认状态
    host.authTag = 'auto'
  }
}

export async function loadSshHostsFromBackend() {
  try {
    const res = await fetch('http://127.0.0.1:8000/api/v1/ssh/hosts')
    if (!res.ok) return
    const backendHosts: BackendSshHost[] = await res.json()
    if (backendHosts && backendHosts.length > 0) {
      const stats = loadHostStatsMap()
      store.hosts = backendHosts.map((h) => {
        const localStat = stats[h.host_alias]
        return {
          id: h.host_alias,
          name: h.host_alias,
          ip: h.hostname,
          port: h.port,
          user: h.user,
          group: LOCAL_SSH_CONFIG_GROUP,
          status: 'unconnected',
          identityFiles: h.identity_files,
          authTag: h.identity_files.length > 0 ? 'custom_key' : 'auto',
          keyFiles: h.identity_files.map((k) => k.split('/').pop() || k),
          connectionCount: localStat?.connectionCount ?? 0,
          lastConnectedAt: localStat?.lastConnectedAt,
          metricsStatus: 'idle',
          powerStatus: 'unknown'
        }
      })
      sortHostsByStats()
      // 首次加载成功后，自动执行一次全部服务器开机与连通性探测
      probeAllHosts(true)
    }
  } catch {
    // 后端未启动时静默保持现有状态
  }
}

// 持久彻底删除某台服务器配置 (从 ~/.ssh/config 与浏览器 LocalStorage 统计中同时移除)
export async function deleteHostPermanently(hostId: string): Promise<boolean> {
  const host = store.hosts.find((h) => h.id === hostId)
  const hostName = host?.name || hostId

  try {
    const res = await fetch(`http://127.0.0.1:8000/api/v1/ssh/hosts/${encodeURIComponent(hostId)}`, {
      method: 'DELETE'
    })
    if (!res.ok) {
      showToast(t('toast.host.deleteFailed', { status: res.status }))
      return false
    }
  } catch {
    // 若后端连不上，提示用户
    showToast(t('toast.host.deleteOffline'))
    return false
  }

  // 1. 从前端主机池与浏览器 LocalStorage 统计中移除
  store.hosts = store.hosts.filter((h) => h.id !== hostId)
  const stats = loadHostStatsMap()
  if (hostId in stats) {
    delete stats[hostId]
    saveHostStatsMap(stats)
  }

  // 2. 清理顶栏已打开的会话标签
  store.openHostIds = store.openHostIds.filter((id) => id !== hostId)

  // 3. 如果当前处于该主机中，切回剩余会话或返回主机池
  if (store.activeHostId === hostId) {
    if (store.openHostIds.length > 0) {
      store.activeHostId = store.openHostIds[0]
    } else {
      store.activeHostId = ''
      store.activePage = 'P0_HOSTS'
    }
  }

  showToast(t('toast.host.deleted', { name: hostName }))
  return true
}

// 持久添加一台服务器配置到 ~/.ssh/config 并立即探测
export async function addHostPermanently(payload: {
  name: string
  ip: string
  port?: number
  user?: string
}) {
  const port = payload.port || 22
  const user = payload.user?.trim() || 'root'
  const alias = payload.name.trim()
  const ip = payload.ip.trim()

  try {
    const res = await fetch('http://127.0.0.1:8000/api/v1/ssh/hosts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        host_alias: alias,
        hostname: ip,
        port,
        user
      })
    })
    if (!res.ok) {
      showToast(t('toast.host.addFailed'))
      return false
    }
    showToast(t('toast.host.added', { alias }))
  } catch {
    showToast(t('toast.offline'))
    return false
  }

  // 更新前端列表
  const existingIdx = store.hosts.findIndex((h) => h.id === alias)
  const newHost: ServerHost = {
    id: alias,
    name: alias,
    ip,
    port,
    user,
    group: LOCAL_SSH_CONFIG_GROUP,
    status: 'unconnected',
    authTag: 'custom',
    keyFiles: [],
    metricsStatus: 'idle',
    powerStatus: 'checking',
    connectionCount: 0
  }

  if (existingIdx >= 0) {
    store.hosts[existingIdx] = newHost
  } else {
    store.hosts.unshift(newHost)
  }

  // 立即探测单台开机状态
  await probeHost(alias)
  return true
}

export interface ProbeResultItem {
  host_alias: string
  hostname: string
  port: number
  status: 'online' | 'offline'
  online: boolean
  rtt_ms: number | null
  banner: string | null
  message: string
  timestamp: number
  auth_failed?: boolean
  auth_message?: string
  auth_kind?: ServerHost['authKind']
  auth_method?: 'password' | 'default_key' | 'custom_key'
}

// 批量并发探测所有服务器开机状态
export async function probeAllHosts(silent = false) {
  if (store.isProbingAll) return
  if (store.hosts.length === 0) return

  store.isProbingAll = true
  store.hosts.forEach((h) => {
    h.powerStatus = 'checking'
  })

  if (!silent) {
    showToast(t('toast.host.probingAll', { n: store.hosts.length }))
  }

  try {
    const res = await fetch('http://127.0.0.1:8000/api/v1/ssh/probe-all', {
      method: 'POST'
    })
    if (!res.ok) {
      throw new Error(`Probe failed with status ${res.status}`)
    }
    const data: {
      status: string
      count: number
      results: Record<string, ProbeResultItem>
      metrics?: Record<string, HostMetricsResponse>
    } = await res.json()
    const results = data.results || {}
    const metricsMap = data.metrics || {}

    let onlineCount = 0
    let authFailedCount = 0
    let offlineCount = 0

    for (const host of store.hosts) {
      const probeRes = results[host.id]
      if (probeRes) {
        host.powerStatus = probeRes.online ? 'online' : 'offline'
        host.pingMs = probeRes.rtt_ms ?? undefined
        host.sshBanner = probeRes.banner ?? undefined
        host.probeMessage = probeRes.message
        host.lastProbedAt = probeRes.timestamp ? probeRes.timestamp * 1000 : Date.now()

        const m = metricsMap[host.id]
        const authMethod = probeRes.auth_method || m?.auth_method
        const isAuthFailed = Boolean(
          probeRes.auth_failed || (m && (m.status === 'auth_failed' || m.auth_failed))
        )
        host.authKind = probeRes.auth_kind
        host.authFailed = isAuthFailed
        if (isAuthFailed) {
          authFailedCount++
          host.authMessage = probeRes.auth_message || m?.message || t('hosts.authDenied')
          host.status = 'warning'
          host.metricsStatus = 'error'
        } else {
          host.authMessage = undefined
        }

        // 动态根据探测/认证结果更新卡片标签 (将“免密/密码认证”更名为“密码认证”或“默认密钥”)
        updateHostAuthTags(host, authMethod)

        if (probeRes.online && !isAuthFailed) {
          onlineCount++
          if (host.status === 'unconnected' || host.status === 'offline' || host.status === 'warning') {
            host.status = 'online'
          }

          // 同步后端并发采集的真实指标数据，填充卡片所有健康项
          if (m && m.status === 'online') {
            applyHostMetrics(host, m)
          }
        } else if (!probeRes.online) {
          offlineCount++
          host.status = 'offline'
        }
      } else {
        host.powerStatus = 'unknown'
      }
    }

    // 若当前有已激活主机，同步探测刷新其全页面数据
    if (store.activeHostId) {
      inspectHost(store.activeHostId)
    }

    if (!silent) {
      if (authFailedCount > 0) {
        showToast(
          t('toast.host.probeAllDoneAuth', {
            online: onlineCount,
            authFailed: authFailedCount,
            offline: offlineCount
          })
        )
      } else {
        showToast(t('toast.host.probeAllDone', { online: onlineCount, offline: offlineCount }))
      }
    }
  } catch (err) {
    store.hosts.forEach((h) => {
      if (h.powerStatus === 'checking') h.powerStatus = 'unknown'
    })
    if (!silent) {
      showToast(t('toast.host.probeAllFailed'))
    }
  } finally {
    store.isProbingAll = false
  }
}

// 自动探测定时轮询控制 (每 30 秒静默探测所有服务器)
let autoProbeInterval: ReturnType<typeof setInterval> | null = null

export function initAutoProbeTimer() {
  if (autoProbeInterval) clearInterval(autoProbeInterval)
  if (store.autoProbeEnabled) {
    autoProbeInterval = setInterval(() => {
      // 当处于后台标签或非主机连接池时可静默探测
      if (typeof document !== 'undefined' && document.hidden) return
      probeAllHosts(true)
    }, 30000)
  }
}

export function toggleAutoProbe(targetState?: boolean) {
  const next = targetState !== undefined ? targetState : !store.autoProbeEnabled
  store.autoProbeEnabled = next
  if (typeof window !== 'undefined') {
    localStorage.setItem('termforyou_auto_probe', next ? 'true' : 'false')
  }
  if (next) {
    showToast(t('toast.host.autoProbeOn'))
    initAutoProbeTimer()
    probeAllHosts(false)
  } else {
    if (autoProbeInterval) {
      clearInterval(autoProbeInterval)
      autoProbeInterval = null
    }
    showToast(t('toast.host.autoProbeOff'))
  }
}

// 启动初始自动探测定时器
if (typeof window !== 'undefined') {
  initAutoProbeTimer()
}

export interface HostMetricsResponse {
  status: 'online' | 'error' | 'auth_failed'
  host_alias: string
  timestamp: number
  cpuUsage: number
  cpuCores: number[]
  loadAvg: [number, number, number]
  memUsedGb: number
  memAppGb?: number
  memCacheGb?: number
  memTotalGb: number
  swapUsedGb: number
  swapTotalGb: number
  diskUsedPercent: number
  diskUsedGb?: number
  diskTotalGb?: number
  diskReadKbps?: number
  diskWriteKbps?: number
  netUpKbps: number
  netDownKbps: number
  uptime: string
  os?: string
  kernel?: string
  firewallBackend?: 'ufw' | 'firewalld' | 'iptables'
  firewallEnabled?: boolean
  message?: string
  auth_failed?: boolean
  auth_method?: 'password' | 'default_key' | 'custom_key'
}

function applyHostMetrics(host: ServerHost, m: HostMetricsResponse) {
  host.cpuUsage = m.cpuUsage
  if (m.cpuCores && m.cpuCores.length > 0) host.cpuCores = m.cpuCores
  if (m.loadAvg) host.loadAvg = m.loadAvg
  host.memUsedGb = m.memUsedGb
  if (m.memAppGb !== undefined) host.memAppGb = m.memAppGb
  if (m.memCacheGb !== undefined) host.memCacheGb = m.memCacheGb
  host.memTotalGb = m.memTotalGb
  host.swapUsedGb = m.swapUsedGb
  host.swapTotalGb = m.swapTotalGb
  host.diskUsedPercent = m.diskUsedPercent
  if (m.diskUsedGb !== undefined) host.diskUsedGb = m.diskUsedGb
  if (m.diskTotalGb !== undefined) host.diskTotalGb = m.diskTotalGb
  if (m.diskReadKbps !== undefined) host.diskReadKbps = m.diskReadKbps
  if (m.diskWriteKbps !== undefined) host.diskWriteKbps = m.diskWriteKbps
  host.netUpKbps = m.netUpKbps
  host.netDownKbps = m.netDownKbps
  host.uptime = m.uptime
  if (m.os) host.os = m.os
  if (m.kernel) host.kernel = m.kernel
  if (m.firewallBackend) host.firewallBackend = m.firewallBackend
  if (typeof m.firewallEnabled === 'boolean') host.firewallEnabled = m.firewallEnabled
  host.metricsStatus = 'synced'
  host.lastMetricsUpdate = Date.now()
}

let metricsTimer: ReturnType<typeof setInterval> | null = null
export const METRICS_POLL_INTERVAL_MS = 3000 // 默认 3 秒更新频率，轻量且实时

export async function fetchHostMetrics(hostId: string) {
  const targetHost = store.hosts.find((h) => h.id === hostId)
  if (!targetHost) return

  targetHost.metricsStatus = 'updating'
  try {
    const res = await fetch(`http://127.0.0.1:8000/api/v1/ssh/metrics/${encodeURIComponent(hostId)}`)
    if (!res.ok) {
      targetHost.metricsStatus = 'error'
      targetHost.status = 'offline'
      return
    }
    const data: HostMetricsResponse = await res.json()
    if (data.status === 'online') {
      applyHostMetrics(targetHost, data)
      targetHost.status = 'online'
    } else {
      targetHost.status = 'offline'
      targetHost.metricsStatus = 'error'
    }
  } catch {
    targetHost.status = 'offline'
    targetHost.metricsStatus = 'error'
  }
}

let processRequestVersion = 0
let processHostVersion = 0
let inspectionProcessVersion = 0

export async function refreshProcesses(hostId = store.activeHostId): Promise<boolean> {
  if (!hostId || hostId !== store.activeHostId) return false
  const version = ++processRequestVersion
  store.processesLoading = true
  try {
    const res = await fetch(`http://127.0.0.1:8000/api/v1/ssh/processes/${encodeURIComponent(hostId)}`)
    const data = await res.json()
    if (version !== processRequestVersion || store.activeHostId !== hostId) return false
    if (!res.ok || data.status !== 'ok' || !Array.isArray(data.processes)) {
      throw new Error(data.message || data.processesError || t('toast.process.readFailed'))
    }
    store.processes = data.processes
    store.processesError = ''
    return true
  } catch (error) {
    if (version === processRequestVersion && store.activeHostId === hostId) {
      store.processes = []
      store.processesError = error instanceof Error ? error.message : t('toast.process.readRetry')
    }
    return false
  } finally {
    if (version === processRequestVersion && store.activeHostId === hostId) store.processesLoading = false
  }
}

export async function signalProcess(proc: ProcessItem, signal: ProcessSignal, sudo = false, hostId = store.activeHostId): Promise<boolean> {
  if (!hostId || hostId !== store.activeHostId || !proc.identity || proc.pid <= 1 || proc.state === 'Z') return false
  if (!store.processes.some(p => p.pid === proc.pid && p.identity === proc.identity)) return false
  const key = `${hostId}/${proc.pid}`
  if (store.processActions[key]) return false
  const hostVersion = processHostVersion
  store.processActions[key] = signal
  // Invalidate snapshots started before this mutation.
  ++processRequestVersion
  store.processesLoading = false
  try {
    const res = await fetch(`http://127.0.0.1:8000/api/v1/ssh/processes/${encodeURIComponent(hostId)}/kill`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pid: proc.pid, identity: proc.identity, signal, sudo })
    })
    const data: ProcessActionResponse = await res.json()
    const ok = res.ok && data.status === 'ok'
    if (store.activeHostId === hostId && hostVersion === processHostVersion) {
      const detail = typeof data.detail === 'string' ? data.detail : data.detail?.map(d => d.msg).join('；')
      showToast(ok
        ? data.message || t('toast.process.signalSent', { pid: proc.pid, signal })
        : t('toast.process.actionFailed', { message: data.message || detail || t('toast.backendError') }))
    }
    return ok
  } catch {
    if (store.activeHostId === hostId && hostVersion === processHostVersion) showToast(t('toast.process.unconfirmed'))
    return false
  } finally {
    if (store.activeHostId === hostId && hostVersion === processHostVersion) await refreshProcesses(hostId)
    delete store.processActions[key]
  }
}

export async function restartDockerContainer(containerId: string, sudo = false): Promise<boolean> {
  return controlDockerContainer(containerId, 'restart', sudo)
}

export async function controlDockerContainer(containerId: string, action: Exclude<DockerContainerAction, 'update'>, sudo = false): Promise<boolean> {
  const hostId = store.activeHostId
  if (!hostId) return false
  const verbKeys: Record<string, MessageKey> = {
    start: 'docker.verb.start',
    stop: 'docker.verb.stop',
    restart: 'docker.verb.restart'
  }
  const verb = t(verbKeys[action])
  const key = `${hostId}/${containerId}`
  if (store.dockerContainerActions[key]) return false
  store.dockerContainerActions[key] = action
  try {
    const endpoint = action === 'restart' ? 'restart' : 'action'
    const res = await fetch(
      `http://127.0.0.1:8000/api/v1/ssh/docker/${encodeURIComponent(hostId)}/containers/${encodeURIComponent(containerId)}/${endpoint}`,
      { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(action === 'restart' ? { sudo } : { action, sudo }) }
    )
    const data: DockerActionResponse = await res.json()
    if (!res.ok || data.status !== 'ok') {
      showToast(t('toast.docker.actionFailed', { action: verb, message: data.message || data.detail || t('toast.backendError') }))
      return false
    }
    const doneKeys: Record<string, MessageKey> = {
      start: 'toast.docker.started',
      stop: 'toast.docker.stopped',
      restart: 'toast.docker.restarted'
    }
    showToast(data.message || t(doneKeys[action]))
    if (store.activeHostId === hostId) await inspectHost(hostId)
    return true
  } catch {
    showToast(t('toast.docker.unconfirmed', { action: verb }))
    return false
  } finally {
    delete store.dockerContainerActions[key]
  }
}

// The main terminal can become ready before inspection or after a tab switch.
// The backend enumerates containers independently when container is null.
export function checkDockerUpdatesOnConnect(hostId: string) {
  if (store.openHostIds.includes(hostId)) void runDockerUpdateCheck(hostId, false, undefined, true)
}

export function checkDockerUpdates(sudo = false, containerId?: string) {
  return runDockerUpdateCheck(store.activeHostId, sudo, containerId, false)
}

async function runDockerUpdateCheck(hostId: string, sudo: boolean, containerId: string | undefined, automatic: boolean): Promise<boolean> {
  if (!hostId || store.dockerCheckingHosts.has(hostId)) return false
  const targetIds = containerId ? [containerId]
    : hostId === store.activeHostId ? store.dockerContainers.map(c => c.id) : []
  if (!containerId) {
    store.dockerCheckingHosts.add(hostId)
    for (const key of Object.keys(store.dockerUpdateStatus)) {
      if (key.startsWith(hostId + '/')) delete store.dockerUpdateStatus[key]
    }
  }
  const canNotify = () => store.activeHostId === hostId && store.activePage !== 'P0_HOSTS'
  for (const cid of targetIds) {
    store.dockerUpdateStatus[`${hostId}/${cid}`] = { status: 'checking', message: t('toast.docker.checkingDigest') }
  }
  try {
    const res = await fetch(
      `http://127.0.0.1:8000/api/v1/ssh/docker/${encodeURIComponent(hostId)}/check-updates`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ container: containerId ?? null, sudo })
      }
    )
    const data: DockerCheckUpdatesResponse = await res.json()
    if (!res.ok || data.status !== 'ok' || !data.results) {
      const errMsg = data.message || data.detail || t('toast.docker.checkFailed')
      for (const cid of targetIds) {
        store.dockerUpdateStatus[`${hostId}/${cid}`] = { status: 'error', message: errMsg }
      }
      if (!automatic && canNotify()) showToast(t('toast.docker.checkFailedToast', { message: errMsg }))
      return false
    }
    let availableCount = 0
    let errorCount = 0
    for (const [cid, info] of Object.entries(data.results)) {
      store.dockerUpdateStatus[`${hostId}/${cid}`] = info
      if (info.status === 'update_available') availableCount++
      else if (info.status === 'error') errorCount++
    }
    for (const cid of targetIds) {
      if (!data.results[cid]) {
        delete store.dockerUpdateStatus[`${hostId}/${cid}`]
      }
    }
    if (canNotify() && (!automatic || availableCount > 0)) {
      if (containerId) {
        const single = data.results[containerId]
        if (single?.status === 'update_available') showToast(t('toast.docker.newImage'))
        else if (single?.status === 'up_to_date') showToast(t('toast.docker.upToDate'))
        else if (single?.message) showToast(single.message)
      } else if (availableCount > 0) {
        showToast(t('toast.docker.checkDoneAvailable', { n: availableCount }))
      } else if (errorCount > 0) {
        showToast(t('toast.docker.checkDoneWithErrors', { n: errorCount }))
      } else {
        showToast(t('toast.docker.checkDoneAllCurrent'))
      }
    }
    return true
  } catch {
    for (const cid of targetIds) {
      store.dockerUpdateStatus[`${hostId}/${cid}`] = { status: 'error', message: t('toast.docker.timeout') }
    }
    if (!automatic && canNotify()) showToast(t('toast.docker.checkRetry'))
    return false
  } finally {
    if (!containerId) store.dockerCheckingHosts.delete(hostId)
  }
}

export async function updateDockerContainer(containerId: string, containerName: string, sudo = false): Promise<boolean> {
  const hostId = store.activeHostId
  if (!hostId) return false
  const key = `${hostId}/${containerId}`
  if (store.dockerContainerActions[key]) return false
  store.dockerContainerActions[key] = 'update'
  try {
    const res = await fetch(
      `http://127.0.0.1:8000/api/v1/ssh/docker/${encodeURIComponent(hostId)}/containers/${encodeURIComponent(containerId)}/update`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sudo })
      }
    )
    const data: DockerUpdateResponse = await res.json()
    if (!res.ok || data.status !== 'ok') {
      showToast(data.message || data.detail || t('toast.docker.updateFailed', { name: containerName }))
      return false
    }
    if (data.updated && data.newContainerId) {
      delete store.dockerUpdateStatus[key]
      store.dockerUpdateStatus[`${hostId}/${data.newContainerId}`] = {
        status: 'up_to_date',
        message: t('toast.docker.updated')
      }
    } else if (data.updated === false) {
      store.dockerUpdateStatus[key] = {
        status: 'up_to_date',
        message: data.message || t('toast.docker.alreadyLatest')
      }
    }
    showToast(data.message || t('toast.docker.updateDone', { name: containerName }))
    if (store.activeHostId === hostId) await inspectHost(hostId)
    return true
  } catch {
    showToast(t('toast.docker.updateUnconfirmed', { name: containerName }))
    return false
  } finally {
    delete store.dockerContainerActions[key]
  }
}

export async function controlSystemdService(serviceName: string, action: SystemdServiceAction, sudo = false): Promise<boolean> {
  const hostId = store.activeHostId
  if (!hostId) return false
  const verbKeys: Record<string, MessageKey> = {
    start: 'systemd.verb.start',
    stop: 'systemd.verb.stop',
    restart: 'systemd.verb.restart'
  }
  const verb = t(verbKeys[action])
  const key = `${hostId}/${serviceName}`
  if (store.systemdServiceActions[key]) return false
  store.systemdServiceActions[key] = action
  try {
    const res = await fetch(
      `http://127.0.0.1:8000/api/v1/ssh/systemd/${encodeURIComponent(hostId)}/services/${encodeURIComponent(serviceName)}/action`,
      { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, sudo }) }
    )
    const data: SystemdActionResponse = await res.json()
    if (!res.ok || data.status !== 'ok') {
      showToast(t('toast.systemd.actionFailed', { action: verb, message: data.message || data.detail || t('toast.backendError') }))
      return false
    }
    const doneKeys: Record<string, MessageKey> = {
      start: 'toast.systemd.started',
      stop: 'toast.systemd.stopped',
      restart: 'toast.systemd.restarted'
    }
    showToast(data.message || t(doneKeys[action]))
    if (store.activeHostId === hostId) await inspectHost(hostId)
    return true
  } catch {
    showToast(t('toast.systemd.unconfirmed', { action: verb }))
    return false
  } finally {
    delete store.systemdServiceActions[key]
  }
}

export async function createFirewallRule(payload: FirewallRuleCreatePayload): Promise<boolean> {
  const hostId = store.activeHostId
  if (!hostId || store.firewallMutating) return false
  store.firewallMutating = true
  try {
    const res = await fetch(
      `http://127.0.0.1:8000/api/v1/ssh/firewall/${encodeURIComponent(hostId)}/rules`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }
    )
    const data: FirewallActionResponse = await res.json().catch(() => ({ status: 'error' }))
    if (!res.ok || data.status !== 'ok') {
      showToast(t('toast.firewall.addFailed', { message: data.message || data.detail || `HTTP ${res.status}` }))
      return false
    }
    showToast(data.message || t('toast.firewall.added'))
    if (store.activeHostId === hostId) await inspectHost(hostId)
    return true
  } catch {
    showToast(t('toast.firewall.addUnconfirmed'))
    return false
  } finally {
    store.firewallMutating = false
  }
}

export async function deleteFirewallRule(rule: FirewallRuleItem, sudo = false): Promise<boolean> {
  const hostId = store.activeHostId
  if (!hostId || store.firewallDeletingId) return false
  store.firewallDeletingId = rule.id
  const payload: FirewallRuleDeletePayload = {
    port: rule.port,
    protocol: rule.protocol,
    sourceCidr: rule.sourceCidr,
    action: rule.action,
    ruleNumber: rule.ruleNumber,
    backend: rule.backend ?? currentHost.value.firewallBackend,
    sudo
  }
  try {
    const res = await fetch(
      `http://127.0.0.1:8000/api/v1/ssh/firewall/${encodeURIComponent(hostId)}/rules/delete`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }
    )
    const data: FirewallActionResponse = await res.json().catch(() => ({ status: 'error' }))
    if (!res.ok || data.status !== 'ok') {
      showToast(t('toast.firewall.deleteFailed', { message: data.message || data.detail || `HTTP ${res.status}` }))
      return false
    }
    showToast(data.message || t('toast.firewall.deleted'))
    if (store.activeHostId === hostId) await inspectHost(hostId)
    return true
  } catch {
    showToast(t('toast.firewall.deleteUnconfirmed'))
    return false
  } finally {
    store.firewallDeletingId = ''
  }
}

export async function removeDockerContainer(containerName: string, force = false, removeVolumes = false): Promise<boolean> {
  const hostId = store.activeHostId
  try {
    const res = await fetch(
      `http://127.0.0.1:8000/api/v1/ssh/docker/${encodeURIComponent(hostId)}/containers/${encodeURIComponent(containerName)}?force=${force}&remove_volumes=${removeVolumes}`,
      { method: 'DELETE' }
    )
    const data = await res.json()
    if (data.status === 'ok') {
      store.dockerContainers = store.dockerContainers.filter(c => c.name !== containerName)
      showToast(data.message || t('toast.docker.deleted', { name: containerName }))
      return true
    }
    showToast(t('toast.docker.deleteFailed', { message: data.message || data.detail || t('toast.unknownError') }))
  } catch (e) {
    showToast(t('toast.docker.deleteFailed', { message: (e as Error).message }))
  }
  return false
}

// 校验服务器与请求序号，防止过期巡检覆盖当前计划任务和容器列表。
let inspectionRequestVersion = 0
let shellHistoryRequestVersion = 0

function beginInspectionLoad(hostId: string): number {
  if (store.activeHostId !== hostId) return -1
  inspectionProcessVersion = ++processRequestVersion
  ++shellHistoryRequestVersion
  store.processesLoading = true
  store.cronTasksLoading = true
  store.cronTasksError = ''
  store.dockerContainersLoading = true
  store.dockerContainersError = ''
  store.systemdServicesLoading = true
  store.systemdServicesError = ''
  store.firewallRulesLoading = true
  store.firewallRulesError = ''
  store.shellHistoryLoading = true
  store.shellHistoryError = ''
  return ++inspectionRequestVersion
}

function finishInspectionLoad(
  hostId: string,
  version: number,
  data?: {
    status?: string
    cronTasks?: CronTaskItem[]
    dockerContainers?: DockerContainerItem[]
    systemdServices?: SystemdServiceItem[]
    firewallRules?: FirewallRuleItem[]
    processes?: ProcessItem[]
    processesError?: string
    shellHistory?: string[]
    shellHistorySource?: string
    message?: string
    timezone?: ServerTimezone
  }
) {
  if (version !== inspectionRequestVersion || store.activeHostId !== hostId) return
  if (inspectionProcessVersion === processRequestVersion) {
    store.processesLoading = false
    if (data?.status === 'ok' && Array.isArray(data.processes) && !data.processesError) {
      store.processes = data.processes
      store.processesError = ''
    } else {
      store.processes = []
      store.processesError = data?.processesError || data?.message || t('toast.load.processes')
    }
  }
  store.cronTasksLoading = false
  // 时区随巡检回包更新；回包缺失说明本次未取到，回落为未知，避免沿用上一台主机的时区。
  store.serverTimezone = data?.timezone?.utcOffset ? data.timezone : null
  if (data?.status === 'ok' && Array.isArray(data.cronTasks)) {
    store.cronTasks = data.cronTasks
    store.cronTasksError = ''
  } else {
    store.cronTasks = []
    store.cronTasksError = data?.message || t('toast.load.cron')
  }
  store.dockerContainersLoading = false
  if (data?.status === 'ok' && Array.isArray(data.dockerContainers)) {
    store.dockerContainers = data.dockerContainers
    store.dockerContainersError = ''
  } else {
    store.dockerContainers = []
    store.dockerContainersError = data?.message || t('toast.load.docker')
  }
  store.systemdServicesLoading = false
  if (data?.status === 'ok' && Array.isArray(data.systemdServices)) {
    store.systemdServices = data.systemdServices
    store.systemdServicesError = ''
  } else {
    store.systemdServices = []
    store.systemdServicesError = data?.message || t('toast.load.systemd')
  }
  store.firewallRulesLoading = false
  if (data?.status === 'ok' && Array.isArray(data.firewallRules)) {
    store.firewallRules = data.firewallRules.map((rule) => {
      if (rule.listeningProcess) return rule
      const portNum = Number(rule.port)
      if (!Number.isInteger(portNum)) return rule
      const matched = store.processes.find(
        (p) => p.listenPort === portNum && (rule.protocol === 'any' || !p.protocol || p.protocol === rule.protocol)
      )
      if (!matched) return rule
      return {
        ...rule,
        listeningProcess: {
          pid: matched.pid,
          name: matched.name,
          type: matched.dockerContainerId ? 'docker' : 'process',
          targetId: matched.dockerContainerId
        }
      }
    })
    store.firewallRulesError = ''
  } else {
    store.firewallRules = []
    store.firewallRulesError = data?.message || t('toast.load.firewall')
  }
  store.shellHistoryLoading = false
  if (data?.status === 'ok' && Array.isArray(data.shellHistory)) {
    store.rawHistoryLines = data.shellHistory
    store.shellHistorySource = data.shellHistorySource || ''
    store.shellHistoryError = ''
  } else {
    store.rawHistoryLines = []
    store.shellHistorySource = ''
    store.shellHistoryError = data?.message || t('toast.load.shellHistory')
  }
}

export async function refreshShellHistory(hostId = store.activeHostId): Promise<boolean> {
  if (!hostId) {
    store.rawHistoryLines = []
    store.shellHistorySource = ''
    store.shellHistoryError = t('toast.load.shellHistoryNoHost')
    store.shellHistoryLoading = false
    return false
  }
  const reqVersion = ++shellHistoryRequestVersion
  store.shellHistoryLoading = true
  store.shellHistoryError = ''
  try {
    const res = await fetch(`http://127.0.0.1:8000/api/v1/ssh/history/${encodeURIComponent(hostId)}`)
    const data = await res.json().catch(() => ({})) as Partial<ShellHistoryResponse> & { detail?: string }
    if (reqVersion !== shellHistoryRequestVersion || store.activeHostId !== hostId) return false
    store.shellHistoryLoading = false
    if (!res.ok || data.status !== 'ok' || !Array.isArray(data.shellHistory)) {
      store.shellHistoryError = data.message || data.detail || t('toast.load.shellHistoryFailed', { status: res.status })
      return false
    }
    store.rawHistoryLines = data.shellHistory
    store.shellHistorySource = data.shellHistorySource || ''
    store.shellHistoryError = ''
    return true
  } catch {
    if (reqVersion !== shellHistoryRequestVersion || store.activeHostId !== hostId) return false
    store.shellHistoryLoading = false
    store.shellHistoryError = t('toast.load.shellHistoryOffline')
    return false
  }
}

type CronTaskMutationResult = {
  status?: string
  message?: string
  detail?: string
  task?: CronTaskItem
  exit_code?: number
  output?: string
}

async function cronMutationRequest(path: string, body?: Record<string, unknown>): Promise<CronTaskMutationResult | null> {
  try {
    const res = await fetch(`http://127.0.0.1:8000${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      ...(body ? { body: JSON.stringify(body) } : {})
    })
    const data = await res.json().catch(() => ({})) as CronTaskMutationResult
    if (!res.ok || data.status !== 'ok') {
      showToast(data.message || data.detail || t('toast.cron.actionFailed', { status: res.status }))
      return null
    }
    return data
  } catch {
    showToast(t('toast.cron.offline'))
    return null
  }
}

export async function createCronTask(payload: { title: string; expression: string; command: string }): Promise<boolean> {
  const hostId = store.activeHostId
  if (!hostId) return false
  const data = await cronMutationRequest(`/api/v1/ssh/cron/${encodeURIComponent(hostId)}/tasks`, payload)
  if (!data) return false
  showToast(data.message || t('toast.cron.written'))
  await inspectHost(hostId)
  return true
}

export async function setCronTaskEnabled(task: CronTaskItem, enabled: boolean): Promise<boolean> {
  const hostId = store.activeHostId
  if (!hostId) return false
  const data = await cronMutationRequest(
    `/api/v1/ssh/cron/${encodeURIComponent(hostId)}/tasks/${encodeURIComponent(task.id)}/enabled`,
    { enabled }
  )
  if (!data) return false
  showToast(data.message || (enabled ? t('toast.cron.enabled') : t('toast.cron.disabled')))
  await inspectHost(hostId)
  return true
}

export async function runCronTask(task: CronTaskItem): Promise<boolean> {
  const hostId = store.activeHostId
  if (!hostId) return false
  const data = await cronMutationRequest(
    `/api/v1/ssh/cron/${encodeURIComponent(hostId)}/tasks/${encodeURIComponent(task.id)}/run`
  )
  if (!data) return false
  const exitCode = data.exit_code ?? data.task?.lastExitCode
  showToast(exitCode === 0
    ? t('toast.cron.dryRunOk', { title: task.title })
    : t('toast.cron.dryRunExit', { code: exitCode ?? t('toast.cron.exitUnknown'), title: task.title }))
  await inspectHost(hostId)
  return exitCode === 0
}

export async function inspectHost(hostId: string) {
  const host = store.hosts.find((h) => h.id === hostId)
  if (!host) return
  const inspectionVersion = beginInspectionLoad(hostId)

  try {
    const res = await fetch(`http://127.0.0.1:8000/api/v1/ssh/inspect/${encodeURIComponent(hostId)}`)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = await res.json()
    finishInspectionLoad(hostId, inspectionVersion, data)
    if (data.status === 'ok' || data.status === 'partial') {
      // 1. 同步健康与系统性能指标
      if (data.metrics && data.metrics.status === 'online') {
        applyHostMetrics(host, data.metrics)
      }

      // 2. 若是当前正在操作的主机，深度实装所有页面含有的真实数据
      if (store.activeHostId === hostId) {
        if (data.cwd && !host.currentCwd) {
          host.currentCwd = data.cwd
        }
        if (Array.isArray(data.files) && data.files.length > 0) {
          if (!host.currentCwd || host.currentCwd === data.cwd) {
            store.files = data.files
          }
        }
      }
    }
  } catch {
    finishInspectionLoad(hostId, inspectionVersion)
  }
}

export async function probeHost(hostId: string) {
  const host = store.hosts.find((h) => h.id === hostId)
  if (!host) return
  showToast(t('toast.host.probingOne', { name: host.name }))
  host.powerStatus = 'checking'
  const inspectionVersion = beginInspectionLoad(hostId)

  try {
    const res = await fetch(`http://127.0.0.1:8000/api/v1/ssh/probe/${encodeURIComponent(hostId)}`, {
      method: 'POST'
    })
    if (res.ok) {
      const probeRes = await res.json()
      finishInspectionLoad(hostId, inspectionVersion, probeRes.inspection)
      host.powerStatus = probeRes.online ? 'online' : 'offline'
      host.pingMs = probeRes.rtt_ms ?? undefined
      host.sshBanner = probeRes.banner ?? undefined
      host.probeMessage = probeRes.message
      host.lastProbedAt = probeRes.timestamp ? probeRes.timestamp * 1000 : Date.now()
      if (probeRes.online) {
        host.status = 'online'
      } else {
        host.status = 'offline'
      }

      // 识别是否因密码不对或认证失败而未接通
      const isAuthFailed = Boolean(
        probeRes.auth_failed ||
        (probeRes.inspection && (probeRes.inspection.status === 'auth_failed' || probeRes.inspection.auth_failed))
      )
      host.authKind = probeRes.auth_kind
      host.authFailed = isAuthFailed
      if (isAuthFailed) {
        host.authMessage = probeRes.auth_message || probeRes.inspection?.message || t('hosts.authDenied')
        host.status = 'warning'
        host.metricsStatus = 'error'
      } else {
        host.authMessage = undefined
      }

      const authMethod = probeRes.auth_method || probeRes.inspection?.auth_method
      // 动态根据探测/认证结果更新卡片标签 (将“免密/密码认证”更名为“密码认证”或“默认密钥”)
      updateHostAuthTags(host, authMethod)

      // 若后端已返回全页面深度探测数据
      if (!isAuthFailed && probeRes.inspection && (probeRes.inspection.status === 'ok' || probeRes.inspection.status === 'partial')) {
        const insp = probeRes.inspection
        if (insp.metrics && insp.metrics.status === 'online') {
          applyHostMetrics(host, insp.metrics)
        }

        if (store.activeHostId === hostId) {
          if (insp.cwd && !host.currentCwd) host.currentCwd = insp.cwd
          if (Array.isArray(insp.files) && insp.files.length > 0) {
            if (!host.currentCwd || host.currentCwd === insp.cwd) {
              store.files = insp.files
            }
          }
        }
      } else if (!isAuthFailed && host.powerStatus === 'online') {
        await inspectHost(hostId)
      }
    } else {
      finishInspectionLoad(hostId, inspectionVersion)
    }
  } catch {
    finishInspectionLoad(hostId, inspectionVersion)
  }

  // 状态反馈提示
  if (host.authFailed) {
    showToast(t('toast.host.probeAuthFailed', { name: host.name }))
  } else if (host.powerStatus === 'online') {
    // os 参数自带分隔符，为空串时整段消失，避免出现悬空的「 · 」
    showToast(
      t('toast.host.probeOk', {
        name: host.name,
        ms: host.pingMs || 0,
        cpu: host.cpuUsage ?? '--',
        os: host.os ? ` · ${host.os}` : ''
      })
    )
  } else {
    host.metricsStatus = 'error'
    showToast(t('toast.host.probeOffline', { name: host.name }))
  }
}

// 为主机更新 SSH 密码凭证并重新验证连接
export async function updateHostPassword(hostId: string, password: string): Promise<boolean> {
  const host = store.hosts.find((h) => h.id === hostId)
  if (!host) return false

  showToast(t('toast.host.passwordChecking', { name: host.name }))
  try {
    const res = await fetch(`http://127.0.0.1:8000/api/v1/ssh/credentials/${encodeURIComponent(hostId)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password, kind: host.authKind })
    })
    if (!res.ok) {
      showToast(t('toast.host.passwordBackend'))
      return false
    }
    const data = await res.json()
    if (data.auth_failed) {
      host.authKind = data.auth_kind
      host.authFailed = true
      host.authMessage = data.auth_message || t('hosts.password.wrong')
      showToast(t('toast.host.passwordRejected'))
      return false
    }

    if (data.inspection?.status === 'error') {
      showToast(data.inspection.message || t('toast.host.passwordBackend'))
      return false
    }
    // 认证通过
    host.authFailed = false
    host.authMessage = undefined
    host.powerStatus = 'online'
    host.status = 'online'
    host.authKind = undefined
    host.hasCustomPassword = data.auth_method === 'password'
    updateHostAuthTags(host, data.auth_method, host.hasCustomPassword)
    showToast(t('toast.host.passwordOk', { name: host.name }))

    // 重新探测全量数据
    await probeHost(hostId)
    return true
  } catch {
    showToast(t('toast.host.passwordSubmitFailed'))
    return false
  }
}

export function refreshCurrentHostMetrics() {
  if (store.activeHostId) {
    return fetchHostMetrics(store.activeHostId)
  }
}

export function startMetricsPolling(interval = METRICS_POLL_INTERVAL_MS) {
  if (metricsTimer) clearInterval(metricsTimer)
  refreshCurrentHostMetrics()
  metricsTimer = setInterval(() => {
    if (typeof document !== 'undefined' && document.hidden) return
    refreshCurrentHostMetrics()
  }, interval)
}

export function stopMetricsPolling() {
  if (metricsTimer) {
    clearInterval(metricsTimer)
    metricsTimer = null
  }
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      refreshCurrentHostMetrics()
    }
  })
}

watch(
  () => store.activeHostId,
  (newId) => {
    ++inspectionRequestVersion
    ++processRequestVersion
    ++processHostVersion
    ++fileDirectoryRequestVersion
    ++diskUsageRequestVersion
    ++singleDirSizeHostVersion
    store.files = []
    store.filesError = ''
    store.filesLoading = false
    clearDirectoryDiskUsage()
    store.dirSizes = {}
    store.calculatingDirs = []
    store.processes = []
    store.processesError = ''
    store.processesLoading = !!newId
    store.cronTasks = []
    store.cronTasksError = ''
    store.cronTasksLoading = !!newId
    store.serverTimezone = null
    store.dockerContainers = []
    store.dockerContainersError = ''
    store.dockerContainersLoading = !!newId
    store.systemdServices = []
    store.systemdServicesError = ''
    store.systemdServicesLoading = !!newId
    store.firewallRules = []
    store.firewallRulesError = ''
    store.firewallRulesLoading = !!newId
    ++shellHistoryRequestVersion
    store.rawHistoryLines = []
    store.shellHistorySource = ''
    store.shellHistoryError = ''
    store.shellHistoryLoading = !!newId
    if (newId) void inspectHost(newId)
  },
  { flush: 'sync' }
)

watch(
  () => store.activeHostId,
  (newId) => {
    if (newId) {
      refreshCurrentHostMetrics()
      const h = store.hosts.find((x) => x.id === newId)
      fetchRemoteDirectory(h?.currentCwd || '~')
    } else {
      stopMetricsPolling()
    }
  }
)

// 自动在客户端初始化时加载本地 ~/.ssh/config
if (typeof window !== 'undefined') {
  loadSshHostsFromBackend()
}

let fileDirectoryRequestVersion = 0
let diskUsageRequestVersion = 0
let singleDirSizeHostVersion = 0

function clearDirectoryDiskUsage() {
  store.dirDiskUsage.loading = false
  store.dirDiskUsage.cwd = ''
  store.dirDiskUsage.totalBytes = 0
  store.dirDiskUsage.items = []
}

// 实时从远端服务器拉取指定目录的文件列表
export async function fetchRemoteDirectory(path?: string): Promise<boolean> {
  const hostId = store.activeHostId
  if (!hostId) return false

  const targetPath = path || currentHost.value.currentCwd || '~'
  const requestVersion = ++fileDirectoryRequestVersion
  store.filesLoading = true
  store.filesError = ''
  if (targetPath !== currentHost.value.currentCwd) {
    clearDirectoryDiskUsage()
  }

  try {
    const url = `http://127.0.0.1:8000/api/v1/ssh/files/${encodeURIComponent(hostId)}/list?path=${encodeURIComponent(targetPath)}&show_hidden=${store.showHiddenFiles}`
    const res = await fetch(url)
    if (requestVersion !== fileDirectoryRequestVersion || store.activeHostId !== hostId) return false
    if (!res.ok) {
      store.filesError = t('files.error.listHttp', { status: res.status })
      return false
    }
    const data = await res.json()
    if (requestVersion !== fileDirectoryRequestVersion || store.activeHostId !== hostId) return false
    if (data.status === 'ok') {
      currentHost.value.currentCwd = data.cwd || targetPath
      store.files = Array.isArray(data.files) ? data.files : []
      return true
    } else {
      store.filesError = data.message || t('files.error.accessPath', { path: targetPath })
      showToast(store.filesError)
      return false
    }
  } catch {
    if (requestVersion === fileDirectoryRequestVersion && store.activeHostId === hostId) {
      store.filesError = t('files.error.backendOffline')
    }
    return false
  } finally {
    if (requestVersion === fileDirectoryRequestVersion && store.activeHostId === hostId) {
      store.filesLoading = false
    }
  }
}

// 实时分析远端目录各子项体积占用 (ncdu) 并批量更新目录大小映射
export async function fetchDirectoryDiskUsage(path?: string) {
  const hostId = store.activeHostId
  if (!hostId) return

  const targetPath = path || currentHost.value.currentCwd || '~'
  const requestVersion = ++diskUsageRequestVersion
  store.dirDiskUsage.loading = true
  try {
    const url = `http://127.0.0.1:8000/api/v1/ssh/files/${encodeURIComponent(hostId)}/du?path=${encodeURIComponent(targetPath)}`
    const res = await fetch(url)
    if (requestVersion !== diskUsageRequestVersion || store.activeHostId !== hostId) return
    if (!res.ok) return
    const data = await res.json()
    if (requestVersion !== diskUsageRequestVersion || store.activeHostId !== hostId) return
    if (data.status === 'ok') {
      const resolvedCwd = data.cwd || targetPath
      if (currentHost.value.currentCwd && resolvedCwd !== currentHost.value.currentCwd) return
      store.dirDiskUsage.cwd = resolvedCwd
      store.dirDiskUsage.totalBytes = data.totalBytes || 0
      store.dirDiskUsage.items = Array.isArray(data.items) ? data.items : []
      if (data.dirSizes && typeof data.dirSizes === 'object') {
        Object.assign(store.dirSizes, data.dirSizes)
      }
    }
  } catch {
    // ignore
  } finally {
    if (requestVersion === diskUsageRequestVersion && store.activeHostId === hostId) {
      store.dirDiskUsage.loading = false
    }
  }
}

// 单独测算某个特定文件夹的真实磁盘占用 (du -sb)
export async function fetchSingleDirSize(dirPath: string, sudo = false): Promise<number | null> {
  const hostId = store.activeHostId
  if (!hostId || !dirPath) return null

  const hostVersion = singleDirSizeHostVersion
  if (!store.calculatingDirs.includes(dirPath)) {
    store.calculatingDirs.push(dirPath)
  }

  try {
    const res = await fetch(`http://127.0.0.1:8000/api/v1/ssh/files/${encodeURIComponent(hostId)}/single-dir-size`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: dirPath, sudo })
    })
    if (hostVersion !== singleDirSizeHostVersion || store.activeHostId !== hostId) return null
    if (!res.ok) return null
    const data = await res.json()
    if (hostVersion !== singleDirSizeHostVersion || store.activeHostId !== hostId) return null
    if (data.status === 'ok' && typeof data.sizeBytes === 'number') {
      store.dirSizes[dirPath] = data.sizeBytes
      return data.sizeBytes
    }
  } catch {
    // ignore
  } finally {
    if (hostVersion === singleDirSizeHostVersion && store.activeHostId === hostId) {
      const idx = store.calculatingDirs.indexOf(dirPath)
      if (idx !== -1) {
        store.calculatingDirs.splice(idx, 1)
      }
    }
  }
  return null
}

// 打开内置代码/配置编辑器抽屉并从远端服务器读取真实文件内容
export async function openFileInEditor(filePath: string, reloadServiceHint = '') {
  const hostId = store.activeHostId
  const existing = store.files.find((f) => f.path === filePath)

  store.editorDrawer.filePath = filePath
  store.editorDrawer.sudoWrite =
    filePath.startsWith('/etc') || filePath.startsWith('/lib') || filePath.startsWith('/usr')
  store.editorDrawer.reloadServiceHint = reloadServiceHint
  store.editorDrawer.open = true

  if (!hostId) {
    store.editorDrawer.content = existing?.content ?? ''
    return
  }

  store.editorDrawer.loading = true
  try {
    const url = `http://127.0.0.1:8000/api/v1/ssh/files/${encodeURIComponent(hostId)}/content?path=${encodeURIComponent(filePath)}`
    const res = await fetch(url)
    if (res.ok) {
      const data = await res.json()
      if (data.status === 'ok') {
        store.editorDrawer.content = data.content ?? ''
        if (data.usedSudo) {
          store.editorDrawer.sudoWrite = true
        }
        if (existing) {
          existing.content = data.content
          if (data.permissions) existing.permissions = data.permissions
          if (data.octal) existing.octal = data.octal
          if (data.modifiedAt) existing.modifiedAt = data.modifiedAt
        }
        return
      } else {
        showToast(data.message || t('files.toast.readFailed', { path: filePath }))
        if (data.isBinary) {
          store.editorDrawer.open = false
          return
        }
      }
    }
  } catch {
    showToast(t('files.toast.fetchFailedCached'))
  } finally {
    store.editorDrawer.loading = false
  }

  store.editorDrawer.content =
    existing?.content ??
    t('editor.stubHeader', {
      path: filePath,
      host: currentHost.value.name,
      ip: currentHost.value.ip
    })
}

// 将内置代码编辑器中的内容写回远端服务器
export async function saveRemoteFileContent(): Promise<boolean> {
  const hostId = store.activeHostId
  const filePath = store.editorDrawer.filePath
  if (!filePath) return false

  if (!hostId) {
    showToast(t('files.toast.noHostSave'))
    return false
  }

  store.editorDrawer.saving = true
  try {
    const res = await fetch(
      `http://127.0.0.1:8000/api/v1/ssh/files/${encodeURIComponent(hostId)}/content`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          path: filePath,
          content: store.editorDrawer.content,
          sudo_write: store.editorDrawer.sudoWrite
        })
      }
    )
    const data = await res.json()
    if (res.ok && data.status === 'ok') {
      const existing = store.files.find((f) => f.path === filePath)
      if (existing) {
        existing.content = store.editorDrawer.content
        if (data.file) {
          existing.sizeBytes = data.file.sizeBytes
          existing.permissions = data.file.permissions
          existing.octal = data.file.octal
          existing.modifiedAt = data.file.modifiedAt
        }
      }
      showToast(data.message || t('files.toast.saved', { path: filePath }))
      fetchRemoteDirectory(currentHost.value.currentCwd)
      return true
    } else {
      showToast(data.message || t('files.toast.saveFailed', { path: filePath }))
      return false
    }
  } catch {
    showToast(t('files.toast.saveBackendUnreachable'))
    return false
  } finally {
    store.editorDrawer.saving = false
  }
}

// 记录界面触发的命令，并按需切换至工作台；此函数不发送 SSH 命令
export function executeTerminalCommand(cmd: string, switchToWorkbench = false) {
  const trimmed = cmd.trim()
  if (!trimmed) return

  // 检测 cd 切换目录并联动文件管理器
  if (trimmed.startsWith('cd ')) {
    const targetDir = trimmed.slice(3).trim().split(/\s+/)[0]
    if (targetDir.startsWith('/') || targetDir.startsWith('~')) {
      currentHost.value.currentCwd = targetDir
      fetchRemoteDirectory(targetDir)
    }
  }

  store.rawHistoryLines.unshift(trimmed)

  if (switchToWorkbench) {
    store.activePage = 'P1_WORKBENCH'
  }

  showToast(t('toast.terminal.executed', { command: trimmed }))
}

// 将自动提炼的候选模板一键转正加入「常用命令库」
export function promoteClusterToSnippet(cluster: ExtractedCommandCluster) {
  const newSnippet: SavedSnippet = {
    id: `snip-${Date.now()}`,
    title: cluster.proposedTitle,
    category: cluster.proposedCategory,
    commandTemplate: cluster.proposedTemplate,
    description: t('toast.command.derived', { n: cluster.occurrenceCount }),
    variables: cluster.variables,
    scope: 'global',
    usageCount: cluster.occurrenceCount,
    source: 'auto-extracted'
  }
  store.savedSnippets.unshift(newSnippet)
  showToast(t('toast.command.promoted', { title: cluster.proposedTitle }))
}

// 计算当前实际渲染的主题 ('light' | 'dark')
export const resolvedColorScheme = computed<'light' | 'dark'>(() => {
  if (store.colorSchemePref === 'light' || store.colorSchemePref === 'dark') {
    return store.colorSchemePref
  }
  return store.systemIsDark ? 'dark' : 'light'
})

// 同步更新 <meta name="color-scheme"> 与 localStorage (遵循 dark-mode-toggle 指南)
export function applyColorSchemeMeta(scheme: 'light dark' | 'light' | 'dark') {
  store.colorSchemePref = scheme
  if (typeof document !== 'undefined') {
    const meta = document.querySelector('meta[name="color-scheme"]')
    if (meta) {
      meta.setAttribute('content', scheme)
    }
  }
  try {
    if (scheme === 'light dark') {
      localStorage.removeItem('color-scheme')
    } else {
      localStorage.setItem('color-scheme', scheme)
    }
  } catch {
    // 忽略隐私模式 localStorage 异常，保持页面主题正常生效
  }
}

// 顶栏三态图标循环切换：白天模式 (light) -> 夜间模式 (dark) -> 自动模式/跟随系统 (light dark)
export function toggleColorScheme() {
  const current = store.colorSchemePref
  const next: 'light' | 'dark' | 'light dark' =
    current === 'light' ? 'dark' : current === 'dark' ? 'light dark' : 'light'

  applyColorSchemeMeta(next)

  if (next === 'light') {
    showToast(t('toast.theme.switchedLight'))
  } else if (next === 'dark') {
    showToast(t('toast.theme.switchedDark'))
  } else {
    showToast(t('toast.theme.switchedAuto', {
      period: store.systemIsDark ? t('toast.theme.periodDark') : t('toast.theme.periodLight')
    }))
  }
}

// 显式指定三态外观 ('light' | 'dark' | 'light dark')
export function setExplicitColorScheme(scheme: 'light dark' | 'light' | 'dark') {
  applyColorSchemeMeta(scheme)
  const label =
    scheme === 'light'
      ? t('toast.theme.labelLight')
      : scheme === 'dark'
        ? t('toast.theme.labelDark')
        : t('toast.theme.labelAuto', {
            period: store.systemIsDark ? t('toast.theme.periodCurrentDark') : t('toast.theme.periodCurrentLight')
          })
  showToast(t('toast.theme.set', { label }))
}

// 初始化媒体查询与跨标签页 storage 监听（绝不在系统偏好变化时清除用户已固定的存储值）
if (typeof window !== 'undefined') {
  try {
    const saved = localStorage.getItem('color-scheme')
    if (saved === 'light' || saved === 'dark') {
      store.colorSchemePref = saved
    }
  } catch {
    // ignore
  }

  if (typeof window.matchMedia === 'function') {
    const mql = window.matchMedia('(prefers-color-scheme: dark)')
    mql.addEventListener('change', (e) => {
      store.systemIsDark = e.matches
    })
  }

  window.addEventListener('storage', (e) => {
    if (e.key === 'color-scheme') {
      const next =
        e.newValue === 'light' || e.newValue === 'dark' ? e.newValue : 'light dark'
      store.colorSchemePref = next
      const meta = document.querySelector('meta[name="color-scheme"]')
      if (meta) {
        meta.setAttribute('content', next)
      }
    }
  })
}
