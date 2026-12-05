# The Welcome discs: what is on them, and their mouse software

Reference notes from looking through the Master Compact's and the Olivetti PC 128 S's Welcome discs for mouse code
(2026-12-05), for the Compact's mouse in jsbeeb (`notes/master-compact.md`). The user's images are in `files/`:
`CompactWelcome.adl` and `PC128SWelcome.adl`.

## The tools

- `tools/adfs-extract.py`: lists an old-map ADFS image's catalogue and extracts its files, each with a `.inf`.
- `tools/basic-detokenise.py`: lists a tokenised BASIC program.
- `tools/disassemble.mjs`: disassembles a file as 65C12 code with jsbeeb's own disassembler.
- `tools/pmfs-mouse-check.mjs`: runs PMFS on jsbeeb's emulated Compact with its mouse, headless, and reports what it
  reads (see below).

```sh
python3 -I tools/adfs-extract.py files/CompactWelcome.adl -o /tmp/compact
python3 -I tools/basic-detokenise.py /tmp/compact/WELCOME/Menu
node tools/disassemble.mjs /tmp/compact/WIMPS/R/PMFS 8000 8825 8844
node tools/pmfs-mouse-check.mjs files/CompactWelcome.adl
```

## The images

Both are 640K ADFS L, old map. ADFS L numbers its logical tracks 0 to 79 on side 0 and 80 to 159 on side 1; the
`.adl` files interleave the sides track by track (side 0 track 0, side 1 track 0, ...).

The two discs have the same layout: `$.!BOOT` (`*BASIC`, `*DIR $`, `*LIB LIBRARY`, `CHAIN"QLoader"`), `$.Loader`
(the WIMP setup below), `$.WELCOME.Menu` and its applications, games, graphics demos, tutorials and utilities,
`$.ADFSUTILS`, `$.LIBRARY` and `$.WIMPS`. The PC 128 S's has Italian text, and some different programs (View and
ViewSheet in `$.LIBRARY`, `ACCOUNT`, `SERPENT`, `ProdEstScr`; no Logotron Logo or ABC).

Programs that use the pointer: `$.WELCOME.Menu`, `$.WELCOME.APPLIC.TimPaint`, `$.WELCOME.UTILITIES.NewPanel`,
`$.ADFSUTILS.menu` and `$.WIMPS.P.crnw` (the WIMP file manager that `$.WIMPS.P.WLOAD` chains). They read the pointer
with ADVAL(7) and ADVAL(8), and a button with `GET=13` or `ADVAL(0) AND 7`. TimPaint reads ADVAL(9)=0 as a mouse,
and otherwise steers with the analogue ADVAL(1) and ADVAL(2).

## $.Loader

```
*SHADOW : MODE 1 : *LOAD MASTER FFFE3000
*DIR &.WI*.R
*SRLOAD PMFS 8000 5 Q           the pointer ROM
*SRLOAD SPRITER 8000 4 Q
*SRLOAD CLEAN_PAD A000 5 Q
*SRLOAD CLEAN_INDX 8000 6 Q
?&2A6=&82 : ?&2A5=&82           ROM types for banks 5 and 4
*DIGITAL                        the pointer from the digital joystick
*FX23                           the ROM polling semaphore back down
*SPRITE : *SLOAD WIMPSPR
*FX163,243,128                  PMFS's default pointer colours
*DIR &.WELCOME : MODE 0 : PAGE=&E00 : CHAIN"menu"
```

The Menu then does `*FX16,4` (turning MOS 5.10's joystick poll on), `*FX15,1`, and `*FX4,3` (the cursor keys as the
joystick). Its Device/Colour menu has Mouse (`*DIGITAL 0`, `*MOUSE`) and Joystick/Keys (`*MOUSE 0`, `*DIGITAL`).
Its waiting loops bracket themselves with `*FX22` and `*FX23`, so PMFS's poll runs only while they wait.

