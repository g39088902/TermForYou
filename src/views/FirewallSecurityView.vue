<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import {
  store,
  currentHost,
  navigateWithContext,
  createFirewallRule,
  deleteFirewallRule,
  inspectHost,
  showToast
} from '@/stores/workbenchStore'
import type { FirewallRuleItem } from '@/types'
import { t } from '@/i18n'
import {
  Shield,
  ShieldCheck,
  ShieldAlert,
  Lock,
  Plus,
  Activity,
  Container,
  RefreshCw,
  Trash2,
  Loader2,
  AlertTriangle
} from 'lucide-vue-next'

const useSudo = ref(false)
const deleteDialogRef = ref<HTMLDialogElement | null>(null)
const pendingDeleteRule = ref<FirewallRuleItem | null>(null)

/** 窄屏表格用 CSS `content` 显示列名，必须带引号并通过 :style 绑定才能跟随语言切换。 */
const tableLabels = computed(() => ({
  '--label-2': `'${t('firewall.rules.labelSource')}'`,
  '--label-3': `'${t('firewall.rules.labelProcess')}'`,
  '--label-4': `'${t('firewall.rules.labelComment')}'`
}))

const newRule = ref({
  port: store.lastJumpContext?.prefillFirewallPort
    ? String(store.lastJumpContext.prefillFirewallPort)
    : '8080',
  protocol: (store.lastJumpContext?.prefillFirewallProtocol ?? 'tcp') as 'tcp' | 'udp' | 'any',
  sourceCidr: '0.0.0.0/0',
  action: 'ALLOW' as 'ALLOW' | 'DENY' | 'REJECT',
  comment: store.lastJumpContext?.prefillFirewallComment ?? 'API Core Public Port'
})

// 从进程监控或 Docker 页面点击端口跳转时，自动预填端口号
watch(
  () => store.lastJumpContext,
  (ctx) => {
    if (ctx?.prefillFirewallPort) {
      newRule.value.port = String(ctx.prefillFirewallPort)
      if (ctx.prefillFirewallProtocol) {
        newRule.value.protocol = ctx.prefillFirewallProtocol
      }
      if (ctx.prefillFirewallComment) {
        newRule.value.comment = ctx.prefillFirewallComment
      }
    }
  },
  { immediate: true }
)

// 生成底层透明防火墙 CLI 命令预览
const underlyingCliPreview = computed(() => {
  const r = newRule.value
  const prefix = useSudo.value ? 'sudo -n ' : ''
  const backend = currentHost.value.firewallBackend || 'ufw'

  if (backend === 'ufw') {
    const actionVerb = r.action === 'ALLOW' ? 'allow' : r.action === 'REJECT' ? 'reject' : 'deny'
    const fromPart = !r.sourceCidr || r.sourceCidr === '0.0.0.0/0' ? 'any' : r.sourceCidr
    const protoPart = r.protocol === 'any' ? '' : ` proto ${r.protocol}`
    const commentPart = r.comment.trim() ? ` comment '${r.comment.trim()}'` : ''
    return `${prefix}ufw ${actionVerb} from ${fromPart} to any port ${r.port}${protoPart}${commentPart}`
  }

  if (backend === 'firewalld') {
    const fwdPort = r.port.replace(':', '-')
    const protos = r.protocol === 'any' ? ['tcp', 'udp'] : [r.protocol]
    const cmds = protos.map((p) => `${prefix}firewall-cmd --permanent --add-port=${fwdPort}/${p}`).join(' && ')
    return `${cmds} && ${prefix}firewall-cmd --reload`
  }

  const target = r.action === 'ALLOW' ? 'ACCEPT' : r.action === 'REJECT' ? 'REJECT' : 'DROP'
  const protos = r.protocol === 'any' ? ['tcp', 'udp'] : [r.protocol]
  const srcPart = r.sourceCidr && r.sourceCidr !== '0.0.0.0/0' ? `-s ${r.sourceCidr} ` : ''
  return protos.map((p) => `${prefix}iptables -A INPUT -p ${p} --dport ${r.port} ${srcPart}-j ${target}`).join(' && ')
})

function matchRuleForPort(port: number, protocol: string): boolean | null {
  const matched = store.firewallRules.filter((r) => {
    const protoOk = r.protocol === 'any' || r.protocol === protocol
    if (!protoOk) return false
    if (r.port.includes(':')) {
      const [s, e] = r.port.split(':').map(Number)
      return Number.isInteger(s) && Number.isInteger(e) && port >= s && port <= e
    }
    return Number(r.port) === port
  })
  if (matched.length === 0) return null
  if (matched.some((r) => r.action === 'ALLOW')) return true
  if (matched.some((r) => r.action === 'DENY' || r.action === 'REJECT')) return false
  return null
}

