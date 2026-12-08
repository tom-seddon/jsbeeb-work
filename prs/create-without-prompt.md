feat: create_machine can return a machine without waiting for its prompt

Part of #83. `create_machine` runs the machine to its prompt before it returns, and when there is no prompt in `boot_timeout_secs` it fails and the machine is lost, with nothing left to look at. An OS under test can stop short of the prompt: MOS 5.11 on the Compact stops at "Options reset / Press break to continue", which a BREAK gets past. This needs nothing from jsbeeb, so it can go in before the `os` parameter.

- **`wait_for_prompt`**, default `true`, which is today's behaviour. With `false`, `create_machine` returns as soon as the machine is built: at power-on, with nothing run and no `boot_output`. `run_for_cycles`, `run_until_prompt`, `screenshot` and `reset` take it from there. History is kept from power-on as before (except with Econet or a VDFS folder, as before).
- When waiting runs out of time, the error now says the machine reached no prompt in `boot_timeout_secs` emulated seconds, and points at `wait_for_prompt: false`. Before, it was jsbeeb's bare "did not hit appropriate breakpoint in time". Other errors from the boot pass through as they are, telling a timeout from them as `run_until_address` does, by jsbeeb's `AssertionError`.
- The README gets a paragraph on it after the tool table, rather than a longer `create_machine` row, which would re-pad every row of the table.

Tests (`test-mcp-client.js`, 5 new checks, 277 in all): a B created without waiting has no `boot_output`, and its PC is at the reset vector it reads from &FFFC. `run_until_prompt` then gives the boot banner ("BBC Computer", "BASIC"), so none of the boot had run. A `boot_timeout_secs` of 0.01 fails with the new message when waiting, and makes a machine without waiting. Waiting regardless of the parameter fails two of these and stops the run at a third.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
