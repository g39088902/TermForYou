<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import type { ProcessItem, ProcessSignal } from '@/types'
import { t } from '@/i18n'
import {
  store,
  currentHost,
  navigateWithContext,
  signalProcess,
  refreshProcesses
} from '@/stores/workbenchStore'
import {
  Activity,
  Cpu,
  HardDrive,
  Search,
  ShieldAlert,
  ShieldCheck,
  FolderOpen,
  Cog,
  Container,
  Skull,
  RefreshCw,
  ArrowUp,
  ArrowDown,
  HardDriveDownload,
  HardDriveUpload,
  Database
} from 'lucide-vue-next'

const searchQuery = ref('')
const onlyListeningPorts = ref(false)

function formatSpeed(kbps?: number): string {
  if (!kbps || kbps <= 0) return '0.00 KB/s'
  if (kbps >= 1024 * 1024) {
    return `${(kbps / (1024 * 1024)).toFixed(2)} GB/s`
  }
  if (kbps >= 1024) {
    return `${(kbps / 1024).toFixed(2)} MB/s`
  }
  return `${kbps.toFixed(1)} KB/s`
}

const filteredProcesses = computed(() => {
  return store.processes.filter((p) => {
    if (onlyListeningPorts.value && !p.listenPort) return false
    const q = searchQuery.value.trim().toLowerCase()
    if (!q) return true
    return (
      p.name.toLowerCase().includes(q) ||
      p.cmdline.toLowerCase().includes(q) ||
      String(p.pid).includes(q) ||
      String(p.listenPort ?? '').includes(q)
    )
  })
})

const processSudo = ref(false)
watch(() => store.activeHostId, () => { processSudo.value = false })
let refreshTimer: ReturnType<typeof setInterval> | undefined

const memoryBreakdown = computed(() => {
  const host = currentHost.value
  const total = host?.memTotalGb ?? 0
  if (!total || total <= 0) {
    return { appPercent: 0, cachePercent: 0, appGb: undefined as number | undefined, cacheGb: undefined as number | undefined }
  }
  if (host?.memAppGb !== undefined && host?.memCacheGb !== undefined) {
    const appPercent = Math.min(100, Math.max(0, (host.memAppGb / total) * 100))
    const cachePercent = Math.min(100 - appPercent, Math.max(0, (host.memCacheGb / total) * 100))
    return { appPercent, cachePercent, appGb: host.memAppGb, cacheGb: host.memCacheGb }
  }
  const fallbackUsed = host?.memUsedGb ?? 0
  const appPercent = Math.min(100, Math.max(0, (fallbackUsed / total) * 100))
  return { appPercent, cachePercent: 0, appGb: undefined, cacheGb: undefined }
})
onMounted(() => {
  void refreshProcesses()
  refreshTimer = setInterval(() => {
    if (!document.hidden && !store.processesLoading && !Object.keys(store.processActions).length) void refreshProcesses()
  }, 5000)
})
onUnmounted(() => { if (refreshTimer) clearInterval(refreshTimer) })

function operationDisabled(proc: ProcessItem) {
  return !proc.identity || proc.pid <= 1 || proc.state === 'Z' || !!store.processActions[`${store.activeHostId}/${proc.pid}`]
}

async function sendSignal(proc: ProcessItem, signal: ProcessSignal) {
  if (operationDisabled(proc)) return
  const hostId = store.activeHostId
  const params = {
    host: currentHost.value.name,
    name: proc.name,
    pid: proc.pid,
    sudo: processSudo.value ? t('metrics.confirm.sudoNote') : ''
  }
  const message =
    signal === 'SIGKILL' ? t('metrics.confirm.kill', params) : t('metrics.confirm.stop', params)
  if (!window.confirm(message)) return
  await signalProcess(proc, signal, processSudo.value, hostId)
}

/** 窄屏表格用 CSS `content` 显示列名，必须带引号并通过 :style 绑定才能跟随语言切换。 */
const tableLabels = computed(() => ({
  '--label-2': `'${t('metrics.table.labelCpu')}'`,
  '--label-3': `'${t('metrics.table.labelPort')}'`,
  '--label-4': `'${t('metrics.table.labelCwd')}'`
}))
</script>

