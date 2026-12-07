# CLAUDE.md

This repo holds tools for jsbeeb work, with the fork tom-seddon/jsbeeb as the submodule `jsbeeb/`. See README.md.

- Work on jsbeeb happens in `jsbeeb/`, on a `claude/` branch, following `jsbeeb/CLAUDE.md`. Read it before
  changing anything there.
- Run jsbeeb's full suite with `tools/agentbox-run.sh` rather than locally where `ssh agentbox` works (the user's
  Mac laptop): about 2.5 minutes against 22. It force-pushes a snapshot to `claude/agentbox-run` on the fork, which
  the user has agreed to. One run at a time. On other machines run the suite locally (about 5 minutes on the user's
  Linux desktop); README's Setting up covers a fresh clone.
- Push jsbeeb branches to the fork (`origin`) over SSH. The user's `gh` token cannot open pull requests or post
  comments on mattgodbolt/jsbeeb: give them a prefilled compare link
  (`https://github.com/mattgodbolt/jsbeeb/compare/main...tom-seddon:jsbeeb:<branch>?quick_pull=1&title=...&body=...`)
  and draft any comments for them to post. End each drafted comment, on its own line after a blank line, with
  `🤖 Generated with [Claude Code](https://claude.com/claude-code)`. Leave out the "Claude here, writing on behalf
  of ..." first line that `jsbeeb/CLAUDE.md` asks for: that rule is for Matt's account, and from the user's the
  signature line and the posting account make it clear (the user's decision, 2026-12-07).
- Commit in `jsbeeb/` only when the user asks. When a jsbeeb commit is wanted here too, commit the new submodule
  pointer in this repo as well.
- Work on jsbeeb-mcp happens in `jsbeeb-mcp/` (the fork tom-seddon/jsbeeb-mcp), on a `claude/` branch, following
  `jsbeeb-mcp/CLAUDE.md` (Conventional Commits). It runs on `jsbeeb/` through a link that `npm ci` and `npm install`
  undo: README's "jsbeeb-mcp" says how to put it back. Pushing, PRs, drafted comments and commits go as for jsbeeb
  above, with mattgodbolt/jsbeeb-mcp as the upstream.
- `acorn_mos_disassembly/` is a submodule for reference (the MOS's source): read it, but make no changes or commits
  there from this repo.
- Each line of work keeps its status and open items in `notes/`, so an agent on another machine can pick it up: the
  Master Compact's are in `notes/master-compact.md`, jsbeeb-mcp's in `notes/jsbeeb-mcp.md`. Read the one for the
  work in hand first, and keep it current as items are done or found.
