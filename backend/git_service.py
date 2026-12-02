"""Git 只读状态采集：远端脚本、解析与响应规范化。"""

import re
from typing import Any, Dict, List, Optional, Tuple

MAX_CHANGES = 200
MAX_HISTORY = 100
MAX_GIT_OUTPUT = 4 * 1024 * 1024
GIT_COMMAND_TIMEOUT = 4


REMOTE_GIT_STATUS_SCRIPT = r'''
import base64
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from types import SimpleNamespace

MAX_CHANGES = 200
MAX_HISTORY = 100
MAX_GIT_OUTPUT = 4 * 1024 * 1024
GIT_COMMAND_TIMEOUT = 4


class GitCommandError(Exception):
    def __init__(self, kind, message):
        super().__init__(message)
        self.kind = kind


def empty_result(cwd):
    return {
        'status': 'error',
        'cwd': cwd,
        'isRepository': False,
        'repository': {
            'root': None,
            'branch': None,
            'detached': False,
            'head': None,
            'empty': False,
        },
        'changes': [],
        'history': [],
        'truncated': {'changes': False, 'history': False},
        'warnings': [],
    }


def change_kind(index_status, worktree_status):
    status = index_status + worktree_status
    if status in ('DD', 'AU', 'UD', 'UA', 'DU', 'AA', 'UU'):
        return 'conflict'
    if 'R' in status:
        return 'renamed'
    if 'C' in status:
        return 'unknown'
    if status == '??':
        return 'added'
    if 'D' in status:
        return 'deleted'
    if 'A' in status:
        return 'added'
    if 'T' in status:
        return 'typeChanged'
    return 'modified'


def parse_porcelain(raw, limit=MAX_CHANGES):
    records = raw.split(b'\0')
    changes = []
    total = 0
    index = 0
    while index < len(records):
        record = records[index]
        index += 1
        if not record:
            continue
        if len(record) < 3 or record[2:3] != b' ':
            continue
        total += 1
        xy = record[:2].decode('ascii', 'replace')
        path = record[3:].decode('utf-8', 'replace')
        original_path = None
        if 'R' in xy or 'C' in xy:
            if index >= len(records):
                break
            original_path = records[index].decode('utf-8', 'replace')
            index += 1
        item = {
            'path': path,
            'indexStatus': xy[0],
            'worktreeStatus': xy[1],
            'kind': change_kind(xy[0], xy[1]),
        }
        if original_path is not None:
            item['originalPath'] = original_path
        if len(changes) < limit:
            changes.append(item)
    return changes, total > limit


def parse_history(text, limit):
    pending_graph = []
    entries = []
    for line in text.split('\n'):
        line = line.rstrip('\r')
        if '\x1e' not in line:
            pending_graph.append(line)
            continue
        graph_prefix, metadata = line.split('\x1e', 1)
        graph = '\n'.join(pending_graph + [graph_prefix])
        pending_graph = []
        fields = metadata.split('\x1f', 4)
        if len(fields) != 5 or not re.fullmatch(r'[0-9a-fA-F]{40,64}', fields[0]):
            continue
        try:
            timestamp = int(fields[3])
        except (TypeError, ValueError):
            timestamp = 0
        entries.append({
            'hash': fields[0],
            'parents': fields[1].split(),
            'graph': graph,
            'author': fields[2],
            'timestamp': timestamp,
            'subject': fields[4],
        })
    return entries[:limit], len(entries) > limit


def main():
    request = json.loads(base64.b64decode(sys.argv[1]).decode('utf-8'))
    raw_path = request.get('path') or '~'
    try:
        requested_limit = int(request.get('history_limit', 50))
    except (TypeError, ValueError):
        requested_limit = 50
    history_limit = max(1, min(MAX_HISTORY, requested_limit))

    home = os.path.abspath(os.path.expanduser('~'))
    if raw_path == '~':
        cwd = home
    elif raw_path.startswith('~/'):
        cwd = os.path.abspath(os.path.join(home, raw_path[2:]))
    else:
        cwd = os.path.abspath(os.path.expanduser(raw_path))

    result = empty_result(cwd)
    if not os.path.isdir(cwd):
        result.update({
            'errorKind': 'invalid_path',
            'message': '目录不存在或不是目录: ' + cwd,
        })
        return result

    git = shutil.which('git')
    if not git:
        result.update({
            'errorKind': 'git_not_installed',
            'message': '远端主机未安装 Git',
        })
        return result

    env = os.environ.copy()
    for key in ('GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE'):
        env.pop(key, None)
    env.update({
        'GIT_OPTIONAL_LOCKS': '0',
        'GIT_TERMINAL_PROMPT': '0',
        'LC_ALL': 'C',
    })
    git_prefix = [
        git,
        '-c', 'core.fsmonitor=false',
        '-c', 'core.hooksPath=/dev/null',
        '-c', 'color.ui=false',
        '-C', cwd,
    ]

    def run_git(arguments, allowed_returncodes=(0,)):
        command = git_prefix + arguments
        try:
            with tempfile.TemporaryFile() as stdout_file, tempfile.TemporaryFile() as stderr_file:
                completed = subprocess.run(
                    command,
                    cwd=cwd,
                    env=env,
                    stdout=stdout_file,
                    stderr=stderr_file,
                    timeout=GIT_COMMAND_TIMEOUT,
                    check=False,
                )
                # 测试或异常适配可能直接返回 bytes；真实执行先落临时文件，避免无界内存缓冲。
                if isinstance(completed.stdout, bytes) or isinstance(completed.stderr, bytes):
                    stdout = completed.stdout or b''
                    stderr = completed.stderr or b''
                else:
                    stdout_size = os.fstat(stdout_file.fileno()).st_size
                    stderr_size = os.fstat(stderr_file.fileno()).st_size
                    if stdout_size + stderr_size > MAX_GIT_OUTPUT:
                        raise GitCommandError('output_limit', 'Git 命令输出超过 4 MiB 限制')
                    stdout_file.seek(0)
                    stderr_file.seek(0)
                    stdout = stdout_file.read(MAX_GIT_OUTPUT + 1)
                    stderr = stderr_file.read(MAX_GIT_OUTPUT + 1)
        except GitCommandError:
            raise
        except subprocess.TimeoutExpired as exc:
            raise GitCommandError('timeout', 'Git 命令执行超时: ' + ' '.join(arguments)) from exc
        except FileNotFoundError as exc:
            raise GitCommandError('git_not_installed', '远端主机未安装 Git') from exc
        except OSError as exc:
            raise GitCommandError('git_error', 'Git 命令执行失败: ' + str(exc)) from exc

        output_size = len(stdout) + len(stderr)
        if output_size > MAX_GIT_OUTPUT:
            raise GitCommandError('output_limit', 'Git 命令输出超过 4 MiB 限制')
        if completed.returncode not in allowed_returncodes:
            error_text = stderr.decode('utf-8', 'replace')
            lowered = error_text.lower()
            if 'dubious ownership' in lowered or 'safe.directory' in lowered:
                raise GitCommandError('safe_directory', error_text.strip() or 'Git 安全目录校验失败')
            if 'not a git repository' in lowered:
                raise GitCommandError('not_repository', error_text.strip() or '目标不是 Git 仓库')
            raise GitCommandError('git_error', error_text.strip() or ('Git 命令失败: ' + ' '.join(arguments)))
        return SimpleNamespace(returncode=completed.returncode, stdout=stdout, stderr=stderr)

    def stdout_text(completed):
        text = (completed.stdout or b'').decode('utf-8', 'replace')
        if text.endswith('\n'):
            text = text[:-1]
        if text.endswith('\r'):
            text = text[:-1]
        return text

    try:
        inside = run_git(['rev-parse', '--is-inside-work-tree'])
    except GitCommandError as exc:
        result.update({
            'status': 'not_repository' if exc.kind == 'not_repository' else 'error',
            'errorKind': exc.kind,
            'message': str(exc),
        })
        return result

    if stdout_text(inside).strip().lower() != 'true':
        result.update({
            'status': 'not_repository',
            'errorKind': 'not_repository',
            'message': '目标是 bare 仓库或 .git 内部目录',
        })
        return result

    result['status'] = 'ok'
    result['isRepository'] = True
    warnings = result['warnings']
    partial_error_kind = None

    try:
        root_result = run_git(['rev-parse', '--show-toplevel'])
        root = stdout_text(root_result)
        if not root:
            raise GitCommandError('git_error', '无法确定 Git 仓库根目录')
        result['repository']['root'] = root
        try:
            common = os.path.commonpath([os.path.realpath(cwd), os.path.realpath(root)])
            inside_root = common == os.path.realpath(root)
        except (ValueError, OSError):
            inside_root = False
        if not inside_root:
            result.update({
                'status': 'error',
                'errorKind': 'outside_repository',
                'message': '目标目录不在 Git 仓库根目录内',
            })
            return result
    except GitCommandError as exc:
        result.update({
            'status': 'error',
            'errorKind': exc.kind,
            'message': str(exc),
        })
        return result

    try:
        branch_result = run_git(['symbolic-ref', '--quiet', '--short', 'HEAD'], allowed_returncodes=(0, 1))
        if branch_result.returncode == 0:
            result['repository']['branch'] = stdout_text(branch_result) or None
    except GitCommandError as exc:
        warnings.append('无法读取分支: ' + str(exc))
        partial_error_kind = partial_error_kind or exc.kind

    try:
        head_result = run_git(['rev-parse', '--verify', 'HEAD'])
        result['repository']['head'] = stdout_text(head_result) or None
        result['repository']['empty'] = not bool(result['repository']['head'])
    except GitCommandError as exc:
        message = str(exc).lower()
        if exc.kind == 'git_error' and ('needed a single revision' in message or 'unknown revision' in message or 'ambiguous argument \'head\'' in message):
            result['repository']['empty'] = True
        else:
            warnings.append('无法读取 HEAD: ' + str(exc))
            partial_error_kind = partial_error_kind or exc.kind

    result['repository']['detached'] = bool(result['repository']['head']) and result['repository']['branch'] is None

    try:
        status_result = run_git(['status', '--porcelain=v1', '-z', '--untracked-files=all'])
        changes, has_more = parse_porcelain(status_result.stdout or b'', MAX_CHANGES)
        result['changes'] = changes
        result['truncated']['changes'] = has_more
    except GitCommandError as exc:
        warnings.append('读取工作区状态失败: ' + str(exc))
        partial_error_kind = partial_error_kind or exc.kind

    if result['repository']['head']:
        try:
            log_result = run_git([
                'log',
                '--graph',
                '--no-color',
                '--no-show-signature',
                # 多取一条仅用于判断是否截断，响应仍不超过 history_limit。
                '--max-count=' + str(history_limit + 1),
                '--format=%x1e%H%x1f%P%x1f%an%x1f%at%x1f%s',
                'HEAD',
            ])
            history, has_more = parse_history(
                (log_result.stdout or b'').decode('utf-8', 'replace'),
                history_limit,
            )
            result['history'] = history
            result['truncated']['history'] = has_more
        except GitCommandError as exc:
            warnings.append('读取提交历史失败: ' + str(exc))
            partial_error_kind = partial_error_kind or exc.kind

    if warnings and partial_error_kind:
        result['errorKind'] = partial_error_kind
    return result


try:
    result = main()
except Exception as exc:
    result = empty_result('')
    result['errorKind'] = 'invalid_response'
    result['message'] = 'Git 状态采集失败: ' + str(exc)

print(json.dumps(result))
'''


