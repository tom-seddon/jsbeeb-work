# Master Compact: status and open items

Work on [mattgodbolt/jsbeeb#1228](https://github.com/mattgodbolt/jsbeeb/issues/1228), on the branch
`claude/master-compact-model` in `jsbeeb/` (pushed to the fork, tom-seddon/jsbeeb). The PR's title and body are in
`prs/master-compact-model.md`.

**Merged** as [mattgodbolt/jsbeeb#2015](https://github.com/mattgodbolt/jsbeeb/pull/2015) (squashed to e5690925,
2026-12-06), just after #2012 (`.ads`, ff350c4e). `jsbeeb/` now follows upstream `main`; the branch
`claude/master-compact-model` is finished, kept on the fork as the record of its commits. Another agent is testing
the Compact through jsbeeb-mcp; the user opens a new session for anything that turns up.

New Compact work starts from upstream `main` on a new `claude/` branch, as its own PR, through jsbeeb's local review
loop (`.claude/skills/local-review`). When an item is done, move it to "Done" here, and commit this repo with the new
`jsbeeb` pointer.

## References

- MOS 5.10: the Acorn MOS disassembly, the submodule `acorn_mos_disassembly/` (`src/utils.s65` for the EEPROM
  routines and defaults table, `src/reset.s65` for the options reset, `src/configure_table_driven.s65` for
  `*CONFIGURE`, `src/mos_workspace.s65` for the CMOS byte layout). ADFS is not in it.
- The ROM image came from mdfs.net; its SHA1 is in the PR text.
- The PCD8572 datasheet is linked at the top of `jsbeeb/src/pcd8572.js`.

## Done

- The model (`?model=MasterCompact`): MOS 5.10 as one 64K image (`public/roms/compact/mos5.10`, SHA1
  094ab37b0b6437c4f1653eaa0602ef102737adb6), a WD1772, idle address &E916, the `mastercompact` hostname.
- The PCD8572 EEPROM (`src/pcd8572.js`) on system VIA PB4 and PB5, its defaults MOS 5.10's own table, kept in local
  storage under `compactEeprom`. The system VIA panel names its lines.
- `main` merged in after mattgodbolt/jsbeeb#1972 to #1975 landed, and again up to mattgodbolt/jsbeeb#1998.
- No ADC, Tube or 1 MHz bus: models say `hasAdc`, `takesCoProcessor` and `has1MHzBus`, all false on the Compact
  (and the Atom). Nothing answers at &FE18 to &FE1F on the Compact; MOS 5.10 has no ADC or Tube code anyway
  (`version>=500` in `src/mos.s65`, `includeTubeSupport` false). The CPU refuses a co-processor or a 1 MHz bus
  fitting the model cannot take; the page fits only what it can (`fittingsFor` in `src/web/machine.js`), and the
  Settings dialog greys out the rest, the microphone channel and mouse joystick included.
- The digital joystick (`src/digital-joystick.js`): FIRE, left, down, up and right pull user VIA PB0 to PB4 low, the
  wiring MOS 5.10's `handleDigitalJoystick` gives (`src/mos.s65`). A model's `hasDigitalJoystick` fits it, and an AMX
  mouse takes its place. The pad's left stick drives it once a frame, as it drives the analogue port on the other
  BBC models: a direction once the stick is past halfway (`JoystickSwitchDeflection`, 0.5, as a resting stick can sit
  0.2 off centre), and FIRE from clicking it (the BBC's FIRE1). The D-pad and A only press their keys, as on the other
  BBC models (the user's decision, after the Linux test; the Atom's AtoMMC joystick, which takes the D-pad and A, is
  left as it is). On the Compact the pad does not set the system VIA's FIRE buttons. Its lines are host inputs like
  the FIRE buttons: recorded for replay (`digitalJoystick`), and held released in a shared session. The user VIA
  panel names the lines. The accessibility switches (a user port device) do not reach the Compact.
- Checked by hand: in Firefox and Chrome on macOS, the Compact boots, boots the Welcome disc (`.adl`) with
  SHIFT+BREAK, and keeps a `*CONFIGURE` setting across a reload.
- Checked by hand, 2026-12-04: gamepads on Linux (Mint 22.3), with a wired Xbox 360 pad (045e:028e), in Chrome 158
  and Firefox 161, both of which give it the `standard` mapping. The page was driven and read by a probe script
  (Playwright for Chrome, WebDriver BiDi for the stock Firefox) while the user pressed the pad, now
  `tools/gamepad-probe.mjs`.
  - The first design (D-pad or left stick, and A, all driving the Compact's joystick with the 0.15 dead zone the key
    mappings use) read correctly in ADVAL(0) to ADVAL(2) (switched mode, `*FX190,32`: left &10, down &20, up &40,
    right &80, FIRE &01) in both browsers, but in Chrome the left stick came to rest at about +0.2, holding DOWN for
    about 35 seconds, and pushes that strayed 0.2 off their axis read as diagonals. That led to the present design.
  - The present design, in Chrome: each direction and diagonal reads as it should, a push straying up to 0.49 off its
    axis reads as one direction, the stick's click gives FIRE (&41 with up), the stick settles at under 0.11 and
    holds nothing, and the D-pad, A, B, X, Y, Start and the right stick leave the joystick alone.
  - On the Model B (Chrome), the sticks drive ADVAL(1) to ADVAL(4), clicking them sets ADVAL(0) bits 0 and 1, and A
    is RETURN alone.
- The mouse (2026-12-04): `hasAmxMouse` fits the model's own mouse, which on the Compact is its
  mouse in the joystick port, in the joystick's place: `AmxMouse` with `CompactMouseWiring` (buttons PB0 to PB2, X2
  PB3, Y2 PB4; CB1 and CB2 as on the AMX). The user's decision: reuse `hasAmxMouse` rather than add a setting; an AMX
  mouse on a Compact (through something like the Mertec Companion) is for when it is wanted.
  - The wiring, checked 2026-12-04, from four sources that agree: https://mdfs.net/Info/Comp/BBC/Mouse/ (J.G.
    Harston); MAME's `src/devices/bus/bbc/joyport/mouse.cpp` (`bbcmc_mouse`, citing the New Advanced User Guide, page
    371); the pin list in MOS 5.10's `readJoystickPort` (`src/mos.s65`), matching the mdfs 9-pin diagram; and
    Harston's driver (`ROMMouse.src`), which reads X2 on PB3, Y2 on PB4 and the buttons on PB0 to PB2, takes falling
    edges on CB1 and CB2, and counts up for a direction line high, as on the AMX.
  - With no driver, MOS 5.10 reads the mouse as its joystick: left button FIRE, middle left, right down, X2 up, Y2
    right. Its `switchToKey` table has mouse buttons in ADVAL(0) bits 1 to 3, for a driver to fill in (service call
    &2C, `*FX190,128`).
  - Checked headless with Harston's `DFS229+Mse` (from mdfs, not in the repo) in a sideways bank: with `*MOUSE D` the
    readings match a Master 128's with the AMX wiring and `*MOUSE ON`, and ADVAL(9) gives each button. Its `*MOUSE ON`
    reads the AMX's lines on a Compact: it calls OSBYTE with A still &98 (just written to the user VIA's IER) where it
    means 0, so never sees machine type 5 (seen in the ROM's bytes at &BDA5). `*MOUSE D` forces the Compact's lines.
    MOS 5.10's centisecond joystick poll reads port B and so clears a pending CB1 or CB2 flag before the driver's
    interrupt sees it, losing about 5% of counts (46 of 1,000 in a long move); `*FX16,0` stops the poll. A real
    Compact would presumably do the same.
  - Checked by hand in the browser with the Welcome disc and PMFS (see the Welcome discs below).
  - Seen while checking, not looked into: `TestMachine.type` sometimes stalls part way through a line after the
    mouse's buttons change, on the Master 128 with the AMX wiring as well, so not the Compact's wiring. Not
    reproduced on 2026-12-05 (40 button changes each, each followed by a typed line, on the Compact and the Master 128
    with no driver, and on the Compact with PMFS): it may have been Harston's driver putting keys in the buffer.
- The Welcome discs' mouse software (2026-12-05), in full in `notes/welcome-discs.md`. The images are in `files/`,
  and `tools/` has what read them.
  - The mouse code on both discs is **PMFS** (`$.WIMPS.R.PMFS`, "PMFS 136, (C)1986 PMF"), a sideways RAM pointer
    driver, which the Welcome menu's Device/Colour, Mouse turns on with `*MOUSE`. It counts CB1 and CB2 edges on its
    IRQ1V handler, gives the pointer in ADVAL(7) and ADVAL(8), and turns the buttons into keypresses on its 100 Hz
    poll.
  - **It finds the wiring by itself**, from which of port B's lines it sees low: the Compact's or the AMX's, on
    either machine, with nothing like Harston's `*MOUSE D`. It agrees with `CompactMouseWiring`.
  - **The opening screen is in joystick mode** (`*DIGITAL`), where the mouse's X2 and Y2 read as up and right: with
    the mouse fitted, the pointer goes to the top right after boot and wanders as the mouse moves, until
    Device/Colour, Mouse is chosen. As a real Compact would do; seen by the user in the browser, 2026-12-05.
  - Checked by hand by the user, 2026-12-05: after Device/Colour, Mouse, the pointer moves as expected. With the
    host's pointer captured (a click on the screen) it works well; uncaptured, only roughly. Uncaptured, the host's
    pointer stays visible and goes on where the BBC's does not (PMFS's lost counts leave the BBC's behind), and
    movement stops counting once the host's pointer leaves the screen, so the two drift apart. That is how jsbeeb's
    mouse input works on every model, which is why the Settings hint says to click the screen to capture it.
  - **Nothing on either disc turns MOS 5.10's joystick poll off**; the Welcome menu turns it on (`*FX16,4`), as it
    reads the left button from `ADVAL(0) AND 7`. PMFS's own poll reads port B as well.
  - Checked headless with `tools/pmfs-mouse-check.mjs`: PMFS finds the Compact's wiring, every direction and button
    reads as it should, and with both polls off every count arrives. With both on, as the Welcome menu runs, the
    Compact's PMFS sees about 80% of the counts and the PC 128 S's about 90%, whether a move's counts come at once or
    spread out as a real mouse's do: the loss is the software's own timing, so a real Compact presumably loses as
    many, and how `AmxMouse` paces a move needs no change.

- The keyboard (2026-12-05): `@` is SHIFT+0, and where the BBC has `@` the Compact has a blank key. Its matrix is the
  Master 128's; MOS 5.10 does the rest (`implementShift` in `src/mos.s65` turns SHIFT+0 into `@`, and its key table
  gives key &47 code 1, a prefix). MAME's `bbcmc_kbd` (`src/mame/acorn/bbc_kbd.cpp`) agrees: it changes only those two
  keys from the Master 128's, the blank one labelled □, and keeps the keypad. A model's `hasCompactKeyboard` gives it
  `compactKeyForCharacter`, which typing, pasting, autoboot and the natural layout use; the system VIA panel labels
  the blank key □.
  - The blank key: pressed with SHIFT and CTRL held, the next key's character gets its top bit set (SHIFT+CTRL+blank
    then `A` gives 193, checked headless); alone, or with SHIFT or CTRL alone, it does nothing to the next key.
  - Checked by hand by the user in the browser, 2026-12-05: it works every time. In MODE 4, SHIFT+CTRL+blank then `D`
    prints a delta, character &C4. In MODE 7 the character looks like a `D`, as MODE 7 shows top-bit characters as
    the ones without, but `ASC` gives 196. `@` in the natural layout gives `@`.
  - The natural layout leaves the blank key out, as it prints nothing; physical has it on the backtick key and gaming
    on `[`, where they put the BBC's `@`.

