import type { GitStatusResponse } from '@/types'

export async function getGitStatus(
  hostId: string,
  cwd: string,
  historyLimit = 50,
  signal?: AbortSignal
): Promise<GitStatusResponse> {
  const params = new URLSearchParams({
    path: cwd,
    history_limit: String(historyLimit)
  })
  const res = await fetch(
    `http://127.0.0.1:8000/api/v1/ssh/files/${encodeURIComponent(hostId)}/git/status?${params.toString()}`,
    { signal }
  )
  const data = (await res.json()) as GitStatusResponse
  if (!res.ok) {
    throw new Error(data.message || `Git 状态读取失败 (HTTP ${res.status})`)
  }
  return data
}
