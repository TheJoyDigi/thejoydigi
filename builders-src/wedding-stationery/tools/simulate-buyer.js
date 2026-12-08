/* Buyer simulation for the Wedding Stationery Builder package.
   Drives the REAL chrome-headless-shell over CDP against the unzipped
   package on file://, exactly as a buyer would: open, pick a look,
   fill the five steps, upload a couple photograph (a 900x1200 portrait
   PNG, so the portrait crop is genuinely exercised), download the
   suite, reload and confirm the answers persisted.
   Captures console errors and page exceptions.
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
const PORT = 9335;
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

const GUESTS = [
  "Ava Sinclair | Table 1", "Noah Sinclair | Table 1", "Claire Bennett | Table 1", "Tom Okafor | Table 1",
  "Grace Liu | Table 2", "Henry Liu | Table 2", "Mabel Park | Table 2", "George Park | Table 2",
  "Ruth Alvarez | Table 3", "Sam Alvarez | Table 3", "Ivy Chen | Table 3", "Leo Chen | Table 3",
  "Nora Fields | Table 4", "Owen Fields | Table 4", "Paul Moreno | Table 4", "Rosa Moreno | Table 4",
  "Kate Doyle | Table 5", "Adam Doyle | Table 5", "Mia Torres | Table 5", "Eli Torres | Table 5",
  "June Park | Table 6", "Alex Moreno | Table 6", "Tara Singh | Table 6", "Dev Singh | Table 6",
].join("\n");

async function main() {
  fs.mkdirSync(DL, { recursive: true });
  fs.mkdirSync(SHOTS, { recursive: true });
  const profile = "/tmp/wsb-profile-" + Date.now();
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
      const raw = localStorage.getItem("wsb-v1");
      if (!raw) return { stored: false };
      const v = JSON.parse(raw);
      if (!v["${key}"]) return { stored: false };
      const img = new Image();
      await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = v["${key}"]; });
      return { stored: true, prefix: v["${key}"].slice(0, 22), w: img.naturalWidth, h: img.naturalHeight, chars: v["${key}"].length };
    })()`);

    ok("look screen renders", /pick your look/i.test(await stageText()));
    ok("2 theme cards", await ev(`document.querySelectorAll(".theme-card").length`) === 2);
    ok("2 cover cards", await ev(`document.querySelectorAll(".cover-card").length`) === 2);
    ok("sample button label", /See a sample suite/.test(await ev(`document.getElementById("sample-fill").textContent`)));

    await setField("partner_one", "June Park");
    await setField("partner_two", "Alex Moreno");
    await setField("wedding_date", "Saturday, September 18, 2027");
    await sleep(300);
    await S("Page.captureScreenshot", { format: "png" }).then((r) =>
      fs.writeFileSync(path.join(SHOTS, "app-look.png"), Buffer.from(r.data, "base64")));
    await next();
    ok("names screen", /two of you/i.test(await stageText()));
    ok("photo field present", await ev(`!!document.querySelector('input[type="file"]')`));

    await uploadFirst(PHOTO);
    const cp = await photoInfo("couple_photo");
    ok("couple photo stored in autosave state", cp.stored, JSON.stringify(cp));
    ok("couple photo cropped to portrait (720x960 jpeg)", cp.w === 720 && cp.h === 960 && /data:image\/jpeg/.test(cp.prefix || ""), JSON.stringify(cp));
    ok("couple photo thumb shows in the form", await ev(`!!document.querySelector("img.photo-thumb")`));
    await S("Page.captureScreenshot", { format: "png" }).then((r) =>
      fs.writeFileSync(path.join(SHOTS, "app-names.png"), Buffer.from(r.data, "base64")));
    await setField("welcome_line", "Welcome to our wedding");

    await next();
    ok("venue screen", /the place/i.test(await stageText()));
    await setField("venue_name", "The Willow Creek Farm");
    await setField("venue_city", "Paso Robles, California");
    await setField("ceremony_time", "half past four in the afternoon");
    await setField("reception_note", "Dinner and dancing follow in the barn.");

    await next();
    ok("ceremony screen", /in order/i.test(await stageText()));
    await setField("officiant", "Pastor Miriam Cole");
    await setArea("ceremony_intro", "Thank you for being here with us today.");
    await setArea("order_of_service", "Prelude | Music by the Alder String Quartet\nProcessional\nWelcome | Pastor Miriam Cole\nExchange of Vows\nRing Exchange\nPronouncement\nRecessional");
    await setField("reading_one", "A reading from the Song of Songs");
    await setField("reading_two", "");

    await next();
    ok("tables screen", /every guest/i.test(await stageText()));
    await setArea("guest_list", GUESTS);
    await S("Page.captureScreenshot", { format: "png" }).then((r) =>
      fs.writeFileSync(path.join(SHOTS, "app-tables.png"), Buffer.from(r.data, "base64")));

    await next();
    ok("menu screen", /thank you/i.test(await stageText()));
    await setArea("starters", "Heirloom tomato and burrata");
    await setArea("mains", "Herb crusted chicken with lemon pan sauce\nGrilled salmon (vegetarian on request)");
    await setArea("desserts", "Wedding cake: vanilla bean with raspberry");
    await setArea("drinks", "Signature cocktail: the June, gin and elderflower");
    await setField("menu_note", "Please tell your server about any allergies.");
    await setArea("thank_you_note", "Thank you for celebrating with us, for the miles traveled and the love in this room.");
    await setField("favor_line", "Please take a jar of honey home with you");

    await next();
    const review = await stageText();
    ok("review screen reached", /suite is ready/i.test(review));
    ok("download button present", await ev(`!!document.getElementById("download")`));
    await S("Page.captureScreenshot", { format: "png" }).then((r) =>
      fs.writeFileSync(path.join(SHOTS, "app-finish.png"), Buffer.from(r.data, "base64")));

    // download the suite like a buyer
    await ev(`document.getElementById("download").click()`);
    let pdf = null;
    for (let i = 0; i < 40 && !pdf; i++) {
      await sleep(500);
      const files = fs.readdirSync(DL).filter((f) => f.endsWith(".pdf"));
      if (files.length) pdf = path.join(DL, files[0]);
    }
    ok("suite downloaded", !!pdf, pdf || "no file in " + DL);
    ok("download named for the couple", !!pdf && /june-park-and-alex-moreno-wedding-suite\.pdf$/.test(pdf), pdf || "");
    if (pdf) fs.copyFileSync(pdf, path.join(SHOTS, "buyer-suite.pdf"));

    // reload: answers must persist
    await S("Page.reload", {});
    await sleep(1800);
    const persisted = await ev(`(() => { const v = JSON.parse(localStorage.getItem("wsb-v1") || "{}");
      return { one: v.partner_one, venue: v.venue_name, photo: !!v.couple_photo, guests: (v.guest_list || "").split("\\n").length }; })()`);
    ok("answers persist after reload", persisted.one === "June Park" && persisted.venue === "The Willow Creek Farm" && persisted.photo && persisted.guests === 24, JSON.stringify(persisted));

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
