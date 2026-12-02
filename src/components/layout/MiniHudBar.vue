<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  store,
  currentHost,
  navigateWithContext,
  refreshCurrentHostMetrics
} from '@/stores/workbenchStore'
import {
  Cpu,
  HardDrive,
  ArrowUpDown,
  ShieldCheck,
  ShieldAlert,
  FolderSync,
  RefreshCw,
  Layers
} from 'lucide-vue-next'
import { t } from '@/i18n'

const isRefreshing = ref(false)

// 防火墙徽章的提示语：未探测 / 生效 / 停止三种口径，避免在模板里堆三元
const firewallTitle = computed(() => {
  const backend = currentHost.value?.firewallBackend
  if (!backend) return t('hud.firewallTitleNone')
  const key = currentHost.value?.firewallEnabled ? 'hud.firewallTitleOn' : 'hud.firewallTitleOff'
  return t(key, { backend: backend.toUpperCase() })
})

// 防火墙徽章正文：未探测时只显示「未检测」，避免与图标状态自相矛盾
const firewallBadge = computed(() => {
  const backend = currentHost.value?.firewallBackend
  if (!backend) return t('hud.firewallUnknown')
  return t('hud.firewallState', {
    backend: backend.toUpperCase(),
    state: currentHost.value?.firewallEnabled ? t('hud.firewallOn') : t('hud.firewallOff')
  })
})

async function handleManualRefresh() {
  if (isRefreshing.value) return
  isRefreshing.value = true
  try {
    await refreshCurrentHostMetrics()
  } finally {
    setTimeout(() => {
      isRefreshing.value = false
    }, 400)
  }
}

const cpuColorClass = computed(() => {
  const usage = currentHost.value?.cpuUsage ?? 0
  if (usage >= 80) return 'text-rose-400 font-bold'
  if (usage >= 60) return 'text-amber-400 font-bold'
  return 'text-emerald-400 font-semibold'
})

const memPercent = computed(() => {
  const total = currentHost.value?.memTotalGb || 1
  return Math.round(((currentHost.value?.memUsedGb ?? 0) / total) * 100)
})

function formatSpeed(kbPerSec?: number): string {
  if (!kbPerSec || kbPerSec <= 0) return '0 KB/s'
  if (kbPerSec >= 1024) {
    return `${(kbPerSec / 1024).toFixed(2)} MB/s`
  }
  return `${Math.round(kbPerSec)} KB/s`
}
</script>

