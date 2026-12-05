fix: load .ads images as the ADFS S discs they are

`.ads` is the usual extension for a sector dump of an ADFS S disc (40 tracks, one side, 160K), but `guessDiscTypeFromName` sent it to the SSD loader, so it went in as a DFS disc and `*ADFS` waited for ever on it. It now has its own disc type, which loads it with the ADFS loader.

- **Layout:** an S disc is the one ADFS size written at 40 tracks, so an `.ads` is laid out double spaced, logical track N at physical 2N, as a 40 track SSD is, and the drive steps twice. Its name is the evidence, as the free space map is not read (`docs/disc-track-layouts.md`). An image holding data past where 40 tracks reach, the DFS rule's own check, is laid out contiguously instead; padding past them is ignored, as images are routinely padded. The drive bay's load note says which.
- **The ADFS loader** now honours `expandTo80` for this. It ignores zero padding past a layout's last track and refuses data there, rather than refusing any image longer than the layout, so an `.adf`, `.adm` or `.adl` padded with zeros past its size now loads where it was refused. They never ask for the 40 track layout, so are otherwise laid out as before.
- **A misnamed image:** an M disc saved as `.ads`, with its files in the first 160K, loads as 40 tracks, so it reads but a save past sector 640 fails to find its track. The name is trusted over the free space map, which nothing reads.
- **Archives and drops:** an `.ads` in a zip, or dropped, is taken for a disc, and `public/discs/.gitignore` ignores `.ads` as it does the other image types.
- **Blank discs:** a blank `.ads`, which only a `local:` URL such as `?disc1=local:x.ads` asks for (the media window's New disc makes an `.ssd` for any format without a catalogue name), is 160K. Like the other ADFS formats it keeps no changes.
- **Old snapshots:** a state saved with an `.ads` in a drive restores it onto the ADFS surface it now loads as, rather than the DFS one it was saved with; that load was unusable anyway.

The new rule was not tried against a corpus with `tools/sniff-disc-layout.js`, which reads only DFS and HFE images; the layout doc notes that the Stairway to Hell archive's ADFS images include no S disc.

## Testing

- Unit tests: an `.ads` is laid out as 40 tracks with its note, one padded past 40 tracks likewise, and one with data past them as 80 tracks with its note; a blank one is 160K; one dropped on its own opens as itself. The ADFS loader puts a 40 track disc's tracks on every other physical track, with the logical track in each sector's header and the tracks between unformatted, ignores padding past them and refuses data there.
- An S disc formatted by ADFS 2.10 in jsbeeb: on a Master Compact (from the Compact branch, with this change applied, headless), `*FORMAT 0 S` formatted a blank `.ads`, 40 tracks, verified, and a program was saved to it. That disc's sectors, written out as an `.ads` file and loaded from it, give `*CAT` and `LOAD` and `RUN` headless on a Master 128 and on the Compact. Without this change the Master 128's `*ADFS` hangs on the same file. This shows jsbeeb reads an S disc ADFS wrote; no `.ads` from elsewhere was to hand.
- In the built page, in Chrome: `?model=Master&disc1=` that `.ads` shows it in drive 0 as 40 track, says the drive switched to 40 track, and `*ADFS`, `*CAT` and `CHAIN"PROG"` list and run the program.
- `npm run test:unit` and `npm run ci-checks` pass.

The second and third commits fix and tidy the first before it lands, so squashing on merge keeps the changelog to one entry.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
