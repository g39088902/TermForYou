<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { currentHost, fetchRemoteDirectory, showToast, store } from '@/stores/workbenchStore'
import { t } from '@/i18n'
import { useGitStatus } from '@/composables/useGitStatus'
import type { FileEntry } from '@/types'
import FileBrowserPane from '@/components/file-manager/FileBrowserPane.vue'
import FileManagerSidePanel from '@/components/file-manager/FileManagerSidePanel.vue'
import PermissionOwnershipPanel from '@/components/file-manager/PermissionOwnershipPanel.vue'
import DirectoryBookmarksPanel from '@/components/file-manager/DirectoryBookmarksPanel.vue'
import DirectoryDiskUsagePanel from '@/components/file-manager/DirectoryDiskUsagePanel.vue'
import GitStatusPanel from '@/components/file-manager/git/GitStatusPanel.vue'

const selectedTarget = ref<FileEntry | null>(null)
const currentCwd = computed(() => currentHost.value.currentCwd || '')
const git = useGitStatus()

watch(
  [() => store.activeHostId, () => store.files],
  () => {
    const hostId = store.activeHostId
    const cwd = currentCwd.value
    if (!hostId || !cwd) {
      git.clear()
      return
    }
    void git.refresh(hostId, cwd)
  },
  { immediate: true, flush: 'post' }
)

watch(currentCwd, () => {
  selectedTarget.value = null
})

async function navigateToDirectory(path: string) {
  const ok = await fetchRemoteDirectory(path)
  if (ok) showToast(t('files.toast.cwdChanged', { path: currentCwd.value }))
}

async function handlePermissionApplied() {
  await fetchRemoteDirectory(currentCwd.value)
}

function refreshGit() {
  const hostId = store.activeHostId
  if (hostId && currentCwd.value) void git.refresh(hostId, currentCwd.value)
}
</script>

<template>
  <div class="p-5 h-full min-h-0 flex flex-col lg:flex-row gap-4 overflow-hidden">
    <main class="flex-1 min-h-0 min-w-0 bg-slate-900/90 border border-slate-800 rounded-xl overflow-hidden" :aria-label="t('files.view.aria')">
      <FileBrowserPane v-model:selected-target="selectedTarget" />
    </main>

    <div class="w-full lg:w-[420px] xl:w-[460px] 2xl:w-[480px] h-[46%] lg:h-auto shrink-0 min-h-0">
      <FileManagerSidePanel :is-repository="git.isRepository.value" :git-loading="git.loading.value">
        <template #git>
          <GitStatusPanel :data="git.data.value" :loading="git.loading.value" :error="git.error.value" @refresh="refreshGit" />
        </template>
        <template #permission>
          <PermissionOwnershipPanel :selected-target="selectedTarget" @applied="handlePermissionApplied" />
        </template>
        <template #bookmarks>
          <DirectoryBookmarksPanel @navigate="navigateToDirectory" />
        </template>
        <template #diskUsage>
          <DirectoryDiskUsagePanel @navigate="navigateToDirectory" />
        </template>
      </FileManagerSidePanel>
    </div>
  </div>
</template>
