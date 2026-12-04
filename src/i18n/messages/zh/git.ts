/** git 域中文文案。key 类型由 zh.ts 汇总后推导，本文件不单独声明类型。 */
export const git = {
  aria: 'Git 状态',
  title: 'Git 状态',
  refreshTitle: '刷新 Git 状态',
  detecting: '正在检测 Git 仓库...',
  errorTitle: '无法读取 Git 状态',
  retry: '重试',
  noCommits: '尚未提交',
  changesAria: '未提交变更',
  changesTitle: '未提交变更',
  itemCount: '{n} 项',
  clean: '工作区干净',
  indexStatusTitle: '暂存区状态: {status}',
  worktreeStatusTitle: '工作区状态: {status}',
  truncatedChanges: '变更较多，当前仅展示前 {n} 项。',
  changeKind: {
    added: '新增',
    modified: '修改',
    deleted: '删除',
    renamed: '重命名',
    conflict: '冲突',
    typeChanged: '类型变化',
    unknown: '其他'
  },
  history: {
    aria: 'Git 提交历史图',
    title: '提交历史图',
    recent: '当前 HEAD 最近 {n} 条',
    loading: '正在读取提交历史...',
    empty: '仓库尚无提交',
    truncated: '历史记录较多，当前仅展示最近 {n} 条。'
  }
} as const