- The sound (2026-12-05): the Compact's own output board, `AudioBoards.compact` in `src/audio-output.js`, picked by
  a model's `audioBoard`, from the circuit diagram. `docs/audio-path.md` ("The Master Compact output stage") has the
  stage table and the working; in short:
  - **The source**: Acorn drawing 0158,000/C, "BB Main PCB Circuit Diagram", sheet 1, the Compact's board:
    `circcompact.tif` in [bitshifters/bbc-documents](https://github.com/bitshifters/bbc-documents) (`MasterCompact/`;
    the user has a checkout at `~/github/bbc-documents`). The audio is below IC30, left of SKT9. The service manual
    has no circuit diagram, and its "Audio Circuitry" section, which the sound generator's description points to,
    does not exist; its parts list agrees with every value.
  - **The circuit**: no op-amp, mixer, peak detector or Sallen-Key. IC30 OUT, VR1 (not fitted, a track joins OUT to
    the wiper), then an RC ladder (C3 47n, R2 27K, C4 1nF, R4 68K, C5 2n2 with R3 12K beside the LM386's 50K) into
    IC42 at gain 20, C6 47µF into the 16R 40 mm speaker, Zobel R5 10R and C7 47nF.
  - **The model**: the ladder's poles (32, 6861 and 10007 Hz) are exactly a 32 Hz high-pass and a low-pass at
    8286 Hz, Q 0.491; C6 into 16R adds 212 Hz. `test-audio-output.js` checks the stages against the ladder worked out
    from the component values, within 0.1 dB. `SoundChip`'s 3.4 Hz DC restoration stays: C3 blocks DC anyway.
  - **The speaker output** puts the Master 128's measured speaker fit on top (the user's decision, 2026-12-05): the
    user's Compact is not working at present, so its speaker cannot be measured.
  - **To measure a Compact later**: `tools/audio-sweep.js reference --model MasterCompact` renders the Compact's
    board, but the test disc it builds is DFS, and MOS 5.10 has only ADFS, so the disc would need building as ADFS.

