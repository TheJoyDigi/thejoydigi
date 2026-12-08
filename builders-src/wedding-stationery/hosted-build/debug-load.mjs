import http from "node:http";
import { spawn } from "node:child_process";
const CHROME = "/home/hatch/workspace/.tmp/cft/chrome-headless-shell-linux64/chrome-headless-shell";
const PORT = 9342;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function getJSON(p) { return new Promise((res, rej) => http.get({ host: "127.0.0.1", port: PORT, path: p }, (r) => { let d = ""; r.on("data", (c) => d += c); r.on("end", () => res(JSON.parse(d))); }).on("error", rej)); }
class WS { constructor(u) { this.inner = new WebSocket(u); } on(ev, fn) { if (ev === "open") this.inner.addEventListener("open", () => fn()); if (ev === "message") this.inner.addEventListener("message", (e) => fn(String(e.data))); } send(s) { this.inner.send(s); } close() { try { this.inner.close(); } catch {} } }
let seq = 0; const pending = new Map(); let ws;
function send(method, params, sessionId) { const id = ++seq; return new Promise((res, rej) => { pending.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params: params || {}, sessionId })); }); }

const chrome = spawn(CHROME, ["--remote-debugging-port=" + PORT, "--user-data-dir=/tmp/wsb-dbg-" + Date.now(),
  "--proxy-server=" + process.env.https_proxy, "--no-sandbox", "--disable-gpu", "--no-first-run", "about:blank"],
  { stdio: ["ignore", "ignore", "pipe"] });
chrome.stderr.on("data", (d) => process.stdout.write("[chrome] " + d.toString().slice(0, 200)));
let ver = null;
for (let i = 0; i < 30 && !ver; i++) { try { ver = await getJSON("/json/version"); } catch { await sleep(400); } }
ws = new WS(ver.webSocketDebuggerUrl);
await new Promise((res) => ws.on("open", res));
const failures = [];
ws.on("message", (m) => {
  const msg = JSON.parse(m);
  if (msg.id && pending.has(msg.id)) { const p = pending.get(msg.id); pending.delete(msg.id); msg.error ? p.rej(new Error(JSON.stringify(msg.error))) : p.res(msg.result); }
  if (msg.method === "Fetch.authRequired") { const u = new URL(process.env.https_proxy); send("Fetch.continueWithAuth", { requestId: msg.params.requestId, authChallengeResponse: { response: "ProvideCredentials", username: decodeURIComponent(u.username), password: decodeURIComponent(u.password) } }, msg.sessionId).catch(() => {}); }
  if (msg.method === "Network.loadingFailed") failures.push(JSON.stringify(msg.params).slice(0, 220));
  if (msg.method === "Network.responseReceived") console.log("resp:", msg.params.response.status, msg.params.response.url.slice(0, 110));
});
const target = await send("Target.createTarget", { url: "about:blank" });
const sess = await send("Target.attachToTarget", { targetId: target.targetId, flatten: true });
const S = (m, p) => send(m, p, sess.sessionId);

await S("Page.enable", {}); await S("Runtime.enable", {}); await S("Network.enable", {});
await S("Page.navigate", { url: "https://thejoydigi.com/havenhostkit/wedding-stationery/" });
await sleep(9000);
const ev = async (expr) => { const r = await S("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true }); return r.result ? r.result.value : undefined; };
console.log("href:", await ev(`location.href`));
console.log("title:", await ev(`document.title`));
console.log("readyState:", await ev(`document.readyState`));
console.log("body head:", JSON.stringify((await ev(`document.body ? document.body.textContent.slice(0,200) : "no body"`) || "")));
console.log("WSB_GATE:", await ev(`typeof window.WSB_GATE`));
console.log("failures:", failures.join(" | ") || "none");
ws.close(); chrome.kill("SIGKILL");
