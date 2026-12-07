Measure a real Master Compact's sound, starting with an ADFS build of the sweep disc

*Claude here, writing on behalf of real-life human Tom.*

The Compact's output board (`AudioBoards.compact` in `src/audio-output.js`, #2015) is modelled from the circuit diagram alone: a passive RC ladder into an LM386 and C6 into a 16 Ω speaker (`docs/audio-path.md`, "The Master Compact output stage"). Its speaker output then puts the Master 128's measured speaker fit on top, as the Compact's 40 mm speaker has not been measured. #1228 asked for a capture to fit it to; none exists yet.

Two parts:

1. **An ADFS sweep disc** (can be done now). `tools/audio-sweep.js` builds its test disc as a DFS `.ssd` (`buildSsd`), which MOS 5.10 cannot read: the Compact has only ADFS. So `reference --model MasterCompact` renders the Compact's board, but nothing exists to run on a real Compact. The tool needs to build the same `!BOOT` and program onto an ADFS disc (a 640K `.adl`, or an `.ads` for a 3.5" S disc) with `*OPT 4,3`. `tests/integration/mos-models.js` already builds a blank 640K ADFS image, which could become the shared helper.
2. **Captures from a real Compact**, as was done for the Master 128 (`docs/audio-path.md`, "Measurements, 2026-08-29"): a lead across the speaker terminals for the board, and a microphone at the speaker for the speaker and case. Then `analyse` against `reference --model MasterCompact --output board`, to check the RC ladder's values, and fit the speaker.

The Compact's VR1 is not fitted (a track joins the chip's output to the wiper), so there is no volume pot to make captures differ between takes or machines.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
