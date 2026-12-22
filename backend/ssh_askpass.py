#!/usr/bin/env python3
"""OpenSSH helper. Only the endpoint address is passed in the environment."""
import os
import socket
import sys


def main():
    prompt = sys.argv[1].lower()
    if os.getenv("SSH_ASKPASS_PROMPT"):
        return 1
    if prompt.startswith("enter passphrase for key "):
        kind = "passphrase"
    elif prompt.rstrip().endswith("password:"):
        kind = "password"
    else:
        return 1
    with socket.socket(socket.AF_UNIX) as client:
        client.settimeout(3)
        client.connect(os.environ["TFY_ASKPASS_SOCKET"])
        client.sendall(f"{os.getppid()} {kind}\n".encode())
        answer = client.makefile("rb").readline()
        if not answer:
            return 1
        sys.stdout.buffer.write(answer)
    return 0


if __name__ == "__main__":
    sys.exit(main())
