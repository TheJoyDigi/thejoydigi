/* Live gate verification for the hosted Wedding Stationery Builder.
   Drives real chrome-headless-shell over CDP against the LIVE site.
   Phase 1 (always): reach the finish screen via the sample flow, click
   download, assert the gate dialog opens, enter an UNUSED pool code
   (derived in memory, never printed), assert the no-match error and
   that no PDF downloads.
   Phase 2 (only when env WSB_TEST_CODE is set): fresh profile, enter
   that code, assert the gate closes and the suite PDF downloads.
   Usage: node test-live-gate.mjs <downloadDir> */
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";

/* Minimal shim over Node's built-in WebSocket with the .on() shape the
   CDP plumbing below was written against. */
class WS {
  constructor(url) { this.inner = new WebSocket(url); }
  on(ev, fn) {
    if (ev === "open") this.inner.addEventListener("open", () => fn());
    if (ev === "message") this.inner.addEventListener("message", (e) => fn(String(e.data)));
  }
  send(s) { this.inner.send(s); }
  close() { try { this.inner.close(); } catch {} }
}
const { deriveCode } = await import("../../supabase-codes/scripts/generate-pool.mjs");

const SITE = "https://thejoydigi.com/havenhostkit/wedding-stationery/";
const DL = process.argv[2];
const CHROME = "/home/hatch/workspace/.tmp/cft/chrome-headless-shell-linux64/chrome-headless-shell";
const PORT = 9341;
const ledger = readFileSync(new URL("../../../hidden_files/codes-ledger-private.md", import.meta.url), "utf8");
const SECRET = ledger.match(/POOL_SECRET: ([0-9a-f]{64})/)[1];
const UNUSED_CODE = deriveCode(SECRET, 199); // pool index 199: never assigned in this test
const TEST_CODE = process.env.WSB_TEST_CODE || null;

const results = [];
const ok = (name, cond, extra) => { results.push([name, !!cond, extra || ""]); console.log((cond ? "  ok  " : "FAIL  ") + name + (extra ? " :: " + extra : "")); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function getJSON(p) {
  return new Promise((res, rej) => http.get({ host: "127.0.0.1", port: PORT, path: p },
    (r) => { let d = ""; r.on("data", (c) => d += c); r.on("end", () => res(JSON.parse(d))); }).on("error", rej));
}
let seq = 0; const pending = new Map(); let ws;
function send(method, params, sessionId) {
  const id = ++seq;
  return new Promise((res, rej) => { pending.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params: params || {}, sessionId })); });
}
/* Proxy credentials come from the environment (never printed); Chrome
   cannot take them in --proxy-server, so answer its auth challenges
   over CDP instead. */
const proxyAuth = (() => {
  try {
    const u = new URL(process.env.https_proxy || process.env.HTTPS_PROXY || "");
    return u.username ? { username: decodeURIComponent(u.username), password: decodeURIComponent(u.password || "") } : null;
  } catch { return null; }
})();

