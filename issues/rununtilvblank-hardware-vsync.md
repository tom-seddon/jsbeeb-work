TestMachine's runUntilVblank could wait for the video's vsync rather than an address in the OS

`TestMachine.runUntilVblank()` waits for the PC to reach the model's `vsyncAddress`: the first instruction of its MOS's vsync interrupt handler. Only the BBC B models have one: &DD15 for OS 1.20, &DCEC for the US MOS and &DF12 for MOS 0.10. On every Master model and the Atom it throws "runUntilVblank does not know this ...'s OS". The new `os` option (`TestMachine`'s and `MachineSession`'s) makes this happen on a B too, when a B is given an OS image, even its own; any other OS might keep other code at that address. The handler is also reached only when the OS takes the vsync interrupt, so a program that turns interrupts off, or doesn't use the OS's handler, makes it wait until the 10M-cycle timeout runs out.

jsbeeb already has a breakpoint for vsync that doesn't depend on the OS: the `vsync` kind in `src/breakpoints.js` fires before the first instruction after vsync starts. It reads `video.beamPosition().inVSync`, which both the 6845 video and the Atom's 6847 provide. If `runUntilVblank` waited for that instead, it would work on every model and with any OS. `vsyncAddress` could then be removed from the models.

Things to check:

- **Where it stops.** It would stop as vsync starts, a few cycles before the CPU takes the interrupt and enters the handler. `teletext.js` and `screen-address.js` use `runUntilVblank` only to step a frame at a time. The video calls `flyback()` as vsync starts, so a frame those tests capture would be ready by the time it stopped. `mos-models.js` checks that it stops at each B MOS's handler address, so those tests would need to check something else, such as the vsync itself, or the handler being entered soon after.
- **The Atom.** It has never been able to use `runUntilVblank`, so this would need a test on the Atom.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
