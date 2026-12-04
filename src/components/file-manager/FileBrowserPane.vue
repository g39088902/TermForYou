<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import {
  store,
  currentHost,
  openFileInEditor,
  showToast,
  fetchRemoteDirectory,
  fetchSingleDirSize
} from '@/stores/workbenchStore'
import type { FileEntry } from '@/types'
import { t } from '@/i18n'
import {
  FolderOpen,
  FileCode2,
  FileArchive,
  Upload,
  Archive,
  RefreshCw,
  ArrowUp,
  Home,
  FilePlus,
  FolderPlus,
  Download,
  Trash2,
  Edit3,
  Copy,
  Search,
  Eye,
  EyeOff,
  Loader2,
  X,
  PackageOpen,
  ChevronRight,
  Zap
} from 'lucide-vue-next'

const props = defineProps<{
  selectedTarget: FileEntry | null
}>()

const emit = defineEmits<{
  'update:selectedTarget': [FileEntry | null]
  'directory-loaded': [string]
}>()

// 路径导航与搜索过滤状态
const searchQuery = ref('')
const isEditingPath = ref(false)
const pathInputVal = ref('')
const pathInputRef = ref<HTMLInputElement | null>(null)
const fileInputRef = ref<HTMLInputElement | null>(null)
const isDraggingOver = ref(false)
const isUploading = ref(false)
const uploadUseSudo = ref(false)
const isOperating = ref(false)

const currentCwd = computed(() => currentHost.value.currentCwd || '/root')

const breadcrumbSegments = computed(() => {
  const cwd = currentCwd.value
  if (!cwd || cwd === '/') return []
  const parts = cwd.split('/').filter(Boolean)
  return parts.map((part, idx) => ({
    name: part,
    path: '/' + parts.slice(0, idx + 1).join('/')
  }))
})

const filteredFiles = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return store.files
  return store.files.filter(
    (f) =>
      f.name.toLowerCase().includes(q) ||
      f.path.toLowerCase().includes(q) ||
      f.owner.toLowerCase().includes(q) ||
      f.permissions.toLowerCase().includes(q)
  )
})

