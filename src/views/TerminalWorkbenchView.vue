<script setup lang="ts">
import { ref, computed, reactive, watch, nextTick, onActivated } from 'vue'
import {
  store,
  currentHost,
  checkDockerUpdatesOnConnect,
  executeTerminalCommand
} from '@/stores/workbenchStore'
import type { ServerHost } from '@/types'
import RealXtermTerminal from '@/components/terminal/RealXtermTerminal.vue'
import { t } from '@/i18n'
import {
  Terminal,
  Sparkles,
  Play,
  Columns2,
  AlertTriangle,
  X,
  Loader2,
  Bot,
  ChevronDown,
  ChevronUp,
  KeyRound
} from 'lucide-vue-next'

const DEEPSEEK_API_URL = 'https://api.deepseek.com/chat/completions'
const DEEPSEEK_MODEL = 'deepseek-flash'
const DEEPSEEK_KEY_STORAGE_KEY = 'termforyou_deepseek_api_key'

/** 系统提示词随界面语言切换，让模型用当前界面语言写命令说明。 */
function deepseekSystemPrompt(): string {
  return t('terminal.ai.systemPrompt')
}

type PaneTarget = 'main' | 'secondary'
type TerminalInstance = InstanceType<typeof RealXtermTerminal>

interface HostTerminalRefs {
  main: TerminalInstance | null
  secondary: TerminalInstance | null
}

// 每个已打开主机独立保留终端运行时；页面切换和主机 Tab 切换只改变可见性。
const splitPaneByHost = reactive<Record<string, boolean>>({})
const activePaneByHost = reactive<Record<string, PaneTarget>>({})
const hostTerminalRefs = new Map<string, HostTerminalRefs>()
const mountedHostIds = reactive(new Set<string>())

const highRiskBlockedCmd = ref('')
// 终端吸附整行后的余量：下半部分由下方 AI Copilot 栏承担（上半部分由终端状态栏承担）
const copilotSlack = ref(0)
function onTerminalSlack(v: { top: number; bottom: number }) {
  const next = Math.round(v.bottom * 2) / 2
  if (next !== copilotSlack.value) copilotSlack.value = next
}

function ensureHostTerminal(hostId: string) {
  if (!hostId || !store.openHostIds.includes(hostId)) return
  mountedHostIds.add(hostId)
  if (!hostTerminalRefs.has(hostId)) {
    hostTerminalRefs.set(hostId, { main: null, secondary: null })
  }
}

function setHostTerminalRef(hostId: string, pane: PaneTarget, value: unknown) {
  if (!store.openHostIds.includes(hostId)) return
  const refs = hostTerminalRefs.get(hostId) ?? { main: null, secondary: null }
  refs[pane] = (value as TerminalInstance | null) ?? null
  hostTerminalRefs.set(hostId, refs)
}

function setActivePane(hostId: string, pane: PaneTarget) {
  activePaneByHost[hostId] = pane
}

const renderHosts = computed(() => store.openHostIds
  .map((hostId) => store.hosts.find((host) => host.id === hostId))
  .filter((host): host is ServerHost => !!host && mountedHostIds.has(host.id)))

watch(
  () => store.activeHostId,
  (hostId) => {
    ensureHostTerminal(hostId)
    void refreshActiveTerminal()
  },
  { immediate: true }
)

watch(
  () => [...store.openHostIds],
  (openHostIds) => {
    const openHostIdSet = new Set(openHostIds)
    for (const hostId of [...mountedHostIds]) {
      if (openHostIdSet.has(hostId)) continue
      mountedHostIds.delete(hostId)
      hostTerminalRefs.delete(hostId)
      delete splitPaneByHost[hostId]
      delete activePaneByHost[hostId]
    }
  },
  { immediate: true, flush: 'sync' }
)

async function refreshActiveTerminal() {
  await nextTick()
  requestAnimationFrame(() => {
    const terminal = getActiveTerminal()
    terminal?.refreshViewport()
    if (store.activePage === 'P1_WORKBENCH') terminal?.focus()
  })
}

onActivated(() => {
  void refreshActiveTerminal()
})

