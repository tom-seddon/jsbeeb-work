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

## Done

- Nothing yet.
