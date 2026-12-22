/** terminal 域中文文案（TerminalWorkbenchView + RealXtermTerminal）。远端回显、主机名、路径不翻译。 */
export const terminal = {
  sshTerminal: 'SSH 终端 ({name})',
  connected: '已连接',
  uptimeTitle: '服务器已连续运行时间',
  uptime: '运行: {uptime}',
  splitOn: '双栏分屏',
  splitOff: '取消分屏',

  highRisk: {
    lead: '高危指令安全拦截：',
    body: '检测到破坏性命令',
    tail: '，是否确认继续在生产主机执行？',
    abort: '放弃执行',
    force: '确认强制执行'
  },

  connecting: '正在建立终端会话通道...',
  disconnected: 'SSH 会话已断开。',
  backendDown: '终端服务通信异常，请确认后台服务正常运行 (http://127.0.0.1:8000)',
  passphrase: '输入私钥口令',
  passphraseHint: '口令仅用于本次解锁私钥，不会保存。',
  passwordRequired: '需要输入 SSH 密码以继续连接',
  reconnect: '重连',
  reconnectTitle: '重新连接终端',

  password: {
    title: '输入 SSH 会话密码',
    hintBefore: '目标主机',
    hintAfter: ' 需要认证。凭据不会写入磁盘。',
    placeholder: '输入 SSH 登录密码...',
    cancel: '取消',
    connect: '连接'
  },

  copilot: {
    name: 'AI Copilot',
    collapsedHint: '输入自然语言智能推导 Linux 命令 (点击展开)',
    expand: '展开',
    collapseTitle: '收起 AI Copilot，最大化终端视口',
    suggestLabel: 'AI 建议指令：',
    runInTerminal: '在终端执行',
    close: '关闭',
    placeholder: '输入自然语言需求，AI 为当前服务器生成 Linux 命令（例如：“查找大于100M的日志” 或 “排查占用80端口的进程”)...',
    generating: '生成中',
    generate: '生成',
    setKeyShort: '设置 Key',
    setKey: '设置 DeepSeek Key',
    keySet: 'Key 已设置',
    keySetTitle: '点击更换或清除 DeepSeek API Key'
  },

  keyModal: {
    title: '配置 DeepSeek API Key',
    model: '模型：deepseek-flash（关闭思考 · JSON 输出）',
    label: 'DeepSeek API Key',
    placeholder: '请输入 sk- 开头的 DeepSeek API Key',
    privacy: 'API Key 仅保存在当前浏览器本地存储（LocalStorage）中，由浏览器直接请求 DeepSeek API，不会发送或保存至后端。',
    clear: '清除 Key',
    cancel: '取消',
    saving: '保存中...',
    save: '保存并使用',
    empty: '请输入 DeepSeek API Key',
    storageFailed: '保存至浏览器本地存储失败，请检查浏览器权限设置'
  },

  ai: {
    systemPrompt:
      '你是一个专业的 Linux 运维与 Shell 命令专家。请根据用户的自然语言需求，生成准确、可直接执行的 Linux 命令。\n必须严格以 JSON 对象格式返回，包含以下两个字段：\n- "command": 字符串，生成的单条或多步串联 Linux 命令（不要包含 markdown 代码块标记，不要包含多余换行或注释）\n- "explanation": 字符串，简短的中文说明，解释该命令的作用与关键参数\n\n示例输入：查内存最高前5的进程\n示例 JSON 输出：{"command": "ps aux --sort=-%mem | head -n 6", "explanation": "按物理内存占用率降序排序并展示前 5 个进程"}',
    contextOs: '目标系统: {os}',
    contextCwd: '当前目录: {cwd}',
    contextPrefix: '（{parts}）\n',
    userMessage: '请生成满足以下需求的 Linux 命令并返回 JSON：\n{query}',
    requestFailed: '请求失败 ({status})',
    invalidKey: 'DeepSeek API Key 无效或无权限：{message}',
    rateLimited: 'DeepSeek API 请求过于频繁或额度不足：{message}',
    callFailed: 'DeepSeek API 调用失败 ({status})：{message}',
    emptyResponse: 'DeepSeek 返回内容为空',
    badJson: 'DeepSeek 返回的 JSON 格式无法解析，请重试',
    noCommand: 'DeepSeek 返回的 JSON 中缺少 command 字段',
    defaultExplanation: '已由 DeepSeek 生成 Linux 命令',
    failed: '生成命令失败，请检查网络或 API Key'
  }
} as const