// 计算「服务器实际监听端口 vs 防火墙放行规则」全景对照矩阵
const portComparisonMatrix = computed(() => {
  return store.processes
    .filter((p) => p.listenPort)
    .map((p) => {
      const proto = p.protocol ?? 'tcp'
      const allowed = p.firewallAllowed ?? matchRuleForPort(p.listenPort!, proto)
      return {
        port: p.listenPort!,
        protocol: proto,
        processName: p.name,
        pid: p.pid,
        isDocker: Boolean(p.dockerContainerId),
        dockerId: p.dockerContainerId,
        allowed
      }
    })
})

async function applyNewFirewallRule() {
  if (!newRule.value.port.trim()) {
    showToast(t('firewall.portRequired'))
    return
  }
  await createFirewallRule({
    port: newRule.value.port.trim(),
    protocol: newRule.value.protocol,
    sourceCidr: newRule.value.sourceCidr.trim() || '0.0.0.0/0',
    action: newRule.value.action,
    comment: newRule.value.comment.trim(),
    sudo: useSudo.value,
    backend: currentHost.value.firewallBackend
  })
}

async function handleAllowListeningPort(item: { port: number; protocol: string; processName: string }) {
  newRule.value.port = String(item.port)
  newRule.value.protocol = (item.protocol === 'udp' ? 'udp' : 'tcp') as 'tcp' | 'udp'
  newRule.value.action = 'ALLOW'
  newRule.value.comment = `${item.processName} Port`
  await applyNewFirewallRule()
}

function isSshPortRule(rule: FirewallRuleItem): boolean {
  const sshPort = Number(currentHost.value.port || 22)
  if (rule.port.includes(':')) {
    const [s, e] = rule.port.split(':').map(Number)
    return Number.isInteger(s) && Number.isInteger(e) && sshPort >= s && sshPort <= e
  }
  return Number(rule.port) === sshPort
}

function openDeleteDialog(rule: FirewallRuleItem) {
  pendingDeleteRule.value = rule
  deleteDialogRef.value?.showModal()
}

function closeDeleteDialog() {
  deleteDialogRef.value?.close()
  pendingDeleteRule.value = null
}

async function confirmDeleteRule() {
  const target = pendingDeleteRule.value
  if (!target) return
  const ok = await deleteFirewallRule(target, useSudo.value)
  if (ok) {
    closeDeleteDialog()
  }
}
</script>

