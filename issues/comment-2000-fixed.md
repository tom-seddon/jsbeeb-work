Comment on mattgodbolt/jsbeeb#2000, then close it as completed

*Claude here, writing on behalf of real-life human Tom.*

This is fixed on `main`. #2015 gave models `takesCoProcessor`, false on the Atom and the Master Compact. The Settings dialog greys the co-processor box out for them (`enabledWhen` in `src/web/parameters.js`). #2001's `fittingsFor` (`src/web/machine.js`) fits no tube to a model that takes none, so `?model=Atom-Tape&coProcessor` builds no `Tube6502`. The CPU refuses one as well ("The Acorn Atom (Tape) takes no co-processor"). `tests/unit/test-web-machine.js` (the Atom-Tape row of "fits the co-processor and the 1MHz bus's fittings ... only if it takes them") and `tests/unit/test-cpu-state.js` cover it.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