**With a mouse in the port, the opening screen's pointer is the mouse's wiring, not its movement.** The loader leaves
PMFS in `*DIGITAL` mode, steering by ADVAL(0)'s switches, and on a Compact the mouse is on the joystick's lines: X2
reads as up, Y2 as right, the middle button as left and the right button as down. A mouse at rest with X2 or Y2 low
holds the pointer going up or right, and moving it flicks those on and off. jsbeeb's mouse starts with both low, so
after boot the pointer goes to the top right (1276, 1020) and stays there. Choosing Device/Colour, Mouse
(`*DIGITAL 0`, `*MOUSE`) puts it back at (640, 512) and it then follows the mouse. A real Compact would do the same,
with its mouse resting wherever it last stopped.

## PMFS

"PMFS 136, (C)1986 PMF", `$.WIMPS.R.PMFS`, a service ROM run from sideways RAM. The Compact's copy is 8K (the last 2K
zero), the PC 128 S's a 6K build of the same version; their mouse code and wiring tables are the same. Addresses here
are the Compact's.

Commands (the table at &81F5, each name followed by its handler's address, high byte first):

| Command | Handler | Mode (&9031) |
| --- | --- | --- |
| `*KEYS` | &8293 | &20: the pointer from the cursor keys (`*FX4,2`) |
| `*DIGITAL` | &82AC | &40: from ADVAL(0)'s switches |
| `*JOYSTICK` | &82B3 | &80: from the analogue ADVAL(1) and ADVAL(2) |
| `*MOUSE`, `*TRACKERBALL` | &82BA | 0: from the quadrature lines, on interrupts |
| `*POINTER [0\|2]` | &838C | draws or removes the pointer (shadow screen) |
| `*TMAX x,y`, `*TSET x,y` | &8C0B, &8C48 | the pointer's limits; moves the pointer |
| `*SETPAL` | &80ED | sets the palette for the pointer's colours |

`*<mode> 0` turns PMFS off (&8267): it puts IRQ1V and BYTEV back and lowers the ROM polling semaphore. The first
`*<mode>` while it is off raises the semaphore (OSBYTE &16), points IRQ1V and BYTEV at it through extended vectors
(IRQ1V's handler &8825, BYTEV's &87C1), and sets the pointer to (640, 512).

For `*MOUSE` it also programs the user VIA: PCR's top nibble cleared (CB1 and CB2 interrupt on falling edges), ACR's
latching off, DDRB all inputs, and IER &98 (the CB1 and CB2 interrupts). For the other modes it disables those
interrupts (IER &18); the PC 128 S's build enables them in every mode.

Service calls: &04 (the commands), &07 (OSBYTE 163,243: the pointer's colours), &15 (the 100 Hz poll), &27 (reset).
Its code works on &9000 to &902F, but on each service call it sets its private workspace page (&0DF0 + its bank) to
&91, and it swaps &9000 to &902F with (that page + 3) * 256 + &40, so &9440 to &946F of its own bank, on entry to and
exit from each handler (10 bytes for the interrupt handler, 48 for the rest). So between calls the live values are at
&9440 onwards, and &9000 to &902F hold whatever was there before, unchanging. The mode (&9031) and the rest above
&902F are not swapped.

### Reading the mouse

The IRQ1V handler (&8825, then &8AC2) acts when IFR and IER share CB1 or CB2. Each CB1 edge moves X by 4, up if X2
is high and down if low; each CB2 edge moves Y the same way by Y2. X stays in 0 to 1276 and Y in 0 to 1020. It reads
port B to find X2 and Y2, which also clears the flags.

**It finds the wiring by itself** (&9008, live at &9448: &FF not yet found, 0 the Compact's, 7 the AMX's; the
tables at &8B65):

- The interrupt handler reads X2 and Y2 on PB0 and PB2 (the AMX's) until it sees PB3 and PB4 not both high, then on
  PB3 and PB4 (the Compact's).
- The buttons are read on PB0 to PB2 (the Compact's) until PB5 to PB7 are seen not all high, then on PB5 to PB7 (the
  AMX's).

On a Compact, PB3 and PB4 soon read low as the mouse moves, and PB5 to PB7 stay high (nothing drives them); on an AMX,
PB3 and PB4 stay high. So PMFS reads either mouse on either machine with no option.

BYTEV (&87C1) answers OSBYTE &80 for X = 5 to 8 with &9000 to &9007 (ADVAL(5) and ADVAL(6) the `*TMAX` limits,
ADVAL(7) and ADVAL(8) the pointer's X and Y) and X = 9 with the mode; anything else goes to the old BYTEV.

### The buttons

The poll (service call &15, &8A0F then &8A2D) reads the buttons in `*MOUSE` mode, and on a change that holds for two
polls puts a key into the keyboard buffer (OSBYTE &99): left RETURN, middle OSBYTE &DB's character (TAB), right &C0,
which OSBYTE 221's default expands as soft key 0. In `*DIGITAL` and `*JOYSTICK` modes it takes the buttons from
ADVAL(0)'s bits 0 and 1 instead (&8A63).

The Welcome programs also take a button from `ADVAL(0) AND 7`, which MOS 5.10 fills from PB0 (FIRE: the mouse's
left button) only while its joystick poll is on (`*FX16` nonzero). ADVAL(0)'s bits 1 to 3, MOS 5.10's mouse buttons,
are for a ROM answering service call &2C to fill, which PMFS does not.

### Lost counts

Both polls read port B: MOS 5.10's joystick poll (`readJoystickPort` in `src/mos.s65`, while `*FX16` is nonzero) and
PMFS's own (while the ROM polling semaphore is up). An edge that comes during the 100 Hz interrupt, before the read,
has its flag cleared before PMFS's IRQ1V handler sees it. Nothing on either disc turns the MOS's poll off; the Welcome
menu turns it on.

## On jsbeeb's emulated Compact

`tools/pmfs-mouse-check.mjs`, with the mouse (`hasAmxMouse`), loading PMFS as `$.Loader` does and running `*MOUSE`.
Both builds find the Compact's wiring, read every direction the right way, clamp at (0, 0) and (1276, 1020), give
ADVAL(9) 0, and turn the left, middle and right buttons into 13, 9 and soft key 0.

Counts seen out of moves of 100 left, 50 down, and 100 up and right together, given a count a millisecond (as a real
mouse's edges come, spread out; the tool's default), and, for the Compact's PMFS, each move at once (`--burst`):

| Polls | Compact's PMFS | PC 128 S's PMFS | Compact's, `--burst` |
| --- | --- | --- | --- |
| both on (`*FX16,4`), as the Welcome menu runs | 82, 43, 160 of 200 | 90, 45, 186 | 81, 42, 160 |
| the MOS's alone (`*FX16,4`, `*FX23`) | 100, 50, 189 | 100, 50, 196 | 93, 47, 190 |
| PMFS's alone (`*FX16,0`) | 90, 45, 178 | 91, 50, 191 | 90, 45, 178 |
| both off (`*FX16,0`, `*FX23`) | 100, 50, 200 | 100, 50, 200 | 100, 50, 200 |

At 60 Hz with 5 counts an event (a browser's mousemove at a moderate speed), the Compact's PMFS loses about 6% with
both polls on, all of it to its own poll.

So how jsbeeb's `AmxMouse` paces a move (it steps through what it is given as fast as the software clears the flags,
a step every 32 µs) makes little difference: spreading the counts out loses about as many. The loss comes from where
the reads fall in the 100 Hz interrupt, which is the software's own timing: an edge after the interrupt starts (when
PMFS's IRQ1V handler has already looked at the flags) and before a read of port B is lost. MOS 5.10's read comes early
in the interrupt and loses few; PMFS's comes later. A real Compact running the Welcome menu presumably loses about as
many, which with PMFS's pointer (an absolute position from relative counts) shows only as the pointer moving less
than the mouse.
