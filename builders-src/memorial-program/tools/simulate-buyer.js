/* Buyer simulation for the Memorial Program Builder package.
   Drives the REAL chrome-headless-shell over CDP against the unzipped
   package on file://, exactly as a buyer would: open, fill the flow,
   upload a cover photograph (a 900x1200 portrait PNG, so the portrait
   crop is genuinely exercised) and one memory photograph (800x800),
   download the program, reload and confirm the answers persisted.
   Captures console errors and page exceptions.
   Usage: node simulate-buyer.js <unzippedAppDir> <portraitPng> <memoryPng> <downloadDir> <shotDir> */
const fs = require("fs");
const path = require("path");
const http = require("http");
const { spawn } = require("child_process");
const WebSocket = require("/home/hatch/workspace/.tmp/cdptest/node_modules/ws");

const APP = process.argv[2];
const PORTRAIT = process.argv[3];
const MEMORY = process.argv[4];
const DL = process.argv[5];
const SHOTS = process.argv[6];
const CHROME = "/home/hatch/workspace/.tmp/cft/chrome-headless-shell-linux64/chrome-headless-shell";
const PORT = 9334;
const results = [];
const errors = [];
const ok = (name, cond, extra) => { results.push([name, !!cond, extra || ""]); if (!cond) errors.push("CHECK FAILED: " + name); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function getJSON(p) {
  return new Promise((res, rej) => http.get({ host: "127.0.0.1", port: PORT, path: p },
    (r) => { let d = ""; r.on("data", (c) => d += c); r.on("end", () => res(JSON.parse(d))); }).on("error", rej));
}

let seq = 0;
const pending = new Map();
let ws;
function send(method, params, sessionId) {
  const id = ++seq;
  return new Promise((res, rej) => {
    pending.set(id, { res, rej });
    ws.send(JSON.stringify({ id, method, params: params || {}, sessionId }));
  });
}

async function main() {
  fs.mkdirSync(DL, { recursive: true });
  fs.mkdirSync(SHOTS, { recursive: true });
  const profile = "/tmp/mpb-profile-" + Date.now();
  const chrome = spawn(CHROME, [
    "--remote-debugging-port=" + PORT, "--user-data-dir=" + profile,
    "--no-sandbox", "--disable-gpu", "--no-first-run", "--window-size=1100,1500",
    "about:blank",
  ], { stdio: ["ignore", "ignore", "pipe"] });
  chrome.stderr.on("data", () => {});
  try {
    let ver = null;
    for (let i = 0; i < 50 && !ver; i++) { try { ver = await getJSON("/json/version"); } catch (e) { await sleep(200); } }
    if (!ver) throw new Error("chrome did not start");
    ws = new WebSocket(ver.webSocketDebuggerUrl, { maxPayload: 512 * 1024 * 1024 });
    await new Promise((r) => ws.on("open", r));
    ws.on("message", (data) => {
      const m = JSON.parse(data);
      if (m.id && pending.has(m.id)) {
        const p = pending.get(m.id); pending.delete(m.id);
        if (m.error) p.rej(new Error(m.method + ": " + JSON.stringify(m.error))); else p.res(m.result);
      }
      if (m.method === "Runtime.exceptionThrown") {
        errors.push("exception: " + (m.params.exceptionDetails.exception && m.params.exceptionDetails.exception.description || m.params.exceptionDetails.text));
      }
      if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") {
        errors.push("console.error: " + m.params.args.map((a) => a.value || a.description || "").join(" "));
      }
      if (m.method === "Log.entryAdded" && m.params.entry.level === "error") {
        errors.push("log: " + m.params.entry.text);
      }
    });

    const url = "file://" + path.join(APP, "index.html");
    const { targetId } = await send("Target.createTarget", { url });
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    const S = (method, params) => send(method, params, sessionId);
    await S("Page.enable"); await S("Runtime.enable"); await S("Log.enable"); await S("DOM.enable");
    await send("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: DL });
    await sleep(2500);

    const ev = async (expr) => {
      const r = await S("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true });
      if (r.exceptionDetails) throw new Error("eval failed: " + expr.slice(0, 80) + " :: " + (r.exceptionDetails.exception && r.exceptionDetails.exception.description));
      return r.result.value;
    };
    const setField = async (key, value) => ev(`(() => {
      const el = document.getElementById("in-${key}");
      if (!el) return "missing";
      el.value = ${JSON.stringify(value)};
      el.dispatchEvent(new Event("input", { bubbles: true }));
      return "set";
    })()`);
    const setArea = async (key, value) => ev(`(() => {
      const t = document.querySelector('textarea[data-key="${key}"]');
      if (!t) return "missing";
      t.value = ${JSON.stringify(value)};
      t.dispatchEvent(new Event("input", { bubbles: true }));
      return "set";
    })()`);
    const next = async () => { await ev(`document.getElementById("next").click()`); await sleep(450); };
    const stageText = () => ev(`document.getElementById("stage").textContent`);
    const uploadFirst = async (file) => {
      const doc = await S("DOM.getDocument", {});
      const node = await S("DOM.querySelector", { nodeId: doc.root.nodeId, selector: 'input[type="file"]' });
      await S("DOM.setFileInputFiles", { files: [file], nodeId: node.nodeId });
      await sleep(1200);
    };
    const photoInfo = (key) => ev(`(async () => {
      const raw = localStorage.getItem("mpb-v1");
      if (!raw) return { stored: false };
      const v = JSON.parse(raw);
      if (!v["${key}"]) return { stored: false };
      const img = new Image();
      await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = v["${key}"]; });
      return { stored: true, prefix: v["${key}"].slice(0, 22), w: img.naturalWidth, h: img.naturalHeight, chars: v["${key}"].length };
    })()`);

    ok("look screen renders", /choose a look/i.test(await stageText()));
    ok("2 theme cards", await ev(`document.querySelectorAll(".theme-card").length`) === 2);
    ok("2 cover cards", await ev(`document.querySelectorAll(".cover-card").length`) === 2);
    ok("sample button is the gentle one", /See a sample program/.test(await ev(`document.getElementById("sample-fill").textContent`)));

    await setField("full_name", "Margaret Rose Ellis");
    await sleep(300);
    await S("Page.captureScreenshot", { format: "png" }).then((r) =>
      fs.writeFileSync(path.join(SHOTS, "app-look.png"), Buffer.from(r.data, "base64")));
    await next();
    ok("details screen", /Start with/i.test(await stageText()));
    ok("cover photo field present", await ev(`!!document.querySelector('input[type="file"]')`));

    await uploadFirst(PORTRAIT);
    const cp = await photoInfo("cover_photo");
    ok("cover photo stored in autosave state", cp.stored, JSON.stringify(cp));
    ok("cover photo cropped to portrait (720x960 jpeg)", cp.w === 720 && cp.h === 960 && /data:image\/jpeg/.test(cp.prefix || ""), JSON.stringify(cp));
    ok("cover photo thumb shows in the form", await ev(`!!document.querySelector("img.photo-thumb")`));
    await S("Page.captureScreenshot", { format: "png" }).then((r) =>
      fs.writeFileSync(path.join(SHOTS, "app-details.png"), Buffer.from(r.data, "base64")));

    await setField("birth_date", "March 4, 1948");
    await setField("passing_date", "October 30, 2026");
    await setField("cover_line", "Beloved mother and grandmother");
    await next();
    ok("service screen", /The service/i.test(await stageText()));
    await setField("service_date", "Saturday, November 21, 2026");
    await setField("service_time", "2 in the afternoon");
    await setField("service_place", "St. Anne Chapel");
    await next();
    ok("order screen", /order of/i.test(await stageText()));
    await setArea("service_items", "Opening Music\nA Reading | Read by Tom Ellis\nWords of Remembrance | Sarah Ellis\nClosing");
    await next();
    ok("story screen", /Their story/i.test(await stageText()));
    await setArea("life_story", "Margaret taught school for thirty years and never missed a garden season.\nShe is missed by everyone who ever sat at her table.");
    await next();
    ok("readings screen", /matter/i.test(await stageText()));
    await setField("reading1_title", "A Family Favorite");
    await setArea("reading1_text", "First line of a reading the family loves.\nSecond line, printed on its own line.");
    await next();
    ok("photos screen", /treasure/i.test(await stageText()));
    await uploadFirst(MEMORY);
    const mp = await photoInfo("photo_1");
    ok("memory photo stored in autosave state", mp.stored, JSON.stringify(mp));
    ok("memory photo cropped to square (512x512 jpeg)", mp.w === 512 && mp.h === 512 && /data:image\/jpeg/.test(mp.prefix || ""), JSON.stringify(mp));
    await setField("cap_1", "At the lake house, 1998");
    await next();
    ok("thanks screen", /gratitude/i.test(await stageText()));
    await setArea("thanks_note", "Thank you for the flowers, the meals, and your kindness this week.");
    await next();
    const review = await stageText();
    ok("review screen reached", /ready/i.test(review));
    ok("download button present", await ev(`!!document.getElementById("download")`));

    // download the program like a buyer
    await ev(`document.getElementById("download").click()`);
    let pdf = null;
    for (let i = 0; i < 40 && !pdf; i++) {
      await sleep(500);
      const files = fs.readdirSync(DL).filter((f) => f.endsWith(".pdf"));
      if (files.length) pdf = path.join(DL, files[0]);
    }
    ok("program downloaded", !!pdf, pdf || "no file in " + DL);
    if (pdf) fs.copyFileSync(pdf, path.join(SHOTS, "buyer-program.pdf"));

    // reload: answers must persist
    await S("Page.reload", {});
    await sleep(1800);
    const persisted = await ev(`(() => { const v = JSON.parse(localStorage.getItem("mpb-v1") || "{}");
      return { name: v.full_name, date: v.service_date, cover: !!v.cover_photo, mem: !!v.photo_1 }; })()`);
    ok("answers persist after reload", persisted.name === "Margaret Rose Ellis" && persisted.date === "Saturday, November 21, 2026" && persisted.cover && persisted.mem, JSON.stringify(persisted));

    await send("Target.closeTarget", { targetId });
  } finally {
    try { ws && ws.close(); } catch (e) {}
    chrome.kill("SIGKILL");
  }
  console.log("=== buyer simulation results ===");
  for (const [n, c, x] of results) console.log((c ? "PASS" : "FAIL"), n, x ? "(" + x + ")" : "");
  console.log("=== errors ===");
  console.log(errors.length ? errors.join("\n") : "none");
  process.exit(errors.length ? 1 : 0);
}
main().catch((e) => { console.error("SIM CRASH:", e.message); process.exit(2); });
