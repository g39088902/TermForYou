/** editor 域英文对照。结构由 en.ts 的 Messages 约束，缺 key 构建即失败。 */
export const editor = {
  drawerAria: 'Built-in code and config editor',
  title: 'Built-in remote config editor',
  reload: 'Reload',
  reloadTitle: 'Fetch the file content from the server again',
  closeAria: 'Close the editor',
  sudoWrite: 'Write protected files with sudo tee',
  lines: '{n} line|{n} lines',
  loading: 'Fetching the real file content from the server...',
  contentAria: 'Remote file content editor',
  underlyingCommand: 'Underlying command:',
  close: 'Close',
  saveAndRestart: 'Save and restart {name}',
  saving: 'Writing to the server...',
  save: 'Save to server (⌘S)',
  stubHeader: '# Auto-loaded remote file: {path}\n# Host: {host} ({ip})\n'
}
