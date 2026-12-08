feat: create_machine runs an OS image of the caller's, waiting at its idle address

Closes #83. Builds on #PR3 (`wait_for_prompt`), and needs the jsbeeb release with `MachineSession`'s `os` and `idleAddress` (mattgodbolt/jsbeeb#PR1): the `jsbeeb` dependency goes up to it before this is merged.

- **`os`**: an OS image in place of the model's, named as a ROM is (a name under jsbeeb's `roms`, a `file:`, `http(s):` or `github:` reference, or a zip holding one). It is 16K, or 16K followed by ROMs for the top sideways banks, as jsbeeb's own are: a Master 128's whole image fills banks 9 to 15, a Compact's 13 to 15. The model's other ROMs still load below it, and `bank_roms` fills a bank it leaves empty; a bank it fills is refused, as jsbeeb refuses one now. A 16K Master OS leaves banks 9 to 15 empty, so the parameter's description says to give its utilities ROM for bank 15 and its language and filing system for the banks the CMOS names. The Atom refuses `os` before the machine is built, as it refuses the other fittings.
- **`idle_address`**: where `create_machine` and `run_until_prompt` wait for the OS to want a key. By default it is the model's; with `os`, jsbeeb finds it in the image (a Master-series MOS's BIT &E6 between BCC and BPL). Where there is none to find, as in a BBC B's OS, `create_machine` fails at once, with jsbeeb's reason and "with idle_address", rather than after a boot timeout. With `wait_for_prompt: false` it makes the machine anyway. `create_machine` now reports the address in use as `idle_address`, whenever one is known.
- **States**: a state holds no OS, so `restore_state` refuses one from a machine given another `os`, through its fittings check: `os` is now one of the fittings, compared by the name it was given, and named "the model's own" where none was given. `save_state` and `list_states` show it among the fittings. `load_snapshot_file`'s description says the OS is not checked, as jsbeeb's save files do not hold it.
- **README**: a section "Another OS", and `os` among the fittings `restore_state` compares.

Tests (`test-mcp-client.js`, 14 new checks, 291 in all): each image given is one jsbeeb ships with its banner and its ROMs' titles changed, so what loads can be told from what the model would load anyway.
- A Master given a changed 16K MOS 3.20 and its changed bank ROMs boots with the changed banner and "XASIC", holds "XERMINAL" in bank 15, and reports &E7E6.
- A Compact given the whole changed 64K MOS 5.10 image boots with the changed banner, holds "Xcorn ADFS" in bank 13, and reports &E916.
- A state from that Master is refused by a plain Master, naming the `os`, and restores into another machine given the same. A power-on reset boots the given OS again.
- A Master with `idle_address` &8000 (BASIC's language entry) reports it and ends its boot in fewer cycles than with the model's.
- A B given a changed OS 1.20 fails at once, naming `idle_address`; with &E581 it boots with the changed banner; without waiting it makes the machine and reports no idle address. The Atom refuses `os`.

Leaving out `os` or `idle_address` on the way to jsbeeb stops the run; leaving `os` out of the fittings fails the restore check.

By hand, through the server with the images from tom-seddon/acorn_mos_disassembly's `orig/` as `file:` URLs, #83's "done when" cases:
- MOS 3.50 on the Master, with its utilities ROM in bank 15, DFS 2.45 in 9, BASIC 4r32 in 12 and ADFS 2.03 in 13, boots to "ACORN MOS", "Acorn 1770 DFS", "BASIC", and `PRINT ~?&E7B2` prints 24. `save_state` and `restore_state`, `step_back`, `history` and a power-on `reset` work on it.
- MOS 5.00 on the Compact, with 5.10's ADFS 2.10 and BASIC 4, boots to BASIC with idle address &E916, and `PRINT ~?&E916` prints 24.
- MOS 5.11 on the Compact, created with `wait_for_prompt: false`, stops at "Options reset / Press break to continue"; a soft `reset` and `run_until_prompt` take it to BASIC, and `PRINT ~?&E917` prints 24. Given `cmos: [{ byte: 127, value: 0xB2 }]`, it boots straight to BASIC, which is #84's last "done when".

🤖 Generated with [Claude Code](https://claude.com/claude-code)