<template>
  <div class="bg-slate-900/90 border-b border-slate-800 px-3 py-1.5 flex items-center justify-between text-xs shrink-0 select-none overflow-x-auto">
    <!-- 左侧：实时微缩性能指标条 (Mini HUD)，支持一键跳转对应模块 -->
    <div class="flex items-center gap-2 flex-nowrap shrink-0">
      <!-- 主机网络标识 -->
      <span
        class="text-[11px] font-mono text-slate-400 px-1.5 py-0.5 rounded bg-slate-950 border border-slate-800 shrink-0 whitespace-nowrap"
        :title="t('hud.hostTitle', { kernel: currentHost.kernel || t('hud.pending'), uptime: currentHost.uptime || t('hud.pending') })"
      >
        {{ currentHost.user }}@{{ currentHost.ip }}:{{ currentHost.port }}
      </span>

      <!-- 操作系统版本 (完整名称展示，不省略) -->
      <span
        class="flex items-center gap-1.5 text-[11px] font-mono px-2 py-0.5 rounded bg-slate-950/90 border border-slate-800/90 text-slate-300 shrink-0 whitespace-nowrap"
        :title="t('hud.osTitle', { os: currentHost.os || t('hud.osProbePending'), kernel: currentHost.kernel || t('hud.pending') })"
      >
        <Layers class="w-3 h-3 text-cyan-400 shrink-0" />
        <span class="text-slate-400 text-[10px]">OS</span>
        <span class="text-slate-200 font-medium whitespace-nowrap">{{ currentHost.os || t('hud.osUnknown') }}</span>
      </span>

      <!-- 实时 CPU / 内存 / 负载指标块 (点击直达性能与进程中心) -->
      <button
        type="button"
        @click="
          navigateWithContext({
            sourcePage: store.activePage,
            targetPage: 'P2_METRICS_PROCESS',
            reason: t('hud.reasonMetrics')
          })
        "
        class="flex items-center gap-2 px-2.5 py-1 rounded bg-slate-950/90 hover:bg-slate-800 border border-slate-800/90 transition cursor-pointer shrink-0 whitespace-nowrap"
        :title="t('hud.cpuTitle', { load: currentHost.loadAvg ? currentHost.loadAvg.join(', ') : '--' })"
      >
        <Cpu class="w-3.5 h-3.5 text-cyan-400 shrink-0" />
        <span class="text-slate-400">CPU</span>
        <span :class="['font-mono transition-colors duration-200', cpuColorClass]">
          {{ currentHost.cpuUsage !== undefined ? `${currentHost.cpuUsage}%` : '--' }}
        </span>
        <span class="text-slate-600">|</span>
        <span class="text-slate-400">MEM</span>
        <span class="font-mono text-cyan-300">
          {{ currentHost.memUsedGb !== undefined && currentHost.memTotalGb ? `${currentHost.memUsedGb}/${currentHost.memTotalGb}GB` : '--' }}
        </span>
        <span class="text-[10px] text-slate-500 font-mono">({{ currentHost.memUsedGb !== undefined ? `${memPercent}%` : '--' }})</span>
      </button>

      <!-- 磁盘使用率 (点击直达文件管理中心) -->
      <button
        type="button"
        @click="
          navigateWithContext({
            sourcePage: store.activePage,
            targetPage: 'P3_FILES',
            reason: t('hud.reasonFiles'),
            openPath: currentHost.currentCwd
          })
        "
        class="flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-950/90 hover:bg-slate-800 border border-slate-800/90 transition cursor-pointer shrink-0 whitespace-nowrap"
        :title="
          currentHost.diskUsedGb && currentHost.diskTotalGb
            ? t('hud.diskTitle', { used: currentHost.diskUsedGb, total: currentHost.diskTotalGb })
            : t('hud.diskTitleFallback')
        "
      >
        <HardDrive class="w-3.5 h-3.5 text-indigo-400 shrink-0" />
        <span class="text-slate-400">Disk</span>
        <span class="font-mono text-indigo-300">{{ currentHost.diskUsedPercent !== undefined ? `${currentHost.diskUsedPercent}%` : '--' }}</span>
      </button>

      <!-- 实时上下行网速 -->
      <div
        class="flex items-center gap-2 px-2.5 py-1 rounded bg-slate-950/90 border border-slate-800/90 font-mono text-[11px] shrink-0 whitespace-nowrap"
        :title="t('hud.netTitle')"
      >
        <ArrowUpDown class="w-3.5 h-3.5 text-slate-500 shrink-0" />
        <span class="text-emerald-400">↑ {{ formatSpeed(currentHost.netUpKbps) }}</span>
        <span class="text-sky-400">↓ {{ formatSpeed(currentHost.netDownKbps) }}</span>
      </div>

      <!-- 采样频率与自动更新状态胶囊 (点击立即触发一次采样) -->
      <button
        type="button"
        @click="handleManualRefresh"
        class="flex items-center gap-1.5 px-2 py-1 rounded bg-slate-950/90 hover:bg-slate-800/90 border border-slate-800/90 transition cursor-pointer text-slate-400 hover:text-slate-200 shrink-0 whitespace-nowrap"
        :title="t('hud.pollTitle')"
      >
        <RefreshCw
          :class="[
            'w-3 h-3 transition-transform',
            (isRefreshing || currentHost.metricsStatus === 'updating') ? 'animate-spin text-cyan-400' : 'text-slate-500'
          ]"
        />
        <span class="font-mono text-[10px] flex items-center gap-1">
          <span
            :class="[
              'w-1.5 h-1.5 rounded-full inline-block',
              currentHost.metricsStatus === 'error'
                ? 'bg-amber-400'
                : 'bg-emerald-400 ring-2 ring-emerald-400/20'
            ]"
          />
          <span>{{ currentHost.metricsStatus === 'error' ? t('hud.disconnected') : t('hud.polling') }}</span>
        </span>
      </button>

      <!-- 防火墙状态徽章：点击跳到 P8 防火墙管理 -->
      <button
        type="button"
        @click="
          navigateWithContext({
            sourcePage: store.activePage,
            targetPage: 'P8_FIREWALL',
            reason: t('hud.reasonFirewall')
          })
        "
        :class="[
          'flex items-center gap-1.5 px-2.5 py-1 rounded border transition cursor-pointer shrink-0 whitespace-nowrap',
          !currentHost.firewallBackend
            ? 'bg-slate-950/90 border-slate-800/90 text-slate-400 hover:bg-slate-800'
            : currentHost.firewallEnabled
            ? 'bg-emerald-950/40 border-emerald-700/50 text-emerald-300 hover:bg-emerald-900/40'
            : 'bg-rose-950/50 border-rose-700/50 text-rose-300 hover:bg-rose-900/40'
        ]"
        :title="firewallTitle"
      >
        <ShieldCheck v-if="currentHost.firewallBackend && currentHost.firewallEnabled" class="w-3.5 h-3.5" />
        <ShieldAlert v-else class="w-3.5 h-3.5" />
        <span>{{ firewallBadge }}</span>
      </button>

      <!-- 当前 CWD 路径联动徽章 -->
      <button
        type="button"
        @click="
          navigateWithContext({
            sourcePage: store.activePage,
            targetPage: 'P3_FILES',
            reason: t('hud.reasonCwd', { path: currentHost.currentCwd || '~' }),
            openPath: currentHost.currentCwd
          })
        "
        class="flex items-center gap-1.5 px-2 py-1 rounded bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 font-mono text-[11px] cursor-pointer shrink-0 whitespace-nowrap"
        :title="t('hud.cwdTitle')"
      >
        <FolderSync class="w-3.5 h-3.5 text-amber-400" />
        <span>CWD: {{ currentHost.currentCwd || '--' }}</span>
      </button>
    </div>
  </div>
</template>
