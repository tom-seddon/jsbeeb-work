# jsbeeb-mcp: status and open items

The two jsbeeb-mcp issues from the Master Compact work, both opened 2026-12-06 and both open:

- [mattgodbolt/jsbeeb-mcp#83](https://github.com/mattgodbolt/jsbeeb-mcp/issues/83): `create_machine` to boot another
  OS image (an `os` `RomRef`), with the idle address given or found in the image (2 bytes into the only
  `90 xx 24 E6 10`), and a way to create a machine that never reaches a prompt.
- [mattgodbolt/jsbeeb-mcp#84](https://github.com/mattgodbolt/jsbeeb-mcp/issues/84): `create_machine` to start with
  chosen CMOS RAM / EEPROM contents (a `cmos` parameter, bytes numbered as the MOS's `CMOSBytes`).

The issues' "Done when" sections are the acceptance tests; their test material is the `orig/` images in
`acorn_mos_disassembly/`.

## Setup

`jsbeeb-mcp/` is the fork, tom-seddon/jsbeeb-mcp, linked to run on `jsbeeb/` (README's "jsbeeb-mcp" says how), and
this repo's `jsbeeb` MCP server through `.mcp.json`. The fork was made with only `main`, which was upstream's `main`
(1760976, v4.8.1) on 2026-12-07; upstream's other branches are its merged or abandoned PRs, so nothing more was
brought across. With the link, `npm test` there passed (263 tests) and `create_machine` on `MasterCompact` booted
to BASIC.

## Plan

The goal is PRs against upstream (the user, 2026-12-07), in no set order. Both issues need jsbeeb first, as they
say: models are frozen, and the OS, the idle address and the CMOS defaults all come from the model. Five PRs, each
on its own `claude/` branch from upstream `main`, each through the local review loop (`.claude/skills/local-review`)
before it is opened, its title and body in `prs/`. All of them are built first and opened together once the whole
feature works, so that nothing found later has to go onto a PR already open (the user, 2026-12-07, after #2080
conflicted with upstream within hours of opening and was closed). Before opening them, bring each branch up to
date with upstream `main` again, run the suite and the review loop.

- **jsbeeb, OS image and idle address** (#83's jsbeeb part). `MachineSession` options (its constructor's `opts`,
  `src/machine-session.js`) for an OS image, 16K or the whole 128K / 64K layout, and an idle address, given or
  found in the image (an error naming the problem when neither works). They reach `Cpu6502.loadOs` (`src/6502.js`)
  and `runUntilInput` (`src/test-machine.js`, which waits for `model.idleAddress`). A snapshot without its ROMs
  restored into a machine with another OS is refused or says so.
- **jsbeeb, CMOS / EEPROM contents** (#84's jsbeeb part). A `MachineSession` option for bytes, numbered as the
  MOS's `CMOSBytes`, set before the first reset, for the Master's `Cmos` and the Compact's `Pcd8572`
  (`src/machine-spec.js` builds them; `Cmos` takes the model's `cmosOverride`). An error for an address out of
  range or a model with none. Independent of the one above.
- **jsbeeb-mcp, create a machine without waiting for the prompt** (part of #83). `create_machine` calls
  `session.boot()` after `initialise()`; a parameter skips it. Needs nothing from jsbeeb, so it can go first.
- **jsbeeb-mcp, `os` and `idle_address`** (closes #83). `create_machine` parameters, `save_state` /
  `restore_state` and `reset` on such a machine, tests in `test-mcp-client.js`, the README.
- **jsbeeb-mcp, `cmos`** (closes #84). Likewise.

Matt did #84's two PRs himself on 2026-12-07: jsbeeb's `cmos: { initial }` on `buildMachine`, `MachineSession` and
`TestMachine` (mattgodbolt/jsbeeb#2049, in 2.30.0), and jsbeeb-mcp's `create_machine` `cmos`, a list of
`{ byte, value }` (mattgodbolt/jsbeeb-mcp#86, in 4.9.0). So the CMOS PRs above are not needed. #84 is still open;
its one "done when" left, MOS 5.11 on the Compact given &B2 in the last EEPROM byte, needs #83's OS loading.

The last two need a jsbeeb release with the options, and the `jsbeeb` dependency raised to it: until then they are
built and tested here through the link, and their PRs wait. A release is Matt's (release-please); say in the jsbeeb
PRs that jsbeeb-mcp is waiting on them.

## Testing

No new ROM files in jsbeeb or jsbeeb-mcp: the automated tests use the ROMs jsbeeb ships, and the issues' real-OS
cases use `acorn_mos_disassembly/orig/` by hand.

A test that loads a shipped image as the given OS passes whether or not the option works, as the model loads the
same image anyway. So every given image is changed first (the user's choice, 2026-12-07), and the test checks the
change shows:

- The OS: change a letter of the "Acorn MOS" banner in the cut 16K (&E001 in `master/mos3.20`, &E011 in
  `compact/mos5.10`). The boot banner shows the changed text.
- The bank ROMs: change the title of each one given (in `mos3.20`, banks 9 to 15: DFS, ViewSheet, Edit, BASIC,
  Acorn ADFS, VIEW, TERMINAL; in `mos5.10`, 13 to 15: Acorn ADFS, BASIC, UTILS). The changed title is in the bank,
  and in `*ROMS`.
- Both layouts of OS image:
  - 16K, with the top banks given separately as bank ROMs.
  - The whole image: `mos3.20`'s 128K on the Master, `mos5.10`'s 64K on the Compact, with the banner and every
    bank's title changed in the image itself. The changed banner shows, and `*ROMS` lists every changed title in
    banks 9 to 15 (13 to 15 on the Compact).
  - A bank ROM for a bank the whole image fills is refused, as one is now for the model's own image. Allowing it
    is under "To think about".
- The idle-address search: on made-up data (the pattern at an arbitrary address, no match, two matches), on the
  shipped OSes (&E7E6, &E916), and on the B's `os.rom` (the error).
- The idle address given, not the model's: give &8000, BASIC's language entry. On a boot it runs once, as the MOS
  enters BASIC, just after printing the language's name and a few thousand cycles before the real idle loop
  (checked 2026-12-07 on jsbeeb's Master and Compact, banks 12 and 14). So the boot stops with the PC at &8000,
  BASIC's bank paged in, and the screen ending "BASIC" with no `>`; with the model's address it would run on to the
  `>` and &E7E6 or &E916. A `reset` (BREAK) stops at &8000 again. This needs no typing and no create-without-waiting
  option; that option gets its own test (the machine is created and the session kept). As built, a boot runs on
  `PromptSettleCycles` (10,000) past the idle address, so the test checks the boot ends that long after &8000 ran
  (within an instruction's overshoot), not that the PC is at &8000.
- CMOS / EEPROM: values that differ from jsbeeb's defaults (`*STATUS` on the Compact; on the Master, BASIC moved
  to another bank with the language byte to match).

The jsbeeb-mcp tests do the same through `create_machine`. Then, by hand through the MCP server in a new session
here, the issues' "Done when" cases with `file:` URLs into `acorn_mos_disassembly/orig/` (`350/`; `500/` with
`510/`'s ADFS and BASIC; `511/`).

## To think about

- A bank ROM for a bank the OS image fills. Today `bank_roms` refuses one ("Can't load ... into ROM bank 15, which
  already holds a ROM from ..."), for the model's own image too. The user would like it allowed: give the whole
  128K or 64K image and a ROM to load over one of its banks, rather than cutting the image into its ROMs and naming
  each one, where it is easy to get one wrong. Its rules still need working out (the user, 2026-12-07). For now
  it stays refused, and the tests expect the refusal. Perhaps only a jsbeeb issue for later.
- `TestMachine.runUntilVblank()` refuses when given an OS, as it always has on the Masters, because it waits at an
  address in the model's MOS. Waiting on the hardware vsync (the `vsync` breakpoint kind) would work for any OS.
  Raised by the user as [mattgodbolt/jsbeeb#2079](https://github.com/mattgodbolt/jsbeeb/issues/2079) (2026-12-07).

## Done

- Nothing merged yet.

## In progress

- PR 1 (jsbeeb, OS image and idle address): on `claude/os-image` in `jsbeeb/`, from upstream `main` at 5aee0068, three
  commits (029a0fea, 11d02b90, 37f41cd3), pushed to the fork; the user approved the PR text (2026-12-07). Local review
  done: round 2 had nothing blocking; one finding declined (a type check on `os`), recorded in the PR text,
  `prs/os-image.md`. Full suite passed on agentbox after the last change. `MachineSession` takes `os` (any ROM
  reference; the CPU's `loadOs` now loads the OS through the ROM resolver, and refuses an image with more ROMs than
  the model has sockets) and `idleAddress`; `findIdleAddress` is in `src/models.js`; `TestMachine` keeps its own idle
  and vsync addresses (vsync unknown for a given OS); the Atom refuses `os`. Snapshots and save files still leave the
  OS out (documented); refusing a restore into another OS is left to jsbeeb-mcp's PR, through its fittings check.
  Known limit, in the PR text: with a 16K OS, a fitting's ROM (ANFS with Econet) takes bank 15 before `bankRoms`,
  unless the fitting's ROM is named for another bank. Opened as
  [mattgodbolt/jsbeeb#2080](https://github.com/mattgodbolt/jsbeeb/pull/2080), which then conflicted with upstream's
  #2049 and #2058, and the user closed it (2026-12-07) to open all the PRs together later. Upstream `main` (9389a9a4,
  with #2049's `cmos` and #2058) merged into the branch, conflicts resolved by keeping both sides; the full suite
  passed on agentbox.
- PR 3 (jsbeeb-mcp, create a machine without waiting for the prompt): 5486a8f on `claude/create-without-prompt` in
  `jsbeeb-mcp/`, from upstream `main` at aa3d324 (4.9.0; the fork's `main` is still 4.8.1), not pushed. After `npm ci`
  there, jsbeeb was relinked to `../jsbeeb` (at `claude/os-image`, which has upstream's 2.30.0 merged in, as 4.9.0
  needs). `create_machine` takes `wait_for_prompt` (default true); with false it returns at power-on with no
  `boot_output`; a failed wait says so and points at it. README paragraph after the tool table (a longer table row
  re-pads every row). `npm test`: 277 passed; waiting regardless fails two of the five new checks and stops the run at
  a third. PR text in `prs/create-without-prompt.md`. Then 580f8f0: a failed wait is reworded only for a timeout
  (jsbeeb's `AssertionError`, as `run_until_address` tells it), so PR 4's idle-address error passes through. Next: the
  review loop just before opening, with the rest.
- PR 4 (jsbeeb-mcp, `os` and `idle_address`, closes #83): 9e5bc62 on `claude/os-and-idle-address` in `jsbeeb-mcp/`,
  from PR 3's branch, not pushed. `create_machine` takes `os` and `idle_address`, passed to `MachineSession`; it fails
  at once, naming `idle_address`, when waiting for a prompt with no idle address to find; it reports `idle_address`
  when known. `os` is one of the fittings, so `restore_state` refuses a state from a machine given another. README
  section "Another OS". `npm test`: 291 passed (14 new). #83's "done when" cases all pass by hand with
  `acorn_mos_disassembly/orig/` (3.50 on the Master; 5.00 on the Compact; 5.11 stopping without waiting, and booting
  straight to BASIC with &B2 in EEPROM byte 127), through `tools/jsbeeb-mcp-issue83.mjs` (an MCP client; run it again
  before opening). PR text in `prs/os-and-idle-address.md`, with `#PR3` and `mattgodbolt/jsbeeb#PR1` to fill in when
  they are opened. Its `jsbeeb` dependency goes up to the release with PR 1 before it is merged.
