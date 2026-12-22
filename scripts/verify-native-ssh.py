"""Offline transport checks. No SSH config, credentials or remote hosts needed."""
import asyncio
import os
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))
from native_ssh import AuthenticationRequired, OpenSSH
from metrics_collector import HostMetricsService
from models import SshHostInfo


# Exercise real subprocesses, socket/askpass IPC and PTYs with a stand-in for ssh.
FAKE_SSH = r'''#!/usr/bin/env python3
import os, signal, subprocess, sys, time
args = sys.argv[1:]
socket = args[args.index("-S") + 1]
if "-MN" in args:
    alias = args[-1]
    assert "-oStrictHostKeyChecking=yes" in args
    if alias == "unknown":
        sys.exit("Host key verification failed.")
    if alias in ("passphrase", "password"):
        prompt = "Enter passphrase for key 'key': " if alias == "passphrase" else "host's password: "
        answer = subprocess.run([os.environ["SSH_ASKPASS"], prompt], capture_output=True)
        if answer.returncode or answer.stdout.strip() != (alias + "-fixture").encode():
            sys.exit("Permission denied (publickey,password).")
        assert alias + "-fixture" not in str(os.environ) + str(args)
    open(socket, "x").close()
    time.sleep(30)
elif "-tt" in args:
    def size(*_):
        print(*os.get_terminal_size(), flush=True)
    signal.signal(signal.SIGWINCH, size)
    size()
    time.sleep(30)
else:
    assert os.path.exists(socket) and "-oProxyCommand=false" in args
    if args[-1] == "timeout":
        time.sleep(30)
    sys.stdout.buffer.write(sys.stdin.buffer.read())
    sys.stderr.write("stderr")
    sys.exit(7)
'''


class TransportTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        binary = Path(temp.name) / "ssh"
        binary.write_text(FAKE_SSH)
        binary.chmod(0o700)
        env = patch.dict(os.environ, PATH=temp.name + os.pathsep + os.environ["PATH"])
        env.start()
        self.addCleanup(env.stop)

    async def test_credentials_and_rejection(self):
        for kind in ("password", "passphrase"):
            conn = OpenSSH(kind)
            with self.assertRaises(AuthenticationRequired) as caught:
                await conn.connect()
            self.assertEqual(caught.exception.kind, kind)
            self.assertFalse(Path(conn.directory.name).exists())
            conn = OpenSSH(kind)
            try:
                await conn.connect(**{kind: kind + "-fixture"})
                self.assertEqual(conn.password_used, kind == "password")
            finally:
                await conn.close()

    async def test_host_key_failure_is_not_a_password_request(self):
        with self.assertRaisesRegex(ConnectionError, "Host key verification"):
            await OpenSSH("unknown").connect()

    async def test_concurrent_channels_timeout_and_shutdown(self):
        service = HostMetricsService()
        host = SshHostInfo(id="example", host_alias="example", hostname="example", user="test", port=22)
        with patch("metrics_collector.find_host_by_alias", return_value=host):
            a, b = await asyncio.gather(service.connection("example"), service.connection("example"))
        try:
            self.assertIs(a, b)
            with self.assertRaises(asyncio.TimeoutError):
                await a.run("timeout", timeout=.2)
            data = bytes(range(256)) * 4096
            result = await b.run("echo", timeout=4, input=data, encoding=None)
            self.assertEqual((result.stdout, result.stderr, result.exit_status), (data, b"stderr", 7))
            async with a.terminal(None, "xterm", 100, 30) as (tty, process):
                self.assertEqual((await asyncio.wait_for(tty.read(), 3)).strip(), b"100 30")
                tty.resize(90, 25)
                self.assertEqual((await asyncio.wait_for(tty.read(), 3)).strip(), b"90 25")
            self.assertIsNotNone(process.returncode)
        finally:
            await service.shutdown()
        self.assertIsNotNone(a.master.returncode)
        self.assertFalse(Path(a.directory.name).exists())


if __name__ == "__main__":
    unittest.main(verbosity=2)
