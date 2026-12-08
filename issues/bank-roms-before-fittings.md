A ROM named for a bank (rom.N=, bankRoms) should be placed before the fittings' ROMs

`Cpu6502.loadOs` (`src/6502.js`) places a machine's ROMs in this order:

1. The OS image's own banks, then the model's other ROMs.
2. The fittings' ROMs, each into the highest free bank: ANFS for a Master with Econet, AMPLE for the Music 5000, ATS for the teletext adaptor, and the VDFS ROM when VDFS is on.
3. `bankRoms`, each into the bank it names: the page's `rom.N=`, and `MachineSession`'s and jsbeeb-mcp's `bank_roms`.
4. The extra ROMs, into what is left.

So a fitting can take a bank that a ROM was explicitly named for, and the named ROM is refused. For example, a Master with Econet and `rom.8=` is refused with "Can't load ... into ROM bank 8, which already holds master/anfs-4.25.rom", because ANFS took bank 8 first. A test pins this: `tests/unit/test-rom-loading.js`, "refuses a bank the Master fills already, a fitting's ROM included".

A ROM named for a bank is there because it needs that bank, and a fitting's ROM can go anywhere free. So the named banks should be placed first, with the fittings fitting in around them.

This matters more with an OS image given in place of the model's (mattgodbolt/jsbeeb-mcp#83, in a PR to come). A 16K Master OS leaves banks 9 to 15 free, so the first fitting takes bank 15, and the utilities ROM named for it is refused. The MOS pages bank 15 itself (`utilsROM` in tom-seddon/acorn_mos_disassembly's `mos_workspace.s65`), so the utilities ROM cannot go anywhere else:
- **ANFS, AMPLE and ATS:** a caller can get round it by naming the fitting's ROM for another bank too, since a ROM named with a fitting's file name replaces it.
- **VDFS:** its ROM cannot be named, so a 16K Master OS with its utilities ROM in bank 15 cannot have VDFS at all.

Putting `bankRoms` before the fittings fixes both cases, with no new option.

What changes:
- **The order in `loadOs`:** `bankRoms` after the model's ROMs and before the fittings. The fittings and VDFS then take the highest banks still free, and the extra ROMs what is left after them, as now.
- **A named bank the model's own ROMs fill** is still refused, as now.
- **A fitting with no bank left** after the named ones fails, as too many extra ROMs do now ("Too many extra ROMs"). The message could name the fitting.
- **The page's `rom.N=`** follows the same order, as it uses the same code. A URL refused today (`rom.8=` with Econet on a Master) would load, with ANFS in the next free bank. A URL that loads today keeps its layout, since a fitting only moves when a named bank would have clashed with it.
- **Tests:** the Master row of the test above expects ANFS to move rather than the named ROM to be refused.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