async function runPhase(label, codeToEnter, expectUnlock) {
  const profile = "/tmp/wsb-live-" + label + "-" + Date.now();
  const dlDir = path.join(DL, label);
  fs.mkdirSync(dlDir, { recursive: true });
  const chrome = spawn(CHROME, ["--remote-debugging-port=" + PORT, "--user-data-dir=" + profile,
    "--proxy-server=http://hatch-egress-proxy:3128",
    "--no-sandbox", "--disable-gpu", "--no-first-run", "--window-size=1100,1500", "about:blank"],
    { stdio: ["ignore", "ignore", "pipe"] });
  chrome.stderr.on("data", () => {});
  const consoleErrors = [];
  try {
    let ver = null;
    for (let i = 0; i < 30 && !ver; i++) { try { ver = await getJSON("/json/version"); } catch { await sleep(400); } }
    if (!ver) throw new Error("chrome did not start");
    ws = new WS(ver.webSocketDebuggerUrl);
    await new Promise((res) => ws.on("open", res));
    ws.on("message", (m) => {
      const msg = JSON.parse(m);
      if (msg.id && pending.has(msg.id)) { const p = pending.get(msg.id); pending.delete(msg.id); msg.error ? p.rej(new Error(JSON.stringify(msg.error))) : p.res(msg.result); }
      if (msg.method === "Fetch.authRequired" && proxyAuth) {
        send("Fetch.continueWithAuth", { requestId: msg.params.requestId,
          authChallengeResponse: { response: "ProvideCredentials", username: proxyAuth.username, password: proxyAuth.password } }, msg.sessionId).catch(() => {});
      }
      if (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error") consoleErrors.push("console error");
      if (msg.method === "Runtime.exceptionThrown") consoleErrors.push("page exception");
    });
    const target = await send("Target.createTarget", { url: SITE });
    const sess = await send("Target.attachToTarget", { targetId: target.targetId, flatten: true });
    const S = (m, p) => send(m, p, sess.sessionId);
    await S("Page.enable", {}); await S("Runtime.enable", {});
    if (proxyAuth) await S("Fetch.enable", { handleAuthRequests: true });
    await send("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: dlDir });
    await S("Page.navigate", { url: SITE });
    await sleep(6000);
    const ev = async (expr) => { const r = await S("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true }); return r.result ? r.result.value : undefined; };

    ok(label + ": page loaded with builder", /Wedding Stationery Builder/.test(await ev(`document.title + document.body.textContent.slice(0,200)`) || ""));
    ok(label + ": gate config enabled", await ev(`!!(window.WSB_GATE && window.WSB_GATE.enabled === true)`));
    await ev(`document.getElementById("sample-fill").click()`);
    await sleep(600);
    for (let i = 0; i < 8; i++) {
      if (await ev(`!!document.getElementById("download")`)) break;
      await ev(`document.getElementById("next") && document.getElementById("next").click()`);
      await sleep(550);
    }
    ok(label + ": finish screen download button reached", await ev(`!!document.getElementById("download")`));
    await ev(`document.getElementById("download").click()`);
    await sleep(700);
    ok(label + ": gate dialog opened on download", await ev(`!document.getElementById("gate").hidden`));
    ok(label + ": no PDF before code", fs.readdirSync(dlDir).filter((f) => f.endsWith(".pdf")).length === 0);
    await ev(`(() => { const i = document.getElementById("gate-code"); i.value = ${JSON.stringify(codeToEnter)}; i.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
    await ev(`document.getElementById("gate-unlock").click()`);
    await sleep(3500);
    if (!expectUnlock) {
      const err = await ev(`document.getElementById("gate-error").textContent`);
      ok(label + ": unused code rejected with no-match message", /does not match/i.test(err || ""), err || "");
      ok(label + ": gate still open after bad code", await ev(`!document.getElementById("gate").hidden`));
      ok(label + ": still no PDF after bad code", fs.readdirSync(dlDir).filter((f) => f.endsWith(".pdf")).length === 0);
    } else {
      let pdf = null;
      for (let i = 0; i < 30 && !pdf; i++) { await sleep(500); const f = fs.readdirSync(dlDir).filter((x) => x.endsWith(".pdf")); if (f.length) pdf = f[0]; }
      ok(label + ": gate closed after assigned code", await ev(`document.getElementById("gate").hidden`));
      ok(label + ": suite PDF downloaded after unlock", !!pdf, pdf || "none");
      ok(label + ": unlock token stored", await ev(`!!localStorage.getItem("wsb-unlocked-v1")`));
    }
    ok(label + ": zero console errors", consoleErrors.length === 0, consoleErrors.join("; "));
  } finally {
    try { ws && ws.close(); } catch {}
    chrome.kill("SIGKILL");
  }
}

await runPhase("blocked", UNUSED_CODE, false);
if (TEST_CODE) await runPhase("unlock", TEST_CODE, true);
else console.log("phase 2 skipped: WSB_TEST_CODE not set");
const failed = results.filter((r) => !r[1]).length;
console.log(`\n${results.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
