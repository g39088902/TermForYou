<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { Bookmark, GitBranch, Loader2, PieChart, Shield } from 'lucide-vue-next'
import { store } from '@/stores/workbenchStore'
import { t } from '@/i18n'

type FileManagerTab = 'git' | 'permission' | 'bookmarks' | 'diskUsage'

const props = defineProps<{
  isRepository: boolean
  gitLoading: boolean
}>()

const selectedTab = ref<FileManagerTab>('permission')
const preferredTabs = new Map<string, FileManagerTab>()

const tabs = computed(() => {
  const items: Array<{ key: FileManagerTab; label: string; icon: typeof GitBranch }> = [
    { key: 'permission', label: t('files.panel.permission'), icon: Shield },
    { key: 'bookmarks', label: t('files.panel.bookmarks'), icon: Bookmark },
    { key: 'diskUsage', label: t('files.panel.diskUsage'), icon: PieChart }
  ]
  if (props.isRepository) items.unshift({ key: 'git', label: t('files.panel.git'), icon: GitBranch })
  return items
})

function resolveTab(hostId: string): FileManagerTab {
  const preferred = preferredTabs.get(hostId)
  if (preferred === 'git') return props.isRepository ? 'git' : 'permission'
  if (preferred) return preferred
  return props.isRepository ? 'git' : 'permission'
}

watch(
  [() => store.activeHostId, () => props.isRepository],
  ([hostId]) => {
    selectedTab.value = resolveTab(hostId || '')
  },
  { immediate: true }
)

function selectTab(tab: FileManagerTab) {
  selectedTab.value = tab
  if (store.activeHostId) preferredTabs.set(store.activeHostId, tab)
}

function handleTabKeydown(event: KeyboardEvent, index: number) {
  const currentTabs = tabs.value
  let nextIndex = index
  if (event.key === 'ArrowRight') nextIndex = (index + 1) % currentTabs.length
  else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + currentTabs.length) % currentTabs.length
  else if (event.key === 'Home') nextIndex = 0
  else if (event.key === 'End') nextIndex = currentTabs.length - 1
  else return

  event.preventDefault()
  const nextTab = currentTabs[nextIndex]
  selectTab(nextTab.key)
  void nextTick(() => document.getElementById(`file-manager-tab-${nextTab.key}`)?.focus())
}
</script>

<template>
  <aside class="h-full min-h-0 bg-slate-900/90 border border-slate-800 rounded-xl flex flex-col overflow-hidden" :aria-label="t('files.panel.aria')">
    <div role="tablist" :aria-label="t('files.panel.tabsAria')" class="flex shrink-0 items-stretch gap-1 p-2 border-b border-slate-800 bg-slate-950/50 overflow-x-auto">
      <button
        v-for="(tab, index) in tabs"
        :id="`file-manager-tab-${tab.key}`"
        :key="tab.key"
        role="tab"
        type="button"
        :aria-selected="selectedTab === tab.key"
        :aria-controls="`file-manager-panel-${tab.key}`"
        :tabindex="selectedTab === tab.key ? 0 : -1"
        @click="selectTab(tab.key)"
        @keydown="handleTabKeydown($event, index)"
        :class="[
          'flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-[11px] font-medium whitespace-nowrap cursor-pointer transition shrink-0',
          selectedTab === tab.key
            ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/40'
            : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-transparent'
        ]"
      >
        <component :is="tab.icon" class="w-3.5 h-3.5 shrink-0" />
        <span>{{ tab.label }}</span>
        <Loader2 v-if="tab.key === 'git' && gitLoading" class="w-3 h-3 animate-spin" />
      </button>
    </div>

    <div class="flex-1 min-h-0 overflow-y-auto">
      <div
        v-if="selectedTab === 'git'"
        id="file-manager-panel-git"
        role="tabpanel"
        aria-labelledby="file-manager-tab-git"
        class="h-full"
      >
        <slot name="git" />
      </div>
      <div
        v-else-if="selectedTab === 'permission'"
        id="file-manager-panel-permission"
        role="tabpanel"
        aria-labelledby="file-manager-tab-permission"
        class="h-full"
      >
        <slot name="permission" />
      </div>
      <div
        v-else-if="selectedTab === 'bookmarks'"
        id="file-manager-panel-bookmarks"
        role="tabpanel"
        aria-labelledby="file-manager-tab-bookmarks"
        class="h-full"
      >
        <slot name="bookmarks" />
      </div>
      <div
        v-else
        id="file-manager-panel-diskUsage"
        role="tabpanel"
        aria-labelledby="file-manager-tab-diskUsage"
        class="h-full"
      >
        <slot name="diskUsage" />
      </div>
    </div>
  </aside>
</template>
