#!/usr/bin/env python3
"""Start jsbeeb's dev server, wait until it answers, then open the emulator in a browser.

    tools/serve-jsbeeb.py                       # the Master Compact, at http://localhost:5173/?model=MasterCompact
    tools/serve-jsbeeb.py --model MasterADFS    # another model, by any name or synonym jsbeeb knows
    tools/serve-jsbeeb.py --model B --param disc1=elite.ssd --param autoboot
    tools/serve-jsbeeb.py --browser firefox    # a browser other than the system's default
    tools/serve-jsbeeb.py --dry-run             # say what would happen, start nothing

The server keeps running in the foreground until Ctrl+C, which stops it.
"""

from __future__ import annotations

import argparse
import shlex
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import webbrowser
from pathlib import Path

DefaultJsbeebDir = Path(__file__).resolve().parent.parent / "jsbeeb"
DefaultModel = "MasterCompact"
DefaultHost = "localhost"
DefaultPort = 5173
DefaultTimeoutSecs = 60.0
PollIntervalSecs = 0.25
StopGraceSecs = 5.0


def parse_args(argv: list[str]) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--jsbeeb-dir", type=Path, default=DefaultJsbeebDir, help="the jsbeeb checkout to serve")
    parser.add_argument("--model", default=DefaultModel, help="the ?model= to open (empty for none)")
    parser.add_argument(
        "--param",
        action="append",
        default=[],
        metavar="KEY[=VALUE]",
        help="another URL query parameter; may be given more than once",
    )
    parser.add_argument("--host", default=DefaultHost)
    parser.add_argument("--port", type=int, default=DefaultPort, help="fails rather than moving on if it is taken")
    parser.add_argument(
        "--timeout", type=float, default=DefaultTimeoutSecs, help="seconds to wait for the server to answer"
    )
    parser.add_argument(
        "--browser",
        help="the browser to open, by a name Python's webbrowser module knows (eg firefox, google-chrome, safari); "
        "the system's default if not given",
    )
    parser.add_argument("--no-open", action="store_true", help="start the server but open nothing")
    parser.add_argument("--dry-run", action="store_true", help="print the command and URL, then stop")
    return parser.parse_args(argv)


def query_for(args: argparse.Namespace) -> str:
    params: list[tuple[str, str]] = []
    if args.model:
        params.append(("model", args.model))
    for param in args.param:
        key, _, value = param.partition("=")
        params.append((key, value))
    # jsbeeb reads a bare key (?autoboot) as a flag, so leave off the "=" where there is no value.
    return "&".join(urllib.parse.quote(k) + (f"={urllib.parse.quote(v)}" if v else "") for k, v in params)


def url_for(args: argparse.Namespace) -> str:
    query = query_for(args)
    return f"http://{args.host}:{args.port}/" + (f"?{query}" if query else "")


def server_command(args: argparse.Namespace) -> list[str]:
    return ["npm", "start", "--", "--host", args.host, "--port", str(args.port), "--strictPort"]


def wait_until_serving(url: str, server: subprocess.Popen, timeout: float) -> None:
    deadline = time.monotonic() + timeout
    while True:
        if server.poll() is not None:
            raise RuntimeError(f"the dev server exited with status {server.returncode} before it answered")
        try:
            with urllib.request.urlopen(url, timeout=PollIntervalSecs * 4):
                return
        except (urllib.error.URLError, ConnectionError, TimeoutError):
            pass
        if time.monotonic() > deadline:
            raise RuntimeError(f"nothing answered at {url} within {timeout:g} seconds")
        time.sleep(PollIntervalSecs)


def open_in_browser(url: str, browser: str | None) -> None:
    try:
        opened = webbrowser.get(browser).open(url)
    except webbrowser.Error as error:
        raise RuntimeError(f"could not find the browser {browser or '(default)'}: {error}") from error
    if not opened:
        raise RuntimeError(f"the browser {browser or '(default)'} did not open {url}")


def stop(server: subprocess.Popen) -> None:
    if server.poll() is not None:
        return
    server.terminate()
    try:
        server.wait(StopGraceSecs)
    except subprocess.TimeoutExpired:
        server.kill()
        server.wait()


def main(argv: list[str]) -> int:
    args = parse_args(argv)
    command = server_command(args)
    url = url_for(args)
    if not (args.jsbeeb_dir / "package.json").is_file():
        print(f"{args.jsbeeb_dir} is not a jsbeeb checkout (no package.json)", file=sys.stderr)
        return 1
    if args.dry_run:
        print(f"would run in {args.jsbeeb_dir}: {shlex.join(command)}")
        print(f"would open {url} in {args.browser or 'the default browser'}" if not args.no_open else f"would serve {url}")
        return 0

    server = subprocess.Popen(command, cwd=args.jsbeeb_dir)
    try:
        wait_until_serving(f"http://{args.host}:{args.port}/", server, args.timeout)
        if args.no_open:
            print(f"serving {url}")
        else:
            print(f"opening {url}")
            open_in_browser(url, args.browser)
        return server.wait()
    except KeyboardInterrupt:
        return 0
    except RuntimeError as error:
        print(f"serve-jsbeeb: {error}", file=sys.stderr)
        return 1
    finally:
        stop(server)


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
