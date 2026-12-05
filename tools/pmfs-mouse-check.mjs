#!/usr/bin/env node
// Runs PMFS, the pointer ROM on the Master Compact's Welcome disc, on jsbeeb's emulated Compact with its mouse, headless,
// and reports what it reads: the pointer (ADVAL(7) and ADVAL(8)) after moves of a known number of counts, its clamping,
// the wiring it chose, and the keys its buttons give. It loads PMFS as $.Loader does and runs *MOUSE, then repeats the
// moves with MOS 5.10's joystick poll (*FX16) and PMFS's own poll (the ROM polling semaphore, *FX22/*FX23) on and off,
// to show the counts each loses. See notes/welcome-discs.md.
//
// A move goes to the mouse as host mouse events would: by default a count every millisecond, as a real mouse's edges
// come spread out; --event-hz and --counts-per-event give other rates, and --burst gives each move to the mouse at once
// (which jsbeeb's mouse then steps through as fast as the software clears its flags).
//
//   node tools/pmfs-mouse-check.mjs                       # files/CompactWelcome.adl
//   node tools/pmfs-mouse-check.mjs files/PC128SWelcome.adl
//   node tools/pmfs-mouse-check.mjs --event-hz 60 --counts-per-event 5
//
// Needs `npm ci` in jsbeeb/. Takes a minute or so.

import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

import { AmxButtons } from "../jsbeeb/src/amx-mouse.js";
import { TestMachine } from "../jsbeeb/src/test-machine.js";
import { screenLines } from "../jsbeeb/tests/integration/helpers.js";

const RepoDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const { values: options, positionals } = parseArgs({
    allowPositionals: true,
    options: {
        "event-hz": { type: "string", default: "1000" },
        "counts-per-event": { type: "string", default: "1" },
        burst: { type: "boolean", default: false },
    },
});
const disc = positionals[0] ?? path.join(RepoDir, "files", "CompactWelcome.adl");
const eventHz = Number(options["event-hz"]);
const countsPerEvent = Number(options["counts-per-event"]);
if (!(eventHz > 0 && countsPerEvent > 0)) throw new Error("--event-hz and --counts-per-event must be positive numbers");

const PmfsBank = 5;
// PMFS works on &9000 to &902F but keeps them at &9440 to &946F between calls (its workspace page, which it sets to
// &91, + 3), swapping the two on each service call and interrupt: there the live wiring byte is.
const PmfsLiveWorkspace = 0x9440 - 0x8000;
const WiringOffset = PmfsLiveWorkspace + 0x08;
const StepsPerCount = 4;
const UnitsPerCount = 4;
const Wirings = { 0: "the Compact's", 7: "the AMX's", 0xff: "not yet found" };

// Silence TestMachine's progress lines.
const log = console.log;
console.log = () => {};

async function bootWithPmfs(pollCommands) {
    const machine = new TestMachine("MasterCompact", { hasAmxMouse: true });
    await machine.initialise();
    await machine.runUntilInput(10);
    machine.loadDiscData(readFileSync(disc), disc);
    // As $.Loader, then *MOUSE as the Welcome menu's Device/Colour, Mouse does.
    const commands = ["*MOUNT 0", "*DIR $.WIMPS.R", `*SRLOAD PMFS 8000 ${PmfsBank} Q`, `?&2A${PmfsBank + 1}=&82`];
    for (const line of [...commands, "*MOUSE", ...pollCommands, "NEW"]) {
        await machine.type(line);
        await machine.runUntilInput(20);
    }
    return machine;
}

async function printed(machine, expression) {
    await machine.type("CLS");
    await machine.runUntilInput(10);
    await machine.type(`PRINT ${expression}`);
    await machine.runUntilInput(10);
    return screenLines(machine).at(-2).trim();
}

async function pointer(machine) {
    return (await printed(machine, 'ADVAL(7);",";ADVAL(8)')).split(",").map(Number);
}

async function move(machine, dxCounts, dyCounts) {
    const { amxMouse } = machine.processor;
    const { cyclesPerSecond } = machine.model;
    const events = options.burst ? 1 : Math.ceil(Math.max(Math.abs(dxCounts), Math.abs(dyCounts)) / countsPerEvent);
    let [sentX, sentY] = [0, 0];
    for (let event = 1; event <= events; event++) {
        const [x, y] = [Math.round((dxCounts * event) / events), Math.round((dyCounts * event) / events)];
        amxMouse.move((x - sentX) * StepsPerCount, (y - sentY) * StepsPerCount);
        [sentX, sentY] = [x, y];
        await machine.runFor(Math.round(cyclesPerSecond / eventHz));
    }
    await machine.runFor(cyclesPerSecond);
}

const polls = [
    { name: "both polls on (as the Welcome menu runs)", commands: ["*FX16,4"] },
    { name: "MOS 5.10's poll alone", commands: ["*FX16,4", "*FX23"] },
    { name: "PMFS's poll alone", commands: ["*FX16,0"] },
    { name: "both polls off", commands: ["*FX16,0", "*FX23"] },
];
const moves = [
    [-100, 0],
    [0, -50],
    [100, 100],
];

const pacing = options.burst ? "each move at once" : `${countsPerEvent} count(s) at ${eventHz} Hz`;
log(`PMFS from ${disc}, moves given ${pacing}`);
for (const { name, commands } of polls) {
    const machine = await bootWithPmfs(commands);
    const start = await pointer(machine);
    const results = [];
    let [x, y] = start;
    for (const [dx, dy] of moves) {
        await move(machine, dx, dy);
        const [nx, ny] = await pointer(machine);
        const counted = Math.abs(nx - x) / UnitsPerCount + Math.abs(ny - y) / UnitsPerCount;
        results.push(`${counted} of ${Math.abs(dx) + Math.abs(dy)}`);
        [x, y] = [nx, ny];
    }
    const wiring = machine.processor.romBank(PmfsBank)[WiringOffset];
    log(`${name} (${commands.join(" ")}): from ${start}, counts seen ${results.join(", ")}; wiring ${Wirings[wiring]}`);
}

const machine = await bootWithPmfs([]);
await move(machine, 1000, 1000);
const high = await pointer(machine);
await move(machine, -1000, -1000);
log(`clamped at ${high} and ${await pointer(machine)}`);
log(`ADVAL(9), the mode: ${await printed(machine, "ADVAL(9)")}`);

// Right gives &C0, which OSBYTE 221 (default 1) expands as soft key 0.
for (const line of ["*KEY0 F0", "10 REPEAT:K=INKEY(0):IF K>=0 PRINT K", "20 UNTIL FALSE", "CLS"]) {
    await machine.type(line);
    await machine.runUntilInput(10);
}
await machine.type("RUN");
const second = machine.model.cyclesPerSecond;
for (const [name, buttons] of Object.entries(AmxButtons)) {
    await machine.runFor(second / 5);
    const before = screenLines(machine).length;
    machine.processor.amxMouse.setButtons(buttons);
    await machine.runFor(second / 5);
    machine.processor.amxMouse.setButtons(0);
    await machine.runFor(second / 5);
    log(`${name} button: keys ${screenLines(machine).slice(before).join(" ")}`);
}