def _change_kind(index_status: str, worktree_status: str) -> str:
    status = index_status + worktree_status
    if status in ("DD", "AU", "UD", "UA", "DU", "AA", "UU"):
        return "conflict"
    if "R" in status:
        return "renamed"
    if "C" in status:
        return "unknown"
    if status == "??":
        return "added"
    if "D" in status:
        return "deleted"
    if "A" in status:
        return "added"
    if "T" in status:
        return "typeChanged"
    return "modified"


def parse_porcelain_status(raw: bytes, limit: int = MAX_CHANGES) -> Tuple[List[Dict[str, Any]], bool]:
    """解析 git status --porcelain=v1 -z 的 NUL 记录。"""
    records = raw.split(b"\0")
    changes: List[Dict[str, Any]] = []
    total = 0
    index = 0
    while index < len(records):
        record = records[index]
        index += 1
        if not record:
            continue
        if len(record) < 3 or record[2:3] != b" ":
            continue
        total += 1
        xy = record[:2].decode("ascii", "replace")
        path = record[3:].decode("utf-8", "replace")
        original_path: Optional[str] = None
        if "R" in xy or "C" in xy:
            if index >= len(records):
                break
            original_path = records[index].decode("utf-8", "replace")
            index += 1
        if len(changes) >= limit:
            continue
        item: Dict[str, Any] = {
            "path": path,
            "indexStatus": xy[0],
            "worktreeStatus": xy[1],
            "kind": _change_kind(xy[0], xy[1]),
        }
        if original_path is not None:
            item["originalPath"] = original_path
        changes.append(item)
    return changes, total > limit


