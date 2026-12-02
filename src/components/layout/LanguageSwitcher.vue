<script setup lang="ts">
import { Languages } from 'lucide-vue-next'
import { locale, setLocale, t, type Locale } from '@/i18n'

const OPTIONS: { value: Locale; label: string }[] = [
  { value: 'zh', label: '中' },
  { value: 'en', label: 'EN' }
]

function optionTitle(value: Locale): string {
  return value === 'zh' ? t('common.languageZh') : t('common.languageEn')
}
</script>

<template>
  <div
    role="group"
    :aria-label="t('common.language')"
    class="flex items-center gap-0.5 p-0.5 rounded-md bg-slate-900 border border-slate-800 shrink-0"
  >
    <Languages class="w-3.5 h-3.5 text-slate-500 ml-1 mr-0.5 shrink-0" aria-hidden="true" />
    <button
      v-for="option in OPTIONS"
      :key="option.value"
      type="button"
      :lang="option.value === 'zh' ? 'zh-CN' : 'en'"
      :aria-pressed="locale === option.value"
      :title="optionTitle(option.value)"
      :class="[
        'h-6 min-w-7 px-1.5 rounded text-[11px] font-medium leading-none transition cursor-pointer border select-none',
        locale === option.value
          ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40'
          : 'text-slate-400 hover:text-slate-200 border-transparent'
      ]"
      @click="setLocale(option.value)"
    >
      {{ option.label }}
    </button>
  </div>
</template>
