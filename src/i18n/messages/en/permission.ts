/** permission 域英文对照。结构由 en.ts 的 Messages 约束，缺 key 构建即失败。 */
export const permission = {
  aria: 'Permissions and ownership',
  title: 'Permissions & ownership (chmod/chown)',
  target: 'Selected target:',
  dir: 'Directory',
  role: 'Role',
  read: 'Read(4)',
  write: 'Write(2)',
  exec: 'Exec(1)',
  owner: 'Owner',
  group: 'Group',
  other: 'Other',
  wordRead: 'read',
  wordWrite: 'write',
  wordExec: 'execute',
  permAria: '{role} {action} permission',
  octal: 'Octal',
  symbolic: 'Symbolic',
  ownerLabel: 'Owner',
  groupLabel: 'Group',
  ownerAria: 'File owner',
  groupAria: 'File group',
  recursive: 'Apply recursively to subdirectories (-R)',
  sudo: 'Change permissions with sudo',
  applying: 'Applying...',
  apply: 'Apply permission changes to the server',
  emptyNoTarget: 'Pick a file or directory in the list on the left to edit its permissions',
  toast: {
    updated: 'Permissions updated: {path} -> {octal}',
    failed: 'Could not change the file permissions',
    backendUnreachable: 'Could not change permissions: backend unreachable'
  }
}
