# test: check that create_machine's cmos sets a Compact's boot mode and a Master's language bank; README documents cmos

Closes #84. `create_machine`'s `cmos` came in #86 (4.9.0) and loading another OS in #91 (4.10.0). This adds the
checks and the README text that #84's "done when" still asked for. The server is unchanged.

New checks in `test-mcp-client.js`:
- **A Compact's EEPROM:** with byte 10 = &F3 (the default &F7, with mode 3 in the bottom 3 bits), the machine boots to
  BASIC in mode 3. OSBYTE 135 gives 3, and `*STATUS` shows `Mode 3`.
- **A Master's language bank:** with `BASIC.ROM` in bank 8 and byte 5 = &89 (language bank 8, filing system 9), the
  machine boots BASIC from bank 8. `PRINT ?&F4`, the MOS's copy of the paged bank, gives 8.
- **Refusals, each checked for its reason:** `cmos` on a B and on an Atom ("has no CMOS RAM or EEPROM"), byte 50 on a
  Master ("There is no CMOS byte 50; they are 0 to 49") and byte 128 on a Compact ("... 0 to 127"). The B's check
  was already there, checking only that it failed; it is now a row in the same table.
- **A byte named twice:** the existing OSBYTE 161 check now gives its byte twice, and reads back the second value.

README gets a "CMOS settings" section:
- Bytes are numbered from 0, as the MOS's `CMOSBytes` numbers them: the EEPROM's own address on the Compact, and the
  clock chip's RAM after its 14 clock and control registers on the Master.
- `cmos` goes over the model's defaults, and Econet's station number goes over `cmos`. A byte named twice takes the
  last value (as since #86; the section says so because `bank_roms`, above it, refuses a bank named twice).
- `create_machine`'s row in the tools table links the section.
- Bytes 5 and 10 are given as examples, with &E9 as the byte 5 for a Master with BASIC in bank 14.
- `inspect_hardware`'s `cmos` reads the contents.

#84's MOS 5.11 case needs a MOS image this repo doesn't have. `bank_roms` and `os` could fetch one with `github:`, but
the suite never goes to the network, so the case is not in it. With &B2 in EEPROM byte 127, 5.11 boots to BASIC; #91's
by-hand cases covered this, with the image from tom-seddon/acorn_mos_disassembly (`orig/`).

#84's MOS 3.50 case, with its BASIC in bank 14, was tried by hand the same way. (3.50 shipped BASIC in bank 12, where
the default byte 5 finds it; bank 14 stands for any layout that moves the language.) The ROMs were from `orig/350`:
- the OS from `mos.rom`;
- DFS 2.45 in bank 9;
- ADFS 2.03 in 13;
- BASIC 4r32 in 14;
- the utilities in 15.

With the default byte 5 (&C9) it stops at "This is not a language"; with &E9 it boots BASIC.

`npm test`: 303 passed, 0 failed.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
