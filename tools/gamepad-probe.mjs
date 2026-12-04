#!/usr/bin/env node
// Opens jsbeeb in a visible browser, running a BASIC program that shows the joystick ADVALs, and logs on each
// change the first gamepad as the browser reports it next to what the emulated machine sees. Run it, press the pad's
// controls in the browser window it opens (a pad shows only after a button is pressed there), and read the log.
//
//   node tools/gamepad-probe.mjs                              # the Master Compact, in Chrome
//   node tools/gamepad-probe.mjs --browser firefox --model B
//   node tools/gamepad-probe.mjs --url http://localhost:5173/  # a server that is already up, rather than its own
//   node tools/gamepad-probe.mjs --help
//
// Chrome is driven by Playwright, from jsbeeb's own node_modules (so `npm ci` there first), and is the installed
// Google Chrome. Firefox is the installed one too, which Playwright cannot drive, so it is driven over WebDriver
// BiDi with a fresh profile. Without --url the probe starts jsbeeb's Vite dev server itself, on its own port.
// Ctrl+C, or closing the browser, stops it.

import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

const DefaultJsbeebDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "jsbeeb");
const ServerHost = "127.0.0.1";
const DefaultServerPort = 5174;
const FirefoxBidiPort = 9333;
const PollIntervalMs = 100;
const ServerTimeoutMs = 60000;

const DefaultFirefox =
    {
        win32: path.join(process.env.ProgramFiles ?? "C:\\Program Files", "Mozilla Firefox", "firefox.exe"),
        darwin: "/Applications/Firefox.app/Contents/MacOS/firefox",
    }[process.platform] ?? "firefox";

// The Compact's JoystickLines (jsbeeb/src/digital-joystick.js), by bit.
const JoystickLineNames = ["fire", "left", "down", "up", "right"];

const { values: options } = parseArgs({
    options: {
        model: { type: "string", default: "MasterCompact" },
        browser: { type: "string", default: "chrome" },
        url: { type: "string" },
        port: { type: "string", default: String(DefaultServerPort) },
        minutes: { type: "string", default: "20" },
        "jsbeeb-dir": { type: "string", default: DefaultJsbeebDir },
        firefox: { type: "string", default: DefaultFirefox },
        help: { type: "boolean", default: false },
    },
});

if (options.help) {
    console.log(`Usage: node tools/gamepad-probe.mjs [options]

  --model NAME       the jsbeeb model to open (default MasterCompact); the Compact's program sets switched mode
  --browser NAME     chrome or firefox (default chrome)
  --url URL          use the jsbeeb server already at URL, rather than starting one
  --port N           the port for the server the probe starts (default ${DefaultServerPort})
  --minutes N        stop after this long (default 20)
  --jsbeeb-dir DIR   the jsbeeb checkout (default ${DefaultJsbeebDir})
  --firefox PATH     Firefox's executable (default ${DefaultFirefox})`);
    process.exit(0);
}
if (!["chrome", "firefox"].includes(options.browser))
    fail(`--browser must be chrome or firefox, not ${options.browser}`);

const jsbeebDir = path.resolve(options["jsbeeb-dir"]);
const isCompact = options.model === "MasterCompact";
const program = [
    isCompact ? "10 *FX190,32" : "10 REM",
    "20 CLS",
    "30 REPEAT",
    '40 PRINT TAB(0,1);"ADVAL(0) &";~(ADVAL(0) AND &FF);"   "',
    '50 PRINT TAB(0,2);"ADVAL(1) ";ADVAL(1);"     "',
    '60 PRINT TAB(0,3);"ADVAL(2) ";ADVAL(2);"     "',
    ...(isCompact
        ? []
        : ['62 PRINT TAB(0,4);"ADVAL(3) ";ADVAL(3);"     "', '64 PRINT TAB(0,5);"ADVAL(4) ";ADVAL(4);"     "']),
    '70 PRINT TAB(0,6);"INKEY    ";INKEY(0);"     "',
    "80 UNTIL FALSE",
].join("\n");

