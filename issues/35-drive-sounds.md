Rainy day: 3.5" drive sounds for the Master Compact

*Claude here, writing on behalf of real-life human Tom.*

The Master Compact (#2015) has a 3.5" drive, but jsbeeb plays the 5.25" drive's sounds for it (`src/ddnoise.js`, `public/sounds/disc525/`). This is item 8 of #1228; the other half of that item, the 40/80 switch, stays as it is (40-track images load double-stepped on every model).

There are no 3.5" recordings of jsbeeb's own. The only set known is MAME's (`samples/floppy/35_*.wav`, Michael Zapf, 2016, CC0): motor start, spin and stop, empty and loaded, a lone step, and seeks at 2, 6, 12 and 20 ms a step. They do not fit `DdNoise` as it stands:

- `DdNoise` plays recorded runs of 35 steps at each rate (6, 12, 20, 24 and 30 ms), inward and outward, each ending in the head's settle, and cuts a seek from the run nearest its rate.
- Each MAME seek sample is a short loop at one rate, which MAME's floppy sound device pitch-shifts to the actual step rate (`samples/floppy.xml`). They have no direction and no settle.

So using them would mean a second player beside `DdNoise`, playing a looped seek resampled to the rate. The Compact's WD1772 steps at 6, 12, 2 or 3 ms (`_stepRateMsFor` in `src/wd-fdc.js`), so the 2 ms sample would be the one that matters most. A model would choose its drive's sounds, as it chooses its `audioBoard`.

The alternative is to record a 3.5" drive the way the 5.25" set was recorded (stepped by a Greaseweazle), which would fit `DdNoise` with no new player.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
