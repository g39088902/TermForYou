<script setup lang="ts">
import { ref, computed, watch, onMounted, nextTick } from 'vue'
import RealXtermTerminal from '@/components/terminal/RealXtermTerminal.vue'
import DockerContainerDetails from '@/components/docker/DockerContainerDetails.vue'
import type { DockerContainerItem, DockerContainerUpdateInfo, DockerExecTarget } from '@/types'
import type { MessageKey } from '@/i18n/types'
import { t } from '@/i18n'
import {
  store,
  navigateWithContext,
  removeDockerContainer,
  restartDockerContainer,
  controlDockerContainer,
  checkDockerUpdates,
  updateDockerContainer,
  inspectHost
} from '@/stores/workbenchStore'
import {
  Container,
  Terminal,
  FolderOpen,
  RotateCw,
  Trash2,
  HardDrive,
  Play,
  Square,
  Loader2,
  ChevronDown,
  X,
  RefreshCw,
  ArrowUpCircle
} from 'lucide-vue-next'

const dockerSudo = ref(false)
const execTarget = ref<DockerExecTarget | null>(null)
const pageScrollEl = ref<HTMLDivElement | null>(null)
const expandedContainers = ref<Set<string>>(new Set())
const updateDialogEl = ref<HTMLDialogElement | null>(null)
const pendingUpdateContainer = ref<DockerContainerItem | null>(null)

function toggleDetails(id: string) {
  if (expandedContainers.value.has(id)) expandedContainers.value.delete(id)
  else expandedContainers.value.add(id)
}

function restartPolicyLabel(container: DockerContainerItem) {
  if (!container.restartPolicy) return t('docker.policyUnknown')
  return container.restartPolicy + (container.restartPolicy === 'on-failure' && container.restartMaxRetries ? `:${container.restartMaxRetries}` : '')
}

function openPort(container: DockerContainerItem, port: DockerContainerItem['ports'][number]) {
  if (!port.hostPort || port.protocol === 'sctp') return
  navigateWithContext({
    sourcePage: 'P5_DOCKER', targetPage: 'P8_FIREWALL',
    reason: t('docker.jumpPortReason', { name: container.name, port: port.hostPort }),
    highlightPort: port.hostPort,
    prefillFirewallProtocol: port.protocol,
    prefillFirewallComment: `Docker ${container.name}`
  })
}

watch(() => store.activeHostId, () => {
  execTarget.value = null
  dockerSudo.value = false
  expandedContainers.value.clear()
  if (updateDialogEl.value?.open) updateDialogEl.value.close()
  pendingUpdateContainer.value = null
}, { flush: 'sync' })

onMounted(() => {
  if (!store.dockerContainersLoading) void inspectHost(store.activeHostId)
})

function containerAction(containerId: string) {
  return store.dockerContainerActions[`${store.activeHostId}/${containerId}`]
}

function isContainerBusy(containerId: string) {
  return !!containerAction(containerId)
}

const checkingAllUpdates = computed(() => store.dockerCheckingHosts.has(store.activeHostId))

function updateInfo(containerId: string): DockerContainerUpdateInfo | undefined {
  if (checkingAllUpdates.value) return { status: 'checking' }
  return store.dockerUpdateStatus[`${store.activeHostId}/${containerId}`]
}

function shortDigest(digest?: string) {
  if (!digest) return '—'
  return digest.replace(/^sha256:/, '').slice(0, 12)
}

function containerStateLabel(container: DockerContainerItem) {
  const action = containerAction(container.id)
  if (!action) return container.status
  const keys: Record<string, MessageKey> = {
    start: 'docker.state.starting',
    stop: 'docker.state.stopping',
    restart: 'docker.state.restarting',
    update: 'docker.state.updating'
  }
  return t(keys[action] ?? 'docker.state.starting')
}

function canStop(container: DockerContainerItem) {
  return container.status === 'running' || container.status === 'restarting'
}

function openUpdateDialog(container: DockerContainerItem) {
  pendingUpdateContainer.value = container
  updateDialogEl.value?.showModal()
}

function handleUpdateDialogClose() {
  const dialog = updateDialogEl.value
  const choice = dialog?.returnValue || ''
  if (dialog) dialog.returnValue = ''
  const target = pendingUpdateContainer.value
  pendingUpdateContainer.value = null
  if (choice === 'confirm' && target) {
    if (execTarget.value?.containerId === target.id) execTarget.value = null
    void updateDockerContainer(target.id, target.name, dockerSudo.value)
  }
}