function formatSize(bytes: number): string {
  if (!bytes || bytes < 0) return '0 B'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`
}

/**
 * 窄屏卡片式布局用 CSS 自定义属性注入列名（见 style.css 的 .table-wrapper::before）。
 * 值必须带引号，因为要喂给 `content`。
 */
const tableLabels = computed(() => ({
  '--label-2': `'${t('files.browser.colPermission')}'`,
  '--label-3': `'${t('files.browser.colOwner')}'`,
  '--label-4': `'${t('files.browser.colSize')}'`
}))

function isArchiveFile(name: string): boolean {
  const low = name.toLowerCase()
  return (
    low.endsWith('.tar.gz') ||
    low.endsWith('.tgz') ||
    low.endsWith('.zip') ||
    low.endsWith('.tar') ||
    low.endsWith('.tar.bz2') ||
    low.endsWith('.tar.xz')
  )
}

// 文件选择状态：单击目标供权限面板使用，多选集合供批量操作使用
const selectedFileForChmod = computed({
  get: () => props.selectedTarget,
  set: (file) => emit("update:selectedTarget", file)
})

const selectedPaths = ref<Set<string>>(new Set())
const lastSelectedPath = ref<string | null>(null)

const selectedFiles = computed(() => {
  return filteredFiles.value.filter((f) => selectedPaths.value.has(f.path))
})

const isAllSelected = computed(() => {
  if (filteredFiles.value.length === 0) return false
  return filteredFiles.value.every((f) => selectedPaths.value.has(f.path))
})

const isIndeterminate = computed(() => {
  if (filteredFiles.value.length === 0) return false
  const count = filteredFiles.value.filter((f) => selectedPaths.value.has(f.path)).length
  return count > 0 && count < filteredFiles.value.length
})

function toggleSelectAll() {
  if (isAllSelected.value) {
    selectedPaths.value = new Set()
    lastSelectedPath.value = null
  } else {
    selectedPaths.value = new Set(filteredFiles.value.map((f) => f.path))
    if (filteredFiles.value.length > 0) {
      lastSelectedPath.value = filteredFiles.value[0].path
    }
  }
}

function toggleRowSelection(file: FileEntry, event: Event) {
  event.stopPropagation()
  const nextSet = new Set(selectedPaths.value)
  if (nextSet.has(file.path)) {
    nextSet.delete(file.path)
  } else {
    nextSet.add(file.path)
  }
  selectedPaths.value = nextSet
  lastSelectedPath.value = file.path
  selectedFileForChmod.value = file
}

function handleRowClick(file: FileEntry, event: MouseEvent) {
  selectedFileForChmod.value = file

  const isMac = typeof navigator !== "undefined" && /Mac|iPod|iPhone|iPad/.test(navigator.platform)
  const isCtrlOrCmd = isMac ? event.metaKey : event.ctrlKey

  if (event.shiftKey && lastSelectedPath.value) {
    const allPaths = filteredFiles.value.map((f) => f.path)
    const prevIdx = allPaths.indexOf(lastSelectedPath.value)
    const currIdx = allPaths.indexOf(file.path)

    if (prevIdx !== -1 && currIdx !== -1) {
      const start = Math.min(prevIdx, currIdx)
      const end = Math.max(prevIdx, currIdx)
      const range = allPaths.slice(start, end + 1)

      if (!isCtrlOrCmd) {
        selectedPaths.value = new Set(range)
      } else {
        const nextSet = new Set(selectedPaths.value)
        range.forEach((p) => nextSet.add(p))
        selectedPaths.value = nextSet
      }
    } else {
      selectedPaths.value = new Set([file.path])
      lastSelectedPath.value = file.path
    }
  } else if (isCtrlOrCmd) {
    const nextSet = new Set(selectedPaths.value)
    if (nextSet.has(file.path)) {
      nextSet.delete(file.path)
    } else {
      nextSet.add(file.path)
    }
    selectedPaths.value = nextSet
    lastSelectedPath.value = file.path
  } else {
    selectedPaths.value = new Set([file.path])
    lastSelectedPath.value = file.path
  }
}

watch(
  () => store.files,
  (newFiles) => {
    if (!newFiles || newFiles.length === 0) {
      selectedFileForChmod.value = null
      selectedPaths.value = new Set()
      lastSelectedPath.value = null
      return
    }

    const currentPathSet = new Set(newFiles.map((f) => f.path))
    selectedPaths.value = new Set([...selectedPaths.value].filter((p) => currentPathSet.has(p)))

    if (selectedFileForChmod.value) {
      const match = newFiles.find((f) => f.path === selectedFileForChmod.value?.path)
      if (match) {
        selectedFileForChmod.value = match
        return
      }
    }
    selectedFileForChmod.value = null
  }
)

// 目录跳转与导航动作
async function loadDirectory(path?: string): Promise<boolean> {
  const ok = await fetchRemoteDirectory(path)
  if (ok) emit('directory-loaded', currentCwd.value)
  return ok
}

async function jumpToDir(path: string) {
  searchQuery.value = ''
  isEditingPath.value = false
  selectedPaths.value = new Set()
  lastSelectedPath.value = null
  const ok = await loadDirectory(path)
  if (ok) {
    showToast(t('files.toast.cwdChanged', { path: currentHost.value.currentCwd || path }))
  }
}

// 单独异步测算指定目录的磁盘占用
async function recalculateSingleDir(dirPath: string) {
  const name = dirPath.split('/').filter(Boolean).pop() || dirPath
  const size = await fetchSingleDirSize(dirPath)
  if (size !== null) {
    showToast(t('files.toast.dirMeasured', { name, size: formatSize(size) }))
  } else {
    showToast(t('files.toast.dirMeasureFailed', { name }))
  }
}

function goUpDirectory() {
  const cwd = currentCwd.value
  if (!cwd || cwd === '/') return
  const parts = cwd.split('/').filter(Boolean)
  parts.pop()
  const parent = parts.length === 0 ? '/' : '/' + parts.join('/')
  jumpToDir(parent)
}

function startEditPath() {
  pathInputVal.value = currentCwd.value
  isEditingPath.value = true
  nextTick(() => {
    pathInputRef.value?.focus()
    pathInputRef.value?.select()
  })
}

function submitPathInput() {
  const val = pathInputVal.value.trim()
  isEditingPath.value = false
  if (val && val !== currentCwd.value) {
    jumpToDir(val)
  }
}

function toggleHiddenFiles() {
  store.showHiddenFiles = !store.showHiddenFiles
  loadDirectory(currentCwd.value)
}

function handleRowDoubleClick(file: FileEntry) {
  if (file.isDir) {
    jumpToDir(file.path)
  } else {
    openFileInEditor(file.path)
  }
}

// ============================================================================
// 原生 <dialog> 模态框控制：新建文件、新建文件夹、重命名/移动、删除确认
// ============================================================================
type DialogMode = 'touch' | 'mkdir' | 'rename' | 'delete'
const actionDialogRef = ref<HTMLDialogElement | null>(null)
const dialogMode = ref<DialogMode>('touch')
const dialogInputName = ref('')
const dialogDirMode = ref('0755')
const dialogOpenEditorAfterTouch = ref(true)
const dialogUseSudo = ref(false)
const dialogTargetFile = ref<FileEntry | null>(null)
const dialogTargetFiles = ref<FileEntry[]>([])

function openActionDialog(mode: DialogMode, target?: FileEntry | FileEntry[]) {
  dialogMode.value = mode
  if (Array.isArray(target)) {
    dialogTargetFiles.value = target
    dialogTargetFile.value = target[0] ?? null
  } else if (target) {
    dialogTargetFiles.value = [target]
    dialogTargetFile.value = target
  } else {
    dialogTargetFiles.value = []
    dialogTargetFile.value = null
  }

  const cwd = currentCwd.value
  dialogUseSudo.value = false

  if (mode === 'touch') {
    dialogInputName.value = ''
    dialogOpenEditorAfterTouch.value = true
  } else if (mode === 'mkdir') {
    dialogInputName.value = ''
    dialogDirMode.value = '0755'
  } else if (mode === 'rename' && dialogTargetFile.value) {
    dialogInputName.value = dialogTargetFile.value.path
  }

  actionDialogRef.value?.showModal()
}

function closeActionDialog() {
  actionDialogRef.value?.close()
}

function joinRemotePath(baseDir: string, name: string): string {
  if (name.startsWith('/') || name.startsWith('~')) return name
  const cleanBase = baseDir.endsWith('/') ? baseDir.slice(0, -1) : baseDir
  return `${cleanBase}/${name}`
}

async function submitActionDialog() {
  const hostId = store.activeHostId
  if (!hostId) return

  const mode = dialogMode.value
  isOperating.value = true

  try {
    if (mode === 'touch') {
      const name = dialogInputName.value.trim()
      if (!name) return
      const fullPath = joinRemotePath(currentCwd.value, name)
      const res = await fetch(`http://127.0.0.1:8000/api/v1/ssh/files/${encodeURIComponent(hostId)}/touch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          path: fullPath,
          content: '',
          sudo: dialogUseSudo.value
        })
      })
      const data = await res.json()
      if (res.ok && data.status === 'ok') {
        showToast(t('files.toast.fileCreated', { path: fullPath }))
        closeActionDialog()
        await loadDirectory(currentCwd.value)
        if (dialogOpenEditorAfterTouch.value) {
          openFileInEditor(fullPath)
        }
      } else {
        showToast(data.message || t('files.toast.fileCreateFailed'))
      }
    } else if (mode === 'mkdir') {
      const name = dialogInputName.value.trim()
      if (!name) return
      const fullPath = joinRemotePath(currentCwd.value, name)
      const res = await fetch(`http://127.0.0.1:8000/api/v1/ssh/files/${encodeURIComponent(hostId)}/mkdir`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          path: fullPath,
          mode: dialogDirMode.value || '0755',
          sudo: dialogUseSudo.value
        })
      })
      const data = await res.json()
      if (res.ok && data.status === 'ok') {
        showToast(t('files.toast.dirCreated', { path: fullPath }))
        closeActionDialog()
        await loadDirectory(currentCwd.value)
      } else {
        showToast(data.message || t('files.toast.dirCreateFailed'))
      }
    } else if (mode === 'rename' && dialogTargetFile.value) {
      const newInput = dialogInputName.value.trim()
      if (!newInput) return
      const newPath = joinRemotePath(currentCwd.value, newInput)
      const res = await fetch(`http://127.0.0.1:8000/api/v1/ssh/files/${encodeURIComponent(hostId)}/rename`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          old_path: dialogTargetFile.value.path,
          new_path: newPath,
          sudo: dialogUseSudo.value
        })
      })
      const data = await res.json()
      if (res.ok && data.status === 'ok') {
        showToast(data.message || t('files.toast.renamed', { path: newPath }))
        closeActionDialog()
        await loadDirectory(currentCwd.value)
      } else {
        showToast(data.message || t('files.toast.renameFailed'))
      }
    } else if (mode === 'delete' && dialogTargetFiles.value.length > 0) {
      const targetPaths = dialogTargetFiles.value.map((f) => f.path)
      const res = await fetch(`http://127.0.0.1:8000/api/v1/ssh/files/${encodeURIComponent(hostId)}/delete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paths: targetPaths,
          sudo: dialogUseSudo.value
        })
      })
      const data = await res.json()
      if (res.ok && data.status === 'ok') {
        showToast(data.message || t('files.toast.deleted', { n: targetPaths.length }))
        selectedPaths.value = new Set([...selectedPaths.value].filter((p) => !targetPaths.includes(p)))
        closeActionDialog()
        await loadDirectory(currentCwd.value)
      } else {
        showToast(data.message || t('files.toast.deleteFailed'))
      }
    }
  } catch {
    showToast(t('files.toast.backendUnreachable'))
  } finally {
    isOperating.value = false
  }
}

// 批量删除模态框呼出
function openBatchDeleteDialog() {
  if (selectedFiles.value.length === 0) return
  openActionDialog('delete', selectedFiles.value)
}

// 批量打包选中项
async function compressSelectedEntries() {
  const hostId = store.activeHostId
  if (!hostId || selectedFiles.value.length === 0) return

  const list = selectedFiles.value
  const paths = list.map((f) => f.path)
  const baseName = list.length === 1 ? list[0].name : `batch_${list.length}items`
  const ts = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14)
  const outputPath = joinRemotePath(currentCwd.value, `${baseName}_${ts}.tar.gz`)

  showToast(t('files.toast.packingSelected', { n: paths.length, path: outputPath }))
  try {
    const res = await fetch(`http://127.0.0.1:8000/api/v1/ssh/files/${encodeURIComponent(hostId)}/archive`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        paths,
        output_path: outputPath,
        action: 'compress',
        sudo: false
      })
    })
    const data = await res.json()
    if (res.ok && data.status === 'ok') {
      showToast(data.message || t('files.toast.packed', { path: outputPath }))
      await loadDirectory(currentCwd.value)
    } else {
      showToast(data.message || t('files.toast.packFailed'))
    }
  } catch {
    showToast(t('files.toast.packBackendUnreachable'))
  }
}

