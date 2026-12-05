#!/usr/bin/env python3
"""Lists, and optionally extracts, the files on an old-map ADFS disc image (S, M or L).

    python3 -I tools/adfs-extract.py files/CompactWelcome.adl              # list the catalogue
    python3 -I tools/adfs-extract.py files/CompactWelcome.adl -o out/dir   # and extract into out/dir

An .adl image interleaves its sides track by track (side 0 track 0, side 1 track 0, ...), where ADFS L numbers its
logical tracks 0 to 79 on side 0 and 80 to 159 on side 1; .ads and .adm images are in logical sector order. Each
extracted file gets a .inf beside it (name, load, exec and length in hex), as other BBC tools write them.
"""

import argparse
import os
import sys

SectorBytes = 256
SectorsPerTrack = 16
TrackBytes = SectorBytes * SectorsPerTrack
AdlTracksPerSide = 80
RootDirSector = 2
DirEntries = 47
DirEntryBytes = 26
DirHeaderBytes = 5
NameBytes = 10
Attributes = [(0, "R"), (1, "W"), (2, "L"), (3, "D"), (4, "E")]


def logical_image(raw, interleaved):
    if not interleaved:
        return raw
    image = bytearray(len(raw))
    for track in range(len(raw) // TrackBytes):
        side, physical = divmod(track, AdlTracksPerSide)
        source = (physical * 2 + side) * TrackBytes
        image[track * TrackBytes : (track + 1) * TrackBytes] = raw[source : source + TrackBytes]
    return bytes(image)


def little(data, offset, length):
    return int.from_bytes(data[offset : offset + length], "little")


def entry_name(raw):
    name = ""
    for byte in raw:
        byte &= 0x7F
        if byte in (0, 13):
            break
        name += chr(byte)
    return name


def safe_component(name):
    cleaned = "".join(c if c.isprintable() and c not in "/\\:" else "_" for c in name)
    return "_" + cleaned if cleaned in ("", ".", "..") else cleaned


def walk(image, sector, path, out_dir):
    base = sector * SectorBytes
    if image[base + 1 : base + 5] != b"Hugo":
        sys.exit(f"{path}: no directory at sector &{sector:X}")
    for index in range(DirEntries):
        entry = base + DirHeaderBytes + index * DirEntryBytes
        if image[entry] == 0:
            break
        name = entry_name(image[entry : entry + NameBytes])
        attributes = "".join(letter for bit, letter in Attributes if image[entry + bit] & 0x80)
        load, exec_, length = little(image, entry + 10, 4), little(image, entry + 14, 4), little(image, entry + 18, 4)
        start = little(image, entry + 22, 3)
        full = f"{path}.{name}"
        print(f"{full:40} {attributes:5} load={load:08X} exec={exec_:08X} len={length:06X} sector={start:X}")
        target = os.path.join(out_dir, safe_component(name)) if out_dir else None
        if "D" in attributes:
            if target:
                os.makedirs(target, exist_ok=True)
            walk(image, start, full, target)
        elif target:
            with open(target, "wb") as f:
                f.write(image[start * SectorBytes : start * SectorBytes + length])
            with open(target + ".inf", "w") as f:
                f.write(f"{full} {load:08X} {exec_:08X} {length:08X}\n")


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("image")
    parser.add_argument("-o", "--out", help="directory to extract into")
    args = parser.parse_args()
    with open(args.image, "rb") as f:
        raw = f.read()
    image = logical_image(raw, args.image.lower().endswith(".adl"))
    if args.out:
        os.makedirs(args.out, exist_ok=True)
    walk(image, RootDirSector, "$", args.out)


if __name__ == "__main__":
    main()
