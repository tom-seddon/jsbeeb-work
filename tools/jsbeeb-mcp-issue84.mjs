const Work = "/Users/tom/claude/jsbeeb-work";
const Sdk = `${Work}/jsbeeb-mcp/node_modules/@modelcontextprotocol/sdk/dist/esm/client`;
const { Client } = await import(`${Sdk}/index.js`);
const { StdioClientTransport } = await import(`${Sdk}/stdio.js`);
const orig = (path) => `file://${Work}/acorn_mos_disassembly/orig/${path}`;
const client = new Client({ name: "issue84", version: "1" });
await client.connect(new StdioClientTransport({ command: "node", args: [`${Work}/jsbeeb-mcp/server.js`], stderr: "ignore" }));
async function raw(name, args) {
    const result = await client.callTool({ name, arguments: args });
    return { isError: !!result.isError, text: result.content.find((c) => c.type === "text")?.text ?? "" };
}
const lines = (t) => t.split("\n").filter((l) => l.trim());
const plainMaster = JSON.parse((await raw("create_machine", { model: "Master", wait_for_prompt: false })).text);
const cmos = JSON.parse((await raw("inspect_hardware", { session_id: plainMaster.session_id, device: "cmos" })).text);
console.log("Master CMOS:", JSON.stringify(cmos).slice(0, 300));
const m350 = {
    model: "Master",
    os: orig("350/mos.rom"),
    boot_timeout_secs: 10,
    bank_roms: [
        { bank: 15, rom: orig("350/utils.rom") },
        { bank: 9, rom: orig("350/dfs.2.45.rom") },
        { bank: 14, rom: orig("350/basic.4r32.rom") },
        { bank: 13, rom: orig("350/adfs.2.03.rom") },
    ],
};
const noCmos = await raw("create_machine", m350);
console.log("BASIC in 14, default CMOS:", noCmos.isError ? "ERROR " + noCmos.text : JSON.stringify(lines(JSON.parse(noCmos.text).boot_output.screenText)));
const value = Number(process.argv[2]);
const withCmos = await raw("create_machine", { ...m350, cmos: [{ byte: 5, value }] });
console.log(`BASIC in 14, byte 5 = &${value.toString(16)}:`, withCmos.isError ? "ERROR " + withCmos.text : JSON.stringify(lines(JSON.parse(withCmos.text).boot_output.screenText)));
if (!withCmos.isError) {
    const sid = JSON.parse(withCmos.text).session_id;
    await raw("type_input", { session_id: sid, text: "PRINT 6*7" });
    console.log("PRINT 6*7:", JSON.stringify(lines(JSON.parse((await raw("run_until_prompt", { session_id: sid })).text).screenText).slice(-2)));
}
console.log("=== errors");
for (const [label, args] of [
    ["Compact byte 128", { model: "MasterCompact", cmos: [{ byte: 128, value: 0 }] }],
    ["Master byte 50", { model: "Master", cmos: [{ byte: 50, value: 0 }] }],
    ["Master byte 49", { model: "Master", cmos: [{ byte: 49, value: 0 }], wait_for_prompt: false }],
    ["B", { model: "B-DFS1.2", cmos: [{ byte: 5, value: 0 }] }],
    ["Atom", { model: "Atom", cmos: [{ byte: 5, value: 0 }] }],
]) {
    const r = await raw("create_machine", args);
    console.log(label, r.isError ? "ERROR: " + r.text.slice(0, 200) : "ok");
}
await client.close();