// 批量下载选中项 (单项直接下载，多项自动打包为 .tar.gz 流式下载)
async function downloadSelectedEntries() {
  const hostId = store.activeHostId
  if (!hostId || selectedFiles.value.length === 0) return

  const list = selectedFiles.value
  if (list.length === 1) {
    downloadRemoteEntry(list[0])
    return
  }

  showToast(t('files.toast.downloadingSelected', { n: list.length }))
  const paths = list.map((f) => f.path)

  try {
    const res = await fetch(
      `http://127.0.0.1:8000/api/v1/ssh/files/${encodeURIComponent(hostId)}/download-batch`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paths })
      }
    )
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      showToast(err.detail || t('files.toast.downloadFailed'))
      return
    }

    const disposition = res.headers.get('Content-Disposition')
    let filename = `batch_download_${list.length}items.tar.gz`
    if (disposition && disposition.includes("filename*=UTF-8''")) {
      const parts = disposition.split("filename*=UTF-8''")
      if (parts[1]) filename = decodeURIComponent(parts[1])
    } else if (disposition && disposition.includes('filename=')) {
      const match = disposition.match(/filename="?([^"]+)"?/)
      if (match && match[1]) filename = match[1]
    }

    const blob = await res.blob()
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    window.URL.revokeObjectURL(url)
    showToast(t('files.toast.downloadStarted', { name: filename }))
  } catch {
    showToast(t('files.toast.downloadNetworkFailed'))
  }
}

// ============================================================================
// 文件复制、打包压缩 (.tar.gz)、解压、上传与下载
// ============================================================================
async function duplicateFile(file: FileEntry) {
  const hostId = store.activeHostId
  if (!hostId) return

  const extIdx = file.name.lastIndexOf('.')
  const copyName =
    extIdx > 0
      ? `${file.name.slice(0, extIdx)}_copy${file.name.slice(extIdx)}`
      : `${file.name}_copy`
  const destPath = joinRemotePath(currentCwd.value, copyName)

  try {
    const res = await fetch(`http://127.0.0.1:8000/api/v1/ssh/files/${encodeURIComponent(hostId)}/copy`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        src_path: file.path,
        dest_path: destPath,
        sudo: false
      })
    })
    const data = await res.json()
    if (res.ok && data.status === 'ok') {
      showToast(t('files.toast.duplicated', { path: destPath }))
      await loadDirectory(currentCwd.value)
    } else {
      showToast(data.message || t('files.toast.copyFailed'))
    }
  } catch {
    showToast(t('files.toast.copyBackendUnreachable'))
  }
}

async function compressTarget(targetPath?: string) {
  const hostId = store.activeHostId
  if (!hostId) return

  const pathToPack = targetPath || selectedFileForChmod.value?.path || currentCwd.value
  const baseName = pathToPack.split('/').filter(Boolean).pop() || 'backup'
  const ts = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14)
  const outputPath = joinRemotePath(currentCwd.value, `${baseName}_${ts}.tar.gz`)

  showToast(t('files.toast.packing', { path: pathToPack }))
  try {
    const res = await fetch(`http://127.0.0.1:8000/api/v1/ssh/files/${encodeURIComponent(hostId)}/archive`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        paths: [pathToPack],
        output_path: outputPath,
        action: 'compress',
        sudo: false
      })
    })
    const data = await res.json()
    if (res.ok && data.status === 'ok') {
      showToast(data.message || t('files.toast.packOneDone', { path: outputPath }))
      await loadDirectory(currentCwd.value)
    } else {
      showToast(data.message || t('files.toast.packFailed'))
    }
  } catch {
    showToast(t('files.toast.packBackendUnreachable'))
  }
}