// Evaluated in the page; returns a JSON string, which both drivers bring back as a plain value.
const StateExpression = `(() => {
    const p = window.processor;
    if (!p || !(p.video?.frameCount > 50)) return "null";
    const pad = [...navigator.getGamepads()].find(Boolean);
    const rows = [];
    for (let row = 1; row < 7; row++) {
        let text = "";
        for (let col = 0; col < 40; col++) {
            const c = p.readmem(0x7c00 + row * 40 + col) & 0x7f;
            text += c >= 32 && c < 127 ? String.fromCharCode(c) : " ";
        }
        rows.push(text.trim().replace(/ +/g, "="));
    }
    return JSON.stringify({
        pad: pad && {
            id: pad.id,
            mapping: pad.mapping,
            buttons: pad.buttons.flatMap((b, i) => (b.pressed ? [i] : [])),
            axes: pad.axes.map((a) => Math.round(a * 100) / 100),
        },
        lines: p.digitalJoystick ? p.digitalJoystick.lines : null,
        screen: rows.filter(Boolean),
    });
})()`;

const cleanups = [];
let stopping = false;

function fail(message) {
    console.error(`gamepad-probe: ${message}`);
    process.exit(1);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForHttp(url, isAlive) {
    const deadline = Date.now() + ServerTimeoutMs;
    for (;;) {
        try {
            if ((await fetch(url)).ok) return;
        } catch {
            // not up yet
        }
        if (!isAlive()) throw new Error(`the server for ${url} exited before it answered`);
        if (Date.now() > deadline) throw new Error(`nothing answered at ${url} within ${ServerTimeoutMs / 1000} s`);
        await sleep(250);
    }
}

async function startServer() {
    const vite = path.join(jsbeebDir, "node_modules", "vite", "bin", "vite.js");
    if (!existsSync(vite)) throw new Error(`no ${vite}: is ${jsbeebDir} a jsbeeb checkout with npm ci run in it?`);
    const url = `http://${ServerHost}:${options.port}/`;
    // Node itself rather than npm, which is npm.cmd on Windows, so the kill reaches the server.
    const server = spawn(process.execPath, [vite, "--host", ServerHost, "--port", options.port, "--strictPort"], {
        cwd: jsbeebDir,
        stdio: "ignore",
    });
    let exited = false;
    server.on("exit", () => (exited = true));
    cleanups.push(async () => {
        if (!exited) server.kill();
    });
    await waitForHttp(url, () => !exited);
    return url;
}

async function openChrome(url) {
    const { chromium } = await import(
        pathToFileURL(path.join(jsbeebDir, "node_modules", "@playwright", "test", "index.mjs")).href
    );
    const browser = await chromium.launch({
        channel: "chrome",
        headless: false,
        args: ["--autoplay-policy=no-user-gesture-required"],
    });
    cleanups.push(() => browser.close());
    const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
    page.on("pageerror", (error) => console.log("page error:", error.message));
    await page.goto(url);
    return {
        state: async () => JSON.parse(await page.evaluate(StateExpression)),
        isAlive: () => browser.isConnected(),
    };
}

async function connectBidi(port, isAlive) {
    for (let attempt = 0; ; attempt++) {
        try {
            return await new Promise((resolve, reject) => {
                const socket = new WebSocket(`ws://${ServerHost}:${port}/session`);
                socket.onopen = () => resolve(socket);
                socket.onerror = () => reject(new Error("no answer"));
            });
        } catch (error) {
            if (!isAlive() || attempt > 150) throw new Error(`could not reach Firefox's BiDi port: ${error.message}`);
            await sleep(200);
        }
    }
}

async function openFirefox(url) {
    if (path.isAbsolute(options.firefox) && !existsSync(options.firefox))
        throw new Error(`no Firefox at ${options.firefox}; give its path with --firefox`);
    const profile = mkdtempSync(path.join(os.tmpdir(), "gamepad-probe-firefox-"));
    const firefox = spawn(
        options.firefox,
        ["--new-instance", "--no-remote", "--profile", profile, `--remote-debugging-port=${FirefoxBidiPort}`],
        { stdio: "ignore" },
    );
    let exited = false;
    const exit = new Promise((resolve) => firefox.on("exit", resolve)).then(() => (exited = true));
    firefox.on("error", (error) => {
        exited = true;
        console.error(`gamepad-probe: could not start ${options.firefox}: ${error.message}`);
    });

    const ws = await connectBidi(FirefoxBidiPort, () => !exited);
    let nextId = 1;
    const pending = new Map();
    ws.onmessage = (event) => {
        const message = JSON.parse(event.data);
        const waiter = pending.get(message.id);
        if (!waiter) return;
        pending.delete(message.id);
        if (message.type === "error") waiter.reject(new Error(`${message.error}: ${message.message}`));
        else waiter.resolve(message.result);
    };
    ws.onclose = () => {
        for (const waiter of pending.values()) waiter.reject(new Error("Firefox closed the connection"));
        pending.clear();
    };
    const send = (method, params) =>
        new Promise((resolve, reject) => {
            const id = nextId++;
            pending.set(id, { resolve, reject });
            ws.send(JSON.stringify({ id, method, params }));
        });

    cleanups.push(async () => {
        if (!exited) {
            await Promise.race([send("browser.close", {}).catch(() => {}), sleep(2000)]);
            await Promise.race([exit, sleep(5000)]);
            if (!exited) firefox.kill();
            await Promise.race([exit, sleep(2000)]);
        }
        rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
    });

    await send("session.new", { capabilities: {} });
    const { contexts } = await send("browsingContext.getTree", {});
    const context = contexts[0].context;
    await send("browsingContext.navigate", { context, url, wait: "complete" });
    return {
        state: async () => {
            const { result, exceptionDetails } = await send("script.evaluate", {
                expression: StateExpression,
                target: { context },
                awaitPromise: false,
            });
            if (exceptionDetails) throw new Error(exceptionDetails.text);
            return JSON.parse(result.value);
        },
        isAlive: () => !exited,
    };
}

function describe(state, padShown) {
    const parts = [];
    if (state.pad) {
        if (!padShown) console.log(`pad: "${state.pad.id}", mapping "${state.pad.mapping || "(none)"}"`);
        parts.push(`buttons=[${state.pad.buttons.join(",")}]`, `axes=[${state.pad.axes.join(",")}]`);
    } else {
        parts.push("no pad yet");
    }
    if (state.lines !== null) {
        const held = JoystickLineNames.filter((_, bit) => state.lines & (1 << bit));
        parts.push(`joystick=${held.join("+") || "-"}`);
    }
    return `${parts.join(" ")} | ${state.screen.join(" ")}`;
}

async function stop(code) {
    if (stopping) return;
    stopping = true;
    for (const cleanup of cleanups.reverse()) await cleanup().catch(() => {});
    process.exit(code);
}

process.on("SIGINT", () => stop(0));

let browser = null;
try {
    const baseUrl = options.url ?? (await startServer());
    const query = new URLSearchParams({ model: options.model, embedBasic: program, autotype: "RUN\n" });
    const url = `${baseUrl}?${query.toString().replace(/\+/g, "%20")}`;
    browser = options.browser === "firefox" ? await openFirefox(url) : await openChrome(url);
    console.log(`opened ${options.model} in ${options.browser} at ${baseUrl}`);
    while ((await browser.state()) === null) await sleep(200);
    console.log("running: press a button on the pad in that window, then the controls to check; Ctrl+C stops");

    let last = "";
    let padShown = false;
    const deadline = Date.now() + Number(options.minutes) * 60000;
    while (!stopping && Date.now() < deadline && browser.isAlive()) {
        const state = await browser.state();
        const line = describe(state, padShown);
        padShown ||= !!state.pad;
        if (line !== last) {
            console.log(new Date().toISOString().slice(11, 23), line);
            last = line;
        }
        await sleep(PollIntervalMs);
    }
    await stop(0);
} catch (error) {
    // Closing the browser's window is a way to stop.
    if (browser && !browser.isAlive()) await stop(0);
    if (!stopping) {
        console.error(`gamepad-probe: ${error.message}`);
        await stop(1);
    }
}
