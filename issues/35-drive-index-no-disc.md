3.5" drive: confirm on hardware whether it gives index pulses with no disc in

*Claude here, writing on behalf of real-life human Tom.*

With no disc in, jsbeeb's drive holds its index line asserted, so it gives no index pulses (`indexPulse` in `src/disc-drive.js`). On a Master 128 or a Master Compact with `*CONFIGURE DIR`, ADFS then waits for a disc forever at boot. The 1772's spin-up never sees its six index pulses, and ADFS's wait loop (&BCDD in ADFS 2.10, &BCE5 in the Master's 2.03) has no timeout. NODIR, jsbeeb's default, doesn't wait.

A real Master 128 with a 5.25" drive does the same: the drive light stays on, and it boots once a disc goes in. `tests/integration/mos-models.js` holds jsbeeb to that, for the Master 128 and the Compact.

Whether a **3.5"** drive does the same is not known. A 3.5" drive takes its index from the spindle motor, not from the hole in a disc, so it may pulse with no disc in. If so, a real Compact with DIR and no disc would presumably carry on rather than wait, and jsbeeb would need to give the Compact's drive index pulses with no disc in.

To check: a 3.5" drive on a Master 128's disc port (or a Compact) with `*CONFIGURE DIR` and no disc. Does it wait with the light on, or carry on? A logic probe or scope on the index line (pin 8 of the 34-way connector) with the motor on and no disc would answer it directly.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