async function extractArchive(file: FileEntry) {
  const hostId = store.activeHostId
  if (!hostId) return

  showToast(t('files.toast.extracting', { name: file.name, cwd: currentCwd.value }))
  try {
    const res = await fetch(`http://127.0.0.1:8000/api/v1/ssh/files/${encodeURIComponent(hostId)}/archive`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        paths: [file.path],
        target_dir: currentCwd.value,
        action: 'extract',
        sudo: false
      })
    })
    const data = await res.json()
    if (res.ok && data.status === 'ok') {
      showToast(data.message || t('files.toast.extracted', { name: file.name }))
      await loadDirectory(currentCwd.value)
    } else {
      showToast(data.message || t('files.toast.extractFailed'))
    }
  } catch {
    showToast(t('files.toast.extractBackendUnreachable'))
  }
}

function downloadRemoteEntry(file: FileEntry) {
  const hostId = store.activeHostId
  if (!hostId) return

  const url = `http://127.0.0.1:8000/api/v1/ssh/files/${encodeURIComponent(hostId)}/download?path=${encodeURIComponent(file.path)}`
  const a = document.createElement('a')
  a.href = url
  a.download = file.isDir ? `${file.name}.tar.gz` : file.name
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  showToast(
    file.isDir
      ? t('files.toast.downloadDirStarted', { name: file.name })
      : t('files.toast.downloadFileStarted', { name: file.name })
  )
}

function triggerUploadPicker() {
  fileInputRef.value?.click()
}

