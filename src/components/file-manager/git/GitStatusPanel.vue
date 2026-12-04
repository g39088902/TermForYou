<script setup lang="ts">
import { computed } from 'vue'
import { AlertTriangle, CheckCircle2, FolderGit2, GitBranch, Loader2, RefreshCw } from 'lucide-vue-next'
import type { GitChangeEntry, GitChangeKind, GitStatusResponse } from '@/types'
import GitHistoryGraph from './GitHistoryGraph.vue'
import { t } from '@/i18n'

const props = defineProps<{
  data: GitStatusResponse | null
  loading: boolean
  error: string
}>()

const emit = defineEmits<{
  refresh: []
}>()

const groups = computed<Array<{ kind: GitChangeKind; label: string; badge: string }>>(() => [
  { kind: 'added', label: t('git.changeKind.added'), badge: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30' },
  { kind: 'modified', label: t('git.changeKind.modified'), badge: 'bg-amber-500/15 text-amber-800 dark:text-amber-200 border-amber-500/30' },
  { kind: 'deleted', label: t('git.changeKind.deleted'), badge: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30' },
  { kind: 'renamed', label: t('git.changeKind.renamed'), badge: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30' },
  { kind: 'conflict', label: t('git.changeKind.conflict'), badge: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30' },
  { kind: 'typeChanged', label: t('git.changeKind.typeChanged'), badge: 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30' },
  { kind: 'unknown', label: t('git.changeKind.unknown'), badge: 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30' }
])

const groupedChanges = computed(() =>
  groups.value
    .map((group) => ({
      ...group,
      items: (props.data?.changes || []).filter((change) => change.kind === group.kind)
    }))
    .filter((group) => group.items.length > 0)
)

const branchLabel = computed(() => {
  const repository = props.data?.repository
  if (!repository) return '--'
  if (repository.branch) return repository.branch
  if (repository.detached && repository.head) return `detached HEAD @ ${repository.head.slice(0, 8)}`
  return t('git.noCommits')
})

function changePath(change: GitChangeEntry) {
  if (change.kind === 'renamed' && change.originalPath) {
    return `${change.originalPath} → ${change.path}`
  }
  return change.path
}
</script>

<template>
  <section class="h-full min-h-0 flex flex-col gap-4 p-4" :aria-label="t('git.aria')">
    <div class="flex items-start justify-between gap-3">
      <div class="min-w-0">
        <div class="flex items-center gap-2 text-xs font-bold text-slate-100">
          <FolderGit2 class="w-4 h-4 text-violet-400 shrink-0" />
          <span>{{ t('git.title') }}</span>
        </div>
        <div class="mt-2 flex items-center gap-2 min-w-0">
          <GitBranch class="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          <span class="font-mono text-sm font-semibold text-cyan-300 truncate" :title="branchLabel">{{ branchLabel }}</span>
        </div>
        <div v-if="data?.repository" class="mt-1 font-mono text-[10px] text-slate-500 truncate" :title="data.repository.root">
          {{ data.repository.root }}
        </div>
      </div>
      <button
        type="button"
        @click="emit('refresh')"
        :disabled="loading"
        :title="t('git.refreshTitle')"
        class="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-50 cursor-pointer shrink-0"
      >
        <RefreshCw class="w-3.5 h-3.5" :class="loading ? 'animate-spin text-violet-400' : ''" />
      </button>
    </div>

    <div v-if="loading && !data" class="py-10 flex items-center justify-center gap-2 text-xs text-slate-400">
      <Loader2 class="w-4 h-4 animate-spin text-violet-400" />
      <span>{{ t('git.detecting') }}</span>
    </div>

    <div v-else-if="error && !data?.isRepository" class="p-3 rounded-lg bg-rose-500/15 border border-rose-500/30 text-xs text-rose-700 dark:text-rose-300 space-y-2">
      <div class="flex items-center gap-2 font-semibold">
        <AlertTriangle class="w-4 h-4" />
        <span>{{ t('git.errorTitle') }}</span>
      </div>
      <p class="font-mono text-[11px] break-words">{{ error }}</p>
      <button type="button" @click="emit('refresh')" class="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer">{{ t('git.retry') }}</button>
    </div>

    <template v-else-if="data?.isRepository">
      <div v-if="error || data.warnings.length" class="p-2.5 rounded-lg bg-amber-500/15 border border-amber-500/30 text-[11px] text-amber-800 dark:text-amber-200 space-y-1">
        <p v-if="error" class="font-semibold">{{ error }}</p>
        <p v-for="warning in data.warnings" :key="warning" class="font-mono break-words">{{ warning }}</p>
      </div>

      <section class="shrink-0" :aria-label="t('git.changesAria')">
        <div class="flex items-center justify-between gap-2 mb-2">
          <h3 class="text-[11px] font-bold text-slate-200">{{ t('git.changesTitle') }}</h3>
          <span class="text-[10px] text-slate-500">{{ t('git.itemCount', { n: data.changes.length }) }}</span>
        </div>

        <div v-if="data.changes.length === 0" class="flex items-center gap-2 px-3 py-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 class="w-4 h-4" />
          <span>{{ t('git.clean') }}</span>
        </div>

        <div v-else class="space-y-3 max-h-[300px] overflow-y-auto pr-1">
          <div v-for="group in groupedChanges" :key="group.kind">
            <div class="flex items-center gap-2 mb-1">
              <span :class="['text-[10px] px-1.5 py-0.5 rounded border', group.badge]">{{ group.label }}</span>
              <span class="text-[10px] text-slate-500">{{ group.items.length }}</span>
            </div>
            <ul class="space-y-1">
              <li
                v-for="change in group.items"
                :key="`${change.originalPath || ''}:${change.path}:${change.indexStatus}:${change.worktreeStatus}`"
                class="px-2 py-1.5 rounded bg-slate-950/70 border border-slate-800 font-mono text-[11px]"
              >
                <div class="flex items-start gap-2 min-w-0">
                  <span class="text-slate-300 break-all leading-relaxed">{{ changePath(change) }}</span>
                  <span class="ml-auto flex shrink-0 gap-1">
                    <span
                      v-if="change.indexStatus && change.indexStatus !== ' '"
                      class="px-1 rounded bg-slate-800 text-cyan-300 border border-slate-700"
                      :title="t('git.indexStatusTitle', { status: change.indexStatus })"
                    >{{ change.indexStatus }}</span>
                    <span
                      v-if="change.worktreeStatus && change.worktreeStatus !== ' '"
                      class="px-1 rounded bg-slate-800 text-amber-300 border border-slate-700"
                      :title="t('git.worktreeStatusTitle', { status: change.worktreeStatus })"
                    >{{ change.worktreeStatus }}</span>
                  </span>
                </div>
              </li>
            </ul>
          </div>
        </div>
        <p v-if="data.truncated.changes" class="mt-2 text-[10px] text-amber-300">{{ t('git.truncatedChanges', { n: 200 }) }}</p>
      </section>

      <div class="border-t border-slate-800 pt-3 flex-1 min-h-0">
        <GitHistoryGraph :history="data.history" :loading="loading" :truncated="data.truncated.history" />
      </div>
    </template>
  </section>
</template>
