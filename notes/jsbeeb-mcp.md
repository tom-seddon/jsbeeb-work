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

Both need jsbeeb first, as the issues say: models are frozen, and the OS, the idle address and the CMOS defaults
all come from the model.

- jsbeeb: `MachineSession` options (`src/machine-session.js`, its constructor's `opts`) for an OS image, an idle
  address, and CMOS / EEPROM bytes, passed down to `Cpu6502.loadOs` (`src/6502.js`), `runUntilInput`
  (`src/test-machine.js`, which waits for `model.idleAddress`), and `Cmos` / `Pcd8572` (`src/machine-spec.js`
  builds them; `Cmos` takes the model's `cmosOverride`). One jsbeeb PR or two is open.
- jsbeeb-mcp: the `create_machine` parameters, tests in `test-mcp-client.js`, the README. Developed against
  `jsbeeb/` through the link; its PR needs the jsbeeb release with those options and the `jsbeeb` dependency raised
  to it.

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
  option; that option gets its own test (the machine is created and the session kept).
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

## Done

- Nothing yet.