def parse_graph_history(text: str, limit: int = MAX_HISTORY) -> Tuple[List[Dict[str, Any]], bool]:
    """解析 graph 输出，graph 前缀与提交元数据分别保存。"""
    pending_graph: List[str] = []
    entries: List[Dict[str, Any]] = []
    for line in text.split("\n"):
        line = line.rstrip("\r")
        if "\x1e" not in line:
            pending_graph.append(line)
            continue
        graph_prefix, metadata = line.split("\x1e", 1)
        graph = "\n".join(pending_graph + [graph_prefix])
        pending_graph = []
        fields = metadata.split("\x1f", 4)
        if len(fields) != 5 or not re.fullmatch(r"[0-9a-fA-F]{40,64}", fields[0]):
            continue
        try:
            timestamp = int(fields[3])
        except (TypeError, ValueError):
            timestamp = 0
        entries.append({
            "hash": fields[0],
            "parents": fields[1].split(),
            "graph": graph,
            "author": fields[2],
            "timestamp": timestamp,
            "subject": fields[4],
        })
    return entries[:limit], len(entries) > limit


def normalize_git_status_result(
    result: Any,
    cwd: Optional[str] = None,
    history_limit: int = 50,
) -> Dict[str, Any]:
    """将远端或连接错误结果规范化为 API 响应结构。"""
    try:
        limit = max(1, min(MAX_HISTORY, int(history_limit)))
    except (TypeError, ValueError):
        limit = 50

    normalized: Dict[str, Any] = {
        "status": "error",
        "cwd": cwd or "",
        "isRepository": False,
        "repository": {
            "root": None,
            "branch": None,
            "detached": False,
            "head": None,
            "empty": False,
        },
        "changes": [],
        "history": [],
        "truncated": {"changes": False, "history": False},
        "warnings": [],
    }
    if not isinstance(result, dict):
        normalized["errorKind"] = "invalid_response"
        normalized["message"] = "Git 状态响应格式无效"
        return normalized

    status = result.get("status")
    if status == "partial":
        normalized["status"] = "ok"
    elif status in ("ok", "not_repository", "error"):
        normalized["status"] = status
    normalized["cwd"] = result.get("cwd") or cwd or ""
    normalized["isRepository"] = bool(result.get("isRepository", False))

    repository = result.get("repository")
    if isinstance(repository, dict):
        for key in normalized["repository"]:
            if key in repository:
                normalized["repository"][key] = repository[key]
        normalized["repository"]["detached"] = bool(repository.get("detached", False))
        normalized["repository"]["empty"] = bool(repository.get("empty", False))

    raw_changes = result.get("changes")
    if isinstance(raw_changes, list):
        for raw_change in raw_changes:
            if not isinstance(raw_change, dict) or not isinstance(raw_change.get("path"), str):
                continue
            index_status = str(raw_change.get("indexStatus", " "))[:1] or " "
            worktree_status = str(raw_change.get("worktreeStatus", " "))[:1] or " "
            kind = raw_change.get("kind") or _change_kind(index_status, worktree_status)
            kind = {
                "conflicted": "conflict",
                "copied": "unknown",
                "untracked": "added",
                "type_changed": "typeChanged",
            }.get(kind, kind)
            if kind not in {"added", "modified", "deleted", "renamed", "conflict", "typeChanged", "unknown"}:
                kind = _change_kind(index_status, worktree_status)
            change: Dict[str, Any] = {
                "path": raw_change["path"],
                "indexStatus": index_status,
                "worktreeStatus": worktree_status,
                "kind": kind,
            }
            if isinstance(raw_change.get("originalPath"), str):
                change["originalPath"] = raw_change["originalPath"]
            if len(normalized["changes"]) < MAX_CHANGES:
                normalized["changes"].append(change)
        truncated = result.get("truncated") if isinstance(result.get("truncated"), dict) else {}
        normalized["truncated"]["changes"] = bool(
            truncated.get("changes", False) or len(raw_changes) > MAX_CHANGES
        )

    raw_history = result.get("history")
    if isinstance(raw_history, list):
        for raw_entry in raw_history:
            if not isinstance(raw_entry, dict) or not isinstance(raw_entry.get("hash"), str):
                continue
            parents = raw_entry.get("parents", [])
            entry: Dict[str, Any] = {
                "hash": raw_entry["hash"],
                "parents": parents if isinstance(parents, list) else str(parents).split(),
                "graph": str(raw_entry.get("graph", "")),
                "author": str(raw_entry.get("author", "")),
                "timestamp": raw_entry.get("timestamp", 0),
                "subject": str(raw_entry.get("subject", "")),
            }
            try:
                entry["timestamp"] = int(entry["timestamp"])
            except (TypeError, ValueError):
                entry["timestamp"] = 0
            if len(normalized["history"]) < limit:
                normalized["history"].append(entry)
        truncated = result.get("truncated") if isinstance(result.get("truncated"), dict) else {}
        normalized["truncated"]["history"] = bool(
            truncated.get("history", False) or len(raw_history) > limit
        )

    warnings = result.get("warnings", [])
    if isinstance(warnings, str):
        normalized["warnings"] = [warnings] if warnings else []
    elif isinstance(warnings, list):
        normalized["warnings"] = [str(item) for item in warnings]

    error_kind = result.get("errorKind") or result.get("error_type")
    if error_kind:
        normalized["errorKind"] = str(error_kind)
    elif normalized["status"] == "error":
        normalized["errorKind"] = "git_error"
    if result.get("message") is not None:
        normalized["message"] = str(result["message"])

    if normalized["status"] == "not_repository":
        normalized["isRepository"] = False
    return normalized
