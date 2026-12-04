/** permission 域中文文案。key 类型由 zh.ts 汇总后推导，本文件不单独声明类型。 */
export const permission = {
  aria: '权限与归属管理',
  title: '权限与归属管理 (chmod/chown)',
  target: '当前选中目标：',
  dir: '目录',
  role: '角色',
  read: '读(4)',
  write: '写(2)',
  exec: '执行(1)',
  owner: '所有者',
  group: '用户组',
  other: '其他',
  wordRead: '读',
  wordWrite: '写',
  wordExec: '执行',
  permAria: '{role}{action}权限',
  octal: '八进制值',
  symbolic: '符号表示',
  ownerLabel: '所有者 (Owner)',
  groupLabel: '用户组 (Group)',
  ownerAria: '文件所有者',
  groupAria: '文件用户组',
  recursive: '递归应用到子目录 (-R)',
  sudo: '使用 sudo 提权变更权限',
  applying: '正在应用权限...',
  apply: '应用权限变更到远端服务器',
  emptyNoTarget: '请在左侧文件列表中单击选择一个文件或目录以配置权限',
  toast: {
    updated: '已更新权限: {path} -> {octal}',
    failed: '修改文件权限失败',
    backendUnreachable: '修改权限失败：无法连接后端服务'
  }
} as const
