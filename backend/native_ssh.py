"""One foreground OpenSSH master per alias, with isolated multiplexed channels."""
import asyncio
import errno
import fcntl
import os
import signal
import struct
import tempfile
import termios
from contextlib import asynccontextmanager
from dataclasses import dataclass
from pathlib import Path

PIPE = asyncio.subprocess.PIPE
NULL = asyncio.subprocess.DEVNULL


class AuthenticationRequired(Exception):
    def __init__(self, kind):
        self.kind = kind
        super().__init__("SSH authentication required")


@dataclass
class CommandResult:
    exit_status: int
    stdout: str | bytes
    stderr: str | bytes

    @property
    def returncode(self):
        return self.exit_status


async def stop(process):
    if process.returncode is None:
        process.kill()
    await process.wait()


class OpenSSH:
    def __init__(self, alias):
        self.alias = alias
        # Short path for the Unix socket length limit on macOS. Mode 0700.
        self.directory = tempfile.TemporaryDirectory(prefix="tfy-", dir="/tmp")
        self.control = self.directory.name + "/master"
        self.master = None
        self.password_used = False
        self._errors = bytearray()

    async def _drain_errors(self):
        while chunk := await self.master.stderr.read(4096):
            self._errors.extend(chunk)
            del self._errors[:-8192]

    async def connect(self, password=None, passphrase=None):
        endpoint = self.directory.name + "/ask"
        requested = set()

        async def answer(reader, writer):
            try:
                line = await asyncio.wait_for(reader.readline(), 3)
                # Never hand the destination credential to a ProxyJump subprocess.
                for kind, value in (("password", password), ("passphrase", passphrase)):
                    if self.master and line == f"{self.master.pid} {kind}\n".encode():
                        if kind not in requested and value:
                            writer.write(value.encode() + b"\n")
                            await writer.drain()
                            if kind == "password":
                                self.password_used = True
                        requested.add(kind)
            finally:
                writer.close()

        env = dict(os.environ, SSH_ASKPASS=str(Path(__file__).with_name("ssh_askpass.py").resolve()),
                   SSH_ASKPASS_REQUIRE="force", TFY_ASKPASS_SOCKET=endpoint,
                   LANG="en_US.UTF-8", LC_ALL="C")
        try:
            async with await asyncio.start_unix_server(answer, endpoint):
                self.master = await asyncio.create_subprocess_exec(
                    "ssh", "-MN", "-S", self.control, "-oControlPersist=no",
                    "-oForkAfterAuthentication=no", "-oClearAllForwardings=yes",
                    "-oStrictHostKeyChecking=yes", "-oUpdateHostKeys=no",
                    "-oPermitLocalCommand=no", "-oRemoteCommand=none",
                    "-oConnectTimeout=6", "-oNumberOfPasswordPrompts=1",
                    "-oServerAliveInterval=15", "-oServerAliveCountMax=2",
                    "-oAddKeysToAgent=no", "-oSendEnv=LANG", "--", self.alias,
                    stdin=NULL, stdout=NULL, stderr=PIPE, env=env, start_new_session=True)
                self._drain = asyncio.create_task(self._drain_errors())
                await asyncio.wait_for(self._ready(requested, passphrase), 12)
        except BaseException:
            await self.close()
            raise

    async def _ready(self, requested, passphrase):
        # OpenSSH publishes the control socket only after authentication.
        while not os.path.exists(self.control):
            if self.master.returncode is not None:
                await self._drain
                error = self._errors.decode(errors="replace").strip()
                if "passphrase" in requested and (not passphrase or "password" not in requested):
                    raise AuthenticationRequired("passphrase")
                if requested or "Permission denied (" in error or "Authentication failed" in error:
                    raise AuthenticationRequired("password")
                raise ConnectionError(error or "SSH connection failed")
            await asyncio.sleep(.025)

    def is_closed(self):
        return self.master.returncode is not None or not os.path.exists(self.control)

    async def close(self):
        if self.master:
            await stop(self.master)
            await self._drain
        self.directory.cleanup()

    def _channel(self, *options):
        # The socket selects the host. A fixed ASCII placeholder also works for Unicode aliases.
        # Fail closed if the master disappears. Never reconnect or replay a write.
        return ("ssh", "-F", "/dev/null", "-S", self.control, "-oProxyCommand=false",
                "-oBatchMode=yes", "-oLogLevel=ERROR", *options, "--", "localhost")

    async def run(self, command, *, timeout, input=None, encoding="utf-8"):
        # The master also holds the channel's pipe descriptors. On cancellation
        # close our pipe transports explicitly, or wait() can block on remote EOF.
        loop = asyncio.get_running_loop()
        transport, protocol = await loop.subprocess_exec(
            lambda: asyncio.subprocess.SubprocessStreamProtocol(65536, loop),
            *self._channel("-T"), command, stdin=PIPE if input is not None else NULL,
            stdout=PIPE, stderr=PIPE, start_new_session=True)
        process = asyncio.subprocess.Process(transport, protocol, loop)
        try:
            out, err = await asyncio.wait_for(process.communicate(input), timeout)
        except asyncio.TimeoutError as exc:
            raise asyncio.TimeoutError(f"SSH command timed out ({timeout}s)") from exc
        finally:
            transport.close()
            await process.wait()
        if process.returncode == 255:
            raise ConnectionError(err.decode(errors="replace").strip() or "SSH channel closed")
        if encoding:
            out = out.decode(encoding, errors="replace")
            err = err.decode(encoding, errors="replace")
        return CommandResult(process.returncode, out, err)

    @asynccontextmanager
    async def terminal(self, command, term, cols, rows):
        fd, slave = os.openpty()
        try:
            os.set_blocking(fd, False)
            terminal = Terminal(fd)
            terminal.resize(cols, rows)
            process = await asyncio.create_subprocess_exec(
                *self._channel("-tt", "-oSendEnv=LANG"), *([command] if command else []),
                stdin=slave, stdout=slave, stderr=slave, start_new_session=True,
                env=dict(os.environ, TERM=term, LANG="en_US.UTF-8"))
        except BaseException:
            os.close(fd)
            raise
        finally:
            os.close(slave)
        try:
            terminal.process = process
            yield terminal, process
        finally:
            os.close(fd)
            await stop(process)


class Terminal:
    def __init__(self, fd):
        self.fd = fd
        self.process = None

    def resize(self, cols, rows):
        if 0 < cols <= 65535 and 0 < rows <= 65535:
            fcntl.ioctl(self.fd, termios.TIOCSWINSZ, struct.pack("HHHH", rows, cols, 0, 0))
            if self.process and self.process.returncode is None:
                self.process.send_signal(signal.SIGWINCH)

    async def _wait(self, *, writing=False):
        loop = asyncio.get_running_loop()
        ready = loop.create_future()
        add = loop.add_writer if writing else loop.add_reader
        remove = loop.remove_writer if writing else loop.remove_reader
        add(self.fd, lambda: ready.done() or ready.set_result(None))
        try:
            await ready
        finally:
            remove(self.fd)

    async def read(self):
        while True:
            try:
                return os.read(self.fd, 16384)
            except BlockingIOError:
                await self._wait()
            except OSError as exc:
                if exc.errno == errno.EIO:
                    return b""
                raise

    async def write(self, data):
        remaining = memoryview(data)
        while remaining:
            try:
                remaining = remaining[os.write(self.fd, remaining):]
            except BlockingIOError:
                await self._wait(writing=True)
