/** bookmarks 域英文对照。结构由 en.ts 的 Messages 约束，缺 key 构建即失败。 */
export const bookmarks = {
  aria: 'Pinned directories',
  title: 'Pinned directories',
  addTitle: 'Bookmark the current directory',
  add: 'Pin current',
  removeTitle: 'Remove this bookmark',
  defaults: {
    home: 'Home directory (~)',
    root: 'Root directory (/)',
    nginx: 'Nginx config',
    systemd: 'Systemd units',
    etc: 'System config (/etc)',
    log: 'System logs (/var/log)',
    opt: 'App deployments (/opt)',
    tmp: 'Temp files (/tmp)'
  },
  toast: {
    exists: 'Directory {path} is already bookmarked',
    added: 'Bookmarked: {path}',
    removed: 'Bookmark removed: {path}'
  }
}