// 自然语言 AI 生成命令状态
const aiPromptInput = ref('')
const isGenerating = ref(false)
const isAiCopilotCollapsed = ref(false)
const copilotError = ref('')
const aiSuggestion = ref<{
  prompt: string
  command: string
  explanation: string
} | null>(null)

// DeepSeek API Key 浏览器本地存储状态
function readStoredDeepseekKey(): string {
  try {
    return localStorage.getItem(DEEPSEEK_KEY_STORAGE_KEY)?.trim() || ''
  } catch {
    return ''
  }
}

const deepseekApiKey = ref(readStoredDeepseekKey())
const isDeepseekKeyConfigured = computed(() => Boolean(deepseekApiKey.value))
const showKeyModal = ref(false)
const deepseekKeyInput = ref('')
const isSavingKey = ref(false)
const keyModalError = ref('')

function openKeyModal() {
  keyModalError.value = ''
  deepseekKeyInput.value = ''
  showKeyModal.value = true
}

function closeKeyModal() {
  if (isSavingKey.value) return
  showKeyModal.value = false
  keyModalError.value = ''
  deepseekKeyInput.value = ''
}

async function saveDeepseekKey() {
  const key = deepseekKeyInput.value.trim()
  if (!key) {
    keyModalError.value = t('terminal.keyModal.empty')
    return
  }
  isSavingKey.value = true
  keyModalError.value = ''
  try {
    localStorage.setItem(DEEPSEEK_KEY_STORAGE_KEY, key)
    deepseekApiKey.value = key
    showKeyModal.value = false
    deepseekKeyInput.value = ''
    copilotError.value = ''
    if (aiPromptInput.value.trim()) {
      await handleGenerateCommand()
    }
  } catch {
    keyModalError.value = t('terminal.keyModal.storageFailed')
  } finally {
    isSavingKey.value = false
  }
}

function clearDeepseekKey() {
  try {
    localStorage.removeItem(DEEPSEEK_KEY_STORAGE_KEY)
  } catch {
    // 忽略存储清理异常
  }
  deepseekApiKey.value = ''
  showKeyModal.value = false
  deepseekKeyInput.value = ''
}

function getActiveTerminal() {
  const hostId = currentHost.value.id
  const pane = activePaneByHost[hostId] ?? 'main'
  return hostTerminalRefs.get(hostId)?.[pane] ?? null
}

function toggleSplitPane() {
  const hostId = currentHost.value.id
  const next = !splitPaneByHost[hostId]
  if (!next) {
    hostTerminalRefs.get(hostId)?.secondary?.close()
    activePaneByHost[hostId] = 'main'
  }
  splitPaneByHost[hostId] = next
  void refreshActiveTerminal()
}

function forceExecuteHighRisk() {
  if (!highRiskBlockedCmd.value) return
  const cmd = highRiskBlockedCmd.value
  highRiskBlockedCmd.value = ''
  runCommandInTerminal(cmd)
}

function runCommandInTerminal(cmd: string) {
  const trimmed = cmd.trim()
  if (!trimmed) return

  // 高危拦截
  if (/^(rm\s+-rf\s+\/|mkfs|dd\s+if=.*of=\/dev|:(){ :\|:& };:)/i.test(trimmed)) {
    highRiskBlockedCmd.value = trimmed
    return
  }

  getActiveTerminal()?.sendCommand(trimmed)
  executeTerminalCommand(trimmed)
}

function extractJsonObject(rawContent: string): { command?: unknown; explanation?: unknown } {
  let text = rawContent.trim()
  if (text.startsWith('```')) {
    text = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')
  }
  return JSON.parse(text)
}

/**
 * 浏览器直连 DeepSeek (deepseek-flash, 关闭思考, JSON 格式返回) 生成 Linux 命令
 */
