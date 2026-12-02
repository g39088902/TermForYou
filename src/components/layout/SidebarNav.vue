<script setup lang="ts">
import { computed } from 'vue'
import { store, hasConnectedHost, showToast } from '@/stores/workbenchStore'
import type { PageId } from '@/types'
import { t } from '@/i18n'
import {
  LayoutGrid,
  TerminalSquare,
  Activity,
  FolderOpen,
  History,
  Container,
  Cog,
  CalendarClock,
  Shield,
  Lock
} from 'lucide-vue-next'

const unallowedPortCount = computed(() => {
  if (!hasConnectedHost.value) return 0
  return store.processes.filter((p) => p.listenPort && p.firewallAllowed === false).length
})

const failedServiceCount = computed(() => {
  if (!hasConnectedHost.value) return 0
  return store.systemdServices.filter((s) => s.state === 'failed').length
})

const runningServiceCount = computed(() => {
  if (!hasConnectedHost.value) return 0
  return store.systemdServices.filter((s) => s.state === 'running').length
})

function handleNavClick(itemId: PageId) {
  if (itemId === 'P0_HOSTS') {
    store.activePage = 'P0_HOSTS'
    return
  }

  if (!hasConnectedHost.value) {
    showToast(t('nav.noHostToast'))
    return
  }

  store.activePage = itemId
}

const navItems = computed(() => [
  {
    id: 'P0_HOSTS' as PageId,
    label: t('nav.hosts'),
    shortCode: 'P0',
    icon: LayoutGrid,
    badge: ''
  },
  {
    id: 'P1_WORKBENCH' as PageId,
    label: t('nav.terminal'),
    shortCode: 'P1',
    icon: TerminalSquare,
    badge: ''
  },
  {
    id: 'P4_COMMANDS' as PageId,
    label: t('nav.commands'),
    shortCode: 'P4',
    icon: History,
    badge: ''
  },
  {
    id: 'P3_FILES' as PageId,
    label: t('nav.files'),
    shortCode: 'P3',
    icon: FolderOpen,
    badge: ''
  },
  {
    id: 'P2_METRICS_PROCESS' as PageId,
    label: t('nav.metrics'),
    shortCode: 'P2',
    icon: Activity,
    badge: `${store.processes.length}`
  },
  {
    id: 'P5_DOCKER' as PageId,
    label: t('nav.docker'),
    shortCode: 'P5',
    icon: Container,
    badge: `${store.dockerContainers.length}`
  },
  {
    id: 'P6_SYSTEMD' as PageId,
    label: t('nav.systemd'),
    shortCode: 'P6',
    icon: Cog,
    badge: t('nav.systemdRunning', { n: runningServiceCount.value }),
    dangerBadge: failedServiceCount.value > 0
  },
  {
    id: 'P7_CRON' as PageId,
    label: t('nav.cron'),
    shortCode: 'P7',
    icon: CalendarClock,
    badge: `${store.cronTasks.length}`
  },
  {
    id: 'P8_FIREWALL' as PageId,
    label: t('nav.firewall'),
    shortCode: 'P8',
    icon: Shield,
    badge: unallowedPortCount.value > 0 ? t('nav.firewallPending', { n: unallowedPortCount.value }) : '',
    warnBadge: unallowedPortCount.value > 0
  }
])
</script>

<template>
  <aside
    class="w-52 h-full bg-slate-950 border-r border-slate-800/90 flex flex-col select-none shrink-0 z-20"
    :aria-label="t('nav.ariaLabel')"
  >
    <!-- 顶部品牌区域：与右侧 TopSessionBar (h-11) 严格对齐 -->
    <div class="h-11 px-3.5 flex items-center gap-2.5 border-b border-slate-800/90 shrink-0">
      <div class="p-1.5 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
        <TerminalSquare class="w-4 h-4" />
      </div>
      <div class="flex items-center min-w-0">
        <span class="font-bold text-sm tracking-tight text-slate-100">TermForYou</span>
      </div>
    </div>

    <!-- 中间：主功能模块导航 (自适应平滑滚动) -->
    <nav class="flex-1 overflow-y-auto p-2 space-y-1" :aria-label="t('nav.menuAriaLabel')">
      <div class="px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
        {{ t('nav.sectionLabel') }}
      </div>

      <button
        v-for="item in navItems"
        :key="item.id"
        type="button"
        @click="handleNavClick(item.id)"
        :title="!hasConnectedHost && item.id !== 'P0_HOSTS' ? t('nav.lockedHint') : ''"
        :class="[
          'w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-medium transition',
          !hasConnectedHost && item.id !== 'P0_HOSTS'
            ? 'opacity-35 cursor-not-allowed text-slate-600 border border-transparent'
            : store.activePage === item.id
              ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/40 shadow-sm cursor-pointer'
              : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200 border border-transparent cursor-pointer'
        ]"
      >
        <div class="flex items-center gap-2.5 min-w-0">
          <component
            :is="item.icon"
            :class="[
              'w-4 h-4 shrink-0',
              !hasConnectedHost && item.id !== 'P0_HOSTS'
                ? 'text-slate-600'
                : store.activePage === item.id
                  ? 'text-cyan-400'
                  : 'text-slate-400'
            ]"
          />
          <span class="truncate">{{ item.label }}</span>
        </div>

        <div class="flex items-center gap-1.5 shrink-0">
          <Lock
            v-if="!hasConnectedHost && item.id !== 'P0_HOSTS'"
            class="w-3 h-3 text-slate-600"
          />

          <span
            v-else-if="item.badge"
            :class="[
              'px-1.5 py-0.5 text-[10px] rounded-full font-mono',
              item.dangerBadge
                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                : item.warnBadge
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  : 'bg-slate-800 text-slate-300'
            ]"
          >
            {{ item.badge }}
          </span>
        </div>
      </button>
    </nav>
  </aside>
</template>