<template>
  <div class="p-5 space-y-5 overflow-y-auto h-full">
    <!-- 1. 「实际监听端口 vs 防火墙放行状态」对照矩阵 -->
    <div class="rounded-xl bg-slate-900/90 border border-slate-800 p-4 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 class="text-sm font-bold text-slate-100 flex items-center gap-2">
            <Shield class="w-4 h-4 text-cyan-400" />
            <span>{{ t('firewall.title', { backend: (currentHost.firewallBackend || t('firewall.backendPending')).toUpperCase() }) }}</span>
            <span
              v-if="currentHost.firewallBackend"
              :class="[
                'text-[10px] font-mono px-2 py-0.5 rounded-full border flex items-center gap-1',
                currentHost.firewallEnabled
                  ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                  : 'bg-rose-500/15 border-rose-500/30 text-rose-700 dark:text-rose-300'
              ]"
            >
              <ShieldCheck v-if="currentHost.firewallEnabled" class="w-3 h-3" />
              <ShieldAlert v-else class="w-3 h-3" />
              {{ currentHost.firewallEnabled ? t('firewall.statusRunning') : t('firewall.statusStopped') }}
            </span>
            <span
              v-else
              class="text-[10px] font-mono px-2 py-0.5 rounded-full border flex items-center gap-1 bg-slate-800 text-slate-400 border-slate-700"
            >
              <ShieldAlert class="w-3 h-3 opacity-50" />
              {{ t('firewall.statusUnknown') }}
            </span>
          </h1>
          <p class="text-xs text-slate-400 mt-0.5">
            {{ t('firewall.subtitle') }}
          </p>
        </div>

        <div class="flex items-center gap-2">
          <div class="flex items-center gap-2 px-3 py-1 rounded-lg bg-emerald-950/60 border border-emerald-700/50 text-xs text-emerald-300">
            <Lock class="w-3.5 h-3.5" />
            <span>{{ t('firewall.sshProtected', { port: currentHost.port }) }}</span>
          </div>

          <button
            type="button"
            :disabled="!currentHost.id || store.firewallRulesLoading"
            @click="currentHost.id && inspectHost(currentHost.id)"
            class="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-200 text-xs cursor-pointer"
          >
            <RefreshCw :class="['w-3.5 h-3.5', store.firewallRulesLoading && 'animate-spin']" />
            <span>{{ t('firewall.refresh') }}</span>
          </button>
        </div>
      </div>

      <div v-if="portComparisonMatrix.length === 0" class="text-xs text-slate-500 py-3 text-center">
        {{ t('firewall.noPorts') }}
      </div>

      <div v-else class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
        <div
          v-for="item in portComparisonMatrix"
          :key="`${item.pid}-${item.port}-${item.protocol}`"
          :class="[
            'p-3 rounded-xl border flex flex-col justify-between gap-2 transition',
            item.allowed
              ? 'bg-slate-950/80 border-emerald-500/30'
              : item.allowed === false ? 'bg-amber-950/25 border-amber-500/50' : 'bg-slate-950/80 border-slate-700'
          ]"
        >
          <div class="flex items-start justify-between">
            <div>
              <span class="font-mono text-sm font-bold text-slate-100">
                :{{ item.port }} / {{ item.protocol.toUpperCase() }}
              </span>
              <div class="text-xs text-slate-300 mt-0.5">
                {{ t('firewall.processLabel') }} <strong>{{ item.processName }}</strong> (PID {{ item.pid }})
              </div>
            </div>

            <span
              :class="[
                'px-2 py-0.5 rounded-full text-[10px] font-semibold flex items-center gap-1',
                item.allowed
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : item.allowed === false
                    ? 'bg-amber-500/15 text-amber-800 dark:text-amber-200'
                    : 'bg-slate-500/15 text-slate-600 dark:text-slate-300'
              ]"
            >
              <ShieldCheck v-if="item.allowed" class="w-3 h-3" />
              <ShieldAlert v-else class="w-3 h-3" />
              {{ item.allowed ? t('firewall.badgeAllowed') : item.allowed === false ? t('firewall.badgeBlocked') : t('firewall.badgeUnmatched') }}
            </span>
          </div>

          <div class="flex items-center justify-between pt-2 border-t border-slate-800/80 text-[11px]">
            <button
              type="button"
              @click="
                navigateWithContext({
                  sourcePage: 'P8_FIREWALL',
                  targetPage: item.isDocker ? 'P5_DOCKER' : 'P2_METRICS_PROCESS',
                  reason: t('firewall.jumpPortReason', { port: item.port, name: item.processName, pid: item.pid }),
                  highlightPid: item.pid,
                  filterContainer: item.dockerId
                })
              "
              class="text-cyan-400 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <Container v-if="item.isDocker" class="w-3 h-3" />
              <Activity v-else class="w-3 h-3" />
              <span>{{ t('firewall.jumpToProcess') }}</span>
            </button>

            <button
              v-if="item.allowed !== true"
              type="button"
              :disabled="store.firewallMutating"
              @click="handleAllowListeningPort(item)"
              class="px-2 py-0.5 rounded bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold cursor-pointer"
            >
              {{ t('firewall.allowPort') }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 2. 可视化添加防火墙规则 + 底层 CLI 透明预览 -->
    <div class="rounded-xl bg-slate-900/90 border border-cyan-500/30 p-4 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="text-xs font-bold text-slate-100 flex items-center gap-2">
          <Plus class="w-4 h-4 text-cyan-400" />
          <span>{{ t('firewall.add.title', { backend: (currentHost.firewallBackend || 'ufw').toUpperCase() }) }}</span>
        </div>

        <label class="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer select-none">
          <input
            v-model="useSudo"
            type="checkbox"
            class="rounded border-slate-600 bg-slate-950 text-cyan-500 focus:ring-cyan-500"
          />
          <span>{{ t('firewall.add.sudoBefore') }} <code class="font-mono text-amber-300">sudo -n</code> {{ t('firewall.add.sudoAfter') }}</span>
        </label>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-5 gap-3 text-xs">
        <div>
          <label class="text-slate-400 block mb-1">{{ t('firewall.add.port') }}</label>
          <input
            v-model="newRule.port"
            type="text"
            :placeholder="t('firewall.add.portPlaceholder')"
            class="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 font-mono text-slate-100"
          />
        </div>
        <div>
          <label class="text-slate-400 block mb-1">{{ t('firewall.add.protocol') }}</label>
          <select
            v-model="newRule.protocol"
            class="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-slate-100"
          >
            <option value="tcp">TCP</option>
            <option value="udp">UDP</option>
            <option value="any">TCP + UDP</option>
          </select>
        </div>
        <div>
          <label class="text-slate-400 block mb-1">{{ t('firewall.add.source') }}</label>
          <input
            v-model="newRule.sourceCidr"
            type="text"
            :placeholder="t('firewall.add.sourcePlaceholder')"
            class="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 font-mono text-cyan-300"
          />
        </div>
        <div>
          <label class="text-slate-400 block mb-1">{{ t('firewall.add.action') }}</label>
          <select
            v-model="newRule.action"
            class="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-slate-100"
          >
            <option value="ALLOW">{{ t('firewall.add.actionAllow') }}</option>
            <option value="DENY">{{ t('firewall.add.actionDeny') }}</option>
            <option value="REJECT">{{ t('firewall.add.actionReject') }}</option>
          </select>
        </div>
        <div>
          <label class="text-slate-400 block mb-1">{{ t('firewall.add.comment') }}</label>
          <input
            v-model="newRule.comment"
            type="text"
            class="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-slate-100"
          />
        </div>
      </div>

      <!-- GUI 到底层 CLI 透明映射栏 -->
      <div class="p-2.5 rounded-lg bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div class="font-mono text-xs text-slate-400 truncate max-w-full">
          <span>{{ t('firewall.add.preview') }}</span>
          <span class="text-cyan-300">{{ underlyingCliPreview }}</span>
        </div>

        <div class="flex items-center gap-2 shrink-0">
          <button
            type="button"
            :disabled="store.firewallMutating || !currentHost.id"
            @click="applyNewFirewallRule"
            class="flex items-center gap-1.5 px-3.5 py-1 rounded bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
          >
            <Loader2 v-if="store.firewallMutating" class="w-3.5 h-3.5 animate-spin" />
            <span>{{ store.firewallMutating ? t('firewall.add.applying') : t('firewall.add.apply') }}</span>
          </button>
        </div>
      </div>
    </div>

    <!-- 3. 现有防火墙规则表 -->
    <div class="rounded-xl bg-slate-900/90 border border-slate-800 overflow-hidden">
      <div v-if="store.firewallRulesLoading && store.firewallRules.length === 0" class="p-8 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
        <Loader2 class="w-4 h-4 animate-spin text-cyan-400" />
        <span>{{ t('firewall.rules.loading') }}</span>
      </div>

      <div v-else-if="store.firewallRulesError && store.firewallRules.length === 0" class="p-8 text-center space-y-2">
        <p class="text-xs text-rose-400">{{ store.firewallRulesError }}</p>
        <button
          type="button"
          :disabled="!currentHost.id"
          @click="currentHost.id && inspectHost(currentHost.id)"
          class="px-3 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
        >
          {{ t('firewall.rules.retry') }}
        </button>
      </div>

      <div v-else-if="store.firewallRules.length === 0" class="p-8 text-center text-xs text-slate-500">
        {{ t('firewall.rules.empty') }}
      </div>

      <div v-else tabindex="0" role="region" :aria-label="t('firewall.rules.aria')" class="table-wrapper">
        <table class="text-left text-xs w-full" :style="tableLabels">
          <thead class="bg-slate-950 text-slate-400 text-[11px] border-b border-slate-800">
            <tr>
              <th class="py-2.5 px-3">{{ t('firewall.rules.colPort') }}</th>
              <th class="py-2.5 px-3">{{ t('firewall.rules.colAction') }}</th>
              <th class="py-2.5 px-3">{{ t('firewall.rules.colSource') }}</th>
              <th class="py-2.5 px-3">{{ t('firewall.rules.colProcess') }}</th>
              <th class="py-2.5 px-3">{{ t('firewall.rules.colComment') }}</th>
              <th class="py-2.5 px-3 text-right">{{ t('firewall.rules.colOps') }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-800/70">
            <tr
              v-for="rule in store.firewallRules"
              :key="rule.id"
              class="hover:bg-slate-800/50 transition"
            >
              <th class="py-2.5 px-3 font-mono font-bold text-slate-100">
                <span v-if="rule.ruleNumber" class="text-slate-500 mr-1.5">#{{ rule.ruleNumber }}</span>
                {{ rule.port }} / {{ rule.protocol.toUpperCase() }}
              </th>
              <td class="py-2.5 px-3">
                <span
                  :class="[
                    'px-2 py-0.5 rounded font-mono text-[10px] font-bold',
                    rule.action === 'ALLOW'
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                  ]"
                >
                  {{ rule.action }}
                </span>
              </td>
              <td class="py-2.5 px-3 font-mono text-cyan-300">{{ rule.sourceCidr }}</td>
              <td class="py-2.5 px-3">
                <button
                  v-if="rule.listeningProcess"
                  type="button"
                  @click="
                    navigateWithContext({
                      sourcePage: 'P8_FIREWALL',
                      targetPage:
                        rule.listeningProcess.type === 'docker'
                          ? 'P5_DOCKER'
                          : 'P2_METRICS_PROCESS',
                      reason: t('firewall.rules.jumpListenReason', { name: rule.listeningProcess.name }),
                      highlightPid: rule.listeningProcess.pid,
                      filterContainer: rule.listeningProcess.targetId
                    })
                  "
                  class="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-emerald-300 font-mono text-[11px] cursor-pointer"
                >
                  {{ rule.listeningProcess.name }} (PID {{ rule.listeningProcess.pid }}) →
                </button>
                <span
                  v-else
                  class="px-2 py-0.5 rounded bg-slate-950 text-slate-500 text-[11px]"
                >
                  {{ t('firewall.rules.noListener') }}
                </span>
              </td>
              <td class="py-2.5 px-3 text-slate-300">{{ rule.comment }}</td>
              <td class="py-2.5 px-3 text-right">
                <button
                  type="button"
                  :disabled="store.firewallDeletingId === rule.id"
                  @click="openDeleteDialog(rule)"
                  class="inline-flex items-center gap-1 px-2 py-1 rounded bg-rose-500/15 hover:bg-rose-500/25 disabled:opacity-50 text-rose-700 dark:text-rose-300 text-[11px] font-medium cursor-pointer"
                >
                  <Loader2 v-if="store.firewallDeletingId === rule.id" class="w-3 h-3 animate-spin" />
                  <Trash2 v-else class="w-3 h-3" />
                  <span>{{ t('firewall.rules.delete') }}</span>
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 删除确认弹窗 -->
    <dialog
      ref="deleteDialogRef"
      class="rounded-xl bg-slate-900 border border-slate-700 text-slate-100 p-0 backdrop:bg-slate-950/75 max-w-md w-full m-auto shadow-2xl"
      @cancel.prevent="closeDeleteDialog"
    >
      <div v-if="pendingDeleteRule" class="p-5 space-y-4">
        <div class="flex items-start gap-3">
          <div class="p-2 rounded-lg bg-rose-500/15 text-rose-400 shrink-0">
            <AlertTriangle class="w-5 h-5" />
          </div>
          <div class="space-y-1">
            <h3 class="text-sm font-bold text-slate-100">{{ t('firewall.delete.title') }}</h3>
            <p class="text-xs text-slate-400">
              {{ t('firewall.delete.description', { backend: (pendingDeleteRule.backend || currentHost.firewallBackend || 'firewall').toUpperCase() }) }}
            </p>
            <div class="mt-2 p-2.5 rounded-lg bg-slate-950 border border-slate-800 font-mono text-xs text-slate-200">
              {{ pendingDeleteRule.action }} {{ pendingDeleteRule.port }}/{{ pendingDeleteRule.protocol.toUpperCase() }}
              <span class="text-slate-400">from</span> {{ pendingDeleteRule.sourceCidr }}
            </div>
          </div>
        </div>

        <div
          v-if="isSshPortRule(pendingDeleteRule)"
          class="p-2.5 rounded-lg bg-amber-500/15 border border-amber-500/40 text-xs text-amber-800 dark:text-amber-200"
        >
          {{ t('firewall.delete.sshWarning', { port: currentHost.port }) }}
        </div>

        <div class="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            @click="closeDeleteDialog"
            class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
          >
            {{ t('firewall.delete.cancel') }}
          </button>
          <button
            type="button"
            :disabled="store.firewallDeletingId === pendingDeleteRule.id"
            @click="confirmDeleteRule"
            class="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-xs font-semibold text-white cursor-pointer"
          >
            <Loader2 v-if="store.firewallDeletingId === pendingDeleteRule.id" class="w-3.5 h-3.5 animate-spin" />
            <span>{{ t('firewall.delete.confirm') }}</span>
          </button>
        </div>
      </div>
    </dialog>
  </div>
</template>
