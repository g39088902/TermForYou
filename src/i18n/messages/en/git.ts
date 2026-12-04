/** git 域英文对照。结构由 en.ts 的 Messages 约束，缺 key 构建即失败。 */
export const git = {
  aria: 'Git status',
  title: 'Git status',
  refreshTitle: 'Refresh Git status',
  detecting: 'Detecting the Git repository...',
  errorTitle: 'Could not read Git status',
  retry: 'Retry',
  noCommits: 'No commits yet',
  changesAria: 'Uncommitted changes',
  changesTitle: 'Uncommitted changes',
  itemCount: '{n} change|{n} changes',
  clean: 'Working tree clean',
  indexStatusTitle: 'Index status: {status}',
  worktreeStatusTitle: 'Worktree status: {status}',
  truncatedChanges: 'Many changes — showing the first {n} only.',
  changeKind: {
    added: 'Added',
    modified: 'Modified',
    deleted: 'Deleted',
    renamed: 'Renamed',
    conflict: 'Conflict',
    typeChanged: 'Type changed',
    unknown: 'Other'
  },
  history: {
    aria: 'Git commit graph',
    title: 'Commit graph',
    recent: 'Latest {n} from HEAD',
    loading: 'Reading commit history...',
    empty: 'No commits in this repository',
    truncated: 'Long history — showing the latest {n} only.'
  }
}
