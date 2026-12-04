<script setup lang="ts">
import { computed } from 'vue'
import { FileCode2, FolderOpen, Loader2, PieChart, RefreshCw } from 'lucide-vue-next'
import { currentHost, fetchDirectoryDiskUsage, openFileInEditor, store } from '@/stores/workbenchStore'
import { t } from '@/i18n'

const emit = defineEmits<{
  navigate: [string]
}>()

const currentCwd = computed(() => currentHost.value.currentCwd || '/root')
const hasCurrentData = computed(() => store.dirDiskUsage.cwd === currentCwd.value)

function formatSize(bytes: number): string {
  if (!bytes || bytes < 0) return '0 B'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(2)} MB`
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`
}

function openItem(path: string, isDir: boolean) {
  if (isDir) emit('navigate', path)
  else openFileInEditor(path)
}
</script>

<template>
  <section class="h-full flex flex-col gap-3 p-4" :aria-label="t('diskUsage.aria')">
    <div class="flex items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
      <div class="flex items-center gap-2 text-xs font-bold text-slate-100">
        <PieChart class="w-4 h-4 text-indigo-400" />
        <span>{{ t('diskUsage.title') }}</span>
      </div>
      <div class="flex items-center gap-2">
        <span class="font-mono text-[11px] text-indigo-300">
          {{ hasCurrentData ? formatSize(store.dirDiskUsage.totalBytes) : '--' }}
        </span>
        <button
          type="button"
          @click="fetchDirectoryDiskUsage(currentCwd)"
          :title="t('diskUsage.rescanTitle')"
          class="p-1 rounded text-slate-400 hover:text-indigo-300 cursor-pointer"
        >
          <RefreshCw class="w-3.5 h-3.5" :class="store.dirDiskUsage.loading ? 'animate-spin text-indigo-400' : ''" />
        </button>
      </div>
    </div>

    <div v-if="hasCurrentData && store.dirDiskUsage.items.length > 0" class="space-y-2 overflow-y-auto pr-1 flex-1 min-h-0">
      <button
        v-for="item in store.dirDiskUsage.items.slice(0, 8)"
        :key="item.path"
        type="button"
        @click="openItem(item.path, item.isDir)"
        class="cursor-pointer group w-full text-left"
      >
        <div class="flex justify-between gap-2 font-mono text-[11px] text-slate-300 group-hover:text-cyan-300">
          <span class="truncate inline-flex items-center gap-1" :title="item.path">
            <FolderOpen v-if="item.isDir" class="w-3 h-3 text-amber-400 shrink-0" />
            <FileCode2 v-else class="w-3 h-3 text-cyan-400 shrink-0" />
            <span class="truncate">{{ item.name }}</span>
          </span>
          <span class="shrink-0">{{ formatSize(item.sizeBytes) }} ({{ item.percent }}%)</span>
        </div>
        <div class="h-1.5 bg-slate-800 rounded-full overflow-hidden mt-1">
          <div
            class="bg-indigo-500 h-full transition-all duration-300"
            :style="{ width: `${Math.max(4, Math.min(100, item.percent))}%` }"
          />
        </div>
      </button>
    </div>

    <div v-else class="flex-1 min-h-0 flex flex-col items-center justify-center gap-2 text-[11px] text-slate-400 text-center">
      <Loader2 v-if="store.dirDiskUsage.loading" class="w-5 h-5 animate-spin text-indigo-400" />
      <span>{{ store.dirDiskUsage.loading ? t('diskUsage.scanning') : t('diskUsage.empty') }}</span>
      <button
        type="button"
        @click="fetchDirectoryDiskUsage(currentCwd)"
        class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 cursor-pointer"
      >
        {{ t('diskUsage.rescan') }}
      </button>
    </div>
  </section>
</template>
