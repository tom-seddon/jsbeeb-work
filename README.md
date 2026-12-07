A place for Claude to work on jsbeeb from my laptop.

Changes are made in `jsbeeb/`, a submodule referring to my fork of
jsbeeb, and PRs for upstream generated from that.

Claude's notes follow.

---

# jsbeeb-work

Tools for working on [jsbeeb](https://github.com/mattgodbolt/jsbeeb), starting with the Master Compact model
([mattgodbolt/jsbeeb#1228](https://github.com/mattgodbolt/jsbeeb/issues/1228)).

- `jsbeeb/`: the fork, [tom-seddon/jsbeeb](https://github.com/tom-seddon/jsbeeb), as a submodule. Work on jsbeeb
  happens here, on a branch, following `jsbeeb/CLAUDE.md`.
- `jsbeeb-mcp/`: the user's fork of [jsbeeb-mcp](https://github.com/mattgodbolt/jsbeeb-mcp),
  [tom-seddon/jsbeeb-mcp](https://github.com/tom-seddon/jsbeeb-mcp), as a submodule, set up to run on `jsbeeb/` rather
  than jsbeeb from npm (see "jsbeeb-mcp" below). `.mcp.json` makes it this repo's `jsbeeb` MCP server, so sessions
  here drive the emulator as it stands in `jsbeeb/`.
- `acorn_mos_disassembly/`: the user's fork of the Acorn MOS disassembly,
  [tom-seddon/acorn_mos_disassembly](https://github.com/tom-seddon/acorn_mos_disassembly), as a submodule following
  its `wip/master` branch: the source of the Master series' MOSes (3.20 to 5.11, the non-Acorn versions and the
  refreshed builds; its `docs/versions.md` lists them). Read it; work on it happens elsewhere.
  `git submodule update --remote acorn_mos_disassembly` brings it up to date with that branch.
- `notes/`: each line of work's status and open items, `notes/master-compact.md` for the Master Compact,
  `notes/jsbeeb-mcp.md` for jsbeeb-mcp, and
  reference notes such as `notes/welcome-discs.md` (what is on the Welcome discs, and their mouse driver).
- `files/`: disc images the work refers to: the Master Compact's and the Olivetti PC 128 S's Welcome discs
  (`CompactWelcome.adl`, `PC128SWelcome.adl`).
- `prs/`: the title and body of each PR, as they will be posted.
- `issues/`: the title and body of each issue drafted for mattgodbolt/jsbeeb or mattgodbolt/jsbeeb-mcp, likewise.
- `tools/agentbox-run.sh`: runs jsbeeb's checks and full suite (or any command) on `agentbox` against the
  working tree as it stands, uncommitted changes included.
- `tools/serve-jsbeeb.py`: starts jsbeeb's dev server, waits until it answers, and opens the emulator on the
  Master Compact (`--model`, `--param` and `--help` for more), in the system's default browser or the one
  `--browser` names (`google-chrome`, `firefox` and so on). Ctrl+C stops the server.
- `tools/gamepad-probe.mjs`: for checking a real gamepad by hand. It starts jsbeeb's dev server, opens a model (the
  Master Compact by default) in the installed Chrome or Firefox (`--browser`) running a BASIC program that shows
  ADVAL(0) to ADVAL(4) and INKEY, and logs on each change the pad's buttons and axes as the browser reports them next
  to the Compact's joystick lines and those readings. Run it with `node`, after `npm ci` in `jsbeeb/` (Chrome is
  driven by jsbeeb's Playwright; Firefox, which Playwright cannot drive, over WebDriver BiDi). Written to work on
  Windows and macOS as well, but tried only on Linux; `--firefox` gives Firefox's path if it is not where it usually
  is. `--help` for more.
- For looking into BBC software, written for the Welcome discs (`notes/welcome-discs.md` has examples), kept for
  reference: `tools/adfs-extract.py` lists an old-map ADFS image (`.adl`, `.adm`, `.ads`) and extracts its files with
  `.inf`s; `tools/basic-detokenise.py` lists a BASIC program; `tools/disassemble.mjs` disassembles a file as 65C12
  code with jsbeeb's disassembler; `tools/pmfs-mouse-check.mjs` runs the Welcome disc's mouse driver on jsbeeb's
  emulated Compact, headless, and reports what it reads (after `npm ci` in `jsbeeb/`). Run the Python ones with
  `python3 -I`.

## Setting up

This repo is [tom-seddon/jsbeeb-work](https://github.com/tom-seddon/jsbeeb-work). A clone leaves `jsbeeb/` detached
at the commit this repo records, fetching over https with no `upstream` remote. To work in it, put it on the branch
the notes name, give it the upstream repo, and push to the fork over SSH:

```sh
git clone --recurse-submodules https://github.com/tom-seddon/jsbeeb-work.git jsbeeb-work
cd jsbeeb-work/jsbeeb
git remote add upstream https://github.com/mattgodbolt/jsbeeb.git
git remote set-url --push origin git@github.com:tom-seddon/jsbeeb.git
git checkout main
git pull --ff-only upstream main
npm ci
```

The clone fetches `acorn_mos_disassembly/` too, ready to read. Check that the jsbeeb branch's tip is the commit this
repo records (`git -C .. submodule status` shows it), and read `notes/` for where each piece of work stands before
starting.

`tools/agentbox-run.sh` needs `ssh agentbox`, which only the user's Mac laptop has. Elsewhere, run jsbeeb's suite in
the checkout itself (`npm run ci-checks && npm test`, which needs Chrome for the e2e and shader tests); see
`jsbeeb/README.md` for what each platform needs.

On the user's Linux desktop (Linux Mint, 64 threads, an NVIDIA GPU), the whole suite takes about 5 minutes in the
system Chrome. It needs:

- Node 24.15 or later (`engines` in `jsbeeb/package.json`), from nvm, whose default is 24. `~/.profile` loads nvm at
  login, so the desktop session, and every program its launcher starts, keeps the Node that was the default then: a
  change to nvm's default reaches them only after logging out and back in.
- Google Chrome, from Google's `.deb`. Playwright's own Chromium does not cover the shader tests.

## jsbeeb-mcp

`jsbeeb-mcp/` imports `jsbeeb` as a package. Linking it to `jsbeeb/` makes it run on this repo's copy, uncommitted
changes included, with no build step (jsbeeb's package is its `src/`). After cloning, with `npm ci` already run in
`jsbeeb/`:

```sh
cd jsbeeb-mcp
git remote add upstream https://github.com/mattgodbolt/jsbeeb-mcp.git
git remote set-url --push origin git@github.com:tom-seddon/jsbeeb-mcp.git
npm ci
npm install --no-save ../jsbeeb
```

The last line makes `node_modules/jsbeeb` a link to `../../jsbeeb` and leaves `package.json` and the lockfile
alone. Any later `npm ci` or `npm install` puts npm's jsbeeb back, so run it again after one;
`ls -l node_modules/jsbeeb` shows which is in place. `npm test` runs jsbeeb-mcp's tests (`test-mcp-client.js`, about
40 seconds on the Intel Mac).

`.mcp.json` starts the server as `node jsbeeb-mcp/server.js`. Claude Code asks before using a project's MCP server
the first time, and starts it when a session starts, so a session sees changes to either checkout only after a
restart.

## agentbox

`ssh agentbox` is a much faster Mac, with a clone of the fork at `~/jsbeeb`. It reaches GitHub over https only.
`tools/agentbox-run.sh` builds a commit of the working tree in a throwaway index, force-pushes it to the
transient branch `claude/agentbox-run` on the fork, checks it out detached on agentbox, and runs:

```sh
npm run ci-checks && E2E_PROJECT=chromium npm test
```

The whole suite takes about 2.5 minutes there, against about 22 on an Intel Mac. The e2e tests run in Playwright's
headless Chromium because the real Chrome crashes over SSH there. `npm ci` runs only when `package-lock.json` has
changed since the last run. Give a command to run something else:

```sh
tools/agentbox-run.sh npx vitest run tests/unit/test-basic-state.js
```

One run at a time: agentbox has the one checkout, and every run pushes to the same branch.