- The 3.5" drive (settled 2026-12-05): the Compact keeps jsbeeb's drive, with the 5.25" drive's sounds, and
  needs nothing of its own for now.
  - **Disc image formats** (the user's decisions, 2026-12-05). `.adl`, `.adm` and `.adf` need no change for the
    Compact. 40-track images stay as they are on every model, loaded double-stepped as if the drive had a 40/80
    switch, though a real 3.5" drive has none.
  - **`.ads`** (ADFS S sector dumps) fell through to the SSD loader on every model, so an S disc read as DFS. Fixed
    separately, for every model, in [mattgodbolt/jsbeeb#2012](https://github.com/mattgodbolt/jsbeeb/pull/2012)
    (branch `claude/ads-disc-images`, from upstream `main`, not the Compact branch; its text is in
    `prs/ads-disc-images.md`): `.ads` loads with the ADFS loader, laid out double-spaced as a 40-track disc unless it
    holds data past 40 tracks. Merged into the Compact branch as well (the user's decision, 2026-12-05), ahead of
    #2012 landing, so the Compact PR's diff shows it until then; merging `main` after #2012 lands settles that.
    Checked headless: the Compact's ADFS 2.10 formats a blank `.ads` with `*FORMAT 0 S` and saves a program to
    it; that disc's sectors, loaded back as an `.ads`, `*CAT` and `RUN` on a Master 128 and on the Compact. Before
    the fix the Master's `*ADFS` hangs on it.
  - With no disc, jsbeeb's drive holds the index line asserted, so it gives no index pulses
    (`src/disc-drive.js`, `indexPulse`). With `*CONFIGURE DIR` and no disc, ADFS then waits for ever: the 1772's
    spin-up never sees six pulses, and ADFS's wait loop (&BCDD in ADFS 2.10, &BCE5 in the Master's 2.03) has no
    timeout. The user saw a real Master 128 with a 5.25" drive do the same (drive light on, boots when a disc goes in),
    and `tests/integration/mos-models.js` pins that for both models. NODIR, the default, does not wait.

- b-em snapshot import (2026-12-05). b-em's source, read at stardot/b-em a76c365 (2026-09-15): `model_savestate`
  in `src/model.c` writes the model's name, OS, CMOS, ROM setup and FDC names, then flag bytes, the sixth (byte 5)
  `compact`. Its Compact is `[model_13]` "BBC Master Compact" in `b-em.cfg`.
  - **The model** comes from that flag (`readBemModel` and `jsbeebModelFor` in `src/bem-snapshot.js`), before the
    name tests, whose "Master" had made it a Master 128.
  - **The EEPROM**: b-em keeps it in `cmosc.bin` (`src/compactcmos.c`), never in a snapshot, and saves no I2C state;
    loading one keeps b-em's own. So the import has no `cmos`, and the Compact's sys VIA, which restored the chip
    unconditionally, now takes it up idle on port B's lines with its bytes kept (`Pcd8572.followLines`), as the
    Master 128's clock chip already did. Before, such a restore would have failed.
  - **ROMs**: b-em's Compact romsetup puts UTILS, BASIC 4.8 and ADFS 2.10 in banks 15 to 13, byte for byte jsbeeb's
    (VDFS in 12, as b-em's config has it, comes in with the rest of its ROMs, as for any b-em import). The OS is not
    in the snapshot; b-em's `os51.rom` is the same MOS 5.10 code, differing only in the credits text at &FC00 to
    &FEFF.
  - **A co-processor** on a model that takes none is refused; b-em lets one be selected on its Compact.
  - Checked headless with a scratch script (not kept): a jsbeeb Compact's state written as a b-em v3 file in b-em's
    current model layout imports as the Compact and restores into another, BASIC's variables there, `*STATUS FDRIVE`
    that machine's own, and `*CONFIGURE` working after. Before the fix the same file imported as "Master". Not
    checked with a snapshot from a real b-em: there is no b-em build on the laptop.

- The EEPROM and reset (2026-12-06; dropped as an open item, the user's decision, as it does not show in jsbeeb).
  - **No reset line**: IC24, the PCD8572, has no reset pin (circuit diagram; the datasheet, in the user's
    bbc-documents checkout under `ICs/PCD8572 EEPROM (128 x 8)/`, has no reset pin and says nothing of power-up or
    interrupted transfers). Its RC pin has R1 12K and C2 2n2, about the datasheet's 10K and 2500 pF, for an
    erase/write cycle of 20 to 100 ms (30 typical), which MOS 5.10's 102 ms wait covers.
  - **A BREAK part way through an access** leaves the chip where it was, on the real Compact as in jsbeeb; jsbeeb's
    hard reset does the same, though a real power cycle would clear it. MOS 5.10 begins every access by making PB4 and
    PB5 outputs and sending a START (`i2cStartDataTransfer` in `src/utils.s65`), which the chip takes from any state.
    Checked headless (scratch script, not kept): stopped part way through a read with the chip holding SDA low, and
    part way through a written byte, then a hard or a soft reset; each time the boot read the settings correctly and
    the cut-off write stored nothing.
  - **On the real Compact** it may still show: a chip holding SDA low would fight the VIA driving it high, so may
    miss that START, though it lets go within nine clocks, and MOS 5.10 uses the default for a byte whose read fails.
    The datasheet starts the erase/write at the STOP, so a cut-off write stores nothing, unless the lines rising as
    the VIA resets happen to make a STOP. Reasoning, not tested; the datasheet does not settle who wins on SDA.

- The date (done 2026-12-06, the user's decision): nothing to do. MOS 5.10's OSWORD 14 (`src/rtc.s65`) offers a
  clock read to the sideways ROMs (service call 8), for an add-on clock, and with none claiming it gives the fixed
  BCD bytes at `L986C`: Friday 31st December 1999, 23:59:59, which `*TIME` shows (seen by the user in jsbeeb). OSWORD
  15 goes only to the ROMs. The date never moves, so there is no Y2K behaviour to check; a real Compact with no clock
  ROM shows the same. A ROM claiming OSWORD 14 with the host's time would go beyond the hardware: not to be raised
  (the user's decision, 2026-12-06), unless someone else asks for it.

- Auto-boot after loading a disc (2026-12-06; put on the list by the user). The user's test: opening b2's
  `etc/discs/MasterWelcome.adl` from the page booted on the Master 128 (ADFS) and not on the Compact, which ended at
  the BASIC prompt; SHIFT+F12 (SHIFT+BREAK) then booted it.
  - **Cause**: the page (`MediaWindow.loaded` in `src/web/media-window.js`) hard-resets and then `Autoboot.boot`
    (`src/web/autoboot.js`) held SHIFT for a fixed 1,000 ms (1,050 with the typist's first gap), in emulated time
    through the machine typist. On a power-on reset MOS 5.10 clears main and shadow RAM as MOS 3.20 does, then
    sideways RAM banks 4 to 7 as well (`LF8B4` with X=7, called at &8045 in UTILS), so it makes the auto-boot
    service call (3) at about 1,160 ms, after SHIFT was up, and passed Y=8: no boot. The Master 128 makes it at about
    690 ms. A real Compact's power-on takes as long. `MachineSession.autoboot` holds SHIFT until the drive starts,
    which is why it booted the Compact. SHIFT+BREAK is a soft reset, which clears no RAM.
  - **Fix** (the user's choice of a per-model timed hold over releasing SHIFT on the service call): a model's
    `autobootShiftMs`, 1,000 by default and 1,500 on the Compact, which `Autoboot.boot` holds SHIFT for. Headless,
    the Compact then gets Y=0 and drive 0 starts at about 1,200 ms. `tests/integration/autoboot.js` checks every
    selectable BBC model that boots through a filing system ROM; at 1,000 ms only the Compact fails.
  - The URL's start-up boot (`?autoboot` with a disc) goes through the same `Autoboot.boot`, so gets the longer
    hold too; not checked on its own.
  - **Other MOSes**: the sideways RAM wipe at power-on is in MOS 3.29, 3.50, 4.00, 5.00, 5.10, 5.11 and the PC 128 S's
    (`clearSidewaysRAMLoop` in `src/reset.s65`; the refreshed builds skip it with `*CONFIGURE NOSRWIPE`), not 3.20.
    jsbeeb has no model with any of those but the Compact; one added later wants `autobootShiftMs` set likewise
    (the user's point, 2026-12-06).
  - Checked by hand by the user in the browser, 2026-12-06: `MasterWelcome.adl` opened from the page now boots on
    the Compact.

- Local review before opening (2026-12-06), two rounds; the second had nothing blocking. Taken, each its own commit:
  the page gives the microphone and mouse joystick nothing on a model with no ADC (`AnalogueInputs`); the touch
  keyboard prints the Compact's caps (`layersFor`: □ on the `@` key, `@` over 0, the pad's legends too);
  `inspectHardware()` has no `adc` on the Compact, and the inspection table a Compact row; README says Alt-1 to Alt-8
  and the mouse joystick are not on the Compact; the user VIA panel puts PB5 to PB7 off the joystick port with a mouse
  too; `AutobootMaxFrames`'s comment has measured figures (soft boots 1 to 5 frames; power-on B 15, Master 35, Compact
  60, so 150 is two and a half times); a test pins `TIME$`'s fixed date. The PR title now covers the whole branch, and
  the body names #2012.
  - Left as notes: the page's auto-boot hold is in peripheral cycles while MOS 5.10's RAM clear runs on the CPU's, so
    with `cpuMultiplier` below about 0.77 the Compact's page auto-boot lets go of SHIFT too soon (the Master's below
    about 0.69, so not new). No `machine-session.autoboot.js` row for the Compact, which would need an ADFS boot
    disc in the repo; checked headless with `MasterWelcome.adl` instead.

## Open items

None: anything from #2015's review or testing comes in as a new item here.

- The Compact's sound by ear (2026-12-06): the user heard the default beep in the browser, quiet. MOS 5.10's defaults
  are QUIET: its table (`src/default_nvram_contents.s65`, `defaults3`) leaves `loudMask` clear for version 500 on,
  where 3.20's sets it, and `reset.s65` then sets the bell to &F0. The user's decision: jsbeeb's starting defaults
  need not be the MOS's table, which is a sensible place to start but can take tweaks for jsbeeb (as with NODIR);
  an options reset giving the MOS's own is the user's own doing. So `defaultEeprom` sets LOUD (`Defaults3`,
  `LoudBit` in `src/pcd8572.js`), as jsbeeb's Master 128 CMOS has it (&A6 at &1E).
  - The rest of the table checked against jsbeeb's Master 128 CMOS: the differences are the Compact's own (ROMs,
    FDRIVE for the 1772, CAPS, serial, key repeat) and stay. `*TV` is 255 in MOS 5.x's table, 0 in 3.20's and
    jsbeeb's Master (R7 one less on the Compact, so its picture sits about a row lower). Kept at 255 (the user's
    decision, 2026-12-06): it was typically the better setting at the time, and the B and Master default was always
    wrong; software that cares sets it.

## Other upstream PRs, and how they met the Compact's

**Settled (checked 2026-12-07, on `main` at 1e8f2ab4, whose CI passed).** #2015 landed first, and Matt's stack
(#1999, #2001 and #2003 to #2009) after it, rebased over it, with #2010 and #2011. The three silent risks below came
through: `machineOptions` (`src/web/machine-options.js`) keeps a model with `hasEeprom` in `EepromStorageFormat`
(test "keeps a Master's and a Compact's settings apart in the page's storage"); `Machine` applies `fittingsFor`
(`src/web/machine.js`; the Compact and Atom rows in `test-web-machine.js`); `updateAdcSources` still gives a model
with no ADC no inputs. #2000 is fixed on `main` but still open (see Matters arising, below). This repo's tools run
against the new `main` (`pmfs-mouse-check.mjs` gives the figures under Done).

What was written before, kept for the record: each open PR on mattgodbolt/jsbeeb test-merged into
`claude/master-compact-model` (e5b34d93).

- **No trouble**: #2010 (Atom snapshots drop the key matrix; shares only `docs/snapshot-format.md`), #2011 (unnamed
  disc downloads), #1981 (release-please), #1999 (layer 1 of the options stack: `KeyLayout`, `DisplayMode`,
  `MidiInterrupt` enums; shares `keymap.js`, `machine-spec.js`, `parameters.js`). Merged together with `main`
  (057f4e06) onto the branch, all clean, and the unit suite passed (5649).
- **#2012** (`.ads`) is in the branch already. If its review changes it, merge the new head too.
- **The `buildMachine` options stack, #2001 to #2009** (Matt's, layers 2 to 8 of #1956, each based on the one
  before): conflicts from #2001 on, in `src/web/machine.js` and `tests/unit/test-web-machine.js`, and from #2006 in
  `src/web/build-machine.js` and `src/web/analogue-inputs.js` too. It replaces the `settings` and `parsedQuery` that
  the Compact's code reads with grouped options (`fittings`, `input`, `sound`, `cmos`, ...) and moves the site's
  part into a new `src/web/machine-options.js`. Merging it means, beyond the marked conflicts:
  - **The EEPROM's storage (silent: the new file merges clean).** #2007 has `Machine` take `cmos` as a ready
    `{ load, save }` and build `new Cmos(cmos, model.cmosOverride, econet)`; `machineOptions` makes it with
    `localStoragePersistence(storage, onFail)`, so key `cmosRam`. The Compact needs `cmosFor` (a `Pcd8572`) and
    `EepromStorageFormat` (key `compactEeprom`), so `machineOptions` would need the model, or the persistence picked
    per model inside `Machine`/`buildMachine`. Done wrong, the Compact either has no EEPROM or writes over the
    Master's `cmosRam`. The test "gives a Master and a Compact each their own settings" should catch it.
  - **Fitting only what the model takes (silent).** `fittingsFor` filters the settings' co-processor, Music 5000,
    teletext adaptor and MIDI by `takesCoProcessor` and `has1MHzBus`. After #2007 `machineOptions` passes
    `settings.coProcessor` etc. straight through, and #2001 has MIDI as `!!midi && !model.isAtom`. A stored setting
    from another model would then reach the CPU, which throws on the Compact, so the page fails to build. The filter
    belongs in `buildMachine` or `buildEmulationConfig` from the `fittings` group, for embedders too; `audioBoard`
    and the filtered `hasMusic5000` must survive in the `AudioHandler` options.
  - **Analogue inputs**: #2006 drops `settings` from `AnalogueInputs`; take its `this.microphoneChannel === undefined`
    check (the Compact's line in `updateAdcSources` already clears it), and rewrite the "machine with no ADC" test,
    which reads `deps.settings`.
  - **#2000** (an Atom can be given a co-processor), found in reviewing #2001, is fixed by #2015's
    `takesCoProcessor`; #2015 does not say so.
  - Whichever lands second takes the merge. If #2015 goes first, the stack's rebase does it (Matt's); if the stack
    goes first, merging `main` into the branch does.

## Matters arising from the merge (2026-12-07)

**Settled 2026-12-07**: the user commented on both and closed them as completed (the texts are
`issues/comment-1228-close.md` and `issues/comment-2000-fixed.md`). What was found:

- **#1228**, the Compact issue, is still open: #2015 said "Part of #1228". Of its "What's missing" list, items 1 to 7
  are done, 9 is done from the circuit diagram (no capture yet), and 8 is half done (the drive stays double-stepped
  for 40-track images, the user's decision; no 3.5" sounds). The variants it lists are not done.
- **#2000** (an Atom can be given a co-processor) is fixed on `main`, by #2015's `takesCoProcessor` and #2001's
  `fittingsFor`, with tests (`test-cpu-state.js`, "takes no co-processor"; `test-web-machine.js`, the Atom-Tape row;
  `parameters.js` greys the box out), but nobody has closed it.

## Issues to raise once the PR is merged

**Drafted 2026-12-07**, for the user to post (the user's choices: all five, the two hardware questions as separate
issues, and #1228 commented on and closed). In `issues/`: `compact-variants.md`, `35-drive-sounds.md`,
`pmfs-mouse-test.md` (centred on the test; the AMX option only a line), `35-drive-index-no-disc.md`,
`compact-sound-measurement.md`; and the comments `comment-2000-fixed.md` and `comment-1228-close.md` (its
placeholders take the new issues' numbers). Not raised, by recommendation: the auto-boot hold with `cpuMultiplier`
below about 0.77 (under Done, local review), a URL-only setting where the Master already has it below 0.69.

**Posted by the user, 2026-12-07**: [#2025](https://github.com/mattgodbolt/jsbeeb/issues/2025) the variants,
[#2026](https://github.com/mattgodbolt/jsbeeb/issues/2026) 3.5" drive sounds,
[#2027](https://github.com/mattgodbolt/jsbeeb/issues/2027) the PMFS test,
[#2028](https://github.com/mattgodbolt/jsbeeb/issues/2028) the 3.5" index with no disc,
[#2029](https://github.com/mattgodbolt/jsbeeb/issues/2029) measuring a real Compact's sound. The #1228 comment has
their numbers filled in.

Topics not to forget once the Compact PR has landed (the user's decision, 2026-12-06): each wants raising on
mattgodbolt/jsbeeb, though how they split into issues is left until then. The details are where each points.

- **Other Compact variants**, and with them any other MOS that wipes sideways RAM at power-on, such as a Master with
  MOS 3.50, which wants `autobootShiftMs` set (For later, below; the auto-boot under Done).
- **3.5" drive sounds** (For later, below).
- **An AMX mouse on the Compact, as an option, and PMFS in jsbeeb's tests**: the Welcome discs' own mouse driver
  detects either wiring, which suggests AMX mice were used on Compacts; a test running it would check the Compact's
  own wiring now, and the AMX's on a Compact if the option comes (For later, below).
- **A 3.5" drive's index with no disc**: whether it gives index pulses, which decides whether ADFS with `*CONFIGURE
  DIR` waits for a disc on a real Compact as on jsbeeb's (Still to check, below; the 3.5" drive under Done).
- **Measuring a real Compact's sound**, once one works: the speaker output uses the Master 128's fit, and
  `tools/audio-sweep.js` builds a DFS test disc, which MOS 5.10 cannot read (the sound under Done).
- Not Compact work, but found along the way (Related, below): **b-em's kbdips byte**, raised already as
  [mattgodbolt/jsbeeb#2013](https://github.com/mattgodbolt/jsbeeb/issues/2013).

## Settings that do apply to the Compact

From the user, so these stay offered on the Compact:

- **Econet:** the Compact supports it. The EEPROM takes the station number in byte 0, as the Master's CMOS does.
- **RS-423:** an optional upgrade for its owner to fit, so RS-423 text-to-speech applies.

## For later, not now

Ideas for future Compact work that the user has decided not to act on yet:

- **Other Compact variants** (MOS 5.00, the international 5.11i, the Olivetti PC 128 S and so on; the disassembly's
  `docs/versions.md` lists their MOSes): not in this PR (the user's decision, 2026-12-06), to revisit once it is
  merged and settled.

- **3.5" drive sounds**: do without for now (the user's decision, 2026-12-05). No 3.5" recordings of our own exist. MAME's
  `samples/floppy/35_*.wav` (Michael Zapf, 2016; CC0, so usable; a copy is in the user's b2 checkout,
  `etc/samples_floppy`) are the only set known, but they do not fit `DdNoise`: each seek sample is a loop at one
  rate (2, 6, 12 or 20 ms) that MAME pitch-shifts to the actual rate (`samples/floppy.xml`), with no in and out
  and no settle, where `DdNoise` plays 35-step runs recorded at each rate, inward and outward, ending in the
  head's settle. The 1772 steps at 6, 12, 2 or 3 ms (`_stepRateMsFor` in `src/wd-fdc.js`), so the 2 ms loop would
  matter. Using them would mean a second player beside `DdNoise`.

- **An AMX mouse on the Compact, as an option.** The justification: PMFS, the mouse driver on the Compact's and the
  PC 128 S's Welcome discs (a service ROM image the disc loads into sideways RAM, not one of the machine's ROMs),
  detects for itself whether the mouse on port B is wired as the Compact's or as the AMX's, and keeps which it found
  at &9448 (`notes/welcome-discs.md`, "It finds the wiring by itself"). A driver Acorn shipped with the Compact
  allowing for both ("(C)1986 PMF", not Acorn's own) suggests AMX mice were used on Compacts, so jsbeeb could offer
  the AMX wiring there as well as the Compact's own. Not now (the user's decision, 2026-12-05): fewer UI options is
  better, and the Compact is of minority interest. At present `hasAmxMouse` always gives the Compact its own mouse
  (see the mouse under Done).
  - **PMFS in jsbeeb's tests**, with it (folded in at the user's suggestion, 2026-12-06): an integration test could
    load PMFS (8K, from the Compact's Welcome disc) and check that it finds the Compact's wiring and, with both polls
    off, sees every count: the wiring checked against period software rather than documents. Worth having for the
    Compact's own mouse even if the AMX option is turned down; with the option, the same test would check PMFS
    finds the AMX's wiring on a Compact. PMFS would go into jsbeeb's repo for it. Offered 2026-12-05; not taken up.

## Related, not Compact work

- **b-em's kbdips byte.** Since stardot/b-em ab86484 (2025-04-22) b-em's model section has its tube byte as &80 OR
  the old 0, 1 or 2, then a keyboard DIP byte, then the tube's name. jsbeeb's `readBemModel` reads the name from the
  DIP byte on: as the name is the last thing in the section the over-long length still yields it, so current files
  import, but a DIP byte with bit 7 set (`kbdips` in b-em's config; 0 by default) would end the length early and
  garble the name, refusing the co-processor. A fix for every model, from `main`. Found 2026-12-05; on 2026-12-06
  the user chose to raise it now, as it is not Compact work. Checked on `main` (320a60b4): DIP byte &00 and &7F
  import, &80 gives "names no co-processor", &C5 and &FF "Unsupported b-em co-processor" with &8D before the name.
  No b-em release writes the byte (the newest GitHub pre-release is from January 2024). Raised by the user as
  [mattgodbolt/jsbeeb#2013](https://github.com/mattgodbolt/jsbeeb/issues/2013); its text is in
  `issues/b-em-kbdips-byte.md`.

## Still to check

- **A 3.5" drive's index with no disc** (also to raise as an issue, above): whether it gives index pulses with no
  disc is not known, as it takes its index from the spindle motor (jsbeeb's drive gives none, see the 3.5" drive
  under Done). The user has no drive for their Compact; a 3.5" drive on a Master 128's disc port could answer it.

Windows is out of this work (the user's decision, 2026-12-06): the gamepads are taken as checked by the Linux test,
and the user will look at Windows separately. The suite and the browser checks have run on macOS and Linux (the full
suite on Linux in about 5 minutes; README's Setting up says what that machine needs), and
`tools/gamepad-probe.mjs` was written to run on Windows too.