async function toggleContainer(container: DockerContainerItem) {
  const action = canStop(container) ? 'stop' : 'start'
  if (action === 'stop' && !window.confirm(t('docker.action.confirmStop', { name: container.name }))) return
  if (execTarget.value?.containerId === container.id) execTarget.value = null
  await controlDockerContainer(container.id, action, dockerSudo.value)
}

async function restartContainer(container: DockerContainerItem) {
  if (!window.confirm(t('docker.action.confirmRestart', { name: container.name }))) return
  await restartDockerContainer(container.id, dockerSudo.value)
}

async function openExec(container: DockerContainerItem) {
  execTarget.value = {
    hostAlias: store.activeHostId,
    containerId: container.id,
    name: container.name,
    sudo: dockerSudo.value
  }
  await nextTick()
  pageScrollEl.value?.scrollTo({ top: 0, behavior: 'instant' })
}

async function confirmRemove(name: string, running: boolean) {
  const msg = running
    ? t('docker.action.confirmRemoveRunning', { name })
    : t('docker.action.confirmRemove', { name })
  if (!window.confirm(msg)) return
  const withVols = window.confirm(t('docker.action.confirmRemoveVolumes'))
  await removeDockerContainer(name, running, withVols)
}

/** 窄屏表格用 CSS `content` 显示列名，必须带引号并通过 :style 绑定才能跟随语言切换。 */
const tableLabels = computed(() => ({
  '--label-2': `'${t('docker.table.labelState')}'`,
  '--label-3': `'${t('docker.table.labelNetwork')}'`,
  '--label-4': `'${t('docker.table.labelVolume')}'`
}))

</script>

