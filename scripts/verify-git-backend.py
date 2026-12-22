"""Run: PATH=backend/.venv/bin:$PATH python3 scripts/verify-git-backend.py"""

import asyncio
import base64
import contextlib
import io
import json
import shlex
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))

from git_service import (
    MAX_CHANGES,
    REMOTE_GIT_STATUS_SCRIPT,
    normalize_git_status_result,
    parse_graph_history,
    parse_porcelain_status,
)
from metrics_collector import HostMetricsService
from models import GitStatusResponse


class GitRepositoryChecks(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix="termforyou-git-")
        self.addCleanup(self.temp.cleanup)
        self.base = Path(self.temp.name)

    def git(self, cwd, *args):
        completed = subprocess.run(
            ["git", "-C", str(cwd), *args],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            timeout=10,
            check=False,
        )
        if completed.returncode != 0:
            self.fail(completed.stderr.decode("utf-8", "replace"))
        return completed.stdout

    def init_repo(self, name="repo", bare=False):
        repo = self.base / name
        repo.mkdir()
        if bare:
            self.git(repo, "init", "--bare", "-q")
        else:
            self.git(repo, "init", "-q")
            self.git(repo, "symbolic-ref", "HEAD", "refs/heads/main")
            self.git(repo, "config", "user.name", "TermForYou Test")
            self.git(repo, "config", "user.email", "git-test@example.invalid")
        return repo

    def commit_file(self, repo, name, content, message):
        target = repo / name
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(content, encoding="utf-8")
        self.git(repo, "add", "--", name)
        self.git(repo, "commit", "-q", "-m", message)

    def run_remote(self, path, history_limit=50):
        payload = base64.b64encode(json.dumps({
            "path": str(path),
            "history_limit": history_limit,
        }, ensure_ascii=False).encode("utf-8")).decode("ascii")
        output = io.StringIO()
        with patch.object(sys, "argv", ["git-status", payload]), contextlib.redirect_stdout(output):
            exec(compile(REMOTE_GIT_STATUS_SCRIPT, "remote-git-status", "exec"), {})
        return json.loads(output.getvalue())

    def test_non_repository_is_not_an_error_response(self):
        result = self.run_remote(self.base)
        self.assertEqual(result["status"], "not_repository")
        self.assertFalse(result["isRepository"])
        self.assertEqual(result["errorKind"], "not_repository")
        self.assertEqual(result["changes"], [])
        GitStatusResponse(**result)

    def test_branch_and_porcelain_status_are_merged(self):
        repo = self.init_repo()
        for name in ("modified.txt", "staged.txt", "deleted.txt"):
            self.commit_file(repo, name, "base\n", "base")
        (repo / "modified.txt").write_text("worktree\n", encoding="utf-8")
        (repo / "staged.txt").write_text("staged\n", encoding="utf-8")
        self.git(repo, "add", "--", "staged.txt")
        (repo / "deleted.txt").unlink()
        (repo / "未跟踪 😀.txt").write_text("new\n", encoding="utf-8")

        result = self.run_remote(repo)
        self.assertEqual(result["status"], "ok")
        self.assertTrue(result["isRepository"])
        self.assertEqual(result["repository"]["branch"], "main")
        self.assertFalse(result["repository"]["detached"])
        self.assertFalse(result["repository"]["empty"])
        changes = {item["path"]: item for item in result["changes"]}
        self.assertEqual((changes["modified.txt"]["indexStatus"], changes["modified.txt"]["worktreeStatus"]), (" ", "M"))
        self.assertEqual((changes["staged.txt"]["indexStatus"], changes["staged.txt"]["worktreeStatus"]), ("M", " "))
        self.assertEqual(changes["deleted.txt"]["kind"], "deleted")
        self.assertEqual((changes["未跟踪 😀.txt"]["indexStatus"], changes["未跟踪 😀.txt"]["worktreeStatus"]), ("?", "?"))
        self.assertEqual(changes["未跟踪 😀.txt"]["kind"], "added")

    def test_rename_preserves_original_and_special_filename(self):
        repo = self.init_repo()
        old_name = "旧 文件.txt"
        new_name = "新 😀 '\"文件\nname.txt"
        self.commit_file(repo, old_name, "rename\n", "base")
        self.git(repo, "mv", "--", old_name, new_name)

        result = self.run_remote(repo)
        self.assertEqual(result["status"], "ok")
        self.assertEqual(len(result["changes"]), 1)
        change = result["changes"][0]
        self.assertEqual(change["path"], new_name)
        self.assertEqual(change["originalPath"], old_name)
        self.assertEqual(change["kind"], "renamed")
        self.assertEqual(change["indexStatus"], "R")

    def test_empty_repository(self):
        repo = self.init_repo()
        result = self.run_remote(repo)
        self.assertEqual(result["status"], "ok")
        self.assertEqual(result["repository"]["branch"], "main")
        self.assertIsNone(result["repository"]["head"])
        self.assertTrue(result["repository"]["empty"])
        self.assertFalse(result["repository"]["detached"])
        self.assertEqual(result["history"], [])

    def test_detached_head(self):
        repo = self.init_repo()
        self.commit_file(repo, "a.txt", "a\n", "one")
        self.git(repo, "checkout", "-q", "--detach", "HEAD")
        result = self.run_remote(repo)
        self.assertEqual(result["status"], "ok")
        self.assertIsNone(result["repository"]["branch"])
        self.assertTrue(result["repository"]["detached"])
        self.assertFalse(result["repository"]["empty"])
        self.assertEqual(result["warnings"], [])
        self.assertEqual(len(result["history"]), 1)

    def test_graph_history_and_parents(self):
        repo = self.init_repo()
        self.commit_file(repo, "a.txt", "a\n", "one")
        self.git(repo, "checkout", "-q", "-b", "side")
        self.commit_file(repo, "side.txt", "side\n", "side")
        self.git(repo, "checkout", "-q", "main")
        self.commit_file(repo, "main.txt", "main\n", "main")
        self.git(repo, "merge", "-q", "--no-ff", "side", "-m", "merge")

        result = self.run_remote(repo, history_limit=10)
        self.assertEqual(result["status"], "ok")
        self.assertEqual(len(result["history"]), 4)
        self.assertEqual(result["history"][0]["subject"], "merge")
        self.assertEqual(len(result["history"][0]["parents"]), 2)
        self.assertTrue(any("*" in item["graph"] for item in result["history"]))
        self.assertTrue(any("|" in item["graph"] for item in result["history"]))
        self.assertTrue(any("\\" in item["graph"] for item in result["history"]))
        self.assertFalse(result["truncated"]["history"])

    def test_changes_and_history_truncation(self):
        repo = self.init_repo()
        for index in range(3):
            self.commit_file(repo, f"tracked-{index}.txt", "x\n", f"commit {index}")
        for index in range(MAX_CHANGES + 5):
            (repo / f"untracked-{index}.txt").write_text("x\n", encoding="utf-8")

        result = self.run_remote(repo, history_limit=2)
        self.assertEqual(len(result["changes"]), MAX_CHANGES)
        self.assertTrue(result["truncated"]["changes"])
        self.assertEqual(len(result["history"]), 2)
        self.assertTrue(result["truncated"]["history"])

    def test_bare_and_git_internal_directory_are_not_repositories(self):
        bare = self.init_repo(name="bare.git", bare=True)
        repo = self.init_repo()
        for path in (bare, repo / ".git"):
            with self.subTest(path=path):
                result = self.run_remote(path)
                self.assertEqual(result["status"], "not_repository")
                self.assertFalse(result["isRepository"])

    def test_missing_path(self):
        result = self.run_remote(self.base / "missing")
        self.assertEqual(result["status"], "error")
        self.assertEqual(result["errorKind"], "invalid_path")

    def test_git_not_installed(self):
        with patch("shutil.which", return_value=None):
            result = self.run_remote(self.base)
        self.assertEqual(result["status"], "error")
        self.assertEqual(result["errorKind"], "git_not_installed")

    def test_safe_directory_error(self):
        failure = SimpleNamespace(
            returncode=128,
            stdout=b"",
            stderr=b"fatal: detected dubious ownership in repository at '/tmp/repo'\n",
        )
        with patch("subprocess.run", return_value=failure):
            result = self.run_remote(self.base)
        self.assertEqual(result["status"], "error")
        self.assertEqual(result["errorKind"], "safe_directory")

    def test_timeout_and_output_limit(self):
        with patch("subprocess.run", side_effect=subprocess.TimeoutExpired(["git"], 4)):
            result = self.run_remote(self.base)
        self.assertEqual(result["status"], "error")
        self.assertEqual(result["errorKind"], "timeout")

        oversized = SimpleNamespace(returncode=0, stdout=b"x" * (4 * 1024 * 1024 + 1), stderr=b"")
        with patch("subprocess.run", return_value=oversized):
            result = self.run_remote(self.base)
        self.assertEqual(result["status"], "error")
        self.assertEqual(result["errorKind"], "output_limit")

    def test_partial_failure_preserves_repository_and_branch(self):
        repo = self.init_repo()
        self.commit_file(repo, "a.txt", "a\n", "one")
        real_run = subprocess.run

        def fail_status(command, *args, **kwargs):
            if "status" in command:
                return SimpleNamespace(returncode=128, stdout=b"", stderr=b"simulated status failure")
            return real_run(command, *args, **kwargs)

        with patch("subprocess.run", side_effect=fail_status):
            result = self.run_remote(repo)
        self.assertEqual(result["status"], "ok")
        self.assertTrue(result["isRepository"])
        self.assertEqual(result["repository"]["branch"], "main")
        self.assertEqual(result["changes"], [])
        self.assertTrue(result["warnings"])

    def test_remote_program_is_read_only_and_uses_safe_subprocess_contract(self):
        compile(REMOTE_GIT_STATUS_SCRIPT, "remote-git-status", "exec")
        self.assertNotIn("shell=True", REMOTE_GIT_STATUS_SCRIPT)
        self.assertNotIn("sudo", REMOTE_GIT_STATUS_SCRIPT)
        self.assertNotIn("'diff'", REMOTE_GIT_STATUS_SCRIPT)
        for key in ("GIT_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE", "GIT_OPTIONAL_LOCKS", "GIT_TERMINAL_PROMPT", "LC_ALL"):
            self.assertIn(key, REMOTE_GIT_STATUS_SCRIPT)
        for flag in ("core.fsmonitor=false", "core.hooksPath=/dev/null", "color.ui=false"):
            self.assertIn(flag, REMOTE_GIT_STATUS_SCRIPT)


