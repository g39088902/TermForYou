/** commands 域英文对照。结构由 en.ts 的 Messages 约束，缺 key 构建即失败。 */
export const commands = {
  title: 'Shell history',
  subtitle: 'Command-prefix breakdown for this host, with a searchable trail of remote shell and session history.',
  source: 'Source: {source}',
  sampleCount: '{n} sample|{n} samples',
  refreshTitle: 'Re-collect shell history from this host',
  refresh: 'Re-collect',

  prefixTitle: 'Most used command prefixes',
  prefixHint: '(click a prefix to filter the trail below)',
  prefixFiltered: 'Filtered: {prefix}',
  prefixLoading: 'Collecting shell history from the remote host...',
  prefixEmpty: 'No prefix statistics yet (this host has no history, or only basic navigation commands).',
  prefixCount: '{n} time ({percent}%)|{n} times ({percent}%)',

  historyTitle: 'History trail',
  searchPlaceholder: 'Search history...',
  searchAria: 'Search command history',
  clearSearch: 'Clear search',
  historyLoading: 'Loading the history trail...',
  historyEmpty: 'No command history on this host yet',
  historyNoMatch: 'No history entry matches the current filter',

  copyTitle: 'Copy command',
  copied: 'Copied',
  copy: 'Copy',

  toast: {
    copied: 'Command copied to the clipboard',
    copyFailed: 'Copy failed. Check the browser clipboard permission.'
  }
} as const
