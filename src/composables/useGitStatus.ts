import { computed, onScopeDispose, ref } from 'vue'
import { getGitStatus } from '@/services/gitApi'
import type { GitStatusResponse } from '@/types'

export function useGitStatus() {
  const data = ref<GitStatusResponse | null>(null)
  const loading = ref(false)
  const error = ref('')
  const isRepository = computed(() => data.value?.isRepository === true)

  let requestVersion = 0
  let activeKey = ''
  let controller: AbortController | null = null

  async function refresh(hostId: string, cwd: string) {
    if (!hostId || !cwd) return
    const key = `${hostId}\u0000${cwd}`
    if (key !== activeKey) {
      data.value = null
      error.value = ''
    }
    activeKey = key

    const version = ++requestVersion
    controller?.abort()
    controller = new AbortController()
    loading.value = true
    error.value = ''

    try {
      const result = await getGitStatus(hostId, cwd, 50, controller.signal)
      if (version !== requestVersion) return
      data.value = result
      if (result.status === 'error') {
        error.value = result.message || 'Git 状态读取失败'
      }
    } catch (err) {
      if (version !== requestVersion || (err instanceof DOMException && err.name === 'AbortError')) return
      data.value = null
      error.value = err instanceof Error ? err.message : 'Git 状态读取失败'
    } finally {
      if (version === requestVersion) loading.value = false
    }
  }

  function clear() {
    ++requestVersion
    controller?.abort()
    controller = null
    activeKey = ''
    data.value = null
    error.value = ''
    loading.value = false
  }

  onScopeDispose(clear)

  return {
    data,
    loading,
    error,
    isRepository,
    refresh,
    clear
  }
}
