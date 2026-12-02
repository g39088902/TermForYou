<script setup lang="ts">
import { computed } from 'vue'
import { GitCommitHorizontal, Loader2 } from 'lucide-vue-next'
import type { GitHistoryEntry } from '@/types'

const props = defineProps<{
  history: GitHistoryEntry[]
  loading: boolean
  truncated: boolean
}>()

const dateFormatter = new Intl.DateTimeFormat('zh-CN', {
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false
})

function formatTime(timestamp: number) {
  if (!timestamp) return '--'
  return dateFormatter.format(new Date(timestamp * 1000))
}

const graphWidth = computed(() => {
  const longest = props.history.reduce((max, item) => Math.max(max, item.graph.length), 0)
  return `${Math.max(80, Math.min(260, longest * 8 + 24))}px`
})
</script>

<template>
  <section class="flex flex-col min-h-0" aria-label="Git 提交历史图">
    <div class="flex items-center justify-between gap-2 mb-2">
      <h3 class="flex items-center gap-1.5 text-[11px] font-bold text-slate-200">
        <GitCommitHorizontal class="w-3.5 h-3.5 text-violet-400" />
        <span>提交历史图</span>
      </h3>
      <span class="text-[10px] text-slate-500">当前 HEAD 最近 {{ history.length }} 条</span>
    </div>

    <div v-if="loading" class="py-8 flex items-center justify-center gap-2 text-xs text-slate-400">
      <Loader2 class="w-4 h-4 animate-spin text-violet-400" />
      <span>正在读取提交历史...</span>
    </div>

    <div v-else-if="history.length === 0" class="py-8 text-center text-xs text-slate-500 border border-dashed border-slate-800 rounded-lg">
      仓库尚无提交
    </div>

    <div v-else class="min-h-0 overflow-auto rounded-lg border border-slate-800 bg-slate-950/60">
      <ol class="divide-y divide-slate-800/70">
        <li
          v-for="item in history"
          :key="item.hash"
          class="grid items-start gap-2 px-2.5 py-2 text-[11px] hover:bg-slate-800/50"
          :style="{ gridTemplateColumns: `${graphWidth} minmax(0, 1fr)` }"
        >
          <pre class="font-mono text-violet-300 whitespace-pre overflow-hidden">{{ item.graph }}</pre>
          <div class="min-w-0">
            <div class="flex items-center gap-2 font-mono">
              <span class="text-cyan-300 shrink-0">{{ item.hash.slice(0, 8) }}</span>
              <span class="text-slate-200 truncate" :title="item.subject">{{ item.subject }}</span>
            </div>
            <div class="flex items-center gap-2 text-[10px] text-slate-500 mt-0.5">
              <span class="truncate">{{ item.author }}</span>
              <span class="shrink-0">{{ formatTime(item.timestamp) }}</span>
            </div>
          </div>
        </li>
      </ol>
    </div>

    <p v-if="truncated" class="mt-2 text-[10px] text-amber-300">
      历史记录较多，当前仅展示最近 {{ history.length }} 条。
    </p>
  </section>
</template>
