/** commands 域中文文案（CommandIntelView）。命令正文、前缀、来源路径属于远端数据，不翻译。 */
export const commands = {
  title: '历史命令',
  subtitle: '统计当前主机常用命令前缀分布，留痕并检索远端 Shell 与终端会话历史记录。',
  source: '来源: {source}',
  sampleCount: '样本总数: {n} 条',
  refreshTitle: '从当前主机重新采集 Shell 历史',
  refresh: '重新采集',

  prefixTitle: '常用命令前缀分布',
  prefixHint: '（点击前缀可筛选下方历史留痕）',
  prefixFiltered: '已筛选: {prefix}',
  prefixLoading: '正在采集远端主机 Shell 历史记录...',
  prefixEmpty: '暂无常用命令前缀统计（当前主机历史为空或仅包含基础导航命令）',
  prefixCount: '{n} 次 ({percent}%)',

  historyTitle: '历史命令留痕',
  searchPlaceholder: '搜索历史命令关键词...',
  searchAria: '搜索历史命令',
  clearSearch: '清空搜索',
  historyLoading: '正在加载历史命令留痕...',
  historyEmpty: '当前主机暂无历史命令留痕',
  historyNoMatch: '未匹配到符合筛选条件的历史命令',

  copyTitle: '复制命令',
  copied: '已复制',
  copy: '复制',

  toast: {
    copied: '已复制历史命令到剪贴板',
    copyFailed: '复制失败，请检查浏览器剪贴板权限'
  }
} as const