async function handleGenerateCommand() {
  const query = aiPromptInput.value.trim()
  if (!query) return

  const apiKey = deepseekApiKey.value.trim()
  if (!apiKey) {
    openKeyModal()
    return
  }

  isGenerating.value = true
  copilotError.value = ''
  aiSuggestion.value = null

  const contextParts: string[] = []
  if (currentHost.value?.os) {
    contextParts.push(t('terminal.ai.contextOs', { os: currentHost.value.os }))
  }
  if (currentHost.value?.currentCwd) {
    contextParts.push(t('terminal.ai.contextCwd', { cwd: currentHost.value.currentCwd }))
  }
  const contextPrefix = contextParts.length > 0 ? t('terminal.ai.contextPrefix', { parts: contextParts.join('; ') }) : ''
  const userMessage = `${contextPrefix}${t('terminal.ai.userMessage', { query })}`

  try {
    const res = await fetch(DEEPSEEK_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: DEEPSEEK_MODEL,
        messages: [
          { role: 'system', content: deepseekSystemPrompt() },
          { role: 'user', content: userMessage }
        ],
        response_format: { type: 'json_object' },
        thinking: { type: 'disabled' },
        temperature: 0.2,
        max_tokens: 512
      })
    })

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}))
      const errMsg = errBody?.error?.message || t('terminal.ai.requestFailed', { status: res.status })
      if (res.status === 401 || res.status === 403) {
        throw new Error(t('terminal.ai.invalidKey', { message: errMsg }))
      }
      if (res.status === 429) {
        throw new Error(t('terminal.ai.rateLimited', { message: errMsg }))
      }
      throw new Error(t('terminal.ai.callFailed', { status: res.status, message: errMsg }))
    }

    const body = await res.json()
    const content: string = body?.choices?.[0]?.message?.content || ''
    if (!content.trim()) {
      throw new Error(t('terminal.ai.emptyResponse'))
    }

    let parsed: { command?: unknown; explanation?: unknown }
    try {
      parsed = extractJsonObject(content)
    } catch {
      throw new Error(t('terminal.ai.badJson'))
    }

    const command = String(parsed.command ?? '').trim()
    const explanation = String(parsed.explanation ?? '').trim()
    if (!command) {
      throw new Error(t('terminal.ai.noCommand'))
    }

    aiSuggestion.value = {
      prompt: query,
      command,
      explanation: explanation || t('terminal.ai.defaultExplanation')
    }
  } catch (err) {
    copilotError.value = err instanceof Error ? err.message : t('terminal.ai.failed')
  } finally {
    isGenerating.value = false
  }
}

function applyAiCommand() {
  if (!aiSuggestion.value) return
  runCommandInTerminal(aiSuggestion.value.command)
  aiSuggestion.value = null
  aiPromptInput.value = ''
  getActiveTerminal()?.focus()
}
</script>

