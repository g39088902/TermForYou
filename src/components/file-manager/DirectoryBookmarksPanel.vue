<script setup lang="ts">
import { computed, ref } from 'vue'
import { Bookmark, Plus, X } from 'lucide-vue-next'
import { currentHost, showToast } from '@/stores/workbenchStore'
import { t } from '@/i18n'
import type { MessageKey } from '@/i18n'

/**
 * 书签只持久化路径与 custom 标记，不存展示文案。
 * 默认书签的标签由路径查字典得到；自定义书签直接显示路径末段（属于数据，不翻译）。
 * 早期版本把中文 label 写进了 localStorage，切英文后会残留中文，这里读取时直接忽略 label。
 */
interface BookmarkItem {
  path: string
  custom?: boolean
}

const emit = defineEmits<{
  navigate: [string]
}>()

const DEFAULT_BOOKMARK_PATHS: ReadonlyArray<{ path: string; key: MessageKey }> = [
  { path: '~', key: 'bookmarks.defaults.home' },
  { path: '/', key: 'bookmarks.defaults.root' },
  { path: '/etc/nginx', key: 'bookmarks.defaults.nginx' },
  { path: '/etc/systemd/system', key: 'bookmarks.defaults.systemd' },
  { path: '/etc', key: 'bookmarks.defaults.etc' },
  { path: '/var/log', key: 'bookmarks.defaults.log' },
  { path: '/opt', key: 'bookmarks.defaults.opt' },
  { path: '/tmp', key: 'bookmarks.defaults.tmp' }
]

const DEFAULT_BOOKMARK_KEYS = new Map<string, MessageKey>()
for (const item of DEFAULT_BOOKMARK_PATHS) DEFAULT_BOOKMARK_KEYS.set(item.path, item.key)

function loadBookmarks(): BookmarkItem[] {
  try {
    const raw = localStorage.getItem('termforyou_file_bookmarks')
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed
          .filter((item): item is { path: string; custom?: boolean } =>
            typeof item?.path === 'string' && item.path.length > 0
          )
          .map((item) => ({ path: item.path, custom: Boolean(item.custom) }))
      }
    }
  } catch {
    // ignore
  }
  return DEFAULT_BOOKMARK_PATHS.map((item) => ({ path: item.path }))
}

const bookmarks = ref<BookmarkItem[]>(loadBookmarks())
const currentCwd = computed(() => currentHost.value.currentCwd || '/root')

function basenameOf(path: string): string {
  return path.split('/').filter(Boolean).pop() || path
}

function bookmarkLabel(bookmark: BookmarkItem): string {
  const key = DEFAULT_BOOKMARK_KEYS.get(bookmark.path)
  return key ? t(key) : basenameOf(bookmark.path)
}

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
    showToast(t('bookmarks.toast.exists', { path: cwd }))
    return
  }
  bookmarks.value.unshift({ path: cwd, custom: true })
  saveBookmarks()
  showToast(t('bookmarks.toast.added', { path: cwd }))
}

function removeBookmark(path: string) {
  bookmarks.value = bookmarks.value.filter((bookmark) => bookmark.path !== path)
  saveBookmarks()
  showToast(t('bookmarks.toast.removed', { path }))
}
</script>

<template>
  <section class="h-full flex flex-col gap-3 p-4" :aria-label="t('bookmarks.aria')">
    <div class="flex items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
      <div class="flex items-center gap-2 text-xs font-bold text-slate-100">
        <Bookmark class="w-4 h-4 text-amber-400" />
        <span>{{ t('bookmarks.title') }}</span>
      </div>
      <button
        type="button"
        @click="addCurrentDirBookmark"
        :title="t('bookmarks.addTitle')"
        class="flex items-center gap-1 px-2 py-1 rounded bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-[11px] cursor-pointer shrink-0"
      >
        <Plus class="w-3 h-3" />
        <span>{{ t('bookmarks.add') }}</span>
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
          <div class="font-medium truncate">{{ bookmarkLabel(bookmark) }}</div>
          <div class="font-mono text-[10px] text-slate-400 mt-0.5 truncate">{{ bookmark.path }}</div>
        </button>
        <button
          v-if="bookmark.custom"
          type="button"
          @click="removeBookmark(bookmark.path)"
          :title="t('bookmarks.removeTitle')"
          :aria-label="t('bookmarks.removeTitle')"
          class="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1.5 mr-1 rounded hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 cursor-pointer shrink-0"
        >
          <X class="w-3 h-3" />
        </button>
      </div>
    </div>
  </section>
</template>
