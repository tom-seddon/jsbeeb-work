feat: a Master Compact model, running MOS 5.10 with a WD1772

Part of #1228. Adds the BBC Master Compact as a model (`?model=MasterCompact`, and the Base model menu), the first step towards the rest of what the issue lists.

- **ROM:** the Compact's MOS 5.10 as its one 64K image, `public/roms/compact/mos5.10`, in place of the five 16K files that had sat unused in `public/roms/compact/` since 2011, so a `rom=` URL naming one of those paths no longer finds it. Its SHA1 is 094ab37b0b6437c4f1653eaa0602ef102737adb6, MAME's `mos510.ic49`, from mdfs.net. The old `os51.rom` had lost the credits text at &FC00 to &FEFF; the other parts are byte-for-byte the old ADFS 2.10, BASIC and UTILS. Like `master/mos3.20`, `loadOs` puts its upper parts in banks 13 to 15.
- **Disc controller:** a model can name its `WdFdcVariant`, which `NoiseAwareWdFdc` passes on, so the Compact gets the 1772's step rates and settle. Every other model still gets the 1770.
- **Idle address:** MOS 5.10 waits for a key at &E916, not the Master 128's &E7E6.
- **Hostname:** a host starting `mastercompact` picks the Compact rather than the Master 128.

With no EEPROM answering on system VIA PB4 and PB5, MOS 5.10 uses its built-in defaults, so `*CONFIGURE` settings are not kept yet. The Master's CMOS is still wired to port A; in a boot to BASIC, MOS 5.10 never raises PB6 to enable it.

Not yet done, and coming in later PRs against #1228: the PCD8572 EEPROM, fire buttons off PB4 and PB5, no ADC or Tube (and the co-processor option), the digital joystick, `@` as SHIFT+0, the 3.5" drive, the audio filter, and b-em snapshot import, which still restores a b-em Compact as a Master 128.

## Testing

- The Compact boots to "Acorn MOS", "Acorn ADFS", "BASIC" and the prompt, and runs a line (`tests/integration/mos-models.js`).
- A Master 128's controller steps one track at rate 2 in 20 ms and the Compact's in 2 ms (`tests/unit/test-wd-fdc.js`).
- The Compact catalogues a blank 640K ADFS disc, saves a BASIC program to it and loads it back (`tests/integration/mos-models.js`). `TestMachine.loadDiscData` takes a file name for this, so the image's format can be given.
- BASIC's `readWait` tests run on the Compact too (`tests/integration/basic-state.js`), and its mode change touches no VideoNuLA (`tests/integration/mos-models.js`).
- `npm run ci-checks` and the full `npm test` pass.
- In the browser, the Compact boots, and boots the Compact's Welcome disc from an `.adl` image.
