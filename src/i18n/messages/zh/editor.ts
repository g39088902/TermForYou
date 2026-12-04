/** editor 域中文文案。key 类型由 zh.ts 汇总后推导，本文件不单独声明类型。 */
export const editor = {
  drawerAria: '内置代码与配置文件编辑器抽屉',
  title: '内置远程配置编辑器',
  reload: '重新拉取',
  reloadTitle: '从远端服务器重新拉取文件内容',
  closeAria: '关闭编辑器抽屉',
  sudoWrite: '使用 sudo tee 提权写入受保护文件',
  lines: '{n} 行',
  loading: '正在从远端服务器拉取真实文件内容...',
  contentAria: '远程文件内容编辑器',
  underlyingCommand: '底层指令:',
  close: '关闭',
  saveAndRestart: '保存并重启 {name}',
  saving: '正在写入远端...',
  save: '保存到远端服务器 (⌘S)',
  stubHeader: '# 自动加载远端文件: {path}\n# Host: {host} ({ip})\n'
} as const
