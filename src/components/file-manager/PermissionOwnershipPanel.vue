<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Loader2, Shield } from 'lucide-vue-next'
import { store, showToast } from '@/stores/workbenchStore'
import type { FileEntry } from '@/types'

const props = defineProps<{
  selectedTarget: FileEntry | null
}>()

const emit = defineEmits<{
  applied: []
}>()

const chmodMatrix = ref({
  ownerR: true,
  ownerW: true,
  ownerX: false,
  groupR: true,
  groupW: false,
  groupX: false,
  otherR: true,
  otherW: false,
  otherX: false,
  recursive: false,
  sudo: false
})
const chownOwner = ref('root')
const chownGroup = ref('root')
const isApplyingChmod = ref(false)

function formatSize(bytes: number): string {
  if (!bytes || bytes < 0) return '0 B'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(2)} MB`
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`
}

function syncChmodFromEntry(file: FileEntry | null) {
  if (!file) return
  const oct = (file.octal || '0644').padStart(4, '0').slice(-3)
  const o = parseInt(oct[0] || '6', 10)
  const g = parseInt(oct[1] || '4', 10)
  const t = parseInt(oct[2] || '4', 10)

  chmodMatrix.value.ownerR = (o & 4) !== 0
  chmodMatrix.value.ownerW = (o & 2) !== 0
  chmodMatrix.value.ownerX = (o & 1) !== 0
  chmodMatrix.value.groupR = (g & 4) !== 0
  chmodMatrix.value.groupW = (g & 2) !== 0
  chmodMatrix.value.groupX = (g & 1) !== 0
  chmodMatrix.value.otherR = (t & 4) !== 0
  chmodMatrix.value.otherW = (t & 2) !== 0
  chmodMatrix.value.otherX = (t & 1) !== 0
  chownOwner.value = file.owner || 'root'
  chownGroup.value = file.group || 'root'
  chmodMatrix.value.recursive = false
  chmodMatrix.value.sudo = false
}

watch(() => props.selectedTarget, (file) => syncChmodFromEntry(file), { immediate: true })

watch(
  () => store.files,
  (files) => {
    const target = props.selectedTarget
    if (!target) return
    const match = files.find((file) => file.path === target.path)
    if (match) syncChmodFromEntry(match)
  }
)

const computedOctal = computed(() => {
  const m = chmodMatrix.value
  const o = (m.ownerR ? 4 : 0) + (m.ownerW ? 2 : 0) + (m.ownerX ? 1 : 0)
  const g = (m.groupR ? 4 : 0) + (m.groupW ? 2 : 0) + (m.groupX ? 1 : 0)
  const t = (m.otherR ? 4 : 0) + (m.otherW ? 2 : 0) + (m.otherX ? 1 : 0)
  return `0${o}${g}${t}`
})

const computedSymbolic = computed(() => {
  const m = chmodMatrix.value
  const prefix = props.selectedTarget?.isDir ? 'd' : '-'
  const bit = (r: boolean, w: boolean, x: boolean) => `${r ? 'r' : '-'}${w ? 'w' : '-'}${x ? 'x' : '-'}`
  return `${prefix}${bit(m.ownerR, m.ownerW, m.ownerX)}${bit(m.groupR, m.groupW, m.groupX)}${bit(m.otherR, m.otherW, m.otherX)}`
})

function setQuickOctalPreset(oct: string) {
  const clean = oct.slice(-3)
  const o = parseInt(clean[0] || '6', 10)
  const g = parseInt(clean[1] || '4', 10)
  const t = parseInt(clean[2] || '4', 10)
  chmodMatrix.value.ownerR = (o & 4) !== 0
  chmodMatrix.value.ownerW = (o & 2) !== 0
  chmodMatrix.value.ownerX = (o & 1) !== 0
  chmodMatrix.value.groupR = (g & 4) !== 0
  chmodMatrix.value.groupW = (g & 2) !== 0
  chmodMatrix.value.groupX = (g & 1) !== 0
  chmodMatrix.value.otherR = (t & 4) !== 0
  chmodMatrix.value.otherW = (t & 2) !== 0
  chmodMatrix.value.otherX = (t & 1) !== 0
}

async function applyChmod() {
  const target = props.selectedTarget
  const hostId = store.activeHostId
  if (!target || !hostId || isApplyingChmod.value) return

  isApplyingChmod.value = true
  try {
    const res = await fetch(`http://127.0.0.1:8000/api/v1/ssh/files/${encodeURIComponent(hostId)}/chmod`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        path: target.path,
        octal: computedOctal.value,
        recursive: chmodMatrix.value.recursive,
        owner: chownOwner.value.trim() || target.owner,
        group: chownGroup.value.trim() || target.group,
        sudo: chmodMatrix.value.sudo
      })
    })
    const data = await res.json()
    if (res.ok && data.status === 'ok') {
      target.octal = data.octal || computedOctal.value
      target.permissions = data.permissions || computedSymbolic.value
      if (data.owner) target.owner = data.owner
      if (data.group) target.group = data.group
      showToast(data.message || `已更新权限: ${target.path} -> ${computedOctal.value}`)
      if (store.activeHostId === hostId) emit('applied')
    } else {
      showToast(data.message || '修改文件权限失败')
    }
  } catch {
    showToast('修改权限失败：无法连接后端服务')
  } finally {
    isApplyingChmod.value = false
  }
}
</script>

