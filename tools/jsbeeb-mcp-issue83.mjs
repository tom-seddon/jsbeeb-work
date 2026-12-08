// jsbeeb-mcp#83's "done when" cases, through a fresh jsbeeb-mcp server, with the MOS images in
// acorn_mos_disassembly/orig. Run with: node tools/jsbeeb-mcp-issue83.mjs
const Work = new URL("..", import.meta.url).pathname.replace(/\/$/, "");
const Sdk = `${Work}/jsbeeb-mcp/node_modules/@modelcontextprotocol/sdk/dist/esm/client`;
const { Client } = await import(`${Sdk}/index.js`);
const { StdioClientTransport } = await import(`${Sdk}/stdio.js`);

const orig = (path) => `file://${Work}/acorn_mos_disassembly/orig/${path}`;
const client = new Client({ name: "issue83", version: "1" });
await client.connect(
    new StdioClientTransport({ command: "node", args: [`${Work}/jsbeeb-mcp/server.js`], stderr: "ignore" }),
);

async function call(name, args) {
    const result = await client.callTool({ name, arguments: args });
    const text = result.content.find((c) => c.type === "text")?.text ?? "";
    if (result.isError) throw new Error(`${name}: ${text}`);
    try {
        return JSON.parse(text);
    } catch {
        return text;
    }
}
const lines = (text) => text.split("\n").filter((line) => line.trim());
async function basicLine(session_id, line) {
    await call("type_input", { session_id, text: line });
    return lines((await call("run_until_prompt", { session_id })).screenText).slice(-2, -1)[0]?.trim();
}
function report(label, value) {
    console.log(`${value ? "PASS" : "FAIL"} ${label}`);
}

// MOS 3.50 on the Master.
const m350 = await call("create_machine", {
    model: "Master",
    os: orig("350/mos.rom"),
    bank_roms: [
        { bank: 15, rom: orig("350/utils.rom") },
        { bank: 9, rom: orig("350/dfs.2.45.rom") },
        { bank: 12, rom: orig("350/basic.4r32.rom") },
        { bank: 13, rom: orig("350/adfs.2.03.rom") },
    ],
});
console.log("3.50 boot:", JSON.stringify(lines(m350.boot_output.screenText)), "idle", m350.idle_address.toString(16));
const boot350 = m350.boot_output.screenText;
report(
    "3.50 banner: ACORN MOS, Acorn 1770 DFS, BASIC",
    /acorn mos/i.test(boot350) && boot350.includes("Acorn 1770 DFS") && boot350.includes("BASIC"),
);
report("3.50 PRINT ~?&E7B2 is 24", (await basicLine(m350.session_id, "PRINT ~?&E7B2")) === "24");

// save_state, restore_state, reset and history on it.
const sid = m350.session_id;
await basicLine(sid, "A%=42");
const { state_id } = await call("save_state", { session_id: sid });
await basicLine(sid, "A%=7");
await call("restore_state", { session_id: sid, state_id });
report("3.50 restore_state puts A% back to 42", (await basicLine(sid, "PRINT A%")) === "42");
const history = await call("history", { session_id: sid });
console.log("3.50 history:", JSON.stringify(history).slice(0, 200));
const back = await call("step_back", { session_id: sid });
report("3.50 step_back steps back", typeof back === "object" && back !== null);
await call("reset", { session_id: sid, hard: true });
const afterReset = await call("run_until_prompt", { session_id: sid });
report("3.50 a power-on reset boots it again", /acorn mos/i.test(afterReset.screenText));
report("3.50 and it still types", (await basicLine(sid, "PRINT ~?&E7B2")) === "24");
await call("destroy_machine", { session_id: sid });

// MOS 5.00 on the Compact, with 5.10's ADFS and BASIC.
const compactBanks = (version) => [
    { bank: 15, rom: orig(`${version}/utils.rom`) },
    { bank: 13, rom: orig("510/adfs.2.10.rom") },
    { bank: 14, rom: orig("510/basic.4.rom") },
];
const c500 = await call("create_machine", {
    model: "MasterCompact",
    os: orig("500/mos.rom"),
    bank_roms: compactBanks("500"),
});
console.log("5.00 boot:", JSON.stringify(lines(c500.boot_output.screenText)), "idle", c500.idle_address.toString(16));
report("5.00 boots to BASIC", c500.boot_output.screenText.includes("BASIC"));
report("5.00 PRINT ~?&E916 is 24", (await basicLine(c500.session_id, "PRINT ~?&E916")) === "24");
await call("destroy_machine", { session_id: c500.session_id });

// MOS 5.11 on the Compact: without the EEPROM's &B2 it stops short of the prompt.
const c511 = await call("create_machine", {
    model: "MasterCompact",
    os: orig("511/mos.rom"),
    bank_roms: compactBanks("511"),
    wait_for_prompt: false,
});
console.log("5.11 created without waiting:", JSON.stringify(c511));
await call("run_for_cycles", { session_id: c511.session_id, cycles: 4_000_000, clear: false });
const stopped = await call("run_for_cycles", { session_id: c511.session_id, cycles: 1 });
console.log("5.11 at power-on:", JSON.stringify(lines(stopped.output?.screenText ?? JSON.stringify(stopped))));
await call("reset", { session_id: c511.session_id, hard: false });
const after511 = await call("run_until_prompt", { session_id: c511.session_id });
console.log("5.11 after BREAK:", JSON.stringify(lines(after511.screenText)));
report("5.11 PRINT ~?&E917 is 24 after a BREAK", (await basicLine(c511.session_id, "PRINT ~?&E917")) === "24");
await call("destroy_machine", { session_id: c511.session_id });

// MOS 5.11 given &B2 in the EEPROM's last byte boots straight to BASIC.
const c511b2 = await call("create_machine", {
    model: "MasterCompact",
    os: orig("511/mos.rom"),
    bank_roms: compactBanks("511"),
    cmos: [{ byte: 127, value: 0xb2 }],
});
console.log("5.11 with &B2:", JSON.stringify(lines(c511b2.boot_output.screenText)));
report(
    "5.11 with &B2 boots straight to BASIC",
    c511b2.boot_output.screenText.includes("BASIC") && !c511b2.boot_output.screenText.includes("Options reset"),
);
report("5.11 PRINT ~?&E917 is 24", (await basicLine(c511b2.session_id, "PRINT ~?&E917")) === "24");

await client.close();
