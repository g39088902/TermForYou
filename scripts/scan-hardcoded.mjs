#!/usr/bin/env node
/**
 * 扫描 `.vue` 模板中尚未接入 i18n 的裸中文文案。
 *
 * 用法：
 *   node scripts/scan-hardcoded.mjs          # 只报告，退出码恒为 0
 *   node scripts/scan-hardcoded.mjs --fail   # 有命中即退出码 1，供后续阶段接入 CI
 *
 * 说明：
 * - 只扫 `<template>` 区块，`<script>` 与 `<style>` 里的中文注释不算文案。
 * - 模板注释 `<!-- -->` 会被剔除，注释里的中文不会误报。
 * - 远端数据（命令输出、文件名、容器名）不经过这里，它们本来就不该进字典。
 */

import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SRC = path.join(ROOT, 'src')
const SHOULD_FAIL = process.argv.includes('--fail')

const CJK = /[\u3400-\u9fff]/
const TEMPLATE_OPEN = /<template[^>]*>/
const TEMPLATE_CLOSE = /<\/template>/

async function collectVueFiles(dir) {
  const found = []
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      found.push(...(await collectVueFiles(full)))
    } else if (entry.name.endsWith('.vue')) {
      found.push(full)
    }
  }
  return found
}

/** 逐行去掉块注释内容，保留行号；跨行注释通过 inComment 状态续接。 */
function stripBlockComments(line, state) {
  let result = ''
  let rest = line
  while (rest.length > 0) {
    const start = rest.indexOf('<!--')
    if (state.inComment) {
      const end = rest.indexOf('-->')
      if (end === -1) return result
      rest = rest.slice(end + 3)
      state.inComment = false
      continue
    }
    if (start === -1) {
      result += rest
      break
    }
    result += rest.slice(0, start)
    rest = rest.slice(start + 4)
    state.inComment = true
  }
  return result
}

async function scanFile(file) {
  const content = await readFile(file, 'utf8')
  const lines = content.split('\n')
  const hits = []
  const state = { inTemplate: false, inComment: false, depth: 0 }

  lines.forEach((raw, index) => {
    let line = raw

    if (!state.inTemplate) {
      if (TEMPLATE_OPEN.test(line)) {
        state.inTemplate = true
        line = line.replace(TEMPLATE_OPEN, '')
      } else {
        return
      }
    }

    if (TEMPLATE_CLOSE.test(line)) {
      line = line.replace(TEMPLATE_CLOSE, '')
      state.inTemplate = false
    }

    const cleaned = stripBlockComments(line, state)
    if (CJK.test(cleaned)) {
      hits.push({ line: index + 1, text: raw.trim() })
    }
  })

  return hits
}

const files = await collectVueFiles(SRC)
const report = []

for (const file of files) {
  const hits = await scanFile(file)
  if (hits.length > 0) report.push({ file: path.relative(ROOT, file), hits })
}

report.sort((a, b) => b.hits.length - a.hits.length)

const total = report.reduce((sum, item) => sum + item.hits.length, 0)

for (const item of report) {
  console.log(`\n${item.file}  (${item.hits.length})`)
  for (const hit of item.hits.slice(0, 8)) {
    const preview = hit.text.length > 96 ? `${hit.text.slice(0, 96)}…` : hit.text
    console.log(`  ${String(hit.line).padStart(4)}  ${preview}`)
  }
  if (item.hits.length > 8) console.log(`        … 另外 ${item.hits.length - 8} 处`)
}

if (total === 0) {
  console.log('未发现裸中文文案，模板已全部接入 i18n。')
} else {
  console.log(`\n合计 ${total} 处裸中文，分布在 ${report.length} 个 .vue 文件中。`)
}

process.exit(SHOULD_FAIL && total > 0 ? 1 : 0)
