b-em snapshot import misreads the co-processor's name in snapshots from current b-em

Since stardot/b-em@ab86484 (April 2025, "Issue#244: enable model-specific keyboard DIPs"), b-em's model section has changed after its six model flag bytes (`model_savestate` in b-em's `src/model.c`). The tube byte that follows now has bit 7 set (&80 for no co-processor, &81 for the model's own, &82 for one selected), and a keyboard DIP byte (`kbdips`) comes next, before the co-processor's name. Before, the tube byte was 0, 1 or 2, with the name straight after.

`readBemTubeName` in `src/bem-snapshot.js` still reads the old layout. It takes any tube byte but 0 as "fitted", &80 included, and reads the name's length from the DIP byte. b-em's lengths are 7-bit varints whose last byte has bit 7 set, so what happens depends on the DIP byte:

- **Bit 7 clear** (b-em's default DIP byte is 0): the length runs on into the real length byte and comes out far too long, but the name is the last thing in the section, so the slice still gives the name. These import correctly.
- **&80**: the length is 0 and the name empty, so the import fails with "Corrupt b-em snapshot: it holds co-processor state but names no co-processor".
- **&81 to &FF**: the real length byte becomes part of the name, so the import fails with `Unsupported b-em co-processor "6502 External"`, with an unprintable &8D before the name.

With no co-processor the &80 tube byte makes it read a name that is not there, which does no harm, as there is no co-processor state to go with it.

Checked against `main` (320a60b4) with BEMSNAP3 files built to b-em's layout, a BBC B with a 6502 co-processor:

| Model section | Result |
| --- | --- |
| tube byte 1, then the name (before April 2025) | imports |
| &81, DIP byte &00 or &7F, then the name | imports |
| &81, DIP byte &80, then the name | "names no co-processor" |
| &81, DIP byte &C5 or &FF, then the name | "Unsupported b-em co-processor" |

It is unlikely to bite: no b-em release writes the DIP byte yet (the newest pre-release on GitHub is from January 2024), only builds from b-em's master branch, and bit 7 set needs a `kbdips` setting in b-em's config (bit 7 is the link for keyboard column 2). A snapshot with a co-processor is needed as well.

The fix is to read the tube byte as b-em's `model_loadstate` does: when bit 7 is set, skip the DIP byte, which jsbeeb has no keyboard links to apply to; then a name follows if the low bits are 1 or 2.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
