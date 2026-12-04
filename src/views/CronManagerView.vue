<script setup lang="ts">
import { ref, computed } from 'vue'
import {
  store,
  inspectHost,
  openFileInEditor,
  showToast,
  createCronTask,
  setCronTaskEnabled,
  runCronTask
} from '@/stores/workbenchStore'
import type { CronTaskItem } from '@/types'
import type { MessageKey } from '@/i18n/types'
import { t } from '@/i18n'
import {
  BEIJING_UTC_OFFSET,
  cronErrorMessage,
  describeCron,
  formatUtcOffset,
  isInvalidExpression,
  parseUtcOffset
} from '@/services/cronDescription'
import {
  CalendarClock,
  Globe,
  Play,
  FileCode2,
  Plus
} from 'lucide-vue-next'

// 预设只存 key，文案在渲染时取，切语言才能跟着变（不能把已翻译文案写进常量）。
const cronPresets: Array<{ key: MessageKey; expr: string }> = [
  { key: 'cron.preset.every5min', expr: '*/5 * * * *' },
  { key: 'cron.preset.hourly', expr: '0 * * * *' },
  { key: 'cron.preset.daily2', expr: '0 2 * * *' },
  { key: 'cron.preset.weeklySun', expr: '30 3 * * 0' }
]

const builderForm = ref({
  title: t('cron.defaultTitle'),
  expression: '0 2 * * *',
  command: '/opt/scripts/backup_db.sh',
  appendLogRedirect: true
})

const busyTaskIds = ref<Record<string, boolean>>({})
const addingTask = ref(false)

const serverOffsetMinutes = computed(() => parseUtcOffset(store.serverTimezone?.utcOffset))

const serverTimezoneText = computed(() => {
  const timezone = store.serverTimezone
  if (!timezone?.utcOffset) {
    return store.cronTasksLoading ? t('cron.timezoneReading') : t('cron.timezoneUnknown')
  }
  const offset = parseUtcOffset(timezone.utcOffset)
  return [timezone.name && timezone.name !== 'unknown' ? timezone.name : '', offset === null ? timezone.utcOffset : formatUtcOffset(offset)]
    .filter(Boolean)
    .join(' · ')
})

/** 与北京时间一致时不再重复提示，只有真正存在时差才说明。 */
const timezoneDeltaText = computed(() => {
  const offset = serverOffsetMinutes.value
  if (offset === null || offset === BEIJING_UTC_OFFSET) return ''
  const delta = offset - BEIJING_UTC_OFFSET
  const abs = Math.abs(delta)
  const span = [
    abs >= 60 ? t('cron.spanHours', { n: Math.floor(abs / 60) }) : '',
    abs % 60 ? t('cron.spanMinutes', { n: abs % 60 }) : ''
  ]
    .filter(Boolean)
    .join(' ')
  return t(delta < 0 ? 'cron.deltaSlower' : 'cron.deltaFaster', { span })
})

const currentDescription = computed(() => describeCron(builderForm.value.expression, serverOffsetMinutes.value))

/** 表达式非法时预览改用警示色，避免用户把错误文案当成可用配置。 */
const currentExpressionInvalid = computed(() => isInvalidExpression(builderForm.value.expression))

async function dryRunTask(task: CronTaskItem) {
  if (busyTaskIds.value[task.id]) return
  busyTaskIds.value[task.id] = true
  try {
    await runCronTask(task)
  } finally {
    delete busyTaskIds.value[task.id]
  }
}

async function toggleTaskEnabled(task: CronTaskItem) {
  if (busyTaskIds.value[task.id]) return
  busyTaskIds.value[task.id] = true
  try {
    await setCronTaskEnabled(task, !task.enabled)
  } finally {
    delete busyTaskIds.value[task.id]
  }
}