class GitParserChecks(unittest.TestCase):
    def test_porcelain_nul_rename_and_newline(self):
        old = "旧 文件.txt".encode()
        new = "新 😀 '\"文件\nname.txt".encode()
        raw = b"R  " + new + b"\0" + old + b"\0?? plain\0"
        changes, truncated = parse_porcelain_status(raw)
        self.assertFalse(truncated)
        self.assertEqual(changes[0]["path"], new.decode())
        self.assertEqual(changes[0]["originalPath"], old.decode())
        self.assertEqual(changes[1]["path"], "plain")

    def test_graph_prefix_is_separate_from_metadata(self):
        commit_hash = "a" * 40
        text = "*   \x1e" + commit_hash + "\x1f" + ("b" * 40) + " " + ("c" * 40) + "\x1f作者\x1f123\x1fsubject\x1frest\n"
        history, truncated = parse_graph_history(text, limit=10)
        self.assertFalse(truncated)
        self.assertEqual(history[0]["graph"], "*   ")
        self.assertEqual(history[0]["hash"], commit_hash)
        self.assertEqual(history[0]["parents"], ["b" * 40, "c" * 40])
        self.assertEqual(history[0]["author"], "作者")
        self.assertEqual(history[0]["timestamp"], 123)
        self.assertEqual(history[0]["subject"], "subject\x1frest")

    def test_normalization_clamps_lists_and_maps_connection_errors(self):
        result = normalize_git_status_result({
            "status": "ok",
            "isRepository": True,
            "changes": [{"path": str(index)} for index in range(MAX_CHANGES + 1)],
            "history": [{"hash": "a" * 40} for _ in range(4)],
        }, history_limit=2)
        self.assertEqual(len(result["changes"]), MAX_CHANGES)
        self.assertTrue(result["truncated"]["changes"])
        self.assertEqual(len(result["history"]), 2)
        self.assertTrue(result["truncated"]["history"])
        error = normalize_git_status_result({
            "status": "error",
            "error_type": "auth_failed",
            "message": "authentication failed",
        })
        self.assertEqual(error["errorKind"], "auth_failed")