<template>
  <section class="h-full flex flex-col gap-3.5 p-4" aria-label="权限与归属管理">
    <div class="flex items-center gap-2 text-xs font-bold text-slate-100 border-b border-slate-800 pb-2.5">
      <Shield class="w-4 h-4 text-cyan-400" />
      <span>权限与归属管理 (chmod/chown)</span>
    </div>

    <template v-if="selectedTarget">
      <div class="p-2.5 rounded-lg bg-slate-950 border border-slate-800 font-mono">
        <div class="flex items-center justify-between text-[10px] text-slate-400">
          <span>当前选中目标：</span>
          <span>{{ selectedTarget.isDir ? '目录' : formatSize(selectedTarget.sizeBytes) }}</span>
        </div>
        <div class="text-cyan-300 truncate mt-0.5 font-semibold" :title="selectedTarget.path">
          {{ selectedTarget.name }}
        </div>
        <div class="text-[10px] text-slate-500 truncate">{{ selectedTarget.path }}</div>
      </div>

      <div class="grid grid-cols-4 gap-1.5 text-[11px] font-mono">
        <button
          v-for="preset in ['0644', '0755', '0600', '0777']"
          :key="preset"
          type="button"
          @click="setQuickOctalPreset(preset)"
          class="py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer border border-slate-700"
        >
          {{ preset }}
        </button>
      </div>

      <div class="grid grid-cols-4 gap-2 text-center items-center bg-slate-950 p-3 rounded-lg border border-slate-800">
        <div class="text-left text-[11px] text-slate-400">角色</div>
        <div class="font-mono text-[11px] text-slate-300">读(4)</div>
        <div class="font-mono text-[11px] text-slate-300">写(2)</div>
        <div class="font-mono text-[11px] text-slate-300">执行(1)</div>

        <div class="text-left text-slate-200 font-medium">所有者</div>
        <input v-model="chmodMatrix.ownerR" type="checkbox" aria-label="所有者读权限" />
        <input v-model="chmodMatrix.ownerW" type="checkbox" aria-label="所有者写权限" />
        <input v-model="chmodMatrix.ownerX" type="checkbox" aria-label="所有者执行权限" />

        <div class="text-left text-slate-200 font-medium">用户组</div>
        <input v-model="chmodMatrix.groupR" type="checkbox" aria-label="用户组读权限" />
        <input v-model="chmodMatrix.groupW" type="checkbox" aria-label="用户组写权限" />
        <input v-model="chmodMatrix.groupX" type="checkbox" aria-label="用户组执行权限" />

        <div class="text-left text-slate-200 font-medium">其他</div>
        <input v-model="chmodMatrix.otherR" type="checkbox" aria-label="其他用户读权限" />
        <input v-model="chmodMatrix.otherW" type="checkbox" aria-label="其他用户写权限" />
        <input v-model="chmodMatrix.otherX" type="checkbox" aria-label="其他用户执行权限" />
      </div>

      <div class="flex items-center justify-between p-2.5 rounded-lg bg-slate-950 border border-slate-800 font-mono">
        <div>
          <div class="text-[10px] text-slate-400">八进制值</div>
          <div class="text-sm font-bold text-amber-300">{{ computedOctal }}</div>
        </div>
        <div class="text-right">
          <div class="text-[10px] text-slate-400">符号表示</div>
          <div class="text-sm font-bold text-emerald-300">{{ computedSymbolic }}</div>
        </div>
      </div>

      <div class="grid grid-cols-2 gap-2">
        <div>
          <label class="block text-[10px] text-slate-400 mb-1">所有者 (Owner)</label>
          <input
            v-model="chownOwner"
            type="text"
            aria-label="文件所有者"
            class="w-full px-2 py-1 rounded bg-slate-950 border border-slate-800 font-mono text-xs text-slate-200 focus:border-cyan-500/60 focus:outline-none"
          />
        </div>
        <div>
          <label class="block text-[10px] text-slate-400 mb-1">用户组 (Group)</label>
          <input
            v-model="chownGroup"
            type="text"
            aria-label="文件用户组"
            class="w-full px-2 py-1 rounded bg-slate-950 border border-slate-800 font-mono text-xs text-slate-200 focus:border-cyan-500/60 focus:outline-none"
          />
        </div>
      </div>

      <div class="space-y-1.5 pt-1">
        <label class="flex items-center gap-2 text-slate-300 cursor-pointer">
          <input v-model="chmodMatrix.recursive" type="checkbox" class="rounded" />
          <span>递归应用到子目录 (<code>-R</code>)</span>
        </label>
        <label class="flex items-center gap-2 text-amber-300 cursor-pointer">
          <input v-model="chmodMatrix.sudo" type="checkbox" class="rounded" />
          <span>使用 <code>sudo</code> 提权变更权限</span>
        </label>
      </div>

      <div class="space-y-2 pt-3 border-t border-slate-800 mt-auto">
        <div class="text-[11px] font-mono text-slate-400 bg-slate-950 p-2 rounded border border-slate-800 truncate">
          {{ chmodMatrix.sudo ? 'sudo ' : '' }}chmod {{ chmodMatrix.recursive ? '-R ' : '' }}{{ computedOctal.slice(1) }} {{ selectedTarget.path }}
        </div>
        <button
          type="button"
          :disabled="isApplyingChmod"
          @click="applyChmod"
          class="w-full py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-xs font-semibold text-white cursor-pointer flex items-center justify-center gap-1.5"
        >
          <Loader2 v-if="isApplyingChmod" class="w-3.5 h-3.5 animate-spin" />
          <span>{{ isApplyingChmod ? '正在应用权限...' : '应用权限变更到远端服务器' }}</span>
        </button>
      </div>
    </template>

    <div v-else class="text-xs text-slate-400 py-10 text-center">
      请在左侧文件列表中单击选择一个文件或目录以配置权限
    </div>
  </section>
</template>