<template>
  <div class="p-5 space-y-5 overflow-y-auto h-full">
    <!-- 上半区：性能监控核心仪表盘 -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <!-- 1. CPU 单核矩阵与 Load Average -->
      <div class="rounded-xl bg-slate-900/90 border border-slate-800 p-4 space-y-3">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2 text-xs font-bold text-slate-100">
            <Cpu class="w-4 h-4 text-cyan-400" />
            <span>{{ t('metrics.cpuTitle') }}</span>
          </div>
          <span class="font-mono text-sm font-bold text-cyan-300">{{ currentHost.cpuUsage }}%</span>
        </div>

        <div class="grid grid-cols-4 gap-2">
          <div
            v-for="(usage, idx) in currentHost.cpuCores"
            :key="idx"
            class="p-2 rounded-lg bg-slate-950 border border-slate-800/80 space-y-1"
          >
            <div class="flex items-center justify-between text-[10px] text-slate-400 font-mono">
              <span>Core #{{ idx }}</span>
              <span :class="usage > 70 ? 'text-amber-400' : 'text-emerald-400'">{{ usage }}%</span>
            </div>
            <div class="h-1.5 rounded-full bg-slate-800 overflow-hidden">
              <div
                :class="[
                  'h-full rounded-full transition-all',
                  usage > 70 ? 'bg-amber-400' : 'bg-cyan-400'
                ]"
                :style="{ width: `${usage}%` }"
              />
            </div>
          </div>
        </div>

        <div class="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-slate-800/80 font-mono">
          <span>Load Avg (1/5/15m):</span>
          <span class="text-slate-200">{{ currentHost.loadAvg ? currentHost.loadAvg.join(' / ') : '--' }}</span>
        </div>
      </div>

      <!-- 2. 内存与 Swap 细分 -->
      <div class="rounded-xl bg-slate-900/90 border border-slate-800 p-4 space-y-3 flex flex-col justify-between">
        <div class="space-y-3">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2 text-xs font-bold text-slate-100">
              <Activity class="w-4 h-4 text-emerald-400" />
              <span>{{ t('metrics.memoryTitle') }}</span>
            </div>
            <span class="font-mono text-sm font-bold text-emerald-300">
              {{ currentHost.memUsedGb !== undefined && currentHost.memTotalGb !== undefined ? `${currentHost.memUsedGb} / ${currentHost.memTotalGb} GB` : '--' }}
            </span>
          </div>

          <div class="space-y-1.5">
            <div class="flex justify-between text-[11px] text-slate-400">
              <span>{{ t('metrics.memoryUsedLabel') }}</span>
              <span class="font-mono text-slate-200">
                {{ currentHost.memUsedGb !== undefined && currentHost.memTotalGb ? `${Math.round((currentHost.memUsedGb / currentHost.memTotalGb) * 100)}%` : '--' }}
              </span>
            </div>
            <div class="h-2.5 rounded-full bg-slate-950 border border-slate-800 overflow-hidden flex">
              <div
                class="bg-emerald-500 h-full transition-all duration-300"
                :style="{ width: `${memoryBreakdown.appPercent}%` }"
                :title="memoryBreakdown.appGb !== undefined ? t('metrics.appMemoryTitle', { gb: memoryBreakdown.appGb }) : t('metrics.appMemoryTitleBare')"
              />
              <div
                class="bg-cyan-500/60 h-full transition-all duration-300"
                :style="{ width: `${memoryBreakdown.cachePercent}%` }"
                :title="memoryBreakdown.cacheGb !== undefined ? `PageCache / Buffers: ${memoryBreakdown.cacheGb} GB` : 'PageCache / Buffers'"
              />
            </div>
            <div v-if="memoryBreakdown.appGb !== undefined && memoryBreakdown.cacheGb !== undefined" class="flex items-center justify-between text-[10px] text-slate-400 font-mono">
              <span class="inline-flex items-center gap-1.5">
                <span class="w-2 h-2 rounded-full bg-emerald-500" />
                {{ t('metrics.appMemory', { gb: memoryBreakdown.appGb }) }}
              </span>
              <span class="inline-flex items-center gap-1.5">
                <span class="w-2 h-2 rounded-full bg-cyan-500/70" />
                PageCache / Buffers {{ memoryBreakdown.cacheGb }} GB
              </span>
            </div>
          </div>

          <div class="space-y-1">
            <div class="flex justify-between text-[11px] text-slate-400">
              <span>{{ t('metrics.swapLabel') }}</span>
              <span class="font-mono text-slate-300">
                {{ currentHost.swapUsedGb !== undefined && currentHost.swapTotalGb !== undefined ? `${currentHost.swapUsedGb} / ${currentHost.swapTotalGb} GB` : '--' }}
              </span>
            </div>
            <div class="h-1.5 rounded-full bg-slate-950 border border-slate-800 overflow-hidden">
              <div
                class="bg-amber-400 h-full"
                :style="{ width: `${currentHost.swapTotalGb ? (currentHost.swapUsedGb! / currentHost.swapTotalGb) * 100 : 0}%` }"
              />
            </div>
          </div>
        </div>

        <div class="text-[11px] text-slate-400 pt-2 border-t border-slate-800/80 flex items-center justify-between">
          <span>{{ t('metrics.memoryFootnote') }}</span>
        </div>
      </div>

      <!-- 3. 磁盘挂载点与网络吞吐 (Cell 矩阵化展示) -->
      <div class="rounded-xl bg-slate-900/90 border border-slate-800 p-4 space-y-3 flex flex-col justify-between">
        <div class="space-y-2.5">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2 text-xs font-bold text-slate-100">
              <HardDrive class="w-4 h-4 text-indigo-400" />
              <span>{{ t('metrics.ioTitle') }}</span>
            </div>
            <span class="font-mono text-xs px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
              {{ t('metrics.rootPartition', { percent: currentHost.diskUsedPercent !== undefined ? `${currentHost.diskUsedPercent}%` : '--' }) }}
            </span>
          </div>

          <!-- Cell 1: 磁盘用量 / 总量与容量进度条 -->
          <div class="p-2.5 rounded-lg bg-slate-950 border border-slate-800/90 space-y-1.5">
            <div class="flex items-center justify-between text-xs">
              <div class="flex items-center gap-1.5 text-slate-300 font-medium text-[11px]">
                <Database class="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                <span>{{ t('metrics.diskUsageTitle') }}</span>
              </div>
              <div class="font-mono text-xs font-bold text-indigo-300">
                {{ currentHost.diskUsedGb !== undefined && currentHost.diskTotalGb ? `${currentHost.diskUsedGb} / ${currentHost.diskTotalGb} GB` : '--' }}
                <span class="text-[11px] font-normal text-slate-400 ml-1">({{ currentHost.diskUsedPercent ?? 0 }}%)</span>
              </div>
            </div>

            <div class="h-1.5 rounded-full bg-slate-900 border border-slate-800 overflow-hidden">
              <div
                :class="[
                  'h-full rounded-full transition-all duration-300',
                  (currentHost.diskUsedPercent ?? 0) >= 90
                    ? 'bg-rose-500'
                    : (currentHost.diskUsedPercent ?? 0) >= 75
                      ? 'bg-amber-400'
                      : 'bg-indigo-500'
                ]"
                :style="{ width: `${Math.min(100, currentHost.diskUsedPercent ?? 0)}%` }"
              />
            </div>

            <div class="flex items-center justify-between text-[10px] text-slate-400 font-mono">
              <span>{{ t('metrics.diskUsed', { value: currentHost.diskUsedGb !== undefined ? `${currentHost.diskUsedGb} GB` : '--' }) }}</span>
              <span>
                {{ t('metrics.diskAvailable', { value: currentHost.diskTotalGb !== undefined && currentHost.diskUsedGb !== undefined ? (Math.max(0, currentHost.diskTotalGb - currentHost.diskUsedGb)).toFixed(1) : '--' }) }}
              </span>
            </div>
          </div>

          <!-- Cell 2-5: 4 宫格指标 Cells (网卡上下行 + 磁盘读写) -->
          <div class="grid grid-cols-2 gap-2 text-xs font-mono">
            <!-- 1. 网卡上行 -->
            <div class="p-2 rounded-lg bg-slate-950 border border-slate-800/90 hover:border-slate-700/80 transition-colors space-y-1">
              <div class="flex items-center justify-between text-[10px] text-slate-400">
                <div class="flex items-center gap-1">
                  <ArrowUp class="w-3 h-3 text-emerald-400 shrink-0" />
                  <span>{{ t('metrics.netUp') }}</span>
                </div>
                <span class="text-[9px] text-slate-500 font-sans">{{ t('metrics.tagNetwork') }}</span>
              </div>
              <div class="text-xs font-bold text-emerald-400 font-mono truncate">
                ↑ {{ formatSpeed(currentHost.netUpKbps) }}
              </div>
            </div>

            <!-- 2. 网卡下行 -->
            <div class="p-2 rounded-lg bg-slate-950 border border-slate-800/90 hover:border-slate-700/80 transition-colors space-y-1">
              <div class="flex items-center justify-between text-[10px] text-slate-400">
                <div class="flex items-center gap-1">
                  <ArrowDown class="w-3 h-3 text-sky-400 shrink-0" />
                  <span>{{ t('metrics.netDown') }}</span>
                </div>
                <span class="text-[9px] text-slate-500 font-sans">{{ t('metrics.tagNetwork') }}</span>
              </div>
              <div class="text-xs font-bold text-sky-400 font-mono truncate">
                ↓ {{ formatSpeed(currentHost.netDownKbps) }}
              </div>
            </div>

            <!-- 3. 磁盘读取 -->
            <div class="p-2 rounded-lg bg-slate-950 border border-slate-800/90 hover:border-slate-700/80 transition-colors space-y-1">
              <div class="flex items-center justify-between text-[10px] text-slate-400">
                <div class="flex items-center gap-1">
                  <HardDriveDownload class="w-3 h-3 text-cyan-400 shrink-0" />
                  <span>{{ t('metrics.diskRead') }}</span>
                </div>
                <span class="text-[9px] text-slate-500 font-sans">I/O</span>
              </div>
              <div class="text-xs font-bold text-cyan-300 font-mono truncate">
                R: {{ formatSpeed(currentHost.diskReadKbps) }}
              </div>
            </div>

            <!-- 4. 磁盘写入 -->
            <div class="p-2 rounded-lg bg-slate-950 border border-slate-800/90 hover:border-slate-700/80 transition-colors space-y-1">
              <div class="flex items-center justify-between text-[10px] text-slate-400">
                <div class="flex items-center gap-1">
                  <HardDriveUpload class="w-3 h-3 text-amber-400 shrink-0" />
                  <span>{{ t('metrics.diskWrite') }}</span>
                </div>
                <span class="text-[9px] text-slate-500 font-sans">I/O</span>
              </div>
              <div class="text-xs font-bold text-amber-300 font-mono truncate">
                W: {{ formatSpeed(currentHost.diskWriteKbps) }}
              </div>
            </div>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] pt-2 border-t border-slate-800/80">
          <div class="flex items-center gap-1.5 text-slate-400 text-[10px] font-mono">
            <span class="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            <span>{{ t('metrics.agentFreeNote') }}</span>
          </div>
          <button
            type="button"
            @click="
              navigateWithContext({
                sourcePage: 'P2_METRICS_PROCESS',
                targetPage: 'P3_FILES',
                reason: t('metrics.jumpAnalyzeReason'),
                openPath: '/var/log'
              })
            "
            class="text-cyan-400 hover:underline cursor-pointer flex items-center gap-1 text-[11px]"
          >
            <span>{{ t('metrics.analyzeDirs') }}</span>
          </button>
        </div>
      </div>
    </div>

    <!-- 下半区：交互式进程监控与端口监听反查表 -->
    <div class="rounded-xl bg-slate-900/90 border border-slate-800 overflow-hidden">
      <div class="p-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="process-table-heading" class="text-sm font-bold text-slate-100">
            {{ t('metrics.table.title') }}
          </h2>
          <p class="text-xs text-slate-400 mt-0.5">
            {{ t('metrics.table.subtitle') }}
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-3">
          <label class="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
            <input v-model="processSudo" type="checkbox" class="rounded" /> {{ t('metrics.table.sudo') }}
          </label>
          <button type="button" :disabled="store.processesLoading || !store.activeHostId" @click="refreshProcesses()" class="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-800 text-slate-200 text-xs disabled:opacity-50">
            <RefreshCw class="w-3.5 h-3.5" :class="{ 'animate-spin': store.processesLoading }" /> {{ t('metrics.table.refresh') }}
          </button>
          <label class="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
            <input v-model="onlyListeningPorts" type="checkbox" class="rounded" />
            <span>{{ t('metrics.table.onlyListening') }}</span>
          </label>

          <div class="relative">
            <Search class="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
            <input
              v-model="searchQuery"
              type="search"
              :placeholder="t('metrics.table.searchPlaceholder')"
              class="pl-8 pr-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none w-64"
            />
          </div>
        </div>
      </div>

      <p v-if="store.processesError" role="alert" class="px-4 py-3 text-xs text-rose-700 dark:text-rose-300 bg-rose-500/15">{{ store.processesError }}</p>
      <p v-else-if="store.processesLoading && !store.processes.length" role="status" class="px-4 py-3 text-xs text-slate-400">{{ t('metrics.table.loading') }}</p>
      <p v-else-if="!filteredProcesses.length" role="status" class="px-4 py-3 text-xs text-slate-400">{{ store.processes.length ? t('metrics.table.noMatch') : t('metrics.table.empty') }}</p>
      <div tabindex="0" role="region" aria-labelledby="process-table-heading" class="table-wrapper">
        <table class="text-left text-xs" :style="tableLabels">
          <thead class="bg-slate-950 text-slate-400 text-[11px] border-b border-slate-800">
            <tr>
              <th class="py-2.5 px-3">{{ t('metrics.table.colPid') }}</th>
              <th class="py-2.5 px-3">{{ t('metrics.table.colCpu') }}</th>
              <th class="py-2.5 px-3">{{ t('metrics.table.colPort') }}</th>
              <th class="py-2.5 px-3">{{ t('metrics.table.colCwd') }}</th>
              <th class="py-2.5 px-3 text-right whitespace-nowrap">{{ t('metrics.table.colSignal') }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-800/70">
            <tr
              v-for="proc in filteredProcesses"
              :key="proc.pid"
              :class="[
                'hover:bg-slate-800/50 transition',
                store.lastJumpContext?.highlightPid === proc.pid ? 'bg-cyan-500/10' : ''
              ]"
            >
              <!-- PID 与启动命令 -->
              <th class="py-2.5 px-3 font-medium text-slate-100">
                <div class="flex items-center gap-2">
                  <span class="px-1.5 py-0.5 rounded bg-slate-800 font-mono text-[11px] text-cyan-300">
                    PID {{ proc.pid }}
                  </span>
                  <span class="font-bold">{{ proc.name }}</span>
                  <span class="text-slate-400 text-[11px]" :title="t('metrics.stateTitle', { state: proc.state, uptime: proc.uptime })">{{ proc.state }}</span>
                  <span class="text-[11px] text-slate-400">({{ proc.user }})</span>
                </div>
                <div class="font-mono text-[11px] text-slate-400 mt-1 truncate max-w-md" :title="proc.cmdline">
                  {{ proc.cmdline }}
                </div>
              </th>

              <!-- CPU / MEM -->
              <td class="py-2.5 px-3 font-mono">
                <div :class="proc.cpuPercent > 15 ? 'text-amber-400 font-bold' : 'text-emerald-400'">
                  CPU {{ proc.cpuPercent }}%
                </div>
                <div class="text-slate-400 text-[11px]">
                  MEM {{ proc.memPercent }}% ({{ proc.memRssMb }} MB)
                </div>
              </td>

              <!-- 监听端口与防火墙联动胶囊 -->
              <td class="py-2.5 px-3">
                <div v-if="proc.listenPort" class="flex items-center gap-2 flex-wrap">
                  <span class="font-mono font-bold text-slate-100 bg-slate-800 px-2 py-0.5 rounded">
                    :{{ proc.listenPort }}/{{ proc.protocol }}
                  </span>

                  <button
                    v-if="proc.firewallAllowed === false"
                    type="button"
                    @click="
                      navigateWithContext({
                        sourcePage: 'P2_METRICS_PROCESS',
                        targetPage: 'P8_FIREWALL',
                        reason: t('metrics.jumpAllowReason', { name: proc.name, pid: proc.pid, port: proc.listenPort }),
                        prefillFirewallPort: proc.listenPort,
                        prefillFirewallProtocol: proc.protocol,
                        prefillFirewallComment: `${proc.name} service port`
                      })
                    "
                    class="flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-[11px] cursor-pointer"
                    :title="t('metrics.firewallDeniedTitle')"
                  >
                    <ShieldAlert class="w-3 h-3" />
                    <span>{{ t('metrics.firewallDenied') }}</span>
                  </button>

                  <button
                    v-else-if="proc.firewallAllowed === true"
                    type="button"
                    @click="
                      navigateWithContext({
                        sourcePage: 'P2_METRICS_PROCESS',
                        targetPage: 'P8_FIREWALL',
                        reason: t('metrics.jumpFirewallReason', { port: proc.listenPort }),
                        highlightPort: proc.listenPort
                      })
                    "
                    class="flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-[11px] cursor-pointer"
                  >
                    <ShieldCheck class="w-3 h-3" />
                    <span>{{ t('metrics.firewallAllowed') }}</span>
                  </button>
                  <span v-if="proc.firewallAllowed == null" class="text-slate-400 text-[11px]">{{ t('metrics.firewallUnknown') }}</span>
                </div>
                <span v-else class="text-slate-500 text-[11px]">{{ t('metrics.noListening') }}</span>
              </td>

              <!-- 工作目录 (CWD) 与所属服务/容器跨页面跳转胶囊 -->
              <td class="py-2.5 px-3">
                <div class="flex items-center gap-1.5 flex-wrap">
                  <button
                    v-if="proc.cwd"
                    type="button"
                    @click="
                      navigateWithContext({
                        sourcePage: 'P2_METRICS_PROCESS',
                        targetPage: 'P3_FILES',
                        reason: t('metrics.jumpCwdReason', { name: proc.name, cwd: proc.cwd }),
                        openPath: proc.cwd
                      })
                    "
                    class="flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 font-mono text-[11px] cursor-pointer"
                  >
                    <FolderOpen class="w-3 h-3" />
                    <span>{{ proc.cwd }}</span>
                  </button>

                  <button
                    v-if="proc.systemdUnit"
                    type="button"
                    @click="
                      navigateWithContext({
                        sourcePage: 'P2_METRICS_PROCESS',
                        targetPage: 'P6_SYSTEMD',
                        reason: t('metrics.jumpSystemdReason', { pid: proc.pid, unit: proc.systemdUnit }),
                        filterService: proc.systemdUnit
                      })
                    "
                    class="flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 border border-indigo-500/30 text-[11px] cursor-pointer"
                  >
                    <Cog class="w-3 h-3" />
                    <span>{{ proc.systemdUnit }}</span>
                  </button>

                  <button
                    v-if="proc.dockerContainerId"
                    type="button"
                    @click="
                      navigateWithContext({
                        sourcePage: 'P2_METRICS_PROCESS',
                        targetPage: 'P5_DOCKER',
                        reason: t('metrics.jumpDockerReason', { pid: proc.pid }),
                        filterContainer: proc.dockerContainerId
                      })
                    "
                    class="flex items-center gap-1 px-2 py-0.5 rounded bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-500/30 text-[11px] cursor-pointer"
                  >
                    <Container class="w-3 h-3" />
                    <span>{{ t('metrics.jumpContainer') }}</span>
                  </button>
                </div>
              </td>

              <!-- 信号发送 -->
              <td class="py-2.5 px-3 text-right whitespace-nowrap">
                <div class="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    :disabled="operationDisabled(proc)"
                    :aria-label="t('metrics.signalAriaTerm', { name: proc.name, pid: proc.pid })"
                    @click="sendSignal(proc, 'SIGTERM')"
                    class="disabled:opacity-40 disabled:cursor-not-allowed px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] cursor-pointer"
                  >
                    {{ store.processActions[`${store.activeHostId}/${proc.pid}`] === 'SIGTERM' ? t('metrics.signalSending') : t('metrics.signalTerm') }}
                  </button>
                  <button
                    type="button"
                    :disabled="operationDisabled(proc)"
                    :aria-label="t('metrics.signalAriaKill', { name: proc.name, pid: proc.pid })"
                    @click="sendSignal(proc, 'SIGKILL')"
                    class="disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 px-2 py-1 rounded bg-rose-500/15 hover:bg-rose-500/30 text-rose-700 dark:text-rose-300 border border-rose-500/30 text-[11px] cursor-pointer"
                  >
                    <Skull class="w-3 h-3" />
                    <span>{{ store.processActions[`${store.activeHostId}/${proc.pid}`] === 'SIGKILL' ? t('metrics.signalSending') : t('metrics.signalKill') }}</span>
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>
