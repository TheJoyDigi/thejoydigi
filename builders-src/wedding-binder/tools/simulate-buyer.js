/* Buyer simulation for the Wedding Day-Of Binder Builder package.
   Drives the REAL chrome-headless-shell over CDP against the unzipped
   package on file://, with a fresh profile, exactly as a buyer would:
   open START-HERE, follow its link into the app, walk every step typing
   the sample couple (Maya Chen and Jordan Ellis) through the real inputs
   and adding rows with the real Add buttons (12+ guests, 6+ vendors,
   10+ timeline rows and more), download BOTH PDFs through the real
   buttons, reload and confirm persistence, then try the sample button.
   Captures console errors and page exceptions.
   Usage: node simulate-buyer.js <packageRootDir> <downloadDir> <shotDir> */
const fs = require("fs");
const path = require("path");
const http = require("http");
const { spawn } = require("child_process");
const WebSocket = require("/home/hatch/workspace/.tmp/cdptest/node_modules/ws");

const ROOT = path.resolve(process.argv[2]);
const DL = path.resolve(process.argv[3]);
const SHOTS = path.resolve(process.argv[4]);
const CHROME = "/home/hatch/workspace/.tmp/cft/chrome-headless-shell-linux64/chrome-headless-shell";
const PORT = 9341;
const results = [];
const errors = [];
const ok = (name, cond, extra) => { results.push([name, !!cond, extra || ""]); if (!cond) errors.push("CHECK FAILED: " + name + (extra ? " (" + extra + ")" : "")); };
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
  for (const f of fs.readdirSync(DL)) if (f.endsWith(".pdf")) fs.unlinkSync(path.join(DL, f));
  const profile = path.join(require("os").homedir(), "workspace/.tmp/wdb-profile-" + Date.now());
  const chrome = spawn(CHROME, [
    "--remote-debugging-port=" + PORT, "--user-data-dir=" + profile,
    "--no-sandbox", "--disable-gpu", "--no-first-run", "--window-size=1180,1500", "about:blank",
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
        if (m.error) p.rej(new Error(JSON.stringify(m.error))); else p.res(m.result);
      }
      if (m.method === "Runtime.exceptionThrown") {
        const d = m.params.exceptionDetails;
        errors.push("exception: " + ((d.exception && d.exception.description) || d.text));
      }
      if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") {
        errors.push("console.error: " + m.params.args.map((a) => a.value || a.description || "").join(" "));
      }
      if (m.method === "Log.entryAdded" && m.params.entry.level === "error") errors.push("log: " + m.params.entry.text);
    });

    const { targetId } = await send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    const S = (method, params) => send(method, params, sessionId);
    await S("Page.enable"); await S("Runtime.enable"); await S("Log.enable"); await S("DOM.enable");
    await send("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: DL });
    const ev = async (expr) => {
      const r = await S("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true });
      if (r.exceptionDetails) throw new Error("eval failed: " + expr.slice(0, 90) + " :: " + (r.exceptionDetails.exception && r.exceptionDetails.exception.description));
      return r.result.value;
    };
    const shot = async (name) => {
      const r = await S("Page.captureScreenshot", { format: "png" });
      fs.writeFileSync(path.join(SHOTS, name), Buffer.from(r.data, "base64"));
    };

    // 1. START-HERE, then its button into the app
    await S("Page.navigate", { url: "file://" + path.join(ROOT, "START-HERE.html") });
    await sleep(1200);
    ok("START-HERE opens", /Wedding Day-Of Binder/i.test(await ev("document.body.innerText")));
    const href = await ev(`(document.querySelector("a.open") || {}).href || ""`);
    ok("START-HERE links to app/index.html", /app\/index\.html$/.test(href), href);
    await ev(`document.querySelector("a.open").click()`);
    await sleep(2500);
    const stageText = () => ev(`document.getElementById("stage").textContent`);
    ok("look screen renders", /choose a look/i.test(await stageText()));
    ok("3 theme cards", await ev(`document.querySelectorAll(".theme-card").length`) === 3);
    ok("2 cover cards (Arch, Monogram)", await ev(`[...document.querySelectorAll(".cover-card .cn")].map(e=>e.textContent).join(",")`) === "Arch,Monogram");
    ok("sample button present", /See a sample binder/.test(await ev(`document.getElementById("sample-fill").textContent`)));
    ok("no gate or access code in the app", !(await ev(`/access code|unlock|license key/i.test(document.body.innerText)`)));
    await ev(`document.querySelector('.cover-card[data-id="monogram"]').click()`);
    await ev(`document.querySelector('.theme-card[data-id="sage"]').click()`);
    await sleep(300);

    const next = async () => { await ev(`document.getElementById("next").click()`); await sleep(500); };
    const setField = (key, value) => ev(`(() => { const el = document.getElementById("in-${key}"); if (!el) return "missing";
      el.value = ${JSON.stringify(value)}; el.dispatchEvent(new Event("input", { bubbles: true })); return "set"; })()`);
    const addRows = async (key, rows) => {
      let n = await ev(`(JSON.parse(localStorage.getItem("wdb-v1")||"{}")["${key}"]||[]).length`);
      for (const r of rows) {
        await ev(`document.getElementById("add-${key}").click()`);
        await sleep(40);
        for (const k in r) {
          const res = await ev(`(() => { const el = document.getElementById("rep-${key}-${n}-${k}"); if (!el) return "missing";
            if (el.type === "checkbox") { el.checked = ${!!r[k]}; el.dispatchEvent(new Event("change", { bubbles: true })); }
            else if (el.tagName === "SELECT") { el.value = ${JSON.stringify(r[k])}; el.dispatchEvent(new Event("change", { bubbles: true })); }
            else { el.value = ${JSON.stringify(r[k])}; el.dispatchEvent(new Event("input", { bubbles: true })); }
            return "set"; })()`);
          if (res !== "set") errors.push("row input missing: " + key + " " + n + " " + k);
        }
        n++;
      }
      await sleep(250);
      return n;
    };

    // 2. the couple (Next is blocked until both names exist)
    await next();
    ok("couple screen", /you two/i.test(await stageText()));
    await next();
    ok("names are required (stays on couple screen)", /you two/i.test(await stageText()));
    await setField("partner1", "Maya Chen");
    await setField("partner2", "Jordan Ellis");
    await setField("wedding_date", "Saturday, June 12, 2027");
    await setField("website", "mayaandjordan.example.com");
    await setField("colors", "Sage, ivory, and soft gold");
    await shot("app-couple.png");
    await next();
    ok("venues screen", /happens/i.test(await stageText()));
    for (const [k, v] of [["ceremony_venue", "The Rosewood Barn"], ["ceremony_address", "4820 Vineyard Lane, Napa, CA"], ["ceremony_time", "4:30 PM"],
      ["reception_venue", "The Rosewood Barn"], ["reception_address", "4820 Vineyard Lane, Napa, CA"], ["reception_time", "5:30 PM"]]) await setField(k, v);
    await next();
    ok("countdown screen (fixed, 6 pages listed)", (await ev(`document.querySelectorAll(".cd-row").length`)) === 6);
    await next();
    ok("budget screen", /budget/i.test(await stageText()));
    await setField("budget_total", "58000");
    await addRows("budget", [
      { cat: "Venue", item: "The Rosewood Barn", est: "14000", actual: "14500", paid: "7000" },
      { cat: "Catering", item: "Dinner for 120", est: "15000", actual: "15600", paid: "5000" },
      { cat: "Photography", item: "Harper Lane Photography", est: "4800", actual: "4800", paid: "2400" },
    ]);
    await next();
    ok("guests screen", /guest list/i.test(await stageText()));
    const guests = ["Robert and Mei Chen", "Daniel and Carol Ellis", "Lin Chen", "Lena Chen", "Owen Ellis", "The Nakamura family", "Marcus and Tia Reed",
      "June Ellis", "Sam Okafor", "Hannah and Leo Fischer", "The Alvarez family", "Chloe Martin", "Ben and Ava Turner", "Grace Whitaker"];
    const gn = await addRows("guests", guests.map((g, i) => ({ name: g, side: ["Partner one", "Partner two", "Both"][i % 3], size: String(1 + (i % 3)), rsvp: ["Yes", "Waiting", "No"][i % 3] })));
    ok("12+ guests added through the Add button", gn >= 12, String(gn));
    await shot("app-guests.png");
    await next();
    ok("seating screen", /sits/i.test(await stageText()));
    await addRows("seating", [
      { table: "Head table", names: "Lena Chen, Maya Chen, Jordan Ellis, Owen Ellis" },
      { table: "Table 1", names: "Robert Chen, Mei Chen, Lin Chen" },
      { table: "Table 2", names: "Daniel Ellis, Carol Ellis, June Ellis" },
    ]);
    await next();
    ok("vendors screen", /vendors/i.test(await stageText()));
    const vn = await addRows("vendors", [
      { role: "Venue", name: "The Rosewood Barn", contact: "Elena Ruiz", phone: "707-555-0142", email: "events@rosewoodbarn.example.com", arrival: "8:00 AM", balance: "7500", due: "May 12, 2027" },
      { role: "Caterer", name: "Vine and Table Catering", contact: "Marco Bell", phone: "707-555-0118", arrival: "2:00 PM", balance: "10600", due: "May 29, 2027" },
      { role: "Photographer", name: "Harper Lane Photography", contact: "Harper Lane", phone: "707-555-0163", arrival: "11:00 AM", balance: "2400", due: "May 29, 2027" },
      { role: "Music", name: "DJ Theo Park", phone: "707-555-0134", arrival: "3:00 PM", balance: "900", due: "June 5, 2027" },
      { role: "Florist", name: "Wildroot Florals", phone: "707-555-0151", arrival: "10:00 AM", balance: "1900", due: "May 22, 2027" },
      { role: "Officiant", name: "Alice Monroe", phone: "707-555-0108", arrival: "3:30 PM" },
      { role: "Planner", name: "Priya Nair Events", contact: "Priya Nair", phone: "707-555-0101", arrival: "9:00 AM" },
    ]);
    ok("6+ vendors added", vn >= 6, String(vn));
    await next();
    ok("wedding party screen", /wedding party/i.test(await stageText()));
    await addRows("party", [
      { name: "Lena Chen", role: "Maid of honor", side: "Partner one", phone: "707-555-0123" },
      { name: "Owen Ellis", role: "Best man", side: "Partner two", phone: "707-555-0136" },
      { name: "Mei Chen", role: "Mother of Maya", side: "Family", phone: "707-555-0115" },
    ]);
    await next();
    ok("ceremony screen", /ceremony/i.test(await stageText()));
    await addRows("ceremony", [
      { part: "Processional", who: "Family and wedding party", music: "Canon in D, Pachelbel" },
      { part: "Vows", who: "Maya and Jordan" },
      { part: "Recessional", who: "Maya and Jordan", music: "Wedding March, Mendelssohn" },
    ]);
    await ev(`(() => { const t = document.getElementById("in-processional"); t.value = "Alice Monroe, officiant\\nJordan Ellis\\nMaya Chen with Robert Chen"; t.dispatchEvent(new Event("input", { bubbles: true })); })()`);
    await next();
    ok("reception screen", /reception/i.test(await stageText()));
    await addRows("reception", [
      { time: "6:30 PM", event: "Grand entrance", who: "DJ Theo" },
      { time: "6:40 PM", event: "First dance", who: "Maya and Jordan", music: "Slow Light, The Harbor Lines" },
    ]);
    await setField("first_dance", "Slow Light, The Harbor Lines");
    await next();
    ok("timeline screen", /hour by hour/i.test(await stageText()));
    const tl = [
      ["Morning", "8:00 AM", "Hair and makeup begins", "Maya and her party", "Garden suite"],
      ["Morning", "9:00 AM", "Coordinator arrives", "Priya Nair", "Barn hall"],
      ["Morning", "11:00 AM", "Photographer arrives", "Harper Lane", "Garden suite"],
      ["Ceremony", "2:00 PM", "First look", "Maya, Jordan, Harper", "Oak grove"],
      ["Ceremony", "3:15 PM", "Family photos", "Both families", "Barn porch"],
      ["Ceremony", "4:30 PM", "Ceremony begins", "Everyone", "Ceremony lawn"],
      ["Reception", "5:30 PM", "Cocktail hour", "All guests", "Patio"],
      ["Reception", "6:40 PM", "First dance", "Maya and Jordan", "Dance floor"],
      ["Reception", "7:30 PM", "Toasts", "Lena and Owen", "Head table"],
      ["Reception", "8:15 PM", "Cake cutting", "Maya and Jordan", "Cake table"],
      ["End of night", "10:45 PM", "Sparkler send-off", "All guests", "Barn doors"],
      ["End of night", "11:00 PM", "Shuttle to the hotel", "Valley Shuttle Co.", "Front drive"],
    ];
    const tn = await addRows("timeline", tl.map(([part, time, event, who, where]) => ({ part, time, event, who, where })));
    ok("10+ timeline rows added", tn >= 10, String(tn));
    await shot("app-timeline.png");
    await next();
    ok("emergency screen", /plan b/i.test(await stageText()));
    for (const [k, v] of [["coordinator", "Priya Nair"], ["coordinator_phone", "707-555-0101"], ["venue_phone", "707-555-0142"],
      ["contact1_name", "Lena Chen"], ["contact1_role", "Maid of honor"], ["contact1_phone", "707-555-0123"]]) await setField(k, v);
    await next();
    ok("photos screen", /shot list/i.test(await stageText()));
    await next();
    ok("vows screen", /vows/i.test(await stageText()));
    await ev(`(() => { const t = document.getElementById("in-vows1"); t.value = "Jordan, I promise to keep choosing you."; t.dispatchEvent(new Event("input", { bubbles: true })); })()`);
    await next();
    ok("honeymoon screen", /honeymoon/i.test(await stageText()));
    await setField("hm_destination", "Kyoto and Osaka, Japan");
    await next();
    ok("thank yous screen", /thank yous/i.test(await stageText()));
    await addRows("gifts", [{ gift: "Stand mixer", from: "June Ellis", sent: true }]);
    await next();
    ok("finish screen reached", /binder is ready/i.test(await stageText()));
    await sleep(900);
    ok("confetti plays on the finish screen", (await ev(`document.querySelectorAll("#confetti i").length`)) > 20);
    await shot("app-finish.png");

    // 3. download BOTH PDFs through the real buttons
    const waitPdf = async (re) => {
      for (let i = 0; i < 60; i++) {
        await sleep(500);
        const f = fs.readdirSync(DL).find((x) => re.test(x) && !x.endsWith(".crdownload"));
        if (f) return path.join(DL, f);
      }
      return null;
    };
    await ev(`document.getElementById("download-binder").click()`);
    const binder = await waitPdf(/wedding-day-of-binder\.pdf$/);
    ok("binder downloaded via the Download the binder button", !!binder, binder || "none");
    await ev(`document.getElementById("download-itinerary").click()`);
    const itin = await waitPdf(/day-of-itinerary\.pdf$/);
    ok("phone itinerary downloaded via its button", !!itin, itin || "none");
    if (binder) fs.copyFileSync(binder, path.join(SHOTS, "buyer-binder.pdf"));
    if (itin) fs.copyFileSync(itin, path.join(SHOTS, "buyer-itinerary.pdf"));

    // 4. reload: everything must persist
    await S("Page.reload", {});
    await sleep(2200);
    const p = await ev(`(() => { const v = JSON.parse(localStorage.getItem("wdb-v1") || "{}");
      return { p1: v.partner1, p2: v.partner2, date: v.wedding_date, theme: v.theme, cover: v.cover,
        guests: (v.guests||[]).length, vendors: (v.vendors||[]).length, timeline: (v.timeline||[]).length, step: localStorage.getItem("wdb-step") }; })()`);
    ok("answers persist after reload", p.p1 === "Maya Chen" && p.p2 === "Jordan Ellis" && p.date === "Saturday, June 12, 2027" && p.theme === "sage" && p.cover === "monogram", JSON.stringify(p));
    ok("repeatable rows persist after reload", p.guests === 14 && p.vendors === 7 && p.timeline === 12, JSON.stringify(p));
    ok("reload resumes on the finish screen", /binder is ready/i.test(await stageText()));

    // 5. the sample button
    await ev(`document.querySelector('.change [data-go="0"]').click()`);
    await sleep(600);
    await ev(`document.getElementById("sample-fill").click()`);
    await sleep(600);
    const sv = await ev(`(() => { const v = JSON.parse(localStorage.getItem("wdb-v1") || "{}"); return { p1: v.partner1, guests: (v.guests||[]).length, venue: v.ceremony_venue }; })()`);
    ok("sample button loads Maya Chen and Jordan Ellis", sv.p1 === "Maya Chen" && sv.guests > 20 && sv.venue === "The Rosewood Barn", JSON.stringify(sv));
    await shot("app-look.png");

    await send("Target.closeTarget", { targetId });
  } finally {
    try { ws && ws.close(); } catch (e) {}
    chrome.kill("SIGKILL");
  }
  console.log("=== buyer simulation results ===");
  for (const [n, c, x] of results) console.log((c ? "PASS" : "FAIL"), n, x ? "(" + x + ")" : "");
  console.log("checks:", results.filter((r) => r[1]).length + "/" + results.length);
  console.log("=== errors ===");
  console.log(errors.length ? errors.join("\n") : "none");
  process.exit(errors.length ? 1 : 0);
}
main().catch((e) => { console.error("SIM CRASH:", e.message); process.exit(2); });
