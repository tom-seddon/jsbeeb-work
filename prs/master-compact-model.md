feat: a Master Compact model, running MOS 5.10 with a WD1772 and its PCD8572 EEPROM

Part of #1228. Adds the BBC Master Compact as a model (`?model=MasterCompact`, and the Base model menu), the first step towards the rest of what the issue lists.

- **ROM:** the Compact's MOS 5.10 as its one 64K image, `public/roms/compact/mos5.10`, in place of the five 16K files that had sat unused in `public/roms/compact/` since 2011, so a `rom=` URL naming one of those paths no longer finds it. Its SHA1 is 094ab37b0b6437c4f1653eaa0602ef102737adb6, MAME's `mos510.ic49`, from mdfs.net. The old `os51.rom` had lost the credits text at &FC00 to &FEFF; the other parts are byte-for-byte the old ADFS 2.10, BASIC and UTILS. Like `master/mos3.20`, `loadOs` puts its upper parts in banks 13 to 15.
- **Disc controller:** a model can name its `WdFdcVariant`, which `NoiseAwareWdFdc` passes on, so the Compact gets the 1772's step rates and settle. Every other model still gets the 1770.
- **Idle address:** MOS 5.10 waits for a key at &E916, not the Master 128's &E7E6.
- **Hostname:** a host starting `mastercompact` picks the Compact rather than the Master 128.
- **EEPROM:** `src/pcd8572.js` is the Compact's 128-byte PCD8572, which MOS 5.10 bit-bangs as I2C on system VIA PB5 (clock) and PB4 (data) and uses as the Master 128's CMOS bytes 14 onwards. It answers at &A0 and &A1, takes word addresses modulo 128 (so the MOS's size query, OSBYTE &A1 with X=&FF, gives 127, its answer for 128 bytes), and reads and writes in sequence. A model's `hasEeprom` picks it over the clock chip, which the Compact does not have on port A; on the Compact PB4 and PB5 read the bus, not the joystick fire buttons. The system VIA panel names PB4 and PB5 as the EEPROM's lines on the Compact, with no clock chip lines, and `inspectHardware("cmos")` gives the EEPROM's own fields (`scl`, `sda`, `sdaOut`, `phase`, `address`, `bytes`).
  - A new chip holds MOS 5.10's own defaults table (&9E54 in UTILS), whose byte 11 already selects NODIR, and byte 127 as the MOS's options reset leaves it, &B0. A fitted Econet's station number goes in byte 0.
  - The page keeps its bytes under `compactEeprom` in local storage, apart from the Master 128's `cmosRam`. As with the clock chip, nothing a replay or shared session writes is kept, and snapshots carry the chip and how far through a transfer it is (`docs/snapshot-format.md`).
  - Not modelled from the datasheet: the erase/write cycle during which the chip does not answer, and its limit on bytes per write; each byte is stored as it is acknowledged rather than at the STOP. MOS 5.10 writes one byte at a time and then waits &A0 × 256 turns of a DEX/BNE loop (`L9E99` in UTILS, about 102 ms at 2MHz), longer than the datasheet's longest erase/write cycle of 100 ms, so none of this shows to it. A hard reset part way through an EEPROM access leaves the chip where it was on the bus, so its first access after may go wrong; a real power cycle would clear it, and a later PR can idle the chip on a hard reset.
- **No ADC, Tube or 1MHz bus:** a model says whether it has an ADC (`hasAdc`), takes a co-processor (`takesCoProcessor`) and has a 1MHz bus (`has1MHzBus`), and the Compact has none of them; its cartridge port is a 2MHz bus, not the same. Nothing answers at &FE18 to &FE1F, where the Master 128's ADC is; MOS 5.10 has no ADC or Tube code to miss it. The CPU refuses a co-processor, or a Music 5000, teletext adaptor or MIDI interface, on a model with nowhere to put it, as it refuses VDFS where it does not fit. The page fits only what the model takes (`fittingsFor` in `src/web/machine.js`), and the Settings dialog greys out the co-processor and its speed, the three 1MHz bus fittings and the MIDI settings, and the microphone channel and mouse joystick, which feed the ADC.
  - The Atom has none of them either, and `has1MHzBus` replaces the three `isAtom` tests that kept MIDI off it. So the dialog now greys out on the Atom the co-processor, Music 5000, teletext adaptor, microphone and mouse joystick, which it offered but never decoded. An Atom built with a Music 5000 or teletext adaptor is now refused, so `test-atom-rom-loading.js`'s test of leaving out the fittings' ROMs fits it with Econet alone.

With `*CONFIGURE DIR` and no disc in drive 0, ADFS waits for one and boots when it goes in, as a Master 128 with a 5.25" drive was seen to do; jsbeeb's empty drive gives no index pulses, so the controller never finishes spinning up. Whether the Compact's 3.5" drive pulses with no disc is for the 3.5" drive work. With NODIR, the default, the boot does not wait for a disc.

Not yet done, and to come on this branch before the PR opens: the digital joystick and a mouse on the joystick port, `@` as SHIFT+0, the 3.5" drive, the audio filter, and b-em snapshot import, which still restores a b-em Compact as a Master 128.

## Declined from local review

- Validating every field a snapshot restores into the EEPROM: like the clock chip, a restore checks the chip's bytes
  and its phase but not the address, bit count or bus booleans. Snapshots are the emulator's own output, and a
  hand-edited one gives a wrong byte, not a crash.
- A base class shared with the clock chip for keeping settings, replays and sessions: about 25 lines, at the cost of
  coupling two chips that share no behaviour; the EEPROM points at the clock chip's comments instead of repeating them.
- Dropping the Master 128 row of the DIR-with-no-disc test: it is the evidence that jsbeeb matches the real Master 128
  this body cites.
- A Compact row in `tests/integration/machine-session.js`'s inspection table: the EEPROM's fields are stated above and
  pinned by `test-pcd8572.js` and `test-web-machine.js`.

## Testing

- The Compact boots to "Acorn MOS", "Acorn ADFS", "BASIC" and the prompt, and runs a line (`tests/integration/mos-models.js`).
- A Master 128's controller steps one track at rate 2 in 20 ms and the Compact's in 2 ms (`tests/unit/test-wd-fdc.js`).
- The Compact catalogues a blank 640K ADFS disc, saves a BASIC program to it and loads it back (`tests/integration/mos-models.js`). `TestMachine.loadDiscData` takes a file name for this, so the image's format can be given.
- BASIC's `readWait` tests run on the Compact too (`tests/integration/basic-state.js`), and its mode change touches no VideoNuLA (`tests/integration/mos-models.js`).
- The PCD8572 on its own (`tests/unit/test-pcd8572.js`): which device addresses it answers, a sequential read of all 128 defaults, writes wrapping at 128, a read carrying on from the last byte sent (the address moving on only for an acknowledged byte), its own storage key, refusing a stored value of the wrong size, loading and saving what is kept, the Econet station, replays and sessions keeping nothing, and snapshots part way through a read, driven by an I2C master in `tests/helpers/i2c-master.js`.
- The same master through the system VIA's DDRB reads and writes the chip, and fire buttons do not show on PB4 and PB5 (`tests/unit/test-via.js`). The page gives a Master and a Compact their own stored settings (`tests/unit/test-web-machine.js`), and the system VIA panel names the Compact's lines (`tests/unit/test-sysvia-panel.js`).
- On the Compact, MOS 5.10 sizes the chip at 128 bytes and a `*CONFIGURE FDRIVE 1` is there on the next machine; with DIR and no disc, the Compact and the Master 128 wait with drive 0's motor on and the controller busy, and boot once a blank ADFS disc goes in (`tests/integration/mos-models.js`).
- A Master 128 starts an ADC conversion at &FE18 and the Compact reads &FE18 as it reads unused &FE1C; the Compact and the Atom are refused a co-processor and each 1MHz bus fitting; and the Compact's peeks give what its reads give at every I/O address (`tests/unit/test-cpu-state.js`). The page fits the co-processor and the 1MHz bus's fittings to the Model B and Master 128 and not the Compact or the Atom (`tests/unit/test-web-machine.js`), and the Settings dialog offers them, and the ADC's inputs, the same way (`tests/unit/test-config.js`).
- `npm run ci-checks` and the full `npm test` pass.
- In Firefox and Chrome, the Compact boots, boots the Compact's Welcome disc from an `.adl` image with SHIFT+BREAK, and keeps a `*CONFIGURE` setting across a reload.
