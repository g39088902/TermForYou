import type { Messages } from '../types'

/**
 * 英文对照字典。类型为 `Messages`（由 zh.ts 结构推导），
 * 因此缺 key 或多 key 会在 `pnpm run build` 的 vue-tsc 阶段直接报错。
 *
 * 计数文案用 `{n} singular|plural` 表达，t() 会按 params.n 选择；
 * 中文没有复数变化，所以 zh.ts 里不写竖线。
 */
export const en: Messages = {
  app: {
    title: 'TermForYou — Terminal-centric visual server console'
  },

  common: {
    language: 'Interface language',
    languageZh: 'Chinese',
    languageEn: 'English'
  },

  nav: {
    ariaLabel: 'Global primary view navigation',
    sectionLabel: 'Navigation',
    menuAriaLabel: 'Primary module navigation',
    hosts: 'Host Pool',
    terminal: 'Terminal',
    commands: 'Command History',
    files: 'Files',
    metrics: 'Metrics & Processes',
    docker: 'Docker',
    systemd: 'Services',
    cron: 'Scheduled Tasks',
    firewall: 'Firewall',
    systemdRunning: '{n} running',
    firewallPending: '{n} pending',
    lockedHint: 'No server connected. Connect one from the host pool first.',
    noHostToast: 'No server connected: pick and connect a server in the host pool first.'
  },

  topbar: {
    openHostPool: 'Open host pool',
    pool: 'Hosts',
    closeSession: 'Close server session tab',
    addServer: 'Connect another server',
    noSession: 'No active session',
    goConnect: 'Connect a server →',
    themeLight: 'Light mode. Click to switch to dark mode.',
    themeDark: 'Dark mode. Click to follow the system theme.',
    themeAutoDark: 'Auto · follows system (dark now). Click to pin light mode.',
    themeAutoLight: 'Auto · follows system (light now). Click to pin light mode.',
    srLight: 'Light mode. Activate to switch to dark mode.',
    srDark: 'Dark mode. Activate to follow the system theme.',
    srAuto: 'Auto mode following the system theme. Activate to pin light mode.'
  },

  hosts: {
    title: 'Host Pool',
    count: '{n} host|{n} hosts',

    autoProbe: {
      label: 'Auto probe (30s)',
      onTitle:
        'Auto probe is on: silently probes power state and page metrics for every host every 30s',
      offTitle: 'Auto probe is off. Click to probe every host every 30s.'
    },

    probeAll: {
      action: 'Probe all',
      running: 'Probing all hosts...',
      title: 'Immediately probe every host for power state and response latency in parallel'
    },

    add: {
      heading: 'Persist a new server to ~/.ssh/config:',
      aliasPlaceholder: 'Alias (e.g. HK-Edge-01)',
      userPlaceholder: 'User (root)',
      ipPlaceholder: 'Host IP / domain',
      portPlaceholder: 'Port (22)',
      submit: 'Add and connect',
      submitting: 'Persisting...',
      missingFields: 'Enter the host alias and IP address'
    },

    authTag: {
      customKey: 'Key auth',
      password: 'Password',
      defaultKey: 'Default key',
      auto: 'Key / password',
      custom: 'Manually added'
    },

    power: {
      online: 'Online',
      offline: 'Offline',
      checking: 'Checking...',
      unknown: 'Not probed',
      authFailed: 'Auth failed'
    },

    powerTitle: {
      online: 'Host is up · reachable (latency {ms}ms)',
      onlineDetail: 'Host is up · SSH port is open',
      latency: 'round-trip {ms}ms',
      authFailed: 'Host is up · not connected: password rejected or authentication refused ({message})',
      authFailedBadge: 'Host is up · not connected: password rejected or authentication incomplete ({message})',
      offline: 'Powered off or unreachable ({message})',
      offlineFallback: 'Target host is off or unreachable',
      checking: 'Probing host power state over the network...',
      probing: 'Probing power state and network reachability...',
      unknown: 'Power state not probed yet',
      unprobed: 'Power state has never been probed'
    },

    osPending: 'OS not probed',

    delete: {
      title: 'Permanently delete this host (removes it from ~/.ssh/config and local stats)',
      srLabel: 'Permanently delete host {name}',
      confirm:
        'Permanently delete the configuration for "{name}"?\n\nThis rewrites the local ~/.ssh/config to drop the Host block and clears the local connection stats. It cannot be undone.'
    },

    connection: {
      count: 'Connected {n} time|Connected {n} times',
      never: 'Never connected',
      neverTitle: 'This host has never been connected',
      lastAt: 'Last connected: {time}'
    },

    time: {
      justNow: 'just now',
      minutesAgo: '{n} min ago',
      hoursAgo: '{n} h ago',
      daysAgo: '{n} d ago'
    },

    firewall: {
      label: '{backend}: {state}',
      stateOn: 'active',
      stateOff: 'inactive',
      titleOn: 'Host firewall: {backend} | active and enforcing',
      titleOff: 'Host firewall: {backend} | inactive or stopped',
      unknown: 'Firewall: not detected',
      unknownTitle: 'This host firewall has not been probed yet'
    },

    health: {
      cpu: 'CPU load',
      memory: 'Memory',
      disk: 'Disk'
    },

    cwd: {
      title: 'Current terminal working directory: {path}',
      none: 'No active session'
    },

    actions: {
      probeTitle: 'Probe power state and SSH reachability',
      probing: 'Probing...',
      probeSr: 'Probe reachability',
      openWorkbench: 'Open workbench'
    },

    authDenied: 'Permission denied',
    authFailedBanner: 'Password or authentication rejected. Host not reachable.',

    password: {
      title: 'Enter the SSH password for this server',
      trigger: 'Enter password',
      target:
        'Server "{name}" ({user}@{ip}:{port}) is up but not connected: the password did not match and no usable key was found.',
      hint: 'Enter the login password. TermForYou will verify it and sync all system data for this host:',
      placeholder: 'SSH password',
      cancel: 'Cancel',
      submit: 'Verify and connect',
      submitting: 'Verifying...',
      empty: 'Enter the SSH password',
      wrong: 'Still incorrect, try again'
    },

    empty: {
      name: 'No server connected',
      group: 'Not connected'
    }
  },

  files: {
    view: {
      aria: 'File browser'
    },

    error: {
      listHttp: 'Could not read the directory (HTTP {status})',
      accessPath: 'Cannot access path: {path}',
      backendOffline: 'Could not read the remote directory: backend unreachable'
    },

    panel: {
      aria: 'File manager panels',
      tabsAria: 'File manager tools',
      permission: 'Permissions',
      bookmarks: 'Bookmarks',
      diskUsage: 'Disk usage',
      git: 'Git status'
    },

    browser: {
      dropHint: 'Drop to upload to this directory over SFTP',
      upTitle: 'Go to parent directory (..)',
      homeTitle: 'Go to home directory (~)',
      refreshTitle: 'Refresh this directory',
      pathEditTitle: 'Click to type a path',
      pathPlaceholder: 'Type an absolute remote path, press Enter...',
      pathAria: 'Remote directory path',
      searchPlaceholder: 'Filter files...',
      searchAria: 'Filter files in this directory',
      hiddenShownTitle: 'Dotfiles are visible. Click to hide them.',
      hiddenHiddenTitle: 'Dotfiles are hidden. Click to show them.',
      hiddenLabel: 'Dotfiles',
      newFile: 'New file',
      newFolder: 'New folder',
      uploading: 'Uploading...',
      upload: 'SFTP upload',
      sudoUpload: 'sudo upload',
      sudoUploadTitle: 'Off by default. Enable only when writing to protected directories.',
      packOne: 'Pack "{name}"',
      packDefault: 'Pack as .tar.gz',
      totalItems: '{n} item|{n} items',
      selected: '{n} selected',
      selectionHint: '(Shift to range-select · Ctrl/⌘ click to toggle · Ctrl/⌘+A to select all)',
      downloadOneTitle: 'Download the selected file',
      downloadManyTitle: 'Pack the selected items into a .tar.gz and download it',
      batchDownload: 'Download ({n})',
      batchPack: 'Pack',
      batchPackTitle: 'Pack the selected items into a .tar.gz',
      batchDelete: 'Delete ({n})',
      batchDeleteTitle: 'Delete the selected items (sudo supported)',
      clearSelectionTitle: 'Clear selection (Esc)',
      clear: 'Clear',
      listAria: 'Remote server files',
      syncing: 'Syncing remote directory {path} ...',
      colPermission: 'Permission',
      colOwner: 'Owner',
      colSize: 'Size / time',
      colName: 'Name / path',
      colPermissionOct: 'Permission (octal)',
      colSizeTime: 'Size / modified',
      colOps: 'Actions',
      selectAllTitle: 'Select / deselect all (shortcut: Ctrl/Cmd + A)',
      selectOne: 'Select {name}',
      parentRow: '.. (parent directory)',
      parentButton: 'Parent',
      openInEditorTitle: 'Open this file in the editor',
      symlinkTargetTitle: 'Symlink target: {target}',
      symlinkTitle: 'Symlink',
      measuring: 'Measuring...',
      measuringTitle: 'Measuring in the background...',
      dirSizeTitle: 'Directory size: {size} (click to measure again)',
      remeasureTitle: 'Measure this directory again',
      dirLabel: 'Directory',
      measureTitle: 'Measure this directory size asynchronously',
      measure: 'Measure',
      enter: 'Open',
      edit: 'Edit',
      extract: 'Extract',
      extractTitle: 'Extract into this directory',
      downloadDirTitle: 'Pack this directory into a .tar.gz and download it',
      downloadFileTitle: 'Download this file',
      duplicateTitle: 'Duplicate this file in the current directory',
      renameTitle: 'Rename or move',
      deleteTitle: 'Delete this item',
      emptyNoMatch: 'No file matches "{query}"',
      emptyDir: 'This directory is empty',

      dialog: {
        newFile: 'New remote file',
        newFolder: 'New remote folder',
        rename: 'Rename or move',
        delete: 'Delete remote items',
        closeAria: 'Close dialog',
        currentDir: 'Current directory:',
        nameNewFile: 'File name (or relative / absolute path)',
        nameNewFolder: 'Folder name (nested paths like a/b/c allowed)',
        nameTarget: 'New name or full path',
        namePlaceholderFile: 'e.g. app.conf or scripts/deploy.sh',
        namePlaceholderDir: 'e.g. backups',
        initialMode: 'Initial permission (octal)',
        openAfterCreate: 'Open in the editor right after creating',
        deleteOneDir: 'Permanently delete this directory and everything inside it from the server?',
        deleteOneFile: 'Permanently delete this file from the server?',
        deleteMany: 'Permanently delete the {n} selected files / directories? This cannot be undone.',
        tagDir: 'dir',
        tagFile: 'file',
        sudo: 'Run this operation with sudo',
        cancel: 'Cancel',
        confirmDelete: 'Delete permanently',
        confirm: 'Confirm'
      }
    },

    toast: {
      cwdChanged: 'Working directory changed to {path}',
      dirMeasured: 'Measured "{name}": {size}',
      dirMeasureFailed: 'Could not measure "{name}" (failed or timed out)',
      fileCreated: 'File created: {path}',
      fileCreateFailed: 'Could not create the file',
      dirCreated: 'Directory created: {path}',
      dirCreateFailed: 'Could not create the directory',
      renamed: 'Renamed to {path}',
      renameFailed: 'Rename failed',
      deleted: '{n} item deleted|{n} items deleted',
      deleteFailed: 'Delete failed',
      backendUnreachable: 'Operation failed: backend unreachable',
      packingSelected: 'Packing {n} selected item into {path} ...|Packing {n} selected items into {path} ...',
      packed: 'Archive created: {path}',
      packFailed: 'Could not create the archive',
      packBackendUnreachable: 'Pack failed: backend unreachable',
      downloadingSelected: 'Packing and downloading {n} selected item...|Packing and downloading {n} selected items...',
      downloadFailed: 'Batch download failed',
      downloadStarted: 'Batch download started: {name}',
      downloadNetworkFailed: 'Batch download failed: network or connection error',
      duplicated: 'Copy created: {path}',
      copyFailed: 'Could not copy the file',
      copyBackendUnreachable: 'Copy failed: backend unreachable',
      packing: 'Packing {path} ...',
      packOneDone: 'Archive created: {path}',
      extracting: 'Extracting {name} into {cwd} ...',
      extracted: 'Extracted {name}',
      extractFailed: 'Extraction failed',
      extractBackendUnreachable: 'Extraction failed: backend unreachable',
      downloadDirStarted: 'Packing "{name}" into a .tar.gz for download...',
      downloadFileStarted: 'Downloading {name}',
      uploadAborted: 'Host or directory changed, remaining uploads were cancelled',
      uploading: 'Uploading {name} ({size}) -> {path} ...',
      uploadFailed: 'Could not upload {name}',
      uploadDone: '{n} file uploaded to {cwd}|{n} files uploaded to {cwd}',
      uploadBackendUnreachable: 'Upload failed: backend unreachable',
      readFailed: 'Could not read the file: {path}',
      fetchFailedCached: 'Could not fetch the remote file, showing the cached copy',
      noHostSave: 'No server connected, cannot save the file',
      saved: 'Remote file saved: {path}',
      saveFailed: 'Save failed: {path}',
      saveBackendUnreachable: 'Save failed: backend unreachable'
    }
  },

  editor: {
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
  },

  permission: {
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
  },

  bookmarks: {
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
  },

  diskUsage: {
    aria: 'Directory disk usage',
    title: 'Disk usage (ncdu)',
    rescanTitle: 'Rescan this directory',
    scanning: 'Measuring directory usage...',
    empty: 'No usage data for this directory yet',
    rescan: 'Rescan'
  },

  git: {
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
  },

  hud: {
    hostTitle: 'Kernel: {kernel} | Uptime: {uptime}',
    pending: 'unknown',
    osProbePending: 'not probed',
    osUnknown: 'Not detected',
    osTitle: 'Full OS version: {os}\nKernel: {kernel}',
    cpuTitle: 'Open metrics and processes (Load: {load})',
    diskTitle: 'Root partition: {used} GB of {total} GB used',
    diskTitleFallback: 'Open the file manager',
    netTitle: 'Live network throughput (derived from /proc/net/dev deltas)',
    pollTitle: 'Agentless sampling: polls every 3s by default, click to sample now',
    disconnected: 'offline',
    polling: '3s poll',
    firewallState: '{backend}: {state}',
    firewallOn: 'active',
    firewallOff: 'inactive',
    firewallUnknown: 'Firewall: not detected',
    firewallTitleOn: 'Host firewall: {backend} | active and enforcing\nClick to open firewall management',
    firewallTitleOff: 'Host firewall: {backend} | inactive or stopped\nClick to open firewall management',
    firewallTitleNone: 'Firewall status has not been probed yet',
    cwdTitle: 'Open this path in the file manager',
    reasonMetrics: 'Inspect live CPU and memory attribution from the Mini HUD',
    reasonFiles: 'Inspect directory disk usage from the Mini HUD',
    reasonFirewall: 'Inspect firewall and listening-port state from the Mini HUD',
    reasonCwd: 'Open the terminal working directory {path} in the file manager'
  },

  toast: {
    closedAllSessions: 'All sessions closed, back to the host pool',
    jump: 'Jumped across modules: {reason}',

    host: {
      noneConnected: 'Connect a server from the host pool first',
      connected:
        'Connected to "{name}" ({ip}) · {n} connection|Connected to "{name}" ({ip}) · {n} connections',
      deleteFailed: 'Could not delete the host: backend returned an unexpected response ({status})',
      deleteOffline: 'Backend unreachable — nothing was removed from the local config file',
      deleted: 'Permanently deleted the configuration for "{name}"',
      added: 'Added "{alias}" to ~/.ssh/config',
      probingAll:
        'Probing {n} server for power state and full-page data...|Probing {n} servers for power state and full-page data...',
      probeAllDone: 'Probe complete: {online} online (all page data synced), {offline} offline',
      probeAllDoneAuth:
        'Probe complete: {online} reachable, {authFailed} auth failed, {offline} offline',
      probeAllFailed: 'Probe failed: the backend did not respond',
      autoProbeOn: 'Auto probe enabled: every host is probed every 30s',
      autoProbeOff: 'Auto probe disabled',
      probingOne: 'Deep-probing "{name}" for power state and full-page data...',
      probeAuthFailed: 'Probe result: "{name}" is up but authentication failed',
      probeOk: 'Deep probe succeeded: "{name}" is up (RTT {ms}ms · CPU {cpu}%{os})',
      probeOffline: 'Probe finished: "{name}" is unreachable (host may be off or the network is down)',
      passwordChecking: 'Verifying the new password for "{name}"...',
      passwordBackend: 'Could not set the password: backend error',
      passwordRejected: 'Password rejected by the server',
      passwordOk: 'Password verified. "{name}" is connected and all page data is synced.',
      passwordSubmitFailed: 'Could not submit the password: backend unreachable'
    }
  }
}
