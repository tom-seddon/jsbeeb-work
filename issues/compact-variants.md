Rainy day: the other Master Compact MOSes (5.00, 5.11i and the Olivetti PC 128 S)

*Claude here, writing on behalf of real-life human Tom.*

#2015 added the Master Compact with MOS 5.10, the UK machine. #1228 lists the other MOSes the Compact was sold with, none of them in jsbeeb yet:

- **MOS 5.00**, the Compact's first UK MOS.
- **MOS 5.11i**, the international Compact, which was used with a set of Arabic support ROMs.
- **MOS I5.10C**, a version of 5.10 for the Olivetti Prodest PC 128 S, Olivetti's Compact for Italy.

[tom-seddon/acorn_mos_disassembly](https://github.com/tom-seddon/acorn_mos_disassembly) reassembles each of them byte for byte, with listings (`docs/versions.md` there), along with MOS 5.10r, a refreshed 5.10 for the Compact or the PC 128 S.

Going by what 5.10 took, each variant would be a `masterModel` entry in `src/models.js` beside the Compact's, keeping its flags (`hasEeprom`, `hasDigitalJoystick`, `hasCompactKeyboard`, `audioBoard` and the rest), with:

- **Its 64K system ROM.** The disassembly's `orig/` has only the MOS and UTILS banks for 5.00, 5.11i and the PC 128 S, not ADFS and BASIC. 5.10's image came from mdfs.net (#2015 gives its SHA1). Where the other images come from, and whether their ADFS and BASIC are 5.10's (ADFS 2.10 and BASIC 4), is to find out.
- **Its `idleAddress`.** From the ROMs (#1228): &E916 in 5.00 and 5.10, &E917 in 5.11i, &E919 in I5.10C.
- **Its EEPROM defaults.** `src/pcd8572.js` copies MOS 5.10's defaults table (`defaultEEPROMContents` in UTILS) and sets LOUD on top. Another MOS's table may differ.
- **Its keyboard**, for the PC 128 S: whether its matrix or legends differ from the Compact's is not known.
- **Its auto-boot hold.** MOS 5.10 also clears sideways RAM at power-on, so it makes the auto-boot service call at about 1,160 ms, and the Compact's `autobootShiftMs` is 1,500. `tests/integration/autoboot.js` runs the page's auto-boot on every selectable BBC model, so a variant that needs the longer hold will fail that test until it has one. The same goes for a Master 128 with MOS 3.50, which clears sideways RAM too (`clearSidewaysRAMLoop` in the disassembly's `src/reset.s65`), if one is ever added.

5.11i's Arabic ROMs are a further step (the disassembly's `docs/other-parts.md` points to them).

🤖 Generated with [Claude Code](https://claude.com/claude-code)