async function addCronTask() {
  if (addingTask.value) return
  const expression = builderForm.value.expression.trim()
  const command = builderForm.value.command.trim()
  const title = builderForm.value.title.trim()
  if (!title || !expression || !command) {
    showToast(t('cron.toast.required'))
    return
  }
  // 本地先拦一次非法表达式，避免远端 crontab 只回一句 bad minute 这类英文报错。
  const expressionError = cronErrorMessage(expression)
  if (expressionError) {
    showToast(t('cron.toast.invalid', { error: expressionError }))
    return
  }
  const finalCmd = builderForm.value.appendLogRedirect
    ? `${command} >> /var/log/cron.log 2>&1`
    : command
  addingTask.value = true
  try {
    await createCronTask({ title, expression, command: finalCmd })
  } finally {
    addingTask.value = false
  }
}
</script>

<template>
  <div class="p-5 space-y-5 overflow-y-auto h-full">
    <!-- 上半区：Cron 可视化构建器 (自然语言实时翻译) -->
    <div class="rounded-xl bg-slate-900/90 border border-slate-800 p-4 space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h1 class="text-sm font-bold text-slate-100 flex items-center gap-2">
          <CalendarClock class="w-4 h-4 text-cyan-400" />
          <span>{{ t('cron.title') }}</span>
        </h1>

        <!-- 快捷预设胶囊 -->
        <div class="flex items-center gap-1.5 flex-wrap">
          <button
            v-for="preset in cronPresets"
            :key="preset.expr"
            type="button"
            @click="builderForm.expression = preset.expr"
            :class="[
              'px-2.5 py-1 rounded-md text-xs border transition cursor-pointer',
              builderForm.expression === preset.expr
                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50'
                : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'
            ]"
          >
            {{ t(preset.key) }}
          </button>
        </div>
      </div>

      <!-- 服务器时区：crontab 按服务器本地时区触发，提示语统一换算为北京时间 -->
      <div class="flex flex-wrap items-center gap-x-2 gap-y-1.5 rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-[11px]">
        <Globe class="w-3.5 h-3.5 text-cyan-400" />
        <span class="text-slate-400">{{ t('cron.timezone') }}</span>
        <span class="font-mono font-semibold text-cyan-300">{{ serverTimezoneText }}</span>
        <span v-if="timezoneDeltaText" class="px-1.5 py-0.5 rounded border border-cyan-500/30 bg-cyan-500/10 text-cyan-300">
          {{ t('cron.timezoneShifted', { delta: timezoneDeltaText }) }}
        </span>
        <span
          v-else-if="serverOffsetMinutes === null && !store.cronTasksLoading"
          class="px-1.5 py-0.5 rounded border border-amber-500/30 bg-amber-500/10 text-amber-300"
        >
          {{ t('cron.timezoneNoConvert') }}
        </span>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-3 text-xs">
        <div class="space-y-1.5">
          <label class="h-5 flex items-center text-slate-400">{{ t('cron.nameLabel') }}</label>
          <input
            v-model="builderForm.title"
            type="text"
            class="box-border h-10 w-full px-3 rounded-lg bg-slate-950 border border-slate-700 text-slate-100"
          />
        </div>

        <div class="space-y-1.5">
          <label class="h-5 min-w-0 flex items-center justify-between gap-2 text-slate-400">
            <span class="truncate">{{ t('cron.exprLabel') }}</span>
            <span
              :class="[
                'min-w-0 max-w-[55%] shrink-0 truncate text-right font-semibold',
                currentExpressionInvalid ? 'text-rose-400' : 'text-emerald-400'
              ]"
              :title="currentDescription"
            >{{ currentDescription }}</span>
          </label>
          <input
            v-model="builderForm.expression"
            type="text"
            class="box-border h-10 w-full px-3 rounded-lg bg-slate-950 border border-slate-700 font-mono text-amber-300"
          />
        </div>

        <div class="space-y-1.5">
          <label class="h-5 flex items-center text-slate-400">{{ t('cron.commandLabel') }}</label>
          <input
            v-model="builderForm.command"
            type="text"
            class="box-border h-10 w-full px-3 rounded-lg bg-slate-950 border border-slate-700 font-mono text-cyan-300"
          />
        </div>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800 text-xs">
        <label class="flex items-center gap-1.5 text-slate-300 cursor-pointer">
          <input v-model="builderForm.appendLogRedirect" type="checkbox" class="rounded" />
          <span>{{ t('cron.appendLogBefore') }}<code>/var/log/cron.log</code></span>
        </label>

        <button
          type="button"
          @click="addCronTask"
          :disabled="addingTask"
          class="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:opacity-60 text-white font-semibold cursor-pointer"
        >
          <Plus class="w-3.5 h-3.5" />
          <span>{{ addingTask ? t('cron.writing') : t('cron.write') }}</span>
        </button>
      </div>
    </div>

    <!-- 下半区：计划任务列表 -->
    <div class="space-y-3" :aria-busy="store.cronTasksLoading">
      <p v-if="store.cronTasksLoading" role="status" class="text-xs text-slate-400">
        {{ t('cron.tasksLoading') }}
      </p>
      <div v-else-if="store.cronTasksError" role="alert" class="rounded-xl border border-rose-500/30 bg-rose-500/15 p-4 text-xs text-rose-300">
        {{ store.cronTasksError }}
        <button type="button" class="ml-3 underline cursor-pointer" @click="inspectHost(store.activeHostId)">{{ t('cron.retry') }}</button>
      </div>
      <p v-else-if="store.cronTasks.length === 0" role="status" class="rounded-xl border border-slate-800 p-4 text-xs text-slate-400">
        {{ t('cron.tasksEmpty') }}
      </p>
      <div
        v-for="task in store.cronTasks"
        :key="task.id"
        class="rounded-xl bg-slate-900/90 border border-slate-800 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
      >
        <div class="space-y-2 flex-1">
          <div class="flex items-center gap-2.5 flex-wrap">
            <h2 class="text-sm font-bold text-slate-100">{{ task.title }}</h2>
            <span class="px-2.5 py-0.5 rounded bg-slate-950 border border-slate-700 font-mono text-xs text-amber-300 font-bold">
              {{ task.expression }}
            </span>
            <span
              :class="[
                'text-xs font-medium',
                isInvalidExpression(task.expression) ? 'text-rose-400' : 'text-emerald-400'
              ]"
            >{{ describeCron(task.expression, serverOffsetMinutes) }}</span>
          </div>

          <div class="flex items-center gap-2 flex-wrap">
            <code class="px-2.5 py-1 rounded bg-slate-950 border border-slate-800 font-mono text-xs text-slate-200">
              {{ task.command }}
            </code>

            <!-- 跨模块联动：点击脚本路径直接在内置代码编辑器打开该 .sh 脚本 -->
            <button
              v-if="task.scriptPath"
              type="button"
              @click="openFileInEditor(task.scriptPath)"
              class="flex items-center gap-1 px-2.5 py-1 rounded bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/30 text-xs cursor-pointer"
            >
              <FileCode2 class="w-3.5 h-3.5" />
              <span>{{ t('cron.editScript') }}</span>
            </button>
          </div>

          <div
            v-if="typeof task.lastExitCode === 'number'"
            class="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-slate-400"
          >
            <span :title="serverOffsetMinutes === BEIJING_UTC_OFFSET ? '' : t('cron.serverLocalTime')">
              {{ t('cron.lastRun', { time: task.lastRunAt }) }}
            </span>
            <span :class="task.lastExitCode === 0 ? 'text-emerald-400' : 'text-rose-400'">
              {{ t('cron.exitCode', { code: task.lastExitCode ?? '—' }) }}
            </span>
            <span class="truncate text-slate-500" :title="task.lastOutput">{{ task.lastOutput }}</span>
          </div>
        </div>

        <div class="flex items-center gap-2 shrink-0">
          <button
            type="button"
            @click="dryRunTask(task)"
            :title="t('cron.dryRunTitle')"
            class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-cyan-300 font-medium cursor-pointer"
          >
            <Play class="w-3.5 h-3.5" />
            <span>{{ t('cron.dryRun') }}</span>
          </button>

          <button
            type="button"
            @click="toggleTaskEnabled(task)"
            :title="task.enabled ? t('cron.disableTitle') : t('cron.enableTitle')"
            :class="[
              'px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer border',
              task.enabled
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                : 'bg-slate-800 text-slate-400 border-slate-700'
            ]"
          >
            {{ task.enabled ? t('cron.enabled') : t('cron.disabled') }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
