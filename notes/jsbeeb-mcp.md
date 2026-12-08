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
- With a 16K Master OS, fittings' ROMs take the highest free bank, 15, before `bankRoms` are placed. ANFS and ATS
  can be named for another bank, but VDFS's ROM cannot, so a 16K Master OS cannot have a VDFS folder (PR 4's test
  pins the refusal). The user's view (2026-12-08): a ROM in `bankRoms` is there because it needs that bank, so
  `bankRoms` should go before the fittings, which fit in around them. Raised by the user as
  [mattgodbolt/jsbeeb#2081](https://github.com/mattgodbolt/jsbeeb/issues/2081). Being done as PR 5 (below,
  2026-12-08).

## Done

- Nothing merged yet.

## In progress

All three remaining PRs are built, through the local review loop, and pushed to the forks (2026-12-08), with
upstream `main` unchanged since they were brought up to date (jsbeeb 9389a9a4, jsbeeb-mcp aa3d324). The user opened all
three on 2026-12-08: PR 1 as [mattgodbolt/jsbeeb#2084](https://github.com/mattgodbolt/jsbeeb/pull/2084), PR 3 as
[mattgodbolt/jsbeeb-mcp#90](https://github.com/mattgodbolt/jsbeeb-mcp/pull/90), and PR 4, whose text names the other
two, as [mattgodbolt/jsbeeb-mcp#91](https://github.com/mattgodbolt/jsbeeb-mcp/pull/91). PR 4's diff against upstream
`main` shows PR 3's commits too, as it is stacked on PR 3's branch. Next: the review comments, and #2081 while this
work is in hand.

For the user's testing in another session, from the forks alone: `claude/os-testing` on tom-seddon/jsbeeb (at PR 1's
8551ebb2, then PR 5 merged in, 0b37e467) and on tom-seddon/jsbeeb-mcp (at PR 4's abffa46, which holds PR 3 too), pushed 2026-12-08. The testing
session may commit there; the PR branches stay as reviewed. Delete the two once the PRs are in.

- PR 1 (jsbeeb, OS image and idle address): `claude/os-image` in `jsbeeb/`, 029a0fea, 11d02b90, 37f41cd3 and a
  merge of upstream `main` (8551ebb2), which brought #2049's `cmos` (conflicts kept both sides). Pushed to the fork
  before the merge, as the closed [mattgodbolt/jsbeeb#2080](https://github.com/mattgodbolt/jsbeeb/pull/2080); open a
  new PR rather than reopening it. Review: rounds 1 and 2 before #2080, round 3 after the merge (0 blocking, 0
  should fix, 3 notes: two went into the body, the CMOS default layout and `docs/embedding.md`'s roadmap item; the
  third, `idleAddress` read before `initialise()` blaming the OS, left as is). The body also gained the #2079 link,
  the VDFS bank-15 limit, and ANFS named for bank 8 rather than 14 in its example (MOS 3.20 pages bank 14 itself).
  Full suite passed on agentbox on the merge. PR text `prs/os-image.md`. Opened as mattgodbolt/jsbeeb#2084.
- PR 3 (jsbeeb-mcp, create without waiting): `claude/create-without-prompt` in `jsbeeb-mcp/`, from upstream `main`
  aa3d324: 5486a8f, 580f8f0 (rewords only a timeout), 818e7b6 (round 1's findings: `boot_timeout_secs` positive, the
  stale README "Boot text" limitation dropped, descriptions say no `boot_output`). Round 1: 0 blocking, 4 should
  fix, all taken. 277 checks pass, also against the published jsbeeb 2.30.0. PR text
  `prs/create-without-prompt.md`. Opened as mattgodbolt/jsbeeb-mcp#90.
- PR 4 (jsbeeb-mcp, `os` and `idle_address`, closes #83): `claude/os-and-idle-address`, rebased onto PR 3's 818e7b6:
  576d632, 2e8f69f (round 1), abffa46 (round 2). Round 1: 1 blocking (a body claim untested), 10 should fix, one
  declined (the README table row; reason in the body). Round 2: 0 blocking, 5 should fix, all taken (the banks the
  MOS pages by number, `utilsROM` 15 and `extROM` 14 for 3.20 / 9 for 3.50; ATS and VDFS taking bank 15 like ANFS;
  `romTitle` reused; two README sentences). 297 checks pass. #83's cases pass by hand with `orig/` through
  `tools/jsbeeb-mcp-issue83.mjs`. Its `jsbeeb` dependency goes up to the release with PR 1 before it is merged.
  PR text `prs/os-and-idle-address.md`. Opened as mattgodbolt/jsbeeb-mcp#91.
- PR 5 (jsbeeb, #2081: `bankRoms` before the fittings): `claude/bank-roms-before-fittings` in `jsbeeb/`, from
  upstream `main` 9389a9a4: 7d2e7c3b and b0ae14f2 (round 1's test table), pushed to the fork. `loadOs` places
  `bankRoms` after the model's ROMs, then the fittings' ROMs and the extra ROMs around them; a fitting with no bank
  left fails naming its ROM. Full suite passed on agentbox at 7d2e7c3b. Review: round 1, 0 blocking, 4 should fix,
  all taken (the MasterANFS model, whose CMOS boots bank 8, now boots a ROM named for bank 8, said in the body; the
  jsbeeb-mcp follow-up; the old errors in the body and a second test row; a by-hand check in the page, left to the
  user's testing session); round 2, 0 blocking, 3 should fix, all in the body (`hasEconet` is the page's parameter;
  MasterANFS only with Econet; #91's two tests). PR text `prs/bank-roms-before-fittings.md`, with the page check done by hand
  (2026-12-08). Opened as [mattgodbolt/jsbeeb#2085](https://github.com/mattgodbolt/jsbeeb/pull/2085) (2026-12-08). Merged into the jsbeeb fork's `claude/os-testing` with PR 1 (0b37e467; the one
  conflict, adjacent JSDoc lines in `src/machine-session.js`, kept both), where a 16K MOS 3.50 with its utilities ROM
  in bank 15 and a VDFS folder boots, VDFS in bank 14. Once jsbeeb has PR 1 and PR 5, PR 4 (#91) changes: its `os`
  description and README say a 16K Master OS cannot have VDFS, and its Econet and VDFS refusal checks fail against
  the testing branch's jsbeeb. jsbeeb-mcp main's README and `bank_roms` description ("its own ROMs or fittings
  fill") change too.

When raising PR 4's (#91's) `jsbeeb` dependency to a release with PR 1 (#2084), see whether that release also has
PR 5, #2085 (its CHANGELOG has a `fix:` entry for #2081 or #2085). If it does, in the same push to #91:
- In `test-mcp-client.js`, the checks "with Econet, ANFS takes bank 15 from a 16K OS's utilities ROM" and "and VDFS
  takes bank 15 too, with no way to name it elsewhere" become checks that each machine is made, with "XERMINAL"
  still in bank 15 and ANFS or VDFS in a lower bank. The comment above them changes to match.
- The `os` description in `server.js` and the README's "Another OS" drop the fittings taking bank 15 and "a 16K
  Master OS cannot have VDFS".
- The `bank_roms` description and the README's `bank_roms` text ("its own ROMs or fittings fill") say only the
  model's own ROMs, and the fittings' ROMs go around the named banks.
- The PR body drops mattgodbolt/jsbeeb#2081 as a limit.
If it does not, #91 stands as it is, and all of that is a jsbeeb-mcp follow-up for when the dependency reaches a
release with PR 5. Either way, jsbeeb-mcp's checks against that release say which applies: the two checks above
fail with PR 5 in it.

State on 2026-12-08, later: #2084 (PR 1) is merged upstream, squashed as a47a8b18, its tree identical to
`claude/os-image`'s 8551ebb2 (no review comments). It is in the open release PR 2.31.0 (mattgodbolt/jsbeeb#2060).
#2085 conflicted with it (the expected `MachineSession` JSDoc lines); upstream `main` is merged into its branch
(1800b448, the tree identical to `claude/os-testing`'s; full suite passed on agentbox), with 8d6103f0 (round 3: the
`bankRoms` JSDoc names the OS image's banks as refused too). Review rounds 3 and 4: 0 blocking after the merge was
committed; the body gained the MOS 3.50 by-hand case, the past tense for the old behaviour, and "the OS image or the
model's other ROMs"; a note left (the JSDoc does not list a fitting left with no bank among initialise()'s throws).
Pushed 2026-12-08. The PR's description on GitHub needs the user to paste `prs/bank-roms-before-fittings.md` (the
`gh` token cannot edit it). `claude/os-image` on the fork can go now #2084 is in. #91's CI fails as expected against jsbeeb 2.30.0 (no `os`). The user's plan:
#2085 merges next, then a check locally, then a jsbeeb release, then the jsbeeb-mcp PRs (#91's dependency goes up,
with the PR 5 changes listed above, as that release will have #2085).

2026-12-08, later still: #2085 (PR 5) is merged upstream as 025d23ae, its tree identical to our 8d6103f0, with no
review comments; #2081 is closed. Release PR 2.31.0 (mattgodbolt/jsbeeb#2060) lists #2084 and #2085 together, so
when #91's dependency goes up to 2.31.0 it takes the PR 5 changes listed above in the same push. Checked locally on
upstream `main` 025d23ae: jsbeeb's full suite passed on agentbox; jsbeeb-mcp's `claude/os-and-idle-address` against
it gives 295 passed, 2 failed (only the two order checks above); `tools/jsbeeb-mcp-issue83.mjs` gives 11 PASS.
Next: the 2.31.0 release (Matt merges #2060), then #91. Branch clean-up once everything is done (the user,
2026-12-08): `claude/os-image`, `claude/bank-roms-before-fittings` and both `claude/os-testing`.

jsbeeb 2.31.0 released 2026-12-08 (mattgodbolt/jsbeeb#2060 merged as ea096134; GitHub release v2.31.0 with its
packages; on npm as `latest`). It holds #2058, #2084, #2085 and #2073. Next: #91's `jsbeeb` dependency to 2.31.0,
with the PR 5 changes above, through the review loop before the push.

#91 updated for 2.31.0 (2026-12-08): bca9819 (`jsbeeb` ^2.31.0; the order checks now pin ANFS and VDFS in bank 8
around a 16K Master OS's bank ROMs; the `os` and `bank_roms` descriptions and README say where a fitting's ROM
goes) and 6520a0f (round 3's fixes: rewrapped text, and naming a fitting's file in `bank_roms` documented again with
a check). 297 checks pass against the published 2.31.0; #83's cases 11 PASS. Review round 3: 0 blocking, 3 should
fix taken, one note taken (the named-file case), three left (`teletext_adaptor`'s description still suggests adding
ATS by hand, from #79, out of scope; the failing-fitting clause pinned by jsbeeb's own test; the `chore:` commit,
which a squash merge drops). Pushed; the PR's description needs the user to paste `prs/os-and-idle-address.md`.
`jsbeeb-mcp/node_modules/jsbeeb` is npm's 2.31.0 now, not the link to `../jsbeeb`.

#90 (PR 3) merged 2026-12-08 as a merge commit, ea4950c, its tree identical to 818e7b6. #91 needs no update for it:
its base now holds #90's commits, so its diff is its own, and GitHub shows it mergeable and clean. Its description
matches `prs/os-and-idle-address.md`; CI passes (297) against jsbeeb 2.31.0. Waiting on the maintainer.