<template>
  <div class="h-full flex flex-col overflow-hidden">
    <!-- 主工作区：左终端 + 右智能命令侧边栏 -->
    <div class="flex-1 flex min-h-0 overflow-hidden">
      <!-- 左侧：多标签/分屏 SSH 终端主舞台 -->
      <div class="flex-1 flex flex-col bg-slate-950 border-r border-slate-800 min-w-0">
        <!-- 终端工具栏 -->
        <div class="h-9 px-3 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between text-xs shrink-0">
          <div class="flex items-center gap-2">
            <Terminal class="w-3.5 h-3.5 text-cyan-400" />
            <span class="font-semibold text-slate-100">{{ t('terminal.sshTerminal', { name: currentHost.name }) }}</span>
            <span class="px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 font-mono text-[11px]">
              {{ currentHost.ip }}:{{ currentHost.port }}
            </span>
            <span
              class="flex items-center gap-1.5 px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 font-mono text-[10px] border border-emerald-500/30"
            >
              <span class="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span>{{ t('terminal.connected') }}</span>
            </span>
            <span
              v-if="currentHost.uptime"
              class="hidden sm:inline-block px-1.5 py-0.5 rounded bg-slate-800/80 text-slate-400 font-mono text-[10px]"
              :title="t('terminal.uptimeTitle')"
            >
              {{ t('terminal.uptime', { uptime: currentHost.uptime }) }}
            </span>
          </div>

          <div class="flex items-center gap-2">
            <button
              type="button"
              @click="toggleSplitPane"
              :class="[
                'flex items-center gap-1 px-2.5 py-1 rounded text-[11px] border cursor-pointer transition',
                splitPaneByHost[currentHost.id]
                  ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                  : 'bg-slate-800 text-slate-300 border-slate-700 hover:text-white'
              ]"
            >
              <Columns2 class="w-3 h-3" />
              <span>{{ splitPaneByHost[currentHost.id] ? t('terminal.splitOff') : t('terminal.splitOn') }}</span>
            </button>
          </div>
        </div>

        <!-- 高危命令拦截警告条 -->
        <div
          v-if="highRiskBlockedCmd"
          class="bg-rose-950/90 border-b border-rose-600/60 px-4 py-2.5 flex items-center justify-between text-xs"
        >
          <div class="flex items-center gap-2 text-rose-200">
            <AlertTriangle class="w-4 h-4 text-rose-400 shrink-0" />
            <span>
              <strong>{{ t('terminal.highRisk.lead') }}</strong>{{ t('terminal.highRisk.body') }}
              <code class="px-1.5 py-0.5 rounded bg-rose-900 font-mono text-white">{{ highRiskBlockedCmd }}</code>{{ t('terminal.highRisk.tail') }}
            </span>
          </div>
          <div class="flex items-center gap-2">
            <button
              type="button"
              @click="highRiskBlockedCmd = ''"
              class="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
            >
              {{ t('terminal.highRisk.abort') }}
            </button>
            <button
              type="button"
              @click="forceExecuteHighRisk"
              class="px-2.5 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer"
            >
              {{ t('terminal.highRisk.force') }}
            </button>
          </div>
        </div>

        <!-- 终端输出内容区 (严格 min-h-0，绝不产生物理重叠溢出) -->
        <div class="flex-1 flex min-h-0 overflow-hidden relative">
          <div
            v-for="host in renderHosts"
            :key="host.id"
            v-show="host.id === currentHost.id"
            class="flex-1 flex min-h-0 min-w-0"
          >
            <!-- 主终端：terminalId 与主机绑定，切页和切主机仅隐藏，不重建 -->
            <RealXtermTerminal
              :ref="(el) => setHostTerminalRef(host.id, 'main', el)"
              :terminal-id="`${host.id}:main`"
              :host-alias="host.id"
              :external-slack="copilotSlack"
              @ready="checkDockerUpdatesOnConnect(host.id)"
              @slack="onTerminalSlack"
              @mousedown="setActivePane(host.id, 'main')"
              class="flex-1 min-h-0 min-w-0"
            />

            <!-- 分屏终端 #2：每个主机独立保留分屏状态 -->
            <div
              v-if="splitPaneByHost[host.id]"
              class="w-1/2 border-l border-slate-800 flex flex-col min-h-0 min-w-0"
            >
              <RealXtermTerminal
                :ref="(el) => setHostTerminalRef(host.id, 'secondary', el)"
                :terminal-id="`${host.id}:secondary`"
                :host-alias="host.id"
                :external-slack="copilotSlack"
                @mousedown="setActivePane(host.id, 'secondary')"
                class="flex-1 min-h-0 min-w-0"
              />
            </div>
          </div>
        </div>

        <!-- Copilot 栏容器：承担终端吸附整行后的非整行余量（上下对称内边距），保证整体贴合且不遮挡输入 -->
        <div
          class="bg-slate-900/95 border-t border-slate-800 shrink-0"
          :style="{ paddingTop: `${copilotSlack / 2}px`, paddingBottom: `${copilotSlack / 2}px` }"
        >
          <!-- 预留的自然语言 AI 生成命令操控栏 (AI Copilot，与终端并列，零重叠遮挡) -->
          <!-- 折叠状态 -->
          <div
            v-if="isAiCopilotCollapsed"
            data-testid="ai-copilot-collapsed-bar"
            class="h-7 px-3 flex items-center justify-between text-xs shrink-0 select-none"
          >
            <button
              type="button"
              @click="isAiCopilotCollapsed = false"
              class="flex items-center gap-1.5 text-cyan-400 hover:text-cyan-300 transition text-[11px] cursor-pointer"
            >
              <Bot class="w-3.5 h-3.5" />
              <span class="font-semibold">{{ t('terminal.copilot.name') }}</span>
              <span class="text-slate-500 text-[10px]">{{ t('terminal.copilot.collapsedHint') }}</span>
            </button>

            <button
              type="button"
              @click="isAiCopilotCollapsed = false"
              class="flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-slate-100 text-[10px] cursor-pointer border border-slate-700/60"
            >
              <span>{{ t('terminal.copilot.expand') }}</span>
              <ChevronUp class="w-3 h-3" />
            </button>
          </div>

          <!-- 展开状态 -->
          <div
            v-else
            data-testid="ai-copilot-expanded-bar"
            class="px-3 py-2 flex flex-col gap-1.5 shrink-0 select-none"
          >
            <!-- AI 生成建议悬浮卡片 (当有推荐指令时展开) -->
            <div
              v-if="aiSuggestion"
              class="p-2.5 rounded-lg bg-gradient-to-r from-cyan-950/90 to-slate-900 border border-cyan-500/40 shadow-sm flex items-center justify-between gap-3 text-xs"
            >
              <div class="flex items-center gap-2.5 min-w-0">
                <div class="w-6 h-6 rounded-md bg-cyan-500/20 text-cyan-400 flex items-center justify-center shrink-0">
                  <Sparkles class="w-3.5 h-3.5" />
                </div>
                <div class="min-w-0">
                  <div class="flex items-center gap-2">
                    <span class="text-[10px] text-cyan-300 font-medium">{{ t('terminal.copilot.suggestLabel') }}</span>
                    <span class="text-[10px] text-slate-400 truncate">{{ aiSuggestion.explanation }}</span>
                  </div>
                  <div class="font-mono text-xs text-emerald-300 bg-slate-950/80 px-2 py-0.5 rounded mt-0.5 font-semibold truncate select-text">
                    {{ aiSuggestion.command }}
                  </div>
                </div>
              </div>

              <div class="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  @click="applyAiCommand"
                  class="px-3 py-1.5 rounded-md bg-cyan-600 hover:bg-cyan-500 active:bg-cyan-700 text-white font-medium text-xs flex items-center gap-1 cursor-pointer transition shadow"
                >
                  <Play class="w-3 h-3 fill-white" />
                  <span>{{ t('terminal.copilot.runInTerminal') }}</span>
                </button>
                <button
                  type="button"
                  @click="aiSuggestion = null"
                  class="p-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 cursor-pointer"
                  :title="t('terminal.copilot.close')"
                >
                  <X class="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <!-- AI 错误提示条 -->
            <div
              v-if="copilotError"
              class="px-3 py-1.5 rounded-lg bg-rose-950/80 border border-rose-500/40 flex items-center justify-between gap-2 text-xs text-rose-200"
            >
              <div class="flex items-center gap-2 min-w-0">
                <AlertTriangle class="w-3.5 h-3.5 text-rose-400 shrink-0" />
                <span class="truncate">{{ copilotError }}</span>
              </div>
              <div class="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  @click="openKeyModal"
                  class="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] cursor-pointer"
                >
                  {{ t('terminal.copilot.setKeyShort') }}
                </button>
                <button
                  type="button"
                  @click="copilotError = ''"
                  class="p-0.5 text-rose-300 hover:text-white cursor-pointer"
                  :title="t('terminal.copilot.close')"
                >
                  <X class="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <!-- 自然语言输入框与 DeepSeek Key 设置按钮 -->
            <div class="flex items-center gap-2">
              <button
                v-if="!isDeepseekKeyConfigured"
                type="button"
                @click="openKeyModal"
                class="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 border border-amber-500/40 text-xs font-medium shrink-0 cursor-pointer transition"
              >
                <KeyRound class="w-3.5 h-3.5" />
                <span>{{ t('terminal.copilot.setKey') }}</span>
              </button>

              <button
                v-else
                type="button"
                @click="openKeyModal"
                class="flex items-center gap-1 px-2 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-[11px] shrink-0 cursor-pointer transition"
                :title="t('terminal.copilot.keySetTitle')"
              >
                <KeyRound class="w-3 h-3" />
                <span>{{ t('terminal.copilot.keySet') }}</span>
              </button>

              <form @submit.prevent="handleGenerateCommand" class="flex-1 flex items-center gap-2">
                <div class="relative flex-1">
                  <div class="absolute left-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1 text-cyan-400 pointer-events-none">
                    <Bot class="w-3.5 h-3.5 text-cyan-400" />
                    <span class="text-[11px] font-semibold tracking-wide">{{ t('terminal.copilot.name') }}</span>
                  </div>

                  <input
                    v-model="aiPromptInput"
                    type="text"
                    :placeholder="t('terminal.copilot.placeholder')"
                    class="w-full pl-22 pr-20 py-1.5 rounded-lg bg-slate-950 border border-slate-700/80 focus:border-cyan-500 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-cyan-500/40 transition font-sans"
                  />

                  <button
                    type="submit"
                    :disabled="isGenerating || !aiPromptInput.trim()"
                    class="absolute right-1.5 top-1/2 -translate-y-1/2 px-2 py-0.5 rounded bg-gradient-to-r from-cyan-600 to-sky-600 hover:from-cyan-500 hover:to-sky-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-[11px] font-medium flex items-center gap-1 transition cursor-pointer"
                  >
                    <Loader2 v-if="isGenerating" class="w-3 h-3 animate-spin" />
                    <Sparkles v-else class="w-3 h-3" />
                    <span>{{ isGenerating ? t('terminal.copilot.generating') : t('terminal.copilot.generate') }}</span>
                  </button>
                </div>
              </form>

              <button
                type="button"
                @click="isAiCopilotCollapsed = true"
                class="p-1.5 rounded-md hover:bg-slate-800 text-slate-400 hover:text-slate-200 cursor-pointer shrink-0 transition"
                :title="t('terminal.copilot.collapseTitle')"
              >
                <ChevronDown class="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>

    <!-- DeepSeek API Key 设置弹窗 -->
    <div
      v-if="showKeyModal"
      class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4"
      @click.self="closeKeyModal"
      @keydown.esc="closeKeyModal"
    >
      <div class="w-full max-w-md rounded-xl bg-slate-900 border border-slate-700/80 shadow-2xl p-5 text-slate-100">
        <div class="flex items-center justify-between mb-3">
          <div class="flex items-center gap-2">
            <div class="w-8 h-8 rounded-lg bg-cyan-500/15 text-cyan-400 flex items-center justify-center">
              <KeyRound class="w-4 h-4" />
            </div>
            <div>
              <h3 class="text-sm font-semibold">{{ t('terminal.keyModal.title') }}</h3>
              <p class="text-[11px] text-slate-400">{{ t('terminal.keyModal.model') }}</p>
            </div>
          </div>
          <button
            type="button"
            @click="closeKeyModal"
            class="p-1 rounded-md text-slate-400 hover:text-slate-200 hover:bg-slate-800 cursor-pointer"
          >
            <X class="w-4 h-4" />
          </button>
        </div>

        <form @submit.prevent="saveDeepseekKey" class="space-y-3">
          <div>
            <label class="block text-xs text-slate-300 mb-1.5">{{ t('terminal.keyModal.label') }}</label>
            <input
              v-model="deepseekKeyInput"
              type="password"
              autocomplete="off"
              autofocus
              :placeholder="t('terminal.keyModal.placeholder')"
              class="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 focus:border-cyan-500 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-cyan-500/40 font-mono"
            />
          </div>

          <p class="text-[11px] text-slate-400 leading-relaxed">
            {{ t('terminal.keyModal.privacy') }}
          </p>

          <div v-if="keyModalError" class="text-xs text-rose-300 bg-rose-500/15 border border-rose-500/30 rounded-lg px-3 py-2">
            {{ keyModalError }}
          </div>

          <div class="flex items-center justify-between pt-1">
            <button
              v-if="isDeepseekKeyConfigured"
              type="button"
              :disabled="isSavingKey"
              @click="clearDeepseekKey"
              class="px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-xs cursor-pointer disabled:opacity-50"
            >
              {{ t('terminal.keyModal.clear') }}
            </button>
            <span v-else />

            <div class="flex items-center gap-2">
              <button
                type="button"
                @click="closeKeyModal"
                class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs cursor-pointer"
              >
                {{ t('terminal.keyModal.cancel') }}
              </button>
              <button
                type="submit"
                :disabled="isSavingKey || !deepseekKeyInput.trim()"
                class="px-3.5 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer"
              >
                <Loader2 v-if="isSavingKey" class="w-3.5 h-3.5 animate-spin" />
                <span>{{ isSavingKey ? t('terminal.keyModal.saving') : t('terminal.keyModal.save') }}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>
