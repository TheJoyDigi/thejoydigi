/* Buyer simulation for the Realtor Book Builder package.
   Drives the REAL chrome-headless-shell over CDP against the unzipped
   package on file://, exactly as a buyer would: open, fill the flow,
   upload a photo (an 800x600 landscape PNG, so the square crop is
   genuinely exercised), download the book, reload and confirm the
   answers persisted. Captures console errors and page exceptions.
   Usage: node simulate-buyer.js <unzippedAppDir> <photoPng> <downloadDir> <shotDir> */
const fs = require("fs");
const path = require("path");
const http = require("http");
const { spawn } = require("child_process");
const WebSocket = require("/home/hatch/workspace/.tmp/cdptest/node_modules/ws");

const APP = process.argv[2];
const PHOTO = process.argv[3];
const DL = process.argv[4];
const SHOTS = process.argv[5];
const CHROME = "/home/hatch/workspace/.tmp/cft/chrome-headless-shell-linux64/chrome-headless-shell";
const PORT = 9333;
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
  const profile = "/tmp/rbb-profile-" + Date.now();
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
    const next = async () => { await ev(`document.getElementById("next").click()`); await sleep(450); };
    const stageText = () => ev(`document.getElementById("stage").textContent`);

    ok("look screen renders", /pick your/i.test(await stageText()));
    ok("2 theme cards", await ev(`document.querySelectorAll(".theme-card").length`) === 2);
    ok("2 cover cards", await ev(`document.querySelectorAll(".cover-card").length`) === 2);
    ok("no proto chip", await ev(`document.querySelectorAll(".proto-chip").length`) === 0);

    await setField("property_address", "742 Evergreen Terrace");
    await ev(`document.getElementById("in-property_address").dispatchEvent(new Event("input", { bubbles: true }))`);
    await sleep(300);
    await S("Page.captureScreenshot", { format: "png" }).then((r) =>
      fs.writeFileSync(path.join(SHOTS, "app-look.png"), Buffer.from(r.data, "base64")));
    await next();
    ok("agent screen", /Start with/i.test(await stageText()));
    ok("photo field present", await ev(`!!document.querySelector('input[type="file"]')`));

    // upload the photo through the real file input
    const doc = await S("DOM.getDocument", {});
    const node = await S("DOM.querySelector", { nodeId: doc.root.nodeId, selector: 'input[type="file"]' });
    await S("DOM.setFileInputFiles", { files: [PHOTO], nodeId: node.nodeId });
    await sleep(1200);
    const photoInfo = await ev(`(async () => {
      const raw = localStorage.getItem("rbb-v1");
      if (!raw) return { stored: false };
      const v = JSON.parse(raw);
      if (!v.agent_photo) return { stored: false };
      const img = new Image();
      await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = v.agent_photo; });
      return { stored: true, prefix: v.agent_photo.slice(0, 22), w: img.naturalWidth, h: img.naturalHeight, chars: v.agent_photo.length };
    })()`);
    ok("photo stored in autosave state", photoInfo.stored, JSON.stringify(photoInfo));
    ok("photo cropped to a square (512x512 jpeg)", photoInfo.w === 512 && photoInfo.h === 512 && /data:image\/jpeg/.test(photoInfo.prefix || ""), JSON.stringify(photoInfo));
    ok("photo thumb shows in the form", await ev(`!!document.querySelector("img.photo-thumb")`));
    await S("Page.captureScreenshot", { format: "png" }).then((r) =>
      fs.writeFileSync(path.join(SHOTS, "app-agent.png"), Buffer.from(r.data, "base64")));

    await setField("agent_name", "Robin Calloway");
    await setField("brokerage", "Calloway Homes Group");
    await setField("agent_phone", "(949) 555-0184");
    await setField("agent_email", "robin@callowayhomes.example");
    await setField("license_line", "CA DRE #01998877");
    await next();
    ok("property screen", /the home/i.test(await stageText()));
    await setField("property_city", "Springfield");
    await setField("beds", "3"); await setField("baths", "2");
    await setField("sqft", "1,860"); await setField("year_built", "2004");
    await ev(`(() => { const t = document.querySelector('textarea[data-key="features"]');
      t.value = "Renovated kitchen with stone counters\\nSunny back garden with a deck";
      t.dispatchEvent(new Event("input", { bubbles: true })); return 1; })()`);
    await next();
    ok("pricing screen", /Price/i.test(await stageText()));
    await setField("list_price", "$512,000");
    await next();
    ok("marketing screen", /sell it/i.test(await stageText()));
    await next();
    ok("timeline screen", /on dates/i.test(await stageText()));
    await setField("tl_launch", "Thursday, May 14");
    await next();
    ok("about screen", /track record/i.test(await stageText()));
    await ev(`(() => { const t = document.querySelector('textarea[data-key="bio"]');
      t.value = "Robin has sold homes across Springfield for nine years, one careful launch at a time.";
      t.dispatchEvent(new Event("input", { bubbles: true })); return 1; })()`);
    await setField("stat_homes_sold", "87");
    await next();
    const review = await stageText();
    ok("review screen reached", /ready/i.test(review));
    ok("download button present", await ev(`!!document.getElementById("download")`));

    // download the book like a buyer
    await ev(`document.getElementById("download").click()`);
    let pdf = null;
    for (let i = 0; i < 40 && !pdf; i++) {
      await sleep(500);
      const files = fs.readdirSync(DL).filter((f) => f.endsWith(".pdf"));
      if (files.length) pdf = path.join(DL, files[0]);
    }
    ok("book downloaded", !!pdf, pdf || "no file in " + DL);
    if (pdf) fs.copyFileSync(pdf, path.join(SHOTS, "buyer-book.pdf"));

    // reload: answers must persist
    await S("Page.reload", {});
    await sleep(1800);
    const persisted = await ev(`(() => { const v = JSON.parse(localStorage.getItem("rbb-v1") || "{}");
      return { name: v.agent_name, price: v.list_price, photo: !!v.agent_photo }; })()`);
    ok("answers persist after reload", persisted.name === "Robin Calloway" && persisted.price === "$512,000" && persisted.photo, JSON.stringify(persisted));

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