async function uploadFilesList(files: FileList | File[]) {
  const hostId = store.activeHostId
  if (!hostId || !files || files.length === 0) return

  isUploading.value = true
  const cwd = currentCwd.value
  const needSudo = uploadUseSudo.value
  let successCount = 0

  try {
    for (const file of Array.from(files)) {
      if (store.activeHostId !== hostId || currentCwd.value !== cwd) {
        showToast(t('files.toast.uploadAborted'))
        break
      }
      const remotePath = joinRemotePath(cwd, file.name)
      showToast(t('files.toast.uploading', { name: file.name, size: formatSize(file.size), path: remotePath }))
      const buf = await file.arrayBuffer()
      const res = await fetch(
        `http://127.0.0.1:8000/api/v1/ssh/files/${encodeURIComponent(hostId)}/upload?path=${encodeURIComponent(remotePath)}&sudo=${needSudo}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/octet-stream' },
          body: buf
        }
      )
      const data = await res.json()
      if (res.ok && data.status === 'ok') {
        successCount++
      } else {
        showToast(data.message || t('files.toast.uploadFailed', { name: file.name }))
      }
    }
    if (successCount > 0) {
      showToast(t('files.toast.uploadDone', { n: successCount, cwd }))
      if (store.activeHostId === hostId && currentCwd.value === cwd) {
        await loadDirectory(cwd)
      }
    }
  } catch {
    showToast(t('files.toast.uploadBackendUnreachable'))
  } finally {
    isUploading.value = false
    if (fileInputRef.value) {
      fileInputRef.value.value = ''
    }
  }
}

function handleFileUploadChange(e: Event) {
  const input = e.target as HTMLInputElement
  if (input.files && input.files.length > 0) {
    uploadFilesList(input.files)
  }
}

function handleDropUpload(e: DragEvent) {
  isDraggingOver.value = false
  if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
    uploadFilesList(e.dataTransfer.files)
  }
}

function handleRowKeydown(file: FileEntry, e: KeyboardEvent) {
  if (e.target !== e.currentTarget) return
  const row = e.currentTarget as HTMLElement
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault()
    const sib = (e.key === 'ArrowDown' ? row.nextElementSibling : row.previousElementSibling) as HTMLElement | null
    if (sib && sib.hasAttribute('data-file-row')) sib.focus()
  } else if (e.key === 'Enter') {
    e.preventDefault()
    handleRowDoubleClick(file)
  } else if (e.key === ' ') {
    e.preventDefault()
    toggleRowSelection(file, e)
  }
}

function handleKeyDown(e: KeyboardEvent) {
  // 当焦点在输入框或文本域内时不触发文件列表快捷键
  if (actionDialogRef.value?.open) return
  const activeEl = document.activeElement
  if (activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA')) {
    return
  }

  // Ctrl+A / Cmd+A: 全选当前筛选视图中的所有文件
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
    e.preventDefault()
    selectedPaths.value = new Set(filteredFiles.value.map((f) => f.path))
    if (filteredFiles.value.length > 0) {
      lastSelectedPath.value = filteredFiles.value[0].path
    }
  }

  // Escape: 清空多选状态
  if (e.key === 'Escape' && selectedPaths.value.size > 0) {
    e.preventDefault()
    selectedPaths.value = new Set()
    lastSelectedPath.value = null
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeyDown)

  if (store.activeHostId) {
    loadDirectory(currentHost.value.currentCwd || '~')
  }

  // Fallback for <dialog closedby="any"> light dismiss (modern-web-guidance: dialog)
  const dlg = actionDialogRef.value
  if (dlg && typeof HTMLDialogElement !== 'undefined' && !('closedBy' in HTMLDialogElement.prototype)) {
    const outside = (e: PointerEvent, dialog: HTMLDialogElement) => {
      const r = dialog.getBoundingClientRect()
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom
    }
    let pressedOutside = false
    dlg.addEventListener('pointerdown', (e) => {
      pressedOutside = outside(e, dlg)
    })
    dlg.addEventListener('pointerup', (e) => {
      if (pressedOutside && outside(e, dlg)) dlg.close()
    })
  }
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeyDown)
})
</script>

<template>
  <div class="h-full min-h-0 flex flex-col overflow-hidden">
    <!-- 隐藏的文件上传选择器 -->
    <input
      ref="fileInputRef"
      type="file"
      multiple
      class="hidden"
      @change="handleFileUploadChange"
    />

    <!-- 中间：SFTP 文件列表与工具栏 -->
    <div
      class="flex-1 bg-slate-900/90 border border-slate-800 rounded-xl flex flex-col overflow-hidden min-w-0 relative"
      @dragover.prevent="isDraggingOver = true"
      @dragleave.prevent="isDraggingOver = false"
      @drop.prevent="handleDropUpload"
    >
      <!-- 拖拽上传遮罩提示 -->
      <div
        v-if="isDraggingOver"
        class="absolute inset-0 bg-cyan-950/85 border-2 border-dashed border-cyan-400 rounded-xl z-30 flex flex-col items-center justify-center gap-2 pointer-events-none"
      >
        <Upload class="w-10 h-10 text-cyan-300 animate-bounce" />
        <div class="text-sm font-bold text-cyan-200">{{ t('files.browser.dropHint') }}</div>
        <div class="text-xs font-mono text-cyan-300">{{ currentCwd }}</div>
      </div>

      <!-- 第一行：路径面包屑导航 + 搜索过滤 -->
      <div class="p-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-950/50">
        <div class="flex items-center gap-1.5 flex-1 min-w-[280px]">
          <button
            type="button"
            @click="goUpDirectory"
            :disabled="currentCwd === '/'"
            :title="t('files.browser.upTitle')"
            class="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 cursor-pointer"
          >
            <ArrowUp class="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            @click="jumpToDir('~')"
            :title="t('files.browser.homeTitle')"
            class="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
          >
            <Home class="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            @click="loadDirectory(currentCwd)"
            :title="t('files.browser.refreshTitle')"
            class="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
          >
            <RefreshCw class="w-3.5 h-3.5" :class="store.filesLoading ? 'animate-spin text-cyan-400' : ''" />
          </button>

          <!-- 可点击面包屑 / 可编辑路径输入框 -->
          <div
            v-if="!isEditingPath"
            @click="startEditPath"
            :title="t('files.browser.pathEditTitle')"
            class="flex-1 flex items-center gap-0.5 px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 hover:border-cyan-500/50 font-mono text-xs overflow-x-auto cursor-text"
          >
            <button
              type="button"
              @click.stop="jumpToDir('/')"
              class="px-1 py-0.5 rounded hover:bg-slate-800 text-amber-400 font-bold cursor-pointer shrink-0"
            >
              /
            </button>
            <template v-for="(seg, idx) in breadcrumbSegments" :key="seg.path">
              <ChevronRight v-if="idx > 0" class="w-3 h-3 text-slate-600 shrink-0" />
              <button
                type="button"
                @click.stop="jumpToDir(seg.path)"
                class="px-1.5 py-0.5 rounded hover:bg-slate-800 text-amber-300 hover:text-cyan-300 cursor-pointer shrink-0"
              >
                {{ seg.name }}
              </button>
            </template>
          </div>

          <form
            v-else
            @submit.prevent="submitPathInput"
            class="flex-1 flex items-center gap-1"
          >
            <input
              ref="pathInputRef"
              v-model="pathInputVal"
              type="text"
              :placeholder="t('files.browser.pathPlaceholder')"
              :aria-label="t('files.browser.pathAria')"
              @blur="submitPathInput"
              @keydown.esc="isEditingPath = false"
              class="w-full px-2.5 py-1 rounded-lg bg-slate-950 border border-cyan-500 font-mono text-xs text-amber-300 focus:outline-none"
            />
          </form>
        </div>

        <!-- 搜索与隐藏文件开关 -->
        <div class="flex items-center gap-2">
          <div class="relative">
            <Search class="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              v-model="searchQuery"
              type="search"
              :placeholder="t('files.browser.searchPlaceholder')"
              :aria-label="t('files.browser.searchAria')"
              class="pl-8 pr-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 focus:border-cyan-500/60 text-xs text-slate-200 focus:outline-none w-52"
            />
          </div>

          <button
            type="button"
            @click="toggleHiddenFiles"
            :title="store.showHiddenFiles ? t('files.browser.hiddenShownTitle') : t('files.browser.hiddenHiddenTitle')"
            :class="[
              'flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs border cursor-pointer transition',
              store.showHiddenFiles
                ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40'
                : 'bg-slate-800 text-slate-400 border-slate-700'
            ]"
          >
            <Eye v-if="store.showHiddenFiles" class="w-3.5 h-3.5" />
            <EyeOff v-else class="w-3.5 h-3.5" />
            <span>{{ t('files.browser.hiddenLabel') }}</span>
          </button>
        </div>
      </div>

      <!-- 第二行：文件操作工具栏 -->
      <div class="px-3.5 py-2 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            @click="openActionDialog('touch')"
            class="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
          >
            <FilePlus class="w-3.5 h-3.5 text-emerald-400" />
            <span>{{ t('files.browser.newFile') }}</span>
          </button>

          <button
            type="button"
            @click="openActionDialog('mkdir')"
            class="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
          >
            <FolderPlus class="w-3.5 h-3.5 text-amber-400" />
            <span>{{ t('files.browser.newFolder') }}</span>
          </button>

          <button
            type="button"
            :disabled="isUploading"
            @click="triggerUploadPicker"
            class="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/30 border border-cyan-500/40 text-xs text-cyan-300 font-medium cursor-pointer disabled:opacity-50"
          >
            <Loader2 v-if="isUploading" class="w-3.5 h-3.5 animate-spin" />
            <Upload v-else class="w-3.5 h-3.5 text-cyan-400" />
            <span>{{ isUploading ? t('files.browser.uploading') : t('files.browser.upload') }}</span>
          </button>

          <label class="flex items-center gap-1.5 px-2 py-1 rounded-lg text-[11px] text-amber-300 cursor-pointer" :title="t('files.browser.sudoUploadTitle')">
            <input v-model="uploadUseSudo" type="checkbox" class="rounded" :disabled="isUploading" />
            <span>{{ t('files.browser.sudoUpload') }}</span>
          </label>

          <button
            type="button"
            @click="compressTarget()"
            class="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
          >
            <Archive class="w-3.5 h-3.5 text-amber-400" />
            <span>
              {{ selectedFileForChmod ? t('files.browser.packOne', { name: selectedFileForChmod.name }) : t('files.browser.packDefault') }}
            </span>
          </button>
        </div>

        <div class="flex items-center gap-2">
          <span class="text-[11px] font-mono text-slate-400">
            {{ t('files.browser.totalItems', { n: filteredFiles.length }) }}
          </span>
        </div>
      </div>

      <!-- 批量操作控制栏 (当选中文件时显示) -->
      <div
        v-if="selectedFiles.length > 0"
        class="px-3.5 py-2 bg-cyan-950/40 border-b border-cyan-500/40 flex flex-wrap items-center justify-between gap-2 select-none"
      >
        <div class="flex items-center gap-2">
          <span class="inline-flex items-center px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 font-mono font-bold text-xs border border-cyan-500/40">
            {{ t('files.browser.selected', { n: selectedFiles.length }) }}
          </span>
          <span class="text-slate-400 text-xs hidden sm:inline">
            {{ t('files.browser.selectionHint') }}
          </span>        </div>

        <div class="flex items-center gap-2 flex-wrap">
          <!-- 批量下载 -->
          <button
            type="button"
            @click="downloadSelectedEntries"
            class="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-medium text-xs cursor-pointer shadow-xs transition"
            :title="selectedFiles.length === 1 ? t('files.browser.downloadOneTitle') : t('files.browser.downloadManyTitle')"
          >
            <Download class="w-3.5 h-3.5" />
            <span>{{ t('files.browser.batchDownload', { n: selectedFiles.length }) }}</span>
          </button>

          <!-- 批量打包 -->
          <button
            type="button"
            @click="compressSelectedEntries"
            class="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs cursor-pointer transition"
            :title="t('files.browser.batchPackTitle')"
          >
            <Archive class="w-3.5 h-3.5 text-amber-400" />
            <span>{{ t('files.browser.batchPack') }}</span>
          </button>

          <!-- 批量删除 -->
          <button
            type="button"
            @click="openBatchDeleteDialog"
            class="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/40 font-medium text-xs cursor-pointer transition"
            :title="t('files.browser.batchDeleteTitle')"
          >
            <Trash2 class="w-3.5 h-3.5 text-rose-400" />
            <span>{{ t('files.browser.batchDelete', { n: selectedFiles.length }) }}</span>
          </button>

          <!-- 清除多选 -->
          <button
            type="button"
            @click="selectedPaths = new Set(); lastSelectedPath = null"
            class="flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-200 text-xs cursor-pointer transition"
            :title="t('files.browser.clearSelectionTitle')"
          >
            <X class="w-3.5 h-3.5" />
            <span>{{ t('files.browser.clear') }}</span>
          </button>
        </div>
      </div>

      <!-- 文件列表表格 -->
      <div tabindex="0" role="region" :aria-label="t('files.browser.listAria')" class="table-wrapper flex-1 relative">
        <div
          v-if="store.filesLoading"
          class="absolute inset-0 bg-slate-950/60 backdrop-blur-[1px] z-10 flex items-center justify-center gap-2 text-xs text-cyan-300"
        >
          <Loader2 class="w-4 h-4 animate-spin" />
          <span>{{ t('files.browser.syncing', { path: currentCwd }) }}</span>
        </div>

        <table class="text-left text-xs" :style="tableLabels">
          <thead class="bg-slate-950 text-slate-400 text-[11px] border-b border-slate-800">
            <tr>
              <th class="py-2.5 px-3 w-8 text-center">
                <input
                  type="checkbox"
                  :checked="isAllSelected"
                  :indeterminate="isIndeterminate"
                  @change="toggleSelectAll"
                  class="rounded border-slate-700 text-cyan-500 focus:ring-cyan-500/20 cursor-pointer"
                  :title="t('files.browser.selectAllTitle')"
                />
              </th>
              <th class="py-2.5 px-3">{{ t('files.browser.colName') }}</th>
              <th class="py-2.5 px-3">{{ t('files.browser.colPermissionOct') }}</th>
              <th class="py-2.5 px-3">{{ t('files.browser.colOwner') }}</th>
              <th class="py-2.5 px-3">{{ t('files.browser.colSizeTime') }}</th>
              <th class="py-2.5 px-3 text-right">{{ t('files.browser.colOps') }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-800/70">
            <!-- 返回上一级 (..) 行 -->
            <tr
              v-if="currentCwd !== '/'"
              @click="goUpDirectory"
              class="group hover:bg-slate-800/60 transition cursor-pointer bg-slate-950/30"
            >
              <td class="py-2 px-3 text-center text-slate-600"></td>
              <th class="py-2 px-3 font-mono font-medium text-amber-300">
                <div class="flex items-center gap-2">
                  <FolderOpen class="w-4 h-4 text-amber-400 shrink-0" />
                  <span class="group-hover:underline">{{ t('files.browser.parentRow') }}</span>
                </div>
              </th>
              <td class="py-2 px-3 font-mono text-slate-500">drwxr-xr-x</td>
              <td class="py-2 px-3 font-mono text-slate-500">--</td>
              <td class="py-2 px-3 font-mono text-slate-500">--</td>
              <td class="py-2 px-3 text-right">
                <button
                  type="button"
                  @click.stop="goUpDirectory"
                  class="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] cursor-pointer"
                >
                  {{ t('files.browser.parentButton') }}
                </button>              </td>
            </tr>

            <tr
              v-for="file in filteredFiles"
              :key="file.path"
              @click="handleRowClick(file, $event)"
              @dblclick="handleRowDoubleClick(file)"
              @keydown="handleRowKeydown(file, $event)"
              tabindex="0"
              :aria-selected="selectedPaths.has(file.path)"
              data-file-row
              :class="[
                'group hover:bg-slate-800/60 transition cursor-pointer select-none',
                selectedPaths.has(file.path)
                  ? 'is-selected bg-cyan-500/15 shadow-[inset_2px_0_0_0_#22d3ee] text-slate-100'
                  : selectedFileForChmod?.path === file.path
                  ? 'bg-slate-800/40'
                  : ''
              ]"
            >
              <td class="py-2.5 px-3 w-8 text-center" @click.stop>
                <input
                  type="checkbox"
                  :checked="selectedPaths.has(file.path)"
                  @click.stop
                  @change="toggleRowSelection(file, $event)"
                  class="rounded border-slate-700 text-cyan-500 focus:ring-cyan-500/20 cursor-pointer"
                  :title="t('files.browser.selectOne', { name: file.name })"
                />
              </td>
              <th class="py-2.5 px-3 font-mono font-medium text-slate-100">
                <div class="flex items-center gap-2">
                  <FolderOpen
                    v-if="file.isDir"
                    class="w-4 h-4 text-amber-400 shrink-0"
                  />
                  <FileArchive
                    v-else-if="isArchiveFile(file.name)"
                    class="w-4 h-4 text-purple-400 shrink-0"
                  />
                  <FileCode2
                    v-else
                    class="w-4 h-4 text-cyan-400 shrink-0"
                  />
                  <div class="min-w-0">
                    <div class="flex items-center gap-1.5">
                      <button
                        v-if="file.isDir"
                        type="button"
                        @click.stop="jumpToDir(file.path)"
                        class="hover:text-amber-300 group-hover:text-amber-300 hover:underline text-left font-semibold cursor-pointer truncate"
                      >
                        {{ file.name }}
                      </button>
                      <button
                        v-else
                        type="button"
                        @click.stop="openFileInEditor(file.path)"
                        :title="t('files.browser.openInEditorTitle')"
                        class="hover:text-cyan-300 group-hover:text-cyan-300 hover:underline text-left font-medium cursor-pointer truncate text-slate-100"
                      >
                        {{ file.name }}
                      </button>
                      <span
                        v-if="file.isSymlink"
                        class="text-[10px] px-1.5 py-0.2 rounded bg-purple-500/15 text-purple-300 border border-purple-500/30"
                        :title="file.linkTarget ? t('files.browser.symlinkTargetTitle', { target: file.linkTarget }) : t('files.browser.symlinkTitle')"
                      >
                        symlink {{ file.linkTarget ? `→ ${file.linkTarget}` : '' }}
                      </span>
                    </div>
                    <div class="text-[10px] text-slate-400 group-hover:text-slate-300 truncate transition-colors">{{ file.path }}</div>
                  </div>
                </div>
              </th>
              <td class="py-2.5 px-3 font-mono whitespace-nowrap">
                <span class="text-emerald-300">{{ file.permissions }}</span>
                <span class="text-slate-500 ml-1">({{ file.octal }})</span>
              </td>
              <td class="py-2.5 px-3 font-mono text-slate-300 whitespace-nowrap">
                {{ file.owner }}:{{ file.group }}
              </td>
              <td class="py-2.5 px-3 font-mono text-slate-400 whitespace-nowrap">
                <div v-if="!file.isDir">{{ formatSize(file.sizeBytes) }}</div>
                <div v-else class="flex items-center gap-1.5">
                  <!-- 正在异步测算中 -->
                  <template v-if="store.calculatingDirs.includes(file.path) || (store.dirDiskUsage.loading && store.dirSizes[file.path] === undefined)">
                    <span class="inline-flex items-center gap-1 text-[11px] text-cyan-400/90 animate-pulse" :title="t('files.browser.measuringTitle')">
                      <Loader2 class="w-3 h-3 animate-spin text-cyan-400 shrink-0" />
                      <span>{{ t('files.browser.measuring') }}</span>
                    </span>
                  </template>
                  <!-- 已获取目录大小 -->
                  <template v-else-if="store.dirSizes[file.path] !== undefined">
                    <button
                      type="button"
                      @click.stop="recalculateSingleDir(file.path)"
                      class="inline-flex items-center gap-1 text-[11px] font-medium text-cyan-300 hover:text-cyan-200 cursor-pointer hover:underline"
                      :title="t('files.browser.dirSizeTitle', { size: formatSize(store.dirSizes[file.path]) })"
                    >
                      <span class="inline-flex items-center gap-1">
                        <FolderOpen class="w-3 h-3 text-amber-400" />
                        {{ formatSize(store.dirSizes[file.path]) }}
                      </span>
                    </button>
                    <button
                      type="button"
                      @click.stop="recalculateSingleDir(file.path)"
                      :title="t('files.browser.remeasureTitle')"
                      class="opacity-0 group-hover:opacity-100 hover:text-cyan-300 text-slate-500 transition-opacity p-0.5 cursor-pointer"
                    >
                      <RefreshCw class="w-2.5 h-2.5" />
                    </button>
                  </template>
                  <!-- 未测算状态 -->
                  <template v-else>
                    <span class="text-slate-400">{{ t('files.browser.dirLabel') }}</span>
                    <button
                      type="button"
                      @click.stop="recalculateSingleDir(file.path)"
                      :title="t('files.browser.measureTitle')"
                      class="opacity-0 group-hover:opacity-100 text-[10px] px-1.5 py-0.5 rounded bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 transition-opacity cursor-pointer inline-flex items-center gap-0.5"
                    >
                      <Zap class="w-2.5 h-2.5" />
                      <span>{{ t('files.browser.measure') }}</span>
                    </button>
                  </template>
                </div>
                <div class="text-[10px] text-slate-500">{{ file.modifiedAt }}</div>
              </td>
              <td class="py-2.5 px-3 text-right whitespace-nowrap">
                <div class="inline-flex items-center gap-1 justify-end">
                  <!-- 目录进入 / 文件编辑 -->
                  <button
                    v-if="file.isDir"
                    type="button"
                    @click.stop="jumpToDir(file.path)"
                    class="px-2 py-1 rounded bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-[11px] font-medium cursor-pointer"
                  >
                    {{ t('files.browser.enter') }}
                  </button>
                  <button
                    v-else
                    type="button"
                    @click.stop="openFileInEditor(file.path)"
                    class="px-2 py-1 rounded bg-cyan-600 hover:bg-cyan-500 text-white text-[11px] font-medium cursor-pointer"
                  >
                    {{ t('files.browser.edit') }}
                  </button>
                  <!-- 归档文件一键解压 -->
                  <button
                    v-if="!file.isDir && isArchiveFile(file.name)"
                    type="button"
                    @click.stop="extractArchive(file)"
                    :title="t('files.browser.extractTitle')"
                    class="px-2 py-1 rounded bg-purple-500/15 hover:bg-purple-500/25 text-purple-300 border border-purple-500/30 text-[11px] cursor-pointer flex items-center gap-0.5"
                  >
                    <PackageOpen class="w-3 h-3" />
                    <span>{{ t('files.browser.extract') }}</span>
                  </button>

                  <!-- 下载文件或打包下载目录 -->
                  <button
                    type="button"
                    @click.stop="downloadRemoteEntry(file)"
                    :title="file.isDir ? t('files.browser.downloadDirTitle') : t('files.browser.downloadFileTitle')"
                    class="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-cyan-300 cursor-pointer"
                  >
                    <Download class="w-3.5 h-3.5" />
                  </button>

                  <!-- 复制副本 (仅文件) -->
                  <button
                    v-if="!file.isDir"
                    type="button"
                    @click.stop="duplicateFile(file)"
                    :title="t('files.browser.duplicateTitle')"
                    class="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-emerald-300 cursor-pointer"
                  >
                    <Copy class="w-3.5 h-3.5" />
                  </button>

                  <!-- 重命名 / 移动 -->
                  <button
                    type="button"
                    @click.stop="openActionDialog('rename', file)"
                    :title="t('files.browser.renameTitle')"
                    class="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-amber-300 cursor-pointer"
                  >
                    <Edit3 class="w-3.5 h-3.5" />
                  </button>

                  <!-- 删除 -->
                  <button
                    type="button"
                    @click.stop="openActionDialog('delete', file)"
                    :title="t('files.browser.deleteTitle')"
                    class="p-1.5 rounded bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 cursor-pointer"
                  >
                    <Trash2 class="w-3.5 h-3.5" />
                  </button>
                </div>
              </td>
            </tr>

            <tr v-if="!store.filesLoading && filteredFiles.length === 0">
              <td colspan="6" class="py-10 text-center text-slate-400 text-xs">
                {{
                  store.filesError
                    ? store.filesError
                    : searchQuery
                      ? t('files.browser.emptyNoMatch', { query: searchQuery })
                      : t('files.browser.emptyDir')
                }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 原生 <dialog> 模态框：新建文件 / 新建文件夹 / 重命名 / 删除确认 -->
    <dialog
      ref="actionDialogRef"
      closedby="any"
      aria-labelledby="file-action-dialog-title"
      class="m-auto w-[440px] max-w-[92vw] rounded-xl bg-slate-900 border border-slate-700 text-slate-100 shadow-2xl p-0 overflow-hidden"
    >
      <div class="px-4 py-3 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
        <h2 id="file-action-dialog-title" class="text-xs font-bold text-slate-100">
          <template v-if="dialogMode === 'touch'">{{ t('files.browser.dialog.newFile') }}</template>
          <template v-else-if="dialogMode === 'mkdir'">{{ t('files.browser.dialog.newFolder') }}</template>
          <template v-else-if="dialogMode === 'rename'">{{ t('files.browser.dialog.rename') }}</template>
          <template v-else>{{ t('files.browser.dialog.delete') }}</template>
        </h2>
        <button
          type="button"
          @click="closeActionDialog"
          :aria-label="t('files.browser.dialog.closeAria')"
          class="text-slate-400 hover:text-slate-100 cursor-pointer"
        >
          <X class="w-4 h-4" />
        </button>
      </div>

      <form @submit.prevent="submitActionDialog" class="p-4 space-y-3 text-xs">
        <div class="text-[11px] font-mono text-slate-400">
          {{ t('files.browser.dialog.currentDir') }} <span class="text-amber-300">{{ currentCwd }}</span>
        </div>

        <template v-if="dialogMode === 'touch' || dialogMode === 'mkdir' || dialogMode === 'rename'">
          <div>
            <label class="block text-slate-300 mb-1 font-medium">
              {{
                dialogMode === 'touch'
                  ? t('files.browser.dialog.nameNewFile')
                  : dialogMode === 'mkdir'
                    ? t('files.browser.dialog.nameNewFolder')
                    : t('files.browser.dialog.nameTarget')
              }}
            </label>
            <input
              v-model="dialogInputName"
              type="text"
              required
              autofocus
              :placeholder="dialogMode === 'touch' ? t('files.browser.dialog.namePlaceholderFile') : t('files.browser.dialog.namePlaceholderDir')"
              class="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 focus:border-cyan-500 font-mono text-xs text-slate-100 focus:outline-none"
            />
          </div>

          <div v-if="dialogMode === 'mkdir'">
            <label class="block text-slate-300 mb-1 font-medium">{{ t('files.browser.dialog.initialMode') }}</label>
            <input
              v-model="dialogDirMode"
              type="text"
              class="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 font-mono text-xs text-amber-300 focus:outline-none"
            />
          </div>

          <label v-if="dialogMode === 'touch'" class="flex items-center gap-2 text-slate-300 cursor-pointer">
            <input v-model="dialogOpenEditorAfterTouch" type="checkbox" class="rounded" />
            <span>{{ t('files.browser.dialog.openAfterCreate') }}</span>
          </label>
        </template>

        <template v-else-if="dialogMode === 'delete' && dialogTargetFiles.length > 0">
          <div class="p-3 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-200 space-y-2">
            <div class="font-semibold text-xs text-rose-100">
              <template v-if="dialogTargetFiles.length === 1">
                {{ dialogTargetFiles[0].isDir ? t('files.browser.dialog.deleteOneDir') : t('files.browser.dialog.deleteOneFile') }}
              </template>
              <template v-else>
                {{ t('files.browser.dialog.deleteMany', { n: dialogTargetFiles.length }) }}
              </template>
            </div>
            <div class="max-h-40 overflow-y-auto space-y-1 font-mono text-[11px] text-rose-300 pr-1 divide-y divide-rose-500/20">
              <div v-for="target in dialogTargetFiles" :key="target.path" class="flex items-center gap-1.5 py-0.5 truncate">
                <span class="text-rose-400 text-xs shrink-0">✕</span>
                <span class="font-medium shrink-0">[{{ target.isDir ? t('files.browser.dialog.tagDir') : t('files.browser.dialog.tagFile') }}]</span>
                <span :title="target.path" class="truncate">{{ target.path }}</span>
              </div>
            </div>
          </div>
        </template>

        <label class="flex items-center gap-2 text-amber-300 cursor-pointer pt-1">
          <input v-model="dialogUseSudo" type="checkbox" class="rounded" />
          <span>{{ t('files.browser.dialog.sudo') }}</span>
        </label>

        <div class="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
          <button
            type="button"
            @click="closeActionDialog"
            :autofocus="dialogMode === 'delete'"
            class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
          >
            {{ t('files.browser.dialog.cancel') }}
          </button>
          <button
            type="submit"
            :disabled="isOperating"
            :class="[
              'px-3.5 py-1.5 rounded-lg font-semibold text-white cursor-pointer flex items-center gap-1.5 disabled:opacity-50',
              dialogMode === 'delete' ? 'bg-rose-600 hover:bg-rose-500' : 'bg-cyan-600 hover:bg-cyan-500'
            ]"
          >
            <Loader2 v-if="isOperating" class="w-3.5 h-3.5 animate-spin" />
            <span>{{ dialogMode === 'delete' ? t('files.browser.dialog.confirmDelete') : t('files.browser.dialog.confirm') }}</span>
          </button>
        </div>
      </form>
    </dialog>
  </div>
</template>
