fix: a ROM named for a bank goes in before the fittings' ROMs, which fit around it

Closes #2081. `Cpu6502.loadOs` placed the fittings' ROMs (ANFS for a Master with Econet, AMPLE for the Music 5000, ATS for the teletext adaptor, and VDFS's) before `bankRoms`, the page's `rom.N=` and `MachineSession`'s `bankRoms`. So a fitting could take the bank a ROM was named for, and the named ROM was refused: a Master with Econet (`hasEconet`) and `rom.8=` stopped with "Can't load ... into ROM bank 8, which already holds master/anfs-4.25.rom". With a 16K Master OS given in place of the model's (#2084), the first fitting took bank 15, which the MOS pages for its utilities ROM; a caller could name ANFS or ATS for another bank, but not VDFS's ROM, so such a machine could not have VDFS at all.

- **The order in `loadOs`:** the OS's banks and the model's ROMs, then `bankRoms`, then the fittings' ROMs and the extra ROMs, each into the empty sockets and the highest banks left. A bank the OS image or the model's other ROMs fill is still refused, as is one named twice or one with no socket.
- **A layout that loaded before is unchanged.** A fitting only moves where it would have taken a named bank, which was refused before. A URL refused before now loads, with the fitting in the next bank down: `model=Master&hasEconet&rom.8=...` puts ANFS in bank 3, as banks 4 to 7 are sideways RAM.
- **The "BBC Master 128 (ANFS)" model** (`MasterANFS`) boots its filing system from bank 8, where ANFS goes, with Econet fitted, when nothing is named. Naming bank 8 on it with Econet was refused (without Econet there is no ANFS, and the named ROM loaded and booted as now); now the named ROM goes there, ANFS goes to bank 3, and the machine boots the named ROM as its filing system. A caller who names bank 8 on that model has asked for that bank, so this takes them at their word rather than keeping a refusal for one model.
- **A fitting with no bank left** now fails naming its ROM: "No free sideways ROM bank for ats-3.0.rom, a fitting's ROM". Before, the same machine failed in one of two ways. Where banks were named, a fitting had taken one, so the named ROM was refused ("Can't load ... into ROM bank 15, which already holds ats-3.0.rom"). Where none were, there was "Too many extra ROMs", though no extra ROM was given (the stock B with the Music 5000, the teletext adaptor and VDFS: three fittings, two AUX sockets). "Too many extra ROMs" stays for the model's and the extra ROMs.
- **Docs:** README's `rom.N` and `MachineSession`'s `bankRoms` JSDoc say where the fittings' ROMs go.

Tests (`tests/unit/test-rom-loading.js`):
- The "refuses a bank the Master fills already, a fitting's ROM included" table loses its Econet row, which now loads.
- A new table names the highest free bank and checks that the fitting's ROM is in the next: ANFS (Master with Econet, bank 8 named, ANFS in 3), VDFS (the same) and ATS (the stock B, bank 15 named, ATS in AUX socket 14).
- A second table checks the stock B's two ways to run out, named above, each failing with the fitting's ROM named.
- All five cases fail without the change.

By hand, in the page (`npm start`): `?model=Master&hasEconet&rom.8=ample.rom&autotype=*ROMS%0a` boots, and `*ROMS` lists AMPLE in bank 8, Acorn ANFS 4.25 in bank 3 and the Master's own ROMs in 9 to 15.

By hand, the issue's own case through `MachineSession`, with #2084's `os`: a Master given MOS 3.50's 16K OS from tom-seddon/acorn_mos_disassembly's `orig/350`, with `bankRoms` naming its utilities ROM for bank 15, DFS 2.45 for 9, BASIC 4r32 for 12 and ADFS 2.03 for 13, and a VDFS folder, boots to "ACORN MOS", "Acorn 1770 DFS", "BASIC", with the utilities ROM in bank 15 and VDFS in bank 14. Before, it was refused, VDFS holding bank 15.

Follow-up: jsbeeb-mcp says a bank "its own ROMs or fittings fill" is refused, in its README and `bank_roms` description, and mattgodbolt/jsbeeb-mcp#91 says a 16K Master OS cannot have VDFS, with two tests that expect a fitting to take bank 15 from the utilities ROM named for it (ANFS with Econet, and VDFS). The text and those tests change when jsbeeb-mcp's `jsbeeb` dependency goes up to a release with this.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
