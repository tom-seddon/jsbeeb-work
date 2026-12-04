# Master Compact: status and open items

Work on [mattgodbolt/jsbeeb#1228](https://github.com/mattgodbolt/jsbeeb/issues/1228), on the branch
`claude/master-compact-model` in `jsbeeb/` (pushed to the fork, tom-seddon/jsbeeb). The PR's title and body are in
`prs/master-compact-model.md`; its "Not yet done" list is the short public form of the open items below.

**The PR is opened only once every open item is done** (the user's decision): until then each item lands on the
branch as more commits, pushed to the fork for CI, and moves from "Not yet done" into the body. Every push to an open
PR, and the opening itself, goes through jsbeeb's local review loop (`.claude/skills/local-review`).

The user starts a fresh session for each item. When one is done:

- Commit it on `claude/master-compact-model` (when the user asks), run the full suite, and push to the fork; pushes
  before the PR opens need no local review.
- Move it from "Open items" to "Done" here, and from "Not yet done" into the body in `prs/master-compact-model.md`,
  with what its tests show under Testing.
- Commit this repo with the new `jsbeeb` pointer, and push it.
- Merge `main` into the branch when it has moved on; never rebase the branch, which is pushed.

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
  `tools/gamepad-probe.mjs`, for the Windows check.
  - The first design (D-pad or left stick, and A, all driving the Compact's joystick with the 0.15 dead zone the key
    mappings use) read correctly in ADVAL(0) to ADVAL(2) (switched mode, `*FX190,32`: left &10, down &20, up &40,
    right &80, FIRE &01) in both browsers, but in Chrome the left stick came to rest at about +0.2, holding DOWN for
    about 35 seconds, and pushes that strayed 0.2 off their axis read as diagonals. That led to the present design.
  - The present design, in Chrome: each direction and diagonal reads as it should, a push straying up to 0.49 off its
    axis reads as one direction, the stick's click gives FIRE (&41 with up), the stick settles at under 0.11 and
    holds nothing, and the D-pad, A, B, X, Y, Start and the right stick leave the joystick alone.
  - On the Model B (Chrome), the sticks drive ADVAL(1) to ADVAL(4), clicking them sets ADVAL(0) bits 0 and 1, and A
    is RETURN alone.

## Open items

Roughly in the order they are worth doing.

1. **A mouse on the joystick port.** The Compact supports a three-button quadrature mouse there (the user's note),
   the same kind of thing as the AMX mouse though probably wired differently. jsbeeb's AMX mouse
   (`src/amx-mouse.js`) is a user-port peripheral on the user VIA, where the joystick port is too, so it can
   hopefully be reused with the Compact's wiring. At present an AMX mouse fitted to the Compact takes the joystick's
   place on the user VIA, with the AMX's wiring.
   - The wiring, from https://mdfs.net/Info/Comp/BBC/Mouse/ (J.G. Harston; **unverified**, as the page says), as the
     user VIA sees it: the same clocks as the AMX, CB1 X and CB2 Y, but different data bits.

     | User VIA | AMX (jsbeeb's model) | Compact / Marconi |
     | -------- | -------------------- | ----------------- |
     | CB1      | X axis               | X axis            |
     | CB2      | Y axis               | Y axis            |
     | PB0      | X direction          | Left button       |
     | PB1      |                      | Middle button     |
     | PB2      | Y direction          | Right button      |
     | PB3      |                      | X direction       |
     | PB4      |                      | Y direction       |
     | PB5      | Left button          |                   |
     | PB6      | Middle button        |                   |
     | PB7      | Right button         |                   |

   - Software to test it with, from the same page (not yet downloaded): `Mouse.zip` (a `*MOUSE` driver, also as a
     relocatable sideways ROM), `DFS224+Mse` and `DFS229+Mse` (DFS images for the Master and Master Compact with a
     mouse driver), and `MouseTest`, a BASIC program showing the readings. After `*MOUSE ON`, ADVAL(7) and ADVAL(8)
     are the position and ADVAL(9) the buttons (%rml, set if pressed); it also answers the AMX OSWORD 64. Real Compact
     mouse software would be a better test, if any can be found.
2. **Keyboard.** `@` is SHIFT+0 on the Compact; check its layout for other differences.
3. **The 3.5" drive.** At present the Compact uses jsbeeb's 5.25" drive: it needs the 3.5" drive's own sounds.
   - **Disc image formats need discussing with the user before this starts.** Which formats the 3.5" drive takes,
     and under which extensions, is not settled. Note that `.ads` is the usual extension for sector dumps of ADFS S
     discs, which are 40 tracks, so it does not simply mean a 3.5" disc.
   - With no disc, jsbeeb's drive holds the index line asserted, so it gives no index pulses
     (`src/disc-drive.js`, `indexPulse`). With `*CONFIGURE DIR` and no disc, ADFS then waits for ever: the 1772's
     spin-up never sees six pulses, and ADFS's wait loop (&BCDD in ADFS 2.10, &BCE5 in the Master's 2.03) has no
     timeout. The user saw a real Master 128 with a 5.25" drive do the same (drive light on, boots when a disc goes in),
     and `tests/integration/mos-models.js` pins that for both models. NODIR, the default, does not wait.
   - Whether a 3.5" drive gives index pulses with no disc is not known: it takes its index from the spindle motor.
     The user has no drive for their Compact; a 3.5" drive on a Master 128's disc port could answer it.
4. **The audio filter** the Compact's sound output has.
5. **b-em snapshot import** still restores a b-em Compact as a Master 128.
6. **EEPROM after a hard reset.** A hard reset part way through an EEPROM access leaves the chip where it was on the
   bus, so the first access after may go wrong (a real power cycle clears it). The fix is to idle the chip on a hard
   reset, which means passing `hard` through `Cpu6502.resetPeripherals` to the system VIA. Found by local review;
   stated in the PR body.
7. **The date.** MOS 5.10 has no clock chip and fakes a date; Y2K behaviour was left for later.
8. **Other Compact variants**, if wanted.

## Settings that do apply to the Compact

From the user, so these stay offered on the Compact:

- **Econet:** the Compact supports it. The EEPROM takes the station number in byte 0, as the Master's CMOS does.
- **RS-423:** an optional upgrade for its owner to fit, so RS-423 text-to-speech applies.

## Related, not Compact work

- **Auto-boot after loading a disc.** Loading a disc from the page resets the machine but may not boot it: seen with
  the Welcome disc on the Compact, and reported on a Model B too. SHIFT+BREAK by hand boots it, and jsbeeb's headless
  `MachineSession.autoboot` boots the Compact (it needs SHIFT held 10 to 20 frames; the page holds it about 1,050 ms).
  So the suspect is the page's path from a load to holding SHIFT, perhaps the typist abandoning the held SHIFT when
  `processor.resetsAndLoads` changes (`src/typist.js`), or a disc opened from the user's own files taking a different
  path from the built-in list. Proposed as a separate investigation; not started.

## Still to check

- **Gamepads on Windows:** the gamepad support (the BBC's, and the Compact's joystick) is checked on Linux (see Done);
  Windows remains a longer-term goal. `tools/gamepad-probe.mjs` was written to run there but has not yet been.
- **Windows:** the suite and the browser checks have been run on macOS and Linux (the full suite passes on Linux in
  about 5 minutes; README's Setting up says what that machine needs). The user will test on Windows once the
  Compact work is done, not before.
