/* Real app screenshots for the listing images, from the shipped app on
   file:// in headless Chrome with a fresh profile:
   - app-form.png: the couple step with exactly three fields filled with
     the sample couple's data (names and date), live cover preview beside
   - app-look-clean.png: the look screen (style + cover gallery)
   Usage: node shoot_app.js <appDir> <outDir> */
const fs = require("fs");
const path = require("path");
const http = require("http");
const { spawn } = require("child_process");
const WebSocket = require("/home/hatch/workspace/.tmp/cdptest/node_modules/ws");
const APP = path.resolve(process.argv[2]), OUT = path.resolve(process.argv[3]);
const CHROME = "/home/hatch/workspace/.tmp/cft/chrome-headless-shell-linux64/chrome-headless-shell";
const PORT = 9343;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const getJSON = (p) => new Promise((res, rej) => http.get({ host: "127.0.0.1", port: PORT, path: p },
  (r) => { let d = ""; r.on("data", (c) => d += c); r.on("end", () => res(JSON.parse(d))); }).on("error", rej));
let seq = 0; const pending = new Map(); let ws;
const send = (method, params, sessionId) => new Promise((res, rej) => {
  const id = ++seq; pending.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params: params || {}, sessionId }));
});
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const chrome = spawn(CHROME, ["--remote-debugging-port=" + PORT, "--user-data-dir=" + path.join(require("os").homedir(), "workspace/.tmp/wdb-shoot-" + Date.now()),
    "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--window-size=1440,1000", "about:blank"], { stdio: "ignore" });
  try {
    let ver = null;
    for (let i = 0; i < 50 && !ver; i++) { try { ver = await getJSON("/json/version"); } catch (e) { await sleep(200); } }
    ws = new WebSocket(ver.webSocketDebuggerUrl, { maxPayload: 512 * 1024 * 1024 });
    await new Promise((r) => ws.on("open", r));
    ws.on("message", (d) => { const m = JSON.parse(d); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(JSON.stringify(m.error))) : p.res(m.result); } });
    const { targetId } = await send("Target.createTarget", { url: "file://" + path.join(APP, "index.html") });
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    const S = (m, p) => send(m, p, sessionId);
    await S("Page.enable"); await S("Runtime.enable");
    await S("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1000, deviceScaleFactor: 2, mobile: false });
    await sleep(2500);
    const ev = async (e) => (await S("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true })).result.value;
    const shot = async (name) => { await sleep(1300); const r = await S("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(path.join(OUT, name), Buffer.from(r.data, "base64")); console.log("shot", name); };
    await shot("app-look-clean.png");
    await ev(`document.getElementById("next").click()`);
    await sleep(800);
    for (const [k, v] of [["partner1", "Maya Chen"], ["partner2", "Jordan Ellis"], ["wedding_date", "Saturday, June 12, 2027"]]) {
      await ev(`(() => { const el = document.getElementById("in-${k}"); el.value = ${JSON.stringify(v)}; el.dispatchEvent(new Event("input", { bubbles: true })); })()`);
    }
    await ev(`document.activeElement && document.activeElement.blur()`);
    await shot("app-form.png");
    // field boxes (CSS px; the screenshot is at deviceScaleFactor 2) for the listing callouts
    const rects = await ev(`JSON.stringify(["partner1","partner2","wedding_date"].map((k) => { const r = document.getElementById("in-" + k).getBoundingClientRect(); return { k, x: r.left, y: r.top, w: r.width, h: r.height }; }))`);
    fs.writeFileSync(path.join(OUT, "app-form.rects.json"), rects);
  } finally { try { ws.close(); } catch (e) {} chrome.kill("SIGKILL"); }
})().catch((e) => { console.error(e); process.exit(1); });