class GitServiceChecks(unittest.IsolatedAsyncioTestCase):
    async def test_payload_quoting_limit_and_no_sudo(self):
        service = HostMetricsService()
        connection = SimpleNamespace(run=AsyncMock(return_value=SimpleNamespace(
            stdout=json.dumps({"status": "not_repository", "cwd": "/tmp"}),
            stderr="",
            exit_status=0,
        )))
        service._get_connection = AsyncMock(return_value=(connection, None, None))
        path = "/tmp/空间 with 'quote'\nand-newline"
        result = await service.get_git_status("test", path=path, history_limit=500)
        self.assertEqual(result["status"], "not_repository")
        arguments = shlex.split(connection.run.call_args.args[0])
        self.assertEqual(arguments[0], "python3")
        self.assertNotIn("sudo", arguments)
        payload = json.loads(base64.b64decode(connection.run.call_args.kwargs["input"]))
        self.assertEqual(payload["path"], path)
        self.assertEqual(payload["history_limit"], 100)

    async def test_connection_failure_is_normalized(self):
        service = HostMetricsService()
        service._get_connection = AsyncMock(return_value=(None, "auth_failed", "authentication failed"))
        result = await service.get_git_status("test", path="/tmp")
        self.assertEqual(result["status"], "error")
        self.assertEqual(result["errorKind"], "auth_failed")

    async def test_ssh_timeout_is_normalized(self):
        service = HostMetricsService()
        connection = SimpleNamespace(run=AsyncMock(side_effect=asyncio.TimeoutError()))
        service._get_connection = AsyncMock(return_value=(connection, None, None))
        result = await service.get_git_status("test", path="/tmp")
        self.assertEqual(result["status"], "error")
        self.assertEqual(result["errorKind"], "timeout")

    async def test_chmod_failure_never_retries_with_sudo(self):
        service = HostMetricsService()
        service._run_remote_json_script = AsyncMock(return_value={"status": "error"})
        with tempfile.TemporaryDirectory(prefix="termforyou-chmod-") as directory:
            target = Path(directory) / "file.txt"
            target.write_text("x", encoding="utf-8")
            await service.chmod_path("test", str(target), "0644")
            code = service._run_remote_json_script.call_args.args[1]
            payload = service._run_remote_json_script.call_args.args[2]
            encoded = base64.b64encode(json.dumps(payload).encode()).decode()
            output = io.StringIO()
            with patch.object(sys, "argv", ["chmod", encoded]), patch(
                "subprocess.run", side_effect=PermissionError("denied")
            ) as run, contextlib.redirect_stdout(output), contextlib.suppress(SystemExit):
                exec(compile(code, "remote-chmod", "exec"), {})
            self.assertEqual(run.call_count, 1)
            self.assertNotIn("sudo", run.call_args.args[0])
            self.assertEqual(json.loads(output.getvalue())["status"], "error")

            service._run_remote_json_script.reset_mock()
            await service.chmod_path("test", str(target), "0644", sudo=True)
            code = service._run_remote_json_script.call_args.args[1]
            payload = service._run_remote_json_script.call_args.args[2]
            encoded = base64.b64encode(json.dumps(payload).encode()).decode()
            with patch.object(sys, "argv", ["chmod", encoded]), patch(
                "subprocess.run", side_effect=PermissionError("denied")
            ) as run, contextlib.redirect_stdout(io.StringIO()), contextlib.suppress(SystemExit):
                exec(compile(code, "remote-chmod", "exec"), {})
            self.assertEqual(run.call_count, 1)
            self.assertEqual(run.call_args.args[0][:2], ["sudo", "-n"])

    async def test_unknown_host_returns_404(self):
        import main
        with patch.object(main, "find_host_by_alias", return_value=None):
            with self.assertRaises(main.HTTPException) as raised:
                await main.get_remote_git_status("missing", path="/tmp", history_limit=50)
        self.assertEqual(raised.exception.status_code, 404)

    def test_route_history_limit_constraints(self):
        import main
        operation = main.app.openapi()["paths"]["/api/v1/ssh/files/{host_alias}/git/status"]["get"]
        parameter = next(item for item in operation["parameters"] if item["name"] == "history_limit")
        self.assertEqual(parameter["schema"]["default"], 50)
        self.assertEqual(parameter["schema"]["minimum"], 1)
        self.assertEqual(parameter["schema"]["maximum"], 100)


if __name__ == "__main__":
    unittest.main(verbosity=2)
