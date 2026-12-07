Test the Master Compact's mouse against PMFS, the Welcome disc's own mouse driver

*Claude here, writing on behalf of real-life human Tom.*

The Compact's mouse (#2015, `CompactMouseWiring` in `src/amx-mouse.js`) has its wiring from documents: J.G. Harston's notes on mdfs.net, MAME's `bbcmc_mouse` and MOS 5.10's pin list, which agree. The tests check those lines and MOS 5.10's reading of them, but no period mouse driver runs in the suite.

The Compact's Welcome disc has one: **PMFS** ("PMFS 136, (C)1986 PMF", `$.WIMPS.R.PMFS`), an 8K service ROM that the disc's `$.Loader` loads into sideways RAM and the Welcome menu turns on with `*MOUSE`. It counts CB1 and CB2 edges on IRQ1V and gives the pointer in ADVAL(7) and ADVAL(8), and its buttons give keypresses. It also **works out the wiring for itself**: it reads the AMX's lines until it sees the Compact's direction lines move, and the Compact's button lines until it sees the AMX's, and keeps which it found at &9448 (0 the Compact's, 7 the AMX's). So a test can check jsbeeb's wiring against software Acorn shipped, not only against documents.

An integration test could load PMFS into a sideways RAM bank of the Compact, run `*MOUSE`, move the mouse a known number of counts each way and press each button, then check:

- the wiring PMFS found (&9448 is 0);
- ADVAL(7) and ADVAL(8) after each move, and the clamping at 0 to 1276 and 0 to 1020;
- the keys the buttons give (RETURN, TAB and soft key 0).

Both polls need turning off (`*FX16,0` for MOS 5.10's joystick poll, `*FX23` for PMFS's own) for every count to arrive. Either one reads port B, which clears a pending CB1 or CB2 flag before PMFS's interrupt handler sees it. With both on, as the Welcome menu runs, PMFS sees about 80% of the counts, presumably as a real Compact would.

PMFS would need adding to the repo (8K, or the whole Welcome disc). This has been tried outside jsbeeb's suite with a script that does the above on the emulated Compact, [`tools/pmfs-mouse-check.mjs` in tom-seddon/jsbeeb-work](https://github.com/tom-seddon/jsbeeb-work/blob/main/tools/pmfs-mouse-check.mjs), and every direction and button reads correctly.

Since PMFS reads either wiring, it suggests AMX mice were used on Compacts. If jsbeeb ever offers the AMX's wiring on the Compact (today `hasAmxMouse` always fits the Compact's own mouse), the same test would check that PMFS finds it.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
