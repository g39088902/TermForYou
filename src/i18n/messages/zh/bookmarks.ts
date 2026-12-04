/** bookmarks 域中文文案。key 类型由 zh.ts 汇总后推导，本文件不单独声明类型。 */
export const bookmarks = {
  aria: '高频目录书签',
  title: '高频目录书签',
  addTitle: '将当前目录加入书签',
  add: '收藏当前',
  removeTitle: '移除此书签',
  defaults: {
    home: '用户家目录 (~)',
    root: '系统根目录 (/)',
    nginx: 'Nginx 配置目录',
    systemd: 'Systemd 单元目录',
    etc: '系统配置目录 (/etc)',
    log: '系统日志目录 (/var/log)',
    opt: '应用部署目录 (/opt)',
    tmp: '临时缓存目录 (/tmp)'
  },
  toast: {
    exists: '目录 {path} 已在收藏书签中',
    added: '已收藏目录书签: {path}',
    removed: '已移除书签: {path}'
  }
} as const
