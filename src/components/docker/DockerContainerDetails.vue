<script setup lang="ts">
import { computed } from 'vue'
import type { DockerContainerItem } from '@/types'
import { localeTag, t } from '@/i18n'
import type { MessageKey } from '@/i18n/types'

const props = defineProps<{ container: DockerContainerItem }>()

function dateTime(value?: string | null) {
  if (!value || value.startsWith('0001-')) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString(localeTag.value, { hour12: false })
}

function yesNo(value?: boolean | null) {
  if (value == null) return t('docker.details.unknown')
  return value ? t('docker.details.yes') : t('docker.details.no')
}

/** 重启策略的说明文案；策略码本身是 Docker 的固定取值，属于数据不翻译。 */
function restartDescription(policy: string): string {
  const keys: Record<string, MessageKey> = {
    no: 'docker.details.restartNo',
    always: 'docker.details.restartAlways',
    'unless-stopped': 'docker.details.restartUnlessStopped',
    'on-failure': 'docker.details.restartOnFailure'
  }
  const key = keys[policy]
  return key ? t(key) : ''
}

const groups = computed(() => {
  const c = props.container
  const retries = c.restartMaxRetries
    ? t('docker.details.retriesLimited', { n: c.restartMaxRetries })
    : t('docker.details.retriesUnlimited')
  return [
    {
      key: 'runtime',
      title: t('docker.details.groupRuntime'),
      entries: [
        [t('docker.details.id'), c.id],
        [t('docker.details.createdAt'), dateTime(c.createdAt)],
        [t('docker.details.startedAt'), dateTime(c.startedAt)],
        [t('docker.details.finishedAt'), dateTime(c.finishedAt)],
        [
          t('docker.details.exitCode'),
          ['exited', 'dead'].includes(c.status) ? (c.exitCode ?? t('docker.details.unknown')) : '—'
        ],
        [t('docker.details.oomKilled'), yesNo(c.oomKilled)],
        [
          t('docker.details.composeProject'),
          c.composeProject ? `${c.composeProject} / ${c.composeService || '—'}` : t('docker.details.notLinked')
        ]
      ]
    },
    {
      key: 'limits',
      title: t('docker.details.groupLimits'),
      entries: [
        [
          t('docker.details.restartPolicy'),
          c.restartPolicy
            ? `${c.restartPolicy} · ${restartDescription(c.restartPolicy)}${c.restartPolicy === 'on-failure' ? retries : ''}`
            : t('docker.details.unknown')
        ],
        [
          t('docker.details.restartCount'),
          c.restartCount == null
            ? t('docker.details.unknown')
            : t('docker.details.restartCountValue', { n: c.restartCount })
        ],
        [t('docker.details.healthcheck'), c.healthStatus || t('docker.details.healthcheckNone')],
        [
          t('docker.details.cpuLimit'),
          c.cpuLimit == null
            ? t('docker.details.unknown')
            : c.cpuLimit > 0
              ? t('docker.details.cpuLimitValue', { n: Number(c.cpuLimit.toFixed(3)) })
              : t('docker.details.unlimited')
        ],
        [
          t('docker.details.memoryLimit'),
          c.memoryLimitBytes == null
            ? t('docker.details.unknown')
            : c.memoryLimitBytes > 0
              ? `${Number((c.memoryLimitBytes / 1024 / 1024).toFixed(1))} MiB`
              : t('docker.details.unlimited')
        ],
        [t('docker.details.cpuset'), c.cpusetCpus || t('docker.details.unlimited')]
      ]
    },
    {
      key: 'network',
      title: t('docker.details.groupNetwork'),
      entries: [
        [t('docker.details.networkMode'), c.networkMode || t('docker.details.unknown')],
        [t('docker.details.runUser'), c.runUser || t('docker.details.runUserDefault')],
        [t('docker.details.privileged'), yesNo(c.privileged)],
        [t('docker.details.readOnlyRootfs'), yesNo(c.readOnlyRootfs)]
      ]
    }
  ]
})
</script>

<template>
  <div class="rounded-lg border border-slate-800 bg-slate-950 p-4 text-xs">
    <p v-if="!container.detailsAvailable" role="status" class="text-amber-300">
      {{ t('docker.details.notLoaded') }}
    </p>
    <div v-else class="parameter-groups grid grid-cols-1 gap-5">
      <section v-for="group in groups" :key="group.key" class="min-w-0">
        <h3 class="font-semibold text-slate-100 mb-3">{{ group.title }}</h3>
        <dl class="space-y-2">
          <div v-for="[label, value] in group.entries" :key="String(label)" class="grid grid-cols-[7rem_minmax(0,1fr)] gap-2">
            <dt class="text-slate-400">{{ label }}</dt>
            <dd class="text-slate-200 break-all">{{ value }}</dd>
          </div>
        </dl>
        <div v-if="group.key === 'network'" class="mt-3 space-y-2">
          <p v-if="container.networkMode === 'host'" class="text-sky-300">{{ t('docker.details.networkHostNote') }}</p>
          <p v-else-if="container.networkMode === 'none'" class="text-slate-400">{{ t('docker.details.networkNoneNote') }}</p>
          <div v-for="network in container.networks" v-else :key="network.name" class="rounded border border-slate-800 p-2 break-all">
            <div class="font-mono text-sky-300">{{ network.name }}</div>
            <div class="mt-1 text-slate-300">{{ t('docker.details.ipv4', { ip: network.ipAddress || t('docker.details.ipUnassigned') }) }}</div>
            <div v-if="network.ipv6Address" class="text-slate-300">{{ t('docker.details.ipv6', { ip: network.ipv6Address }) }}</div>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
@container (width >= 700px) {
  .parameter-groups { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@container (width >= 1050px) {
  .parameter-groups { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
</style>