<template>
  <div ref="pageScrollEl" class="p-5 space-y-5 overflow-y-auto h-full">
    <section v-if="execTarget" class="rounded-xl border border-slate-800 overflow-hidden" :aria-label="t('docker.exec.aria')">
      <div class="px-4 py-2 bg-slate-900 flex items-center justify-between text-xs text-slate-100">
        <span>{{ t('docker.exec.header', { name: execTarget.name, host: execTarget.hostAlias }) }}</span>
        <button type="button" @click="execTarget = null" :aria-label="t('docker.exec.close')" class="p-1 rounded hover:bg-slate-800 cursor-pointer"><X class="w-4 h-4" /></button>
      </div>
      <div class="h-[420px] flex min-h-0">
        <RealXtermTerminal
          :key="`${execTarget.hostAlias}/${execTarget.containerId}/${execTarget.sudo}`"
          :terminal-id="`${execTarget.hostAlias}:${execTarget.containerId}:${execTarget.sudo}:exec`"
          :host-alias="execTarget.hostAlias"
          :docker-container="execTarget.containerId"
          :sudo="execTarget.sudo"
          class="flex-1 min-h-0 min-w-0"
        />
      </div>
    </section>
    <!-- 顶部：容器全生命周期管理列表 -->
    <div class="rounded-xl bg-slate-900/90 border border-slate-800 overflow-hidden">
      <div class="p-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 id="docker-table-heading" class="text-sm font-bold text-slate-100 flex items-center gap-2">
            <Container class="w-4 h-4 text-sky-400" />
            <span>{{ t('docker.title') }}</span>
          </h1>
          <p class="text-xs text-slate-400 mt-0.5">
            {{ t('docker.subtitle') }}
          </p>
        </div>
        <div class="flex items-center gap-3 text-xs text-slate-300">
          <label class="flex items-center gap-1.5 cursor-pointer">
            <input v-model="dockerSudo" type="checkbox" />
            {{ t('docker.sudoToggle') }}
          </label>
          <button
            type="button"
            :disabled="checkingAllUpdates || store.dockerContainersLoading || store.dockerContainers.length === 0"
            @click="checkDockerUpdates(dockerSudo)"
            class="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-sky-500/15 text-sky-300 border border-sky-500/30 hover:bg-sky-500/25 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            <RefreshCw :class="['w-3.5 h-3.5', checkingAllUpdates ? 'animate-spin' : '']" />
            <span>{{ checkingAllUpdates ? t('docker.checkingUpdates') : t('docker.checkUpdates') }}</span>
          </button>
          <button type="button" :disabled="store.dockerContainersLoading" @click="inspectHost(store.activeHostId)" class="px-3 py-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-50 cursor-pointer">{{ t('docker.refresh') }}</button>
        </div>
      </div>

      <p v-if="store.dockerContainersLoading" role="status" class="p-4 text-xs text-slate-400">{{ t('docker.loading') }}</p>
      <div v-else-if="store.dockerContainersError" role="alert" class="m-4 p-3 rounded bg-rose-500/15 text-xs text-rose-300">
        {{ store.dockerContainersError }}
        <button type="button" @click="inspectHost(store.activeHostId)" class="ml-3 underline cursor-pointer">{{ t('docker.retry') }}</button>
      </div>
      <p v-else-if="store.dockerContainers.length === 0" role="status" class="p-4 text-xs text-slate-400">{{ t('docker.empty') }}</p>
      <div tabindex="0" role="region" aria-labelledby="docker-table-heading" class="table-wrapper">
        <table class="table-fixed text-left text-xs" :style="tableLabels">
          <colgroup>
            <col class="w-[26%]" />
            <col class="w-[min(16cqi,225px)]" />
            <col class="w-[min(16cqi,200px)]" />
            <col />
            <col class="w-[min(21cqi,248px)]" />
          </colgroup>
          <thead class="bg-slate-950 text-slate-400 text-[11px] border-b border-slate-800">
            <tr>
              <th class="py-2.5 px-3">{{ t('docker.table.name') }}</th>
              <th class="py-2.5 px-3">{{ t('docker.table.state') }}</th>
              <th class="py-2.5 px-3">{{ t('docker.table.network') }}</th>
              <th class="py-2.5 px-3">{{ t('docker.table.volume') }}</th>
              <th class="py-2.5 px-3 text-right">{{ t('docker.table.actions') }}</th>
            </tr>
          </thead>
          <tbody class="[&>tr:last-child>*]:border-b-0">
            <template v-for="c in store.dockerContainers" :key="c.id">
            <tr
              :class="[
                'hover:bg-slate-800/50 transition',
                store.lastJumpContext?.filterContainer === c.id ? 'bg-sky-500/10' : ''
              ]"
            >
              <th class="py-3 px-3 font-medium text-slate-100 align-top text-left border-b border-slate-800">
                <div class="flex items-center gap-2">
                  <span :class="['w-2 h-2 rounded-full', c.status === 'running' ? 'bg-emerald-400' : 'bg-amber-400']" />
                  <span class="font-bold break-all">{{ c.name }}</span>
                  <span
                    v-if="c.composeProject"
                    class="px-1.5 py-0.5 text-[10px] rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/30"
                  >
                    stack: {{ c.composeProject }}
                  </span>
                </div>
                <div class="font-mono text-[11px] text-slate-400 mt-0.5 break-all">{{ c.image }}</div>
                <div v-if="updateInfo(c.id)" class="flex flex-wrap items-center gap-1.5 mt-1.5">
                  <span
                    v-if="updateInfo(c.id)?.status === 'checking'"
                    class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 text-[11px]"
                  >
                    <Loader2 class="w-3 h-3 animate-spin" />
                    {{ t('docker.update.checking') }}
                  </span>
                  <template v-else-if="updateInfo(c.id)?.status === 'update_available'">
                    <span
                      :title="updateInfo(c.id)?.message || t('docker.update.availableTitle')"
                      class="inline-flex items-center px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-200 border border-amber-500/30 text-[11px] font-medium"
                    >
                      {{ t('docker.update.available') }}
                    </span>
                    <button
                      type="button"
                      @click="openUpdateDialog(c)"
                      :disabled="isContainerBusy(c.id) || store.dockerContainersLoading"
                      :aria-label="t('docker.update.applyAria', { name: c.name })"
                      class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sky-600 hover:bg-sky-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-[11px] font-medium cursor-pointer"
                    >
                      <Loader2 v-if="containerAction(c.id) === 'update'" class="w-3 h-3 animate-spin" />
                      <ArrowUpCircle v-else class="w-3 h-3" />
                      <span>{{ containerAction(c.id) === 'update' ? t('docker.state.updating') : t('docker.update.apply') }}</span>
                    </button>
                  </template>
                  <span
                    v-else-if="updateInfo(c.id)?.status === 'up_to_date'"
                    :title="updateInfo(c.id)?.message || t('docker.update.upToDateTitle')"
                    class="inline-flex items-center px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 text-[11px]"
                  >
                    {{ t('docker.update.upToDate') }}
                  </span>
                  <span
                    v-else-if="updateInfo(c.id)?.status === 'local_only' || updateInfo(c.id)?.status === 'pinned'"
                    :title="updateInfo(c.id)?.message"
                    class="inline-flex items-center px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 text-[11px]"
                  >
                    {{ updateInfo(c.id)?.status === 'local_only' ? t('docker.update.localOnly') : t('docker.update.pinned') }}
                  </span>
                  <span
                    v-else-if="updateInfo(c.id)?.status === 'error'"
                    :title="updateInfo(c.id)?.message"
                    class="inline-flex items-center px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-300 text-[11px]"
                  >
                    {{ t('docker.update.failed') }}
                  </span>
                </div>
                <div class="flex flex-wrap items-center gap-3 mt-2">
                  <button type="button" :aria-label="t('docker.details.expandAria', { action: expandedContainers.has(c.id) ? t('docker.details.collapse') : t('docker.details.expand'), name: c.name })" :aria-expanded="expandedContainers.has(c.id)" :aria-controls="`docker-details-${c.id}`"
                    @click="toggleDetails(c.id)" class="inline-flex items-center gap-1 text-sky-300 hover:underline cursor-pointer">
                    <ChevronDown :class="['w-3 h-3 transition-transform', expandedContainers.has(c.id) ? 'rotate-180' : '']" />
                    {{ expandedContainers.has(c.id) ? t('docker.details.collapse') : t('docker.details.expand') }}
                  </button>
                  <button
                    type="button"
                    :disabled="updateInfo(c.id)?.status === 'checking' || isContainerBusy(c.id) || store.dockerContainersLoading"
                    @click="checkDockerUpdates(dockerSudo, c.id)"
                    class="inline-flex items-center gap-1 text-slate-400 hover:text-sky-300 disabled:opacity-40 cursor-pointer"
                  >
                    {{ updateInfo(c.id) ? t('docker.update.recheck') : t('docker.checkUpdates') }}
                  </button>
                </div>
              </th>

              <td class="py-3 px-3 font-mono align-top border-b border-slate-800">
                <div class="text-slate-300">{{ containerStateLabel(c) }}</div>
                <div class="text-slate-300 mt-1 break-all">{{ t('docker.restartPrefix') }} {{ restartPolicyLabel(c) }}</div>
                <span v-if="c.healthStatus" :class="['inline-block rounded px-1.5 py-0.5 mt-1', c.healthStatus === 'healthy' ? 'bg-emerald-500/15 text-emerald-300' : c.healthStatus === 'unhealthy' ? 'bg-rose-500/15 text-rose-300' : 'bg-amber-500/15 text-amber-200']">{{ c.healthStatus }}</span>
                <div v-else class="text-slate-400 text-[11px] mt-1">{{ c.detailsAvailable ? t('docker.healthcheckNone') : t('docker.detailsUnread') }}</div>
                <div v-if="c.diskUsage" class="flex items-start gap-1 mt-1 text-sky-300 text-[11px]" :title="t('docker.diskUsageTitle')">
                  <HardDrive class="w-3 h-3 shrink-0 mt-0.5" /><span class="break-words">{{ t('docker.diskUsage', { usage: c.diskUsage }) }}</span>
                </div>
              </td>

              <!-- 端口映射 -->
              <td class="py-3 px-3 align-top border-b border-slate-800">
                <span :class="['inline-block max-w-full break-all mb-2 px-1.5 py-0.5 rounded font-mono', c.networkMode === 'host' ? 'bg-sky-500/15 text-sky-300' : 'bg-slate-800 text-slate-300']">{{ c.networkMode || t('docker.networkUnread') }}</span>
                <p v-if="c.networkMode === 'host'" class="text-slate-400 text-[11px]">{{ t('docker.networkHostShared') }}</p>
                <p v-else-if="!c.ports.length" class="text-slate-400 text-[11px]">{{ c.detailsAvailable ? t('docker.noPublishedPorts') : t('docker.noPortInfo') }}</p>
                <div class="flex flex-wrap gap-1.5">
                  <template v-for="p in c.networkMode === 'host' ? [] : c.ports" :key="`${p.hostIp}-${p.hostPort}-${p.containerPort}-${p.protocol}`">
                  <button
                    v-if="p.hostPort && p.protocol !== 'sctp'"
                    type="button"
                    @click="openPort(c, p)"
                    :title="t('docker.portTitle', { host: p.hostIp || t('docker.portHost'), port: p.hostPort, container: p.containerPort, protocol: p.protocol })"
                    class="max-w-full break-all text-left px-2 py-0.5 rounded font-mono text-[11px] border bg-sky-500/15 text-sky-300 border-sky-500/30 hover:bg-sky-500/25 cursor-pointer"
                  >
                    {{ p.hostIp?.includes(':') ? `[${p.hostIp}]` : p.hostIp || '*' }}:{{ p.hostPort }}→{{ p.containerPort }}/{{ p.protocol }}
                  </button>
                  <span v-else class="px-2 py-0.5 rounded bg-slate-800 font-mono text-[11px] text-slate-300">{{ p.hostPort ? `${p.hostPort}→` : '' }}{{ p.containerPort }}/{{ p.protocol }}{{ p.hostPort ? '' : t('docker.portUnpublished') }}</span>
                  </template>
                </div>
              </td>

              <!-- 存储卷宿主机目录直达 -->
              <td class="py-3 px-3 align-top border-b border-slate-800">
                <p v-if="!c.volumes.length" class="text-slate-400 text-[11px]">{{ c.detailsAvailable ? t('docker.noMounts') : t('docker.mountsUnread') }}</p>
                <div class="flex flex-col items-start gap-1">
                  <button
                    v-for="v in c.volumes"
                    :key="v.hostPath + v.containerPath"
                    :title="t('docker.volumeTitle', { type: v.type ?? '', hostPath: v.hostPath ?? '', containerPath: v.containerPath, mode: v.readOnly ? t('docker.readOnly') : t('docker.readWrite') })"
                    :disabled="!v.hostPath"
                    type="button"
                    @click="
                      navigateWithContext({
                        sourcePage: 'P5_DOCKER',
                        targetPage: 'P3_FILES',
                        reason: t('docker.jumpVolumeReason', { name: c.name, path: v.hostPath }),
                        openPath: v.hostPath
                      })
                    "
                    class="grid grid-cols-[auto_minmax(0,3fr)_auto_minmax(0,2fr)_auto] items-center text-left gap-1.5 w-full min-w-0 px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 font-mono text-[11px] cursor-pointer"
                  >
                    <FolderOpen class="w-3 h-3 shrink-0" />
                    <span class="truncate">{{ v.hostPath || v.type }}</span>
                    <span class="text-slate-400">→</span>
                    <span class="text-slate-400 truncate">{{ v.containerPath }}</span>
                    <span class="shrink-0">{{ v.readOnly ? 'RO' : 'RW' }}</span>
                  </button>
                </div>
              </td>

              <!-- 容器动作：启停 / Exec / 重启 / 删除 -->
              <td class="py-3 px-3 text-right align-top border-b border-slate-800">
                <div class="flex flex-wrap justify-end items-center gap-1.5">
                  <button
                    type="button"
                    @click="toggleContainer(c)"
                    :disabled="isContainerBusy(c.id) || store.dockerContainersLoading || !['running', 'restarting', 'exited', 'created'].includes(c.status)"
                    :aria-label="t('docker.action.toggleAria', { action: canStop(c) ? t('docker.action.stop') : t('docker.action.start'), name: c.name })"
                    :class="[
                      'flex items-center gap-1 px-2.5 py-1 rounded border text-[11px] font-medium disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer',
                      canStop(c) ? 'bg-amber-500/15 text-amber-300 border-amber-500/30 hover:bg-amber-500/25' : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/25'
                    ]"
                  >
                    <Loader2 v-if="isContainerBusy(c.id)" class="w-3 h-3 animate-spin" />
                    <Square v-else-if="canStop(c)" class="w-3 h-3" />
                    <Play v-else class="w-3 h-3" />
                    <span>{{ containerAction(c.id) === 'start' ? t('docker.state.starting') : containerAction(c.id) === 'stop' ? t('docker.state.stopping') : canStop(c) ? t('docker.action.stop') : t('docker.action.start') }}</span>
                  </button>
                  <button
                    type="button"
                    @click="openExec(c)"
                    :disabled="c.status !== 'running' || isContainerBusy(c.id) || store.dockerContainersLoading"
                    :aria-label="t('docker.action.execAria', { name: c.name })"
                    class="flex items-center gap-1 whitespace-nowrap shrink-0 px-2.5 py-1 rounded bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-[11px] font-medium cursor-pointer"
                  >
                    <Terminal class="w-3 h-3" />
                    <span>{{ t('docker.action.exec') }}</span>
                  </button>
                  <button
                    type="button"
                    @click="restartContainer(c)"
                    :disabled="isContainerBusy(c.id) || store.dockerContainersLoading"
                    :aria-label="t('docker.action.restartTitle') + ' ' + c.name"
                    class="p-1.5 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-300 cursor-pointer"
                    :title="t('docker.action.restartTitle')"
                  >
                    <RotateCw :class="['w-3.5 h-3.5', containerAction(c.id) === 'restart' ? 'animate-spin' : '']" />
                  </button>
                  <button
                    type="button"
                    @click="confirmRemove(c.name, c.status === 'running')"
                    :disabled="isContainerBusy(c.id) || store.dockerContainersLoading"
                    class="p-1.5 rounded bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 cursor-pointer"
                    :title="t('docker.action.removeTitle')"
                  >
                    <Trash2 class="w-3.5 h-3.5" />
                  </button>
                </div>
              </td>
            </tr>
            <tr v-if="expandedContainers.has(c.id)" :id="`docker-details-${c.id}`" class="container-detail-row">
              <td colspan="5" class="p-3 border-b border-slate-800">
                <DockerContainerDetails :container="c" />
              </td>
            </tr>
            </template>
          </tbody>
        </table>
      </div>
    </div>

    <dialog
      ref="updateDialogEl"
      aria-labelledby="docker-update-dialog-title"
      @close="handleUpdateDialogClose"
      class="m-auto w-full max-w-md rounded-xl border border-slate-700 bg-slate-900 p-5 text-slate-100 shadow-2xl"
    >
      <template v-if="pendingUpdateContainer">
        <h1 id="docker-update-dialog-title" class="text-sm font-bold text-slate-100 flex items-center gap-2">
          <ArrowUpCircle class="w-4 h-4 text-sky-400" />
          <span>{{ t('docker.update.dialogTitle', { name: pendingUpdateContainer.name }) }}</span>
        </h1>
        <div class="mt-3 space-y-2.5 text-xs text-slate-300">
          <div class="rounded-lg bg-slate-950 border border-slate-800 p-3 font-mono space-y-1 break-all">
            <div><span class="text-slate-400">{{ t('docker.update.image') }}</span>{{ pendingUpdateContainer.image }}</div>
            <div v-if="updateInfo(pendingUpdateContainer.id)?.currentDigest || updateInfo(pendingUpdateContainer.id)?.remoteDigest">
              <span class="text-slate-400">{{ t('docker.update.digest') }}</span>{{ shortDigest(updateInfo(pendingUpdateContainer.id)?.currentDigest) }} → {{ shortDigest(updateInfo(pendingUpdateContainer.id)?.remoteDigest) }}
            </div>
          </div>
          <p class="leading-relaxed">
            {{ t('docker.update.description') }}
          </p>
          <p v-if="pendingUpdateContainer.composeProject" class="text-amber-200 bg-amber-500/15 border border-amber-500/30 rounded-lg px-3 py-2">
            {{ t('docker.update.composeNote', { project: pendingUpdateContainer.composeProject }) }}
          </p>
        </div>
        <form method="dialog" class="mt-5 flex justify-end gap-2 text-xs">
          <button
            value="cancel"
            autofocus
            class="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
          >
            {{ t('docker.update.cancel') }}
          </button>
          <button
            value="confirm"
            class="px-3 py-1.5 rounded bg-sky-600 hover:bg-sky-500 text-white font-medium cursor-pointer"
          >
            {{ t('docker.update.confirm') }}
          </button>
        </form>
      </template>
    </dialog>
  </div>
</template>

<style scoped>
dialog:modal {
  overscroll-behavior: contain;
}

dialog::backdrop {
  overflow: hidden;
  overscroll-behavior: contain;
  background: rgb(2 6 23 / 0.65);
}
</style>
