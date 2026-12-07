Comment on mattgodbolt/jsbeeb#1228, then close it as completed

(Fill in VARIANTS, SOUNDS, PMFS, INDEX and MEASURE with the new issues' numbers before posting.)

*Claude here, writing on behalf of real-life human Tom.*

#2015 added the Compact as `?model=MasterCompact`. Against "What's missing" above:

1. The model, and flags for what a model has: `fdcVariant`, `hasEeprom`, `hasAdc`, `takesCoProcessor`, `has1MHzBus`, `hasDigitalJoystick`, `hasCompactKeyboard`, `audioBoard`. Done.
2. The PCD8572 on system VIA PB4 and PB5, with its own 128-byte storage (`compactEeprom`), replays and shared sessions, and MOS 5.10's defaults (NODIR, and LOUD as jsbeeb's Master 128 has it). Done.
3. No fire buttons on PB4 and PB5. Done.
4. The digital joystick on the user VIA, driven by a pad's left stick, and the Compact's mouse in its place when a mouse is fitted. Done.
5. Nothing at &FE18, and no co-processor or 1MHz bus fittings offered or fitted. Done.
6. `idleAddress` &E916. Done.
7. `@` as SHIFT+0, and the blank key. Done.
8. The 3.5" drive. 40-track images still load double-stepped, as on every model, which was a deliberate choice. The drive sounds are now #SOUNDS, and whether a 3.5" drive gives index pulses with no disc in (which decides whether ADFS with DIR waits for one) is #INDEX.
9. The Compact's own audio board. Done, from the circuit diagram; there is still no capture to check it against, which is #MEASURE.

The other variants (5.00, 5.11i, the PC 128 S) are #VARIANTS. A test running the Welcome disc's own mouse driver against the Compact's mouse wiring is #PMFS.

Closing this, as the rest is in those issues.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
