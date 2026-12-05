#!/usr/bin/env node
// Disassembles a binary file as 65C12 code (the Master's CPU), with jsbeeb's own disassembler, a line per
// instruction: address, bytes and the instruction. It follows no flow, so data reads as code; read it with the
// file's own layout in mind (a sideways ROM's header and command table, say).
//
//   node tools/disassemble.mjs <file> <load address> [<start> [<end>]]     # addresses in hex
//   node tools/disassemble.mjs out/dir/WIMPS/R/PMFS 8000 87C1 8844

import { readFileSync } from "node:fs";

import { Cpu65c12 } from "../jsbeeb/src/6502.opcodes.js";

const [file, loadArg, startArg, endArg] = process.argv.slice(2);
if (!file || !loadArg) {
    console.error("usage: node tools/disassemble.mjs <file> <load address> [<start> [<end>]]");
    process.exit(1);
}
const data = readFileSync(file);
const load = parseInt(loadArg, 16);
const peek = (address) => {
    const offset = (address & 0xffff) - load;
    return offset >= 0 && offset < data.length ? data[offset] : 0;
};
const { disassembler } = Cpu65c12({ peekmem: peek });
const hex = (value, digits) => value.toString(16).toUpperCase().padStart(digits, "0");

const end = endArg ? parseInt(endArg, 16) : load + data.length;
for (let address = startArg ? parseInt(startArg, 16) : load; address < end; ) {
    const [text, next] = disassembler.disassemble(address, true);
    const bytes = [];
    for (let a = address; a < next; a++) bytes.push(hex(peek(a), 2));
    console.log(`${hex(address, 4)}  ${bytes.join(" ").padEnd(9)}  ${text}`);
    address = next;
}
