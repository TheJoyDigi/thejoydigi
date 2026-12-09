/* Wedding Stationery Builder.
   Pick a look, answer a few guided questions once, download a matched
   day-of stationery suite: welcome sign, ceremony program, table
   numbers, place cards, menu, thank you card and favor tags. One
   topic per screen, autosave to localStorage, enter once and it fills
   every piece. This is the HOSTED copy: trying the builder is free
   end to end, and only the final suite download asks for the buyer's
   access code (see the gate block below and gate-config.js). The
   packaged offline copy in the Etsy download has no gate. Your
   answers stay in this browser; the only thing ever sent anywhere is
   the access code you type, to the code check service. */
(function () {
  "use strict";
  const F = window.FIELDS, H = window.WSB;
  const LS_KEY = "wsb-v1";
  const LS_STEP = "wsb-step";
  const $ = (id) => document.getElementById(id);
  const stage = $("stage"), backBtn = $("back"), nextBtn = $("next"), nextLbl = $("next-label");
  const statusEl = $("status"), previewEl = $("preview"), sideEl = $("preview-side");
  const peekBtn = $("peek"), peekThumb = $("peek-thumb"), scrim = $("scrim");

  /* ---------- screens ---------- */
  const META = {
    look: { label: "Pick your look", cheer: "Let's go" },
    names: { label: "Your names and date", cheer: "Great start", eyebrow: "Step 2 · Your names and date",
      title: "Start with <em>the two of you</em>", lede: "Your names and your date go on every piece in the suite. Type them once, they show up everywhere.", next: "Next: the venue" },
    venue: { label: "Venue and details", cheer: "The setting", eyebrow: "Step 3 · Venue and details",
      title: "Now, <em>the place</em>", lede: "Where the day happens, and when the ceremony begins. These print on the welcome sign and the program.", next: "Next: the ceremony" },
    ceremony: { label: "The ceremony", cheer: "Halfway there", eyebrow: "Step 4 · The ceremony",
      title: "The <em>ceremony</em>, in order", lede: "Who marries you, and how the service unfolds, part by part. The program prints it exactly as you write it.", next: "Next: tables and guests" },
    tables: { label: "Tables and guests", cheer: "Every seat", eyebrow: "Step 5 · Tables and guests",
      title: "A card for <em>every guest</em>", lede: "Paste your guest list once and the builder makes a place card for every name, eight to a sheet with dashed cut guides. Table numbers 1 to 12 are made for you from the same design.", next: "Next: menu and thanks" },
    menu: { label: "Menu and thanks", cheer: "Last little bit", eyebrow: "Step 6 · Menu and thanks",
      title: "Dinner, and <em>thank you</em>", lede: "The menu card, your thank you note, and the line on the favor tags. Then your whole suite is ready.", next: "Finish my suite" },
    review: { label: "Ready to print", cheer: "All done" },
  };
  const screens = [{ kind: "look", id: "look" }];
  F.steps.forEach((s) => screens.push({ kind: "fields", id: s.id, step: s }));
  screens.push({ kind: "review", id: "review" });
  const TOTAL = screens.length;
  const LOOK_KEYS = ["partner_one", "partner_two", "wedding_date"];

  /* ---------- state + autosave ---------- */
  function defaults() {
    const v = { cover: "script", theme: "ivory" };
    for (const step of F.steps) for (const f of step.fields) v[f.key] = f.default || "";
    return v;
  }
  function load() {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (!raw) return null;
      const v = JSON.parse(raw);
      const d = defaults();
      for (const k in d) if (v[k] === undefined) v[k] = d[k];
      return v;
    } catch (e) { return null; }
  }
  let values = load() || defaults();
  let saveT = 0;
  function save() {
    clearTimeout(saveT);
    saveT = setTimeout(() => {
      try { localStorage.setItem(LS_KEY, JSON.stringify(values)); } catch (e) {}
    }, 120);
  }
  let cur = 0;
  try { cur = Math.min(Math.max(parseInt(localStorage.getItem(LS_STEP), 10) || 0, 0), TOTAL - 2); } catch (e) {}
  if (!String(values.partner_one || "").trim()) cur = 0;
  let pvPage = "cover";

  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* ---------- picker helpers: stored prose <-> native picker values ---------- */
  const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  const WDAYS = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
  function stripSample(s){ return String(s||"").replace(/\s*\((?:SAMPLE|sample)\)\s*/g," ").trim(); }
  // "Saturday, June 12, 2027" | "June 12, 2027" | "2027-06-12" -> "2027-06-12" or ""
  function parseDateVal(s){
    s = stripSample(s); if(!s) return "";
    let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); if(m) return m[1]+"-"+m[2]+"-"+m[3];
    m = s.replace(/^[A-Za-z]+,\s*/,"").match(/^([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})$/);
    if(!m) return "";
    const mo = MONTHS.findIndex(x=>x.toLowerCase()===m[1].toLowerCase());
    if(mo<0) return "";
    return m[3]+"-"+String(mo+1).padStart(2,"0")+"-"+String(+m[2]).padStart(2,"0");
  }
  function fmtDateVal(iso, style){
    const m = String(iso||"").match(/^(\d{4})-(\d{2})-(\d{2})/); if(!m) return "";
    const d = new Date(+m[1], +m[2]-1, +m[3]);
    const base = MONTHS[d.getMonth()]+" "+d.getDate()+", "+d.getFullYear();
    return style==="long" ? WDAYS[d.getDay()]+", "+base : base;
  }
  // "4:00 PM" | "4 PM" | "4pm" | "16:00" -> "16:00" or ""
  function parseTimeVal(s){
    s = stripSample(s); if(!s) return "";
    let m = s.match(/^(\d{1,2}):(\d{2})\s*([AaPp])\.?[Mm]\.?$/);
    if(m){ let h=+m[1]%12; if(/p/i.test(m[3])) h+=12; return String(h).padStart(2,"0")+":"+m[2]; }
    m = s.match(/^(\d{1,2})\s*([AaPp])\.?[Mm]\.?$/);
    if(m){ let h=+m[1]%12; if(/p/i.test(m[2])) h+=12; return String(h).padStart(2,"0")+":00"; }
    m = s.match(/^(\d{1,2}):(\d{2})$/);
    if(m) return String(+m[1]).padStart(2,"0")+":"+m[2];
    return "";
  }
  function fmtTimeVal(v){
    const m = String(v||"").match(/^(\d{1,2}):(\d{2})/); if(!m) return "";
    let h=+m[1]; const ap = h>=12 ? "PM":"AM"; h = h%12 || 12;
    return h+":"+m[2]+" "+ap;
  }
  function groupNum(n){ return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  // money: "685000" | "$685,000" | "685000.50" -> "$685,000" / "$685,000.50"; no digits -> keep raw
  function fmtMoneyVal(s){
    const m = String(s||"").replace(/,/g,"").match(/\d+(?:\.\d{1,2})?/);
    if(!m) return s;
    const parts = m[0].split(".");
    return "$"+groupNum(+parts[0])+(parts[1] && +parts[1] ? "."+parts[1].padEnd(2,"0") : "");
  }
  function fmtNumVal(s){
    const m = String(s||"").replace(/,/g,"").match(/\d+(?:\.\d+)?/);
    if(!m) return s;
    const parts = m[0].split(".");
    return groupNum(+parts[0])+(parts[1] ? "."+parts[1] : "");
  }
  const US_STATES = [["AL","Alabama"],["AK","Alaska"],["AZ","Arizona"],["AR","Arkansas"],["CA","California"],["CO","Colorado"],["CT","Connecticut"],["DE","Delaware"],["DC","District of Columbia"],["FL","Florida"],["GA","Georgia"],["HI","Hawaii"],["ID","Idaho"],["IL","Illinois"],["IN","Indiana"],["IA","Iowa"],["KS","Kansas"],["KY","Kentucky"],["LA","Louisiana"],["ME","Maine"],["MD","Maryland"],["MA","Massachusetts"],["MI","Michigan"],["MN","Minnesota"],["MS","Mississippi"],["MO","Missouri"],["MT","Montana"],["NE","Nebraska"],["NV","Nevada"],["NH","New Hampshire"],["NJ","New Jersey"],["NM","New Mexico"],["NY","New York"],["NC","North Carolina"],["ND","North Dakota"],["OH","Ohio"],["OK","Oklahoma"],["OR","Oregon"],["PA","Pennsylvania"],["RI","Rhode Island"],["SC","South Carolina"],["SD","South Dakota"],["TN","Tennessee"],["TX","Texas"],["UT","Utah"],["VT","Vermont"],["VA","Virginia"],["WA","Washington"],["WV","West Virginia"],["WI","Wisconsin"],["WY","Wyoming"]];
  function stateAbbr(s){
    s = stripSample(s); if(!s) return "";
    const up = s.toUpperCase();
    for(const [a,n] of US_STATES){ if(a===up || n.toUpperCase()===up) return a; }
    return "";
  }
  const val = (key, fallback) => values[key] ? esc(values[key]) : '<span class="val">' + esc(fallback) + "</span>";
  const themeOf = (id) => H.THEMES.find((t) => t.id === id) || H.THEMES[0];

  /* ---------- theme: restyle the whole app ---------- */
  function applyTheme(id) {
    const t = themeOf(id), c = t.c, r = document.documentElement.style;
    const map = { ink: "--ink", paper: "--paper", accent: "--accent", accent2: "--accent2", gold: "--gold", goldTx: "--gold-tx",
      tint: "--tint", hair: "--hair", mute: "--mute", onInk: "--on-ink" };
    for (const k in map) r.setProperty(map[k], c[k]);
    r.setProperty("--font-display", "'" + t.css.display + "', Georgia, serif");
    r.setProperty("--display-wt", t.css.reg);
    r.setProperty("--display-semi", t.css.semi);
    r.setProperty("--font-body", "'" + t.css.body + "', system-ui, sans-serif");
    document.documentElement.dataset.theme = t.id;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", c.paper);
  }

  /* ---------- progress ---------- */
  const track = $("progress-track");
  track.innerHTML = screens.map(() => "<span></span>").join("");
  function renderProgress() {
    const m = META[screens[cur].id];
    $("progress-label").textContent = (cur + 1) + " of " + TOTAL + " · " + m.label;
    const cheer = $("progress-cheer");
    if (cheer.textContent !== m.cheer) {
      cheer.textContent = m.cheer;
      cheer.classList.remove("pop"); void cheer.offsetWidth; cheer.classList.add("pop");
    }
    [...track.children].forEach((s, i) => {
      s.className = i < cur ? "done" : i === cur ? (cur === TOTAL - 1 ? "done" : "now") : "";
    });
  }

  /* ---------- render ---------- */
  let dir = "fwd";
  function render() {
    const sc = screens[cur];
    document.body.classList.toggle("wide", sc.kind === "look");
    document.body.classList.toggle("final", sc.kind === "review");
    backBtn.classList.toggle("hidden", cur === 0);
    $("actionbar").classList.toggle("hidden", sc.kind === "review");
    statusEl.textContent = "";
    renderProgress();
    const scr = document.createElement("div");
    scr.className = "screen" + (dir === "back" ? " back" : "");
    if (sc.kind === "look") renderLook(scr);
    else if (sc.kind === "fields") renderFields(scr, sc.step);
    else renderReview(scr);
    [...scr.children].forEach((el, i) => el.style.setProperty("--i", Math.min(i, 8)));
    stage.replaceChildren(scr);
    nextLbl.textContent = sc.kind === "look" ? "Looks great, next" : (META[sc.id].next || "Next");
    renderPreview();
    try { localStorage.setItem(LS_STEP, String(cur)); } catch (e) {}
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (sc.kind === "review") celebrate();
  }

  // ---- step 1: names, date, style, cover ----
  function renderLook(scr) {
    scr.innerHTML =
      '<div class="look-hero"><div class="fan" id="fan" aria-hidden="true"><div class="fan-card l"></div><div class="fan-card r"></div><div class="fan-card m"></div></div>' +
      '<div class="look-copy"><div class="eyebrow">Takes about ten minutes</div>' +
      "<h1>First, pick your <em>look</em></h1>" +
      '<p class="lede">Type your names and watch every welcome sign try them on. One look carries through the whole suite.</p>' +
      '<div class="name-field"><label for="in-partner_one">First partner\u2019s name</label>' +
      '<input id="in-partner_one" type="text" autocomplete="off" maxlength="60" placeholder="e.g. Elena Hart" value="' + esc(values.partner_one) + '"></div>' +
      '<div class="name-field"><label for="in-partner_two">Second partner\u2019s name</label>' +
      '<input id="in-partner_two" type="text" autocomplete="off" maxlength="60" placeholder="e.g. Daniel Reyes" value="' + esc(values.partner_two) + '"></div>' +
      '<div class="name-field"><label for="in-wedding_date">Wedding date</label>' +
      '<input id="in-wedding_date" ' + (!String(values.wedding_date || "").trim() || parseDateVal(values.wedding_date)
        ? 'type="date" autocomplete="off" value="' + esc(parseDateVal(values.wedding_date))
        : 'type="text" autocomplete="off" maxlength="60" placeholder="e.g. Saturday, June 12, 2027" value="' + esc(values.wedding_date)) +
      '"></div></div></div>' +
      '<div class="section-label"><h3>Pick a style</h3><small>Colors and fonts, for the app and the suite</small></div>' +
      '<div class="themes" id="themes" role="radiogroup" aria-label="Style"></div>' +
      '<div class="section-label"><h3>Pick a welcome sign</h3><small>Tap one, it is all yours</small></div>' +
      '<div class="covers" id="covers" role="radiogroup" aria-label="Cover"></div>' +
      '<div class="sample-row"><button class="sample-btn" id="sample-fill" type="button">Just exploring? See a sample suite</button>' +
      '<p class="sample-note">Fictional couple, fictional venue, every value labeled SAMPLE, so you can see a finished suite in one tap.</p></div>';
    const themesEl = scr.querySelector("#themes"), coversEl = scr.querySelector("#covers");
    for (const t of H.THEMES) {
      const b = document.createElement("button");
      b.type = "button"; b.className = "theme-card" + (values.theme === t.id ? " on" : "");
      b.setAttribute("role", "radio"); b.setAttribute("aria-checked", values.theme === t.id);
      b.dataset.id = t.id;
      b.style.setProperty("--tp", t.c.paper); b.style.setProperty("--ti", t.c.ink);
      b.innerHTML = '<span class="tick"></span><span class="sw"><i style="background:' + t.c.ink + '"></i><i style="background:' + t.c.accent +
        '"></i><i style="background:' + t.c.gold + '"></i><i style="background:' + t.c.accent2 + '"></i></span>' +
        '<span class="tc-body"><span class="aa" style="font-family:\'' + t.css.display + "';font-weight:" + t.css.reg + '">Aa<span style="color:' +
        t.c.accent + '">.</span></span><span class="tn">' + esc(t.name) + '</span><span class="tb">' + esc(t.blurb) + "</span></span>";
      b.addEventListener("click", () => {
        values.theme = t.id; save(); applyTheme(t.id);
        themesEl.querySelectorAll(".theme-card").forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-checked", x === b); });
        drawGallery(); renderPreview();
      });
      themesEl.appendChild(b);
    }
    for (const c of H.COVERS) {
      const b = document.createElement("button");
      b.type = "button"; b.className = "cover-card" + (values.cover === c.id ? " on" : "");
      b.setAttribute("role", "radio"); b.setAttribute("aria-checked", values.cover === c.id);
      b.dataset.id = c.id;
      b.innerHTML = '<span class="tick"></span><span class="art"></span><span class="cap"><span class="cn">' + esc(c.name) +
        '</span><span class="cb">' + esc(c.blurb) + "</span></span>";
      b.addEventListener("click", () => {
        values.cover = c.id; save();
        coversEl.querySelectorAll(".cover-card").forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-checked", x === b); });
        drawGallery(); renderPreview();
      });
      coversEl.appendChild(b);
    }
    for (const key of LOOK_KEYS) {
      const inp = scr.querySelector("#in-" + key);
      const onVal = () => {
        values[key] = (key === "wedding_date" && inp.type === "date") ? (inp.value ? fmtDateVal(inp.value, "long") : "") : inp.value;
        inp.classList.remove("missing"); save(); scheduleGallery();
      };
      inp.addEventListener("input", onVal);
      if (key === "wedding_date") inp.addEventListener("change", onVal);
      inp.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); inp.blur(); } });
    }
    scr.querySelector("#sample-fill").addEventListener("click", () => {
      values = Object.assign(defaults(), JSON.parse(JSON.stringify(window.SAMPLE_VALUES || {})));
      save(); applyTheme(values.theme); go(0);
      statusEl.textContent = "Sample suite loaded. Every value is fictional and labeled SAMPLE.";
    });
    drawGallery(scr);
  }
  let galT = 0;
  function scheduleGallery() { cancelAnimationFrame(galT); galT = requestAnimationFrame(() => { drawGallery(); renderPreview(); }); }
  function drawGallery(root) {
    root = root || stage;
    const fan = root.querySelector("#fan");
    if (fan) {
      const ids = H.COVERS.map((c) => c.id), i = Math.max(0, ids.indexOf(values.cover));
      const pick = { m: ids[i], l: ids[(i + ids.length - 1) % ids.length], r: ids[(i + 1) % ids.length] };
      for (const k in pick) fan.querySelector(".fan-card." + k).innerHTML = H.coverSVG(Object.assign({}, values, { cover: pick[k] }));
    }
    root.querySelectorAll(".cover-card").forEach((b) => {
      const v = Object.assign({}, values, { cover: b.dataset.id });
      b.querySelector(".art").innerHTML = H.coverSVG(v, 'role="img" aria-label="' + esc(b.querySelector(".cn").textContent) + ' welcome sign"');
    });
  }

  // ---- form steps ----
  function fieldHead(f) {
    return '<span class="field-label">' + esc(f.label) + (f.required ? ' <span class="req">Needed</span>' : "") + "</span>" +
      (f.help ? '<span class="field-help">' + esc(f.help) + "</span>" : "");
  }
  // ---- photo field: pick an image, crop it to a portrait frame on a
  // ---- canvas, store the result as a data URL in the autosave state --
  function cropImage(dataUrl, mode, done) {
    const img = new Image();
    img.onload = () => {
      let OW = 512, OH = 512;
      if (mode === "portrait") { OW = 720; OH = 960; }
      const scale = Math.max(OW / img.naturalWidth, OH / img.naturalHeight);
      const sw = OW / scale, sh = OH / scale;
      const cv = document.createElement("canvas");
      cv.width = OW; cv.height = OH;
      const ctx = cv.getContext("2d");
      ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, OW, OH);
      ctx.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, 0, 0, OW, OH);
      done(cv.toDataURL("image/jpeg", 0.86));
    };
    img.onerror = () => done(null);
    img.src = dataUrl;
  }
  function photoFieldEl(f) {
    const wrap = document.createElement("div");
    wrap.className = "field photo-field";
    const mono = () => {
      const a = String(values.partner_one || "W").trim(), b = String(values.partner_two || "S").trim();
      return ((a[0] || "W") + " · " + (b[0] || "S")).toUpperCase();
    };
    const draw = () => {
      const has = !!values[f.key];
      wrap.innerHTML = fieldHead(f) +
        '<div class="photo-row">' +
        (has
          ? '<img class="photo-thumb" alt="Your photo" src="' + values[f.key] + '">'
          : '<span class="photo-thumb mono" aria-hidden="true">' + esc(mono()) + "</span>") +
        '<div class="photo-actions">' +
        '<label class="btn small photo-pick">' + (has ? "Use a different photo" : "Add your photo") +
        '<input type="file" accept="image/*" hidden></label>' +
        (has ? '<button type="button" class="chip photo-remove">Remove photo</button>' : "") +
        '<p class="photo-note">' + (has
          ? "Looking lovely. It prints on your welcome sign, in a gold frame."
          : "No photo yet? Your initials stand in, in the same spot.") + "</p>" +
        "</div></div>";
      const input = wrap.querySelector('input[type="file"]');
      input.addEventListener("change", () => {
        const file = input.files && input.files[0];
        if (!file) return;
        const rd = new FileReader();
        rd.onload = () => cropImage(String(rd.result), f.crop || "square", (out) => {
          if (out) { values[f.key] = out; save(); draw(); schedulePreview(); }
          else statusEl.textContent = "That image would not load. Try a JPG or PNG photo.";
        });
        rd.onerror = () => { statusEl.textContent = "That image would not load. Try a JPG or PNG photo."; };
        rd.readAsDataURL(file);
      });
      const rm = wrap.querySelector(".photo-remove");
      if (rm) rm.addEventListener("click", () => { values[f.key] = ""; save(); draw(); schedulePreview(); });
    };
    draw();
    return wrap;
  }
  function fieldEl(f) {
    if (f.type === "photo") return photoFieldEl(f);
    if (f.type === "check") {
      const wrap = document.createElement("label");
      wrap.className = "check-field" + (values[f.key] ? " on" : "");
      wrap.innerHTML = '<input type="checkbox" data-key="' + f.key + '"' + (values[f.key] ? " checked" : "") + "><span>" + esc(f.label) + "</span>";
      const box = wrap.querySelector("input");
      box.addEventListener("change", () => {
        values[f.key] = box.checked ? "1" : "";
        wrap.classList.toggle("on", box.checked);
        save();
      });
      return wrap;
    }
    if (f.type === "choice") {
      const wrap = document.createElement("div");
      wrap.className = "field";
      let html = fieldHead(f) + '<div class="choice-list" role="radiogroup" aria-label="' + esc(f.label) + '">';
      f.options.forEach((o, i) => {
        html += '<button type="button" class="choice-card' + (values[f.key] === o.text ? " on" : "") + '" data-i="' + i +
          '" role="radio" aria-checked="' + (values[f.key] === o.text) + '"><span class="tick"></span><span class="ct">' +
          esc(o.title) + '</span><span class="cx">' + esc(o.text) + "</span></button>";
      });
      wrap.innerHTML = html + "</div>";
      wrap.querySelectorAll(".choice-card").forEach((b) => b.addEventListener("click", () => {
        values[f.key] = f.options[parseInt(b.dataset.i, 10)].text;
        wrap.querySelectorAll(".choice-card").forEach((x) => {
          const on = x === b;
          x.classList.toggle("on", on); x.setAttribute("aria-checked", on);
        });
        save(); schedulePreview();
      }));
      return wrap;
    }
    const wrap = document.createElement("label");
    wrap.className = "field";
    if (f.type === "area" || f.type === "lines") {
      wrap.innerHTML = fieldHead(f) +
        '<span class="input-wrap area"><textarea id="in-' + f.key + '" data-key="' + f.key + '" rows="' + (f.rows || 3) +
        '" autocomplete="off">' + esc(values[f.key]) + '</textarea><span class="ok"></span></span>';
      const ta = wrap.querySelector("textarea"), iw = wrap.querySelector(".input-wrap");
      const mark = () => iw.classList.toggle("filled", !!String(ta.value).trim());
      mark();
      ta.addEventListener("input", () => { values[f.key] = ta.value; mark(); save(); });
      return wrap;
    }
    if (f.type === "select" || f.type === "state") {
      const cur = String(values[f.key] == null ? "" : values[f.key]);
      const sel = f.type === "state" ? stateAbbr(cur) : cur;
      let opts = f.type === "state" ? US_STATES.map((s) => [s[0], s[0] + " — " + s[1]]) : (f.options || []).map((o) => [o, o]);
      let html = "", selVal = sel;
      if (!cur.trim()) html += '<option value="" selected>Choose one</option>';
      if (cur.trim() && !opts.some((o) => o[0] === sel)) { selVal = cur; opts = opts.concat([[cur, cur]]); }
      for (const o of opts) html += '<option value="' + esc(o[0]) + '"' + (cur.trim() && o[0] === selVal ? " selected" : "") + ">" + esc(o[1]) + "</option>";
      wrap.innerHTML = fieldHead(f) + '<span class="input-wrap sel"><select id="in-' + f.key + '" data-key="' + f.key + '">' + html + "</select></span>";
      const siw = wrap.querySelector(".input-wrap"), sinp = wrap.querySelector("select");
      const smark = () => siw.classList.toggle("filled", !!String(sinp.value).trim());
      smark();
      sinp.addEventListener("change", () => { values[f.key] = sinp.value; sinp.classList.remove("missing"); smark(); save(); schedulePreview(); });
      return wrap;
    }
    const rawVal = values[f.key];
    const pv = f.type === "date" ? parseDateVal(rawVal) : f.type === "time" ? parseTimeVal(rawVal) : "";
    const picker = (f.type === "date" || f.type === "time") && (!String(rawVal || "").trim() || !!pv);
    let itype = "text", ival = esc(rawVal), iattrs = ' autocomplete="' + esc(f.ac || "off") + '"';
    if (picker) { itype = f.type; ival = esc(pv); iattrs = ' autocomplete="off"'; }
    else if (f.type === "tel" || f.type === "email") { itype = f.type; iattrs = ' autocomplete="' + f.type + '" inputmode="' + f.type + '"'; }
    else if (f.type === "url") { itype = "url"; iattrs = ' autocomplete="url" inputmode="url"'; }
    else if (f.type === "num") {
      itype = "number";
      iattrs = ' autocomplete="off"' + (f.min != null ? ' min="' + f.min + '"' : "") + (f.max != null ? ' max="' + f.max + '"' : "") +
        (f.step != null ? ' step="' + f.step + '"' : "") + ' inputmode="' + ((f.step && f.step % 1) ? "decimal" : "numeric") + '"';
    }
    else if (f.type === "money") iattrs = ' autocomplete="off" inputmode="decimal"';
    else if (f.type === "zip") iattrs = ' autocomplete="postal-code" inputmode="numeric"';
    wrap.innerHTML = fieldHead(f) +
      '<span class="input-wrap"><input id="in-' + f.key + '" data-key="' + f.key + '" type="' + itype + '"' + iattrs + ' value="' +
      ival + '"><span class="ok"></span></span>';
    const iw = wrap.querySelector(".input-wrap"), inp = wrap.querySelector("input");
    const mark = () => iw.classList.toggle("filled", !!String(inp.value).trim());
    mark();
    const onVal = () => {
      values[f.key] = picker ? (inp.value ? (f.type === "date" ? fmtDateVal(inp.value, f.dateFormat) : fmtTimeVal(inp.value)) : "") : inp.value;
      inp.classList.remove("missing"); mark(); save(); schedulePreview();
    };
    inp.addEventListener("input", onVal);
    if (picker) inp.addEventListener("change", onVal);
    if (f.type === "money" || f.type === "numfmt") inp.addEventListener("blur", () => {
      const n = f.type === "money" ? fmtMoneyVal(inp.value) : fmtNumVal(inp.value);
      values[f.key] = n;
      if (n !== inp.value) inp.value = n;
      mark(); save();
    });
    return wrap;
  }
  function header(scr, m) {
    scr.insertAdjacentHTML("beforeend", '<div class="eyebrow">' + esc(m.eyebrow) + "</div><h2>" + m.title + '</h2><p class="lede">' + esc(m.lede) + "</p>");
  }
  function renderFields(scr, step) {
    header(scr, META[step.id]);
    let group = null;
    const flush = () => { group = null; };
    for (const f of step.fields) {
      if (LOOK_KEYS.indexOf(f.key) >= 0) continue; // asked on the look screen
      if (f.type === "photo") {
        scr.appendChild(fieldEl(f));
        flush();
      } else if (f.type === "check") {
        if (!group || group.dataset.kind !== "checks") {
          group = document.createElement("div"); group.dataset.kind = "checks";
          scr.appendChild(group);
        }
        group.appendChild(fieldEl(f));
      } else if (f.type === "choice") {
        scr.appendChild(fieldEl(f));
        flush();
      } else {
        if (!group || group.dataset.kind !== "text") {
          group = document.createElement("div"); group.className = "card-group"; group.dataset.kind = "text";
          scr.appendChild(group);
        }
        group.appendChild(fieldEl(f));
      }
    }
    wireEnter(scr);
  }
  function wireEnter(scr) {
    const inputs = [...scr.querySelectorAll('input[type="text"]')];
    inputs.forEach((inp, i) => inp.addEventListener("keydown", (e) => {
      if (e.key !== "Enter") return;
      e.preventDefault();
      if (inputs[i + 1] && inputs[i + 1].offsetParent) inputs[i + 1].focus(); else nextBtn.click();
    }));
  }

  // ---- finish ----
  function countFacts() {
    const raw = JSON.stringify(window.BOOK);
    let spots = 0;
    for (const step of F.steps) for (const f of step.fields) {
      if (!String(values[f.key] || "").trim()) continue;
      for (const ph of f.ph) spots += raw.split(ph).length - 1;
    }
    // the names also print on the welcome sign, all 12 table numbers,
    // the menu, the thank you card and all 6 favor tags
    if (String(values.partner_one || "").trim() && String(values.partner_two || "").trim()) spots += 21;
    const guests = H.parseGuests(values).length;
    return { spots, cards: guests || 16, pages: H.suitePageCount(values) };
  }
  function renderReview(scr) {
    const facts = countFacts(), t = themeOf(values.theme), cv = H.COVERS.find((c) => c.id === values.cover) || H.COVERS[0];
    scr.className += " finale";
    scr.innerHTML =
      '<div class="eyebrow">Ready to print</div>' +
      "<h1>Your suite is <em>ready</em></h1>" +
      '<p class="lede" style="margin:0 auto">' + esc(cv.name) + " welcome sign in " + esc(t.name) + ". Every piece is matched and filled in, ready for the printer.</p>" +
      '<div class="stage3d"><div class="book"><div class="back"></div><div class="pages"></div><div class="face">' +
      H.coverSVG(values, 'role="img" aria-label="Your finished welcome sign"') + '</div></div><div class="book-shadow"></div></div>' +
      '<div class="facts"><div class="fact"><b data-n="' + facts.pages + '">0</b><span>pages in the suite PDF</span></div>' +
      '<div class="fact"><b data-n="' + facts.spots + '">0</b><span>spots filled with your details</span></div>' +
      '<div class="fact"><b data-n="' + facts.cards + '">0</b><span>place cards made</span></div></div>' +
      '<button class="btn primary dl" id="download"><span class="bar"></span><span class="lbl">Download my suite</span><span class="arrow-r" aria-hidden="true"></span></button>' +
      '<p class="after" id="after">One US Letter PDF with the whole suite inside. Print it at home or at any print shop.</p>' +
      '<div class="change"><button class="chip" data-go="0">Change look or style</button>' +
      '<button class="chip" data-go="1">Edit our details</button></div>' +
      '<div class="summary"><details><summary>Check your details <span class="chev"></span></summary><div class="rows" id="rows"></div></details></div>' +
      '<div class="tipnote"><b>A little tip</b>Print one test copy of each piece first and read it slowly, the way a guest will. Names deserve one quiet proofread. Place cards and favor tags print with dashed cut guides; cut along the lines and punch the little circle on each tag for ribbon.</div>';
    let rows = "";
    screens.forEach((s, i) => {
      if (s.kind !== "fields") return;
      let r = "";
      for (const f of s.step.fields) {
        const v = values[f.key];
        if (!v) continue;
        const shown = f.type === "check" ? "Yes" : f.type === "photo" ? "Added"
          : (String(v).length > 110 ? String(v).slice(0, 110) + "..." : String(v));
        r += '<div class="row"><span>' + esc(f.label) + "</span><span>" + esc(shown) + "</span></div>";
      }
      rows += '<div class="grp"><b>' + esc(META[s.id].label) + '</b><button data-go="' + i + '">Edit</button></div>' + r;
    });
    scr.querySelector("#rows").innerHTML = rows;
    scr.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => go(parseInt(b.dataset.go, 10))));
    scr.querySelector("#download").addEventListener("click", download);
    setTimeout(() => scr.querySelectorAll(".fact b").forEach((b) => countUp(b, parseInt(b.dataset.n, 10))), 700);
  }
  function countUp(el, n) {
    const t0 = performance.now(), dur = 900;
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = Math.round(n * e);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  function celebrate() {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = $("confetti"), c = themeOf(values.theme).c;
    const cols = [c.accent, c.gold, c.accent2, c.ink];
    box.innerHTML = "";
    for (let i = 0; i < 70; i++) {
      const s = document.createElement("i");
      if (i % 3 === 0) s.className = "c";
      s.style.left = (Math.random() * 100) + "vw";
      s.style.background = cols[i % cols.length];
      s.style.setProperty("--x", ((Math.random() - 0.5) * 30) + "vw");
      s.style.setProperty("--r", (Math.random() * 900 - 450) + "deg");
      s.style.setProperty("--d", (2.2 + Math.random() * 1.8) + "s");
      s.style.setProperty("--w", (Math.random() * 0.9) + "s");
      box.appendChild(s);
    }
    setTimeout(() => { box.innerHTML = ""; }, 5200);
  }

  /* ---------- buyer access code (hosted copy only) ----------
     Trying the hosted builder is free end to end. Only the final PDF
     download asks for the buyer's unique access code (one per Etsy
     order, emailed to the buyer after purchase). The gate is SHARED:
     ../shared/gate.js (window.BuilderGate) holds the dialog wiring,
     the server-side validate-code call, and the unlock-token cache
     for all five hosted builders. This builder's own data (storage
     key, product name) lives in gate-config.js (window.BUILDER_GATE).
     A successful unlock continues straight into download() below.
     The packaged offline copy has no gate. */
  const gate = window.BuilderGate.create({
    config: window.BUILDER_GATE,
    onUnlocked: function () { download(); }
  });

  /* Download is gated in this hosted copy: without a valid unlock token
     it opens the access code dialog instead, and a successful unlock
     continues straight into this same download. */
  function download() {
    if (!gate.unlocked()) { gate.open(); return; }
    const btn = $("download"), lbl = btn.querySelector(".lbl"), after = $("after");
    if (btn.classList.contains("busy")) return;
    btn.classList.remove("done"); btn.classList.add("busy");
    lbl.textContent = "Building your suite";
    setTimeout(() => {
      try {
        const doc = H.generateBook(values);
        const slug = ((values.partner_one || "our") + "-and-" + (values.partner_two || "wedding")).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
        const name = slug + "-wedding-suite.pdf";
        doc.save(name);
        btn.classList.remove("busy"); btn.classList.add("done");
        lbl.textContent = "Downloaded. Download again?";
        after.textContent = "Saved as " + name + ". Congratulations, and happy wedding day.";
        celebrate();
      } catch (e) {
        btn.classList.remove("busy");
        lbl.textContent = "Try again";
        after.textContent = "Something went wrong building the suite. Your answers are safe, so give it another tap.";
        if (window.console) console.error(e);
      }
    }, 60);
  }

  /* ---------- live preview ---------- */
  let pvT = 0;
  function schedulePreview() { cancelAnimationFrame(pvT); pvT = requestAnimationFrame(renderPreview); }
  function lines(key) {
    return String(values[key] || "").split(/\n|;/).map((s) => s.trim()).filter(Boolean);
  }
  function renderPreview() {
    peekThumb.innerHTML = H.coverSVG(values, 'aria-hidden="true"');
    if (pvPage === "cover") {
      previewEl.innerHTML = H.coverSVG(values, 'role="img" aria-label="Welcome sign preview"');
      return;
    }
    const foot = '<div class="foot">' + val("partner_one", "Partner One") + " &amp; " + val("partner_two", "Partner Two") + "</div>";
    if (pvPage === "program") {
      const rows = lines("order_of_service").slice(0, 8);
      const body = rows.length
        ? rows.map((ln) => { const p = ln.split("|").map((s) => s.trim()); return '<div class="kv"><b>' + esc(p[0]) + "</b><span>" + esc(p.slice(1).join(" | ")) + "</span></div>"; }).join("")
        : '<div class="kv"><b>Prelude</b><span></span></div><div class="kv"><b>Processional</b><span></span></div><div class="kv"><b>Exchange of Vows</b><span></span></div><div class="kv"><b>Recessional</b><span></span></div>';
      previewEl.innerHTML = '<div class="pv"><div class="k">The Ceremony</div><h4>' + val("partner_one", "Partner One") + " and " + val("partner_two", "Partner Two") + '</h4><div class="rule"></div>' + body + foot + "</div>";
    } else {
      const course = (title, key, ph) => {
        const items = lines(key);
        return '<div class="k" style="margin-top:10px">' + title + "</div>" +
          (items.length ? items.map((i) => "<p>" + esc(i) + "</p>").join("") : "<p>" + ph + "</p>");
      };
      previewEl.innerHTML = '<div class="pv"><div class="k">The Menu</div><h4>Dinner is served</h4><div class="rule"></div>' +
        course("To Start", "starters", "Your starters appear here.") +
        course("The Main Course", "mains", "Your main courses appear here.") +
        course("Something Sweet", "desserts", "Your desserts appear here.") + foot + "</div>";
    }
  }
  document.querySelectorAll(".preview-tabs button").forEach((b) => b.addEventListener("click", () => {
    document.querySelectorAll(".preview-tabs button").forEach((x) => x.classList.toggle("active", x === b));
    pvPage = b.dataset.page; renderPreview();
  }));
  function openSheet(open) {
    sideEl.classList.toggle("open", open); scrim.classList.toggle("open", open);
    document.body.style.overflow = open ? "hidden" : "";
  }
  peekBtn.addEventListener("click", () => openSheet(true));
  scrim.addEventListener("click", () => openSheet(false));
  $("sheet-close").addEventListener("click", () => openSheet(false));

  /* ---------- navigation ---------- */
  function requiredMissing() {
    const sc = screens[cur];
    const keys = sc.kind === "look" ? LOOK_KEYS.slice()
      : sc.kind === "fields" ? sc.step.fields.filter((f) => f.required && LOOK_KEYS.indexOf(f.key) < 0).map((f) => f.key) : [];
    const missing = keys.filter((k) => !String(values[k] || "").trim());
    missing.forEach((k) => { const el = $("in-" + k); if (el) { el.classList.remove("missing"); void el.offsetWidth; el.classList.add("missing"); } });
    if (missing.length) { const el = $("in-" + missing[0]); if (el) el.focus({ preventScroll: true }); if (el) el.scrollIntoView({ behavior: "smooth", block: "center" }); }
    return missing;
  }
  function go(i) {
    openSheet(false);
    dir = i < cur ? "back" : "fwd";
    cur = Math.max(0, Math.min(TOTAL - 1, i));
    render();
  }
  nextBtn.addEventListener("click", () => {
    const missing = requiredMissing();
    if (missing.length) {
      statusEl.textContent = screens[cur].kind === "look"
        ? "Your names and your date first, they go right on the welcome sign."
        : "Just the ones marked Needed, then we keep going.";
      return;
    }
    if (cur < TOTAL - 1) go(cur + 1);
  });
  backBtn.addEventListener("click", () => { if (cur > 0) go(cur - 1); });

  applyTheme(values.theme);
  render();
})();
