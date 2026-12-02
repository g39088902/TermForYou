<script setup lang="ts">
import { computed, ref } from 'vue'
import { Bookmark, Plus, X } from 'lucide-vue-next'
import { currentHost, showToast } from '@/stores/workbenchStore'

interface BookmarkItem {
  label: string
  path: string
  custom?: boolean
}

const emit = defineEmits<{
  navigate: [string]
}>()

const DEFAULT_BOOKMARKS: BookmarkItem[] = [
  { label: '用户家目录 (~)', path: '~' },
  { label: '系统根目录 (/)', path: '/' },
  { label: 'Nginx 配置目录', path: '/etc/nginx' },
  { label: 'Systemd 单元目录', path: '/etc/systemd/system' },
  { label: '系统配置目录 (/etc)', path: '/etc' },
  { label: '系统日志目录 (/var/log)', path: '/var/log' },
  { label: '应用部署目录 (/opt)', path: '/opt' },
  { label: '临时缓存目录 (/tmp)', path: '/tmp' }
]

function loadBookmarks(): BookmarkItem[] {
  try {
    const raw = localStorage.getItem('termforyou_file_bookmarks')
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length > 0) return parsed
    }
  } catch {
    // ignore
  }
  return [...DEFAULT_BOOKMARKS]
}

const bookmarks = ref<BookmarkItem[]>(loadBookmarks())
const currentCwd = computed(() => currentHost.value.currentCwd || '/root')

function saveBookmarks() {
  try {
    localStorage.setItem('termforyou_file_bookmarks', JSON.stringify(bookmarks.value))
  } catch {
    // ignore
  }
}

function addCurrentDirBookmark() {
  const cwd = currentCwd.value
  if (bookmarks.value.some((bookmark) => bookmark.path === cwd)) {
    showToast(`目录 ${cwd} 已在收藏书签中`)
    return
  }
  const name = cwd === '/' ? '系统根目录 (/)' : `${cwd.split('/').filter(Boolean).pop() || cwd} 目录`
  bookmarks.value.unshift({ label: name, path: cwd, custom: true })
  saveBookmarks()
  showToast(`已收藏目录书签: ${cwd}`)
}

function removeBookmark(path: string) {
  bookmarks.value = bookmarks.value.filter((bookmark) => bookmark.path !== path)
  saveBookmarks()
  showToast(`已移除书签: ${path}`)
}
</script>

<template>
  <section class="h-full flex flex-col gap-3 p-4" aria-label="高频目录书签">
    <div class="flex items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
      <div class="flex items-center gap-2 text-xs font-bold text-slate-100">
        <Bookmark class="w-4 h-4 text-amber-400" />
        <span>高频目录书签</span>
      </div>
      <button
        type="button"
        @click="addCurrentDirBookmark"
        title="将当前目录加入书签"
        class="flex items-center gap-1 px-2 py-1 rounded bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-[11px] cursor-pointer shrink-0"
      >
        <Plus class="w-3 h-3" />
        <span>收藏当前</span>
      </button>
    </div>

    <div class="space-y-1 overflow-y-auto pr-1 flex-1 min-h-0">
      <div
        v-for="bookmark in bookmarks"
        :key="bookmark.path"
        :class="[
          'group w-full text-left rounded-lg text-xs transition border flex items-center gap-1',
          currentCwd === bookmark.path
            ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40'
            : 'text-slate-300 border-transparent hover:bg-slate-800'
        ]"
      >
        <button
          type="button"
          @click="emit('navigate', bookmark.path)"
          class="min-w-0 flex-1 px-2.5 py-2 text-left cursor-pointer"
        >
          <div class="font-medium truncate">{{ bookmark.label }}</div>
          <div class="font-mono text-[10px] text-slate-400 mt-0.5 truncate">{{ bookmark.path }}</div>
        </button>
        <button
          v-if="bookmark.custom"
          type="button"
          @click="removeBookmark(bookmark.path)"
          title="移除此书签"
          aria-label="移除此书签"
          class="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1.5 mr-1 rounded hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 cursor-pointer shrink-0"
        >
          <X class="w-3 h-3" />
        </button>
      </div>
    </div>
  </section>
</template>
