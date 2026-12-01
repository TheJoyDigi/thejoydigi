/* Tenant Welcome Book Builder.
   Pick a cover and a style, answer a few guided questions, download a
   finished tenant welcome book. One topic per screen, autosave to
   localStorage, enter once and it fills everywhere. This is the HOSTED
   copy: trying the builder is free end to end, and only the final book
   download asks for the buyer's access code (see the gate block below
   and gate-config.js). The packaged offline copy in the Etsy download
   has no gate. Your answers stay in this browser; the only thing ever
   sent anywhere is the access code you type, to the code check service. */
(function () {
  "use strict";
  const F = window.FIELDS, H = window.LBB;
  const LS_KEY = "lbb-v1";
  const LS_STEP = "lbb-step";
  const $ = (id) => document.getElementById(id);
  const stage = $("stage"), backBtn = $("back"), nextBtn = $("next"), nextLbl = $("next-label");
  const statusEl = $("status"), previewEl = $("preview"), sideEl = $("preview-side");
  const peekBtn = $("peek"), peekThumb = $("peek-thumb"), scrim = $("scrim");

  /* ---------- screens ---------- */
  const META = {
    look: { label: "Pick your look", cheer: "Let's go" },
    landlord: { label: "You, the landlord", cheer: "Great start", eyebrow: "Step 2 · You, the landlord",
      title: "Start with <em>you</em>", lede: "Your name goes on the cover, the welcome letter, and the back page. Type it once, it shows up everywhere.", next: "Next: the property" },
    property: { label: "The property", cheer: "The star of the show", eyebrow: "Step 3 · The property",
      title: "Now, <em>the home</em>", lede: "The facts of the home, exactly as your tenant will read them on day one.", next: "Next: rent basics" },
    rent: { label: "Rent basics", cheer: "The practical bit", eyebrow: "Step 4 · Rent basics",
      title: "Rent, <em>in your words</em>", lede: "The amount, the due date, and how to pay. Anything that sounds like a lease term prints exactly as you type it.", next: "Next: maintenance" },
    maintenance: { label: "Maintenance and repairs", cheer: "No runaround", eyebrow: "Step 5 · Maintenance and repairs",
      title: "Repairs, <em>without the runaround</em>", lede: "How a request reaches you, what counts as an emergency, and when you will get to it.", next: "Next: caring for the home" },
    homecare: { label: "Caring for the home", cheer: "Small habits", eyebrow: "Step 6 · Caring for the home",
      title: "Small habits, <em>happy systems</em>", lede: "Filters, plumbing, trash day, and the quirks of the appliances.", next: "Next: living here" },
    living: { label: "Living here", cheer: "Good neighbors", eyebrow: "Step 7 · Living here",
      title: "The <em>house notes</em>", lede: "Parking, laundry, quiet hours, and your own policies on guests, pets, and smoking, all in your own words.", next: "Next: safety" },
    safety: { label: "Safety", cheer: "Just in case", eyebrow: "Step 8 · Safety",
      title: "The page nobody <em>wants</em> to need", lede: "Shutoffs, alarms, and the numbers that matter on a bad day.", next: "Next: moving out" },
    movingout: { label: "Moving out", cheer: "Endings matter", eyebrow: "Step 9 · Moving out",
      title: "How a stay <em>ends well</em>", lede: "Notice, cleaning, the deposit, and the walk-through, in your own words, read on day one instead of in the last week.", next: "Next: the neighborhood" },
    local: { label: "Around the neighborhood", cheer: "Last little bit", eyebrow: "Step 10 · Around the neighborhood",
      title: "Finish with <em>the neighborhood</em>", lede: "The nearby essentials and your own favorites. The page tenants quietly love most.", next: "Finish my book" },
    review: { label: "Ready to print", cheer: "All done" },
  };
  const screens = [{ kind: "look", id: "look" }];
  F.steps.forEach((s) => screens.push({ kind: "fields", id: s.id, step: s }));
  screens.push({ kind: "review", id: "review" });
  const TOTAL = screens.length;

  /* ---------- state + autosave ---------- */
  function defaults() {
    const v = { cover: "editorial", theme: "heritage" };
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
  if (!String(values.property_address || "").trim()) cur = 0;
  let pvPage = "cover";

  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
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

  // ---- step 1: address, style, cover ----
  function renderLook(scr) {
    scr.innerHTML =
      '<div class="look-hero"><div class="fan" id="fan" aria-hidden="true"><div class="fan-card l"></div><div class="fan-card r"></div><div class="fan-card m"></div></div>' +
      '<div class="look-copy"><div class="eyebrow">Takes about five minutes</div>' +
      "<h1>First, pick your <em>cover</em></h1>" +
      '<p class="lede">Type the property address and watch every cover try it on.</p>' +
      '<div class="name-field"><label for="in-property_address">What is the property address?</label>' +
      '<input id="in-property_address" type="text" autocomplete="off" maxlength="80" placeholder="e.g. 4821 Willow Creek Drive" value="' + esc(values.property_address) + '"></div></div></div>' +
      '<div class="section-label"><h3>Pick a style</h3><small>Colors and fonts, for the app and the book</small></div>' +
      '<div class="themes" id="themes" role="radiogroup" aria-label="Style"></div>' +
      '<div class="section-label"><h3>Pick a cover</h3><small>Tap one, it is all yours</small></div>' +
      '<div class="covers" id="covers" role="radiogroup" aria-label="Cover"></div>' +
      '<div class="sample-row"><button class="sample-btn" id="sample-fill" type="button">Just exploring? Load the sample data</button>' +
      '<p class="sample-note">Fictional landlord, fictional home, every value labeled SAMPLE, so you can see a finished book in one tap.</p></div>';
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
    const inp = scr.querySelector("#in-property_address");
    inp.addEventListener("input", () => {
      values.property_address = inp.value; inp.classList.remove("missing"); save(); scheduleGallery();
    });
    inp.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); inp.blur(); } });
    scr.querySelector("#sample-fill").addEventListener("click", () => {
      values = Object.assign(defaults(), JSON.parse(JSON.stringify(window.SAMPLE_VALUES || {})));
      save(); applyTheme(values.theme); go(0);
      statusEl.textContent = "Sample data loaded. Every value is fictional and labeled SAMPLE.";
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
      b.querySelector(".art").innerHTML = H.coverSVG(v, 'role="img" aria-label="' + esc(b.querySelector(".cn").textContent) + ' cover"');
    });
  }

  // ---- form steps ----
  function fieldHead(f) {
    return '<span class="field-label">' + esc(f.label) + (f.required ? ' <span class="req">Needed</span>' : "") + "</span>" +
      (f.help ? '<span class="field-help">' + esc(f.help) + "</span>" : "");
  }
  // ---- photo field: pick an image, crop it to a wide 2:1 frame on a
  // ---- canvas, store the result as a data URL in the autosave state ----
  function cropToWide(dataUrl, done) {
    const img = new Image();
    img.onload = () => {
      const OW = 1008, OH = 504;
      const scale = Math.max(OW / img.naturalWidth, OH / img.naturalHeight);
      const w = img.naturalWidth * scale, h = img.naturalHeight * scale;
      const cv = document.createElement("canvas");
      cv.width = OW; cv.height = OH;
      const ctx = cv.getContext("2d");
      ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, OW, OH);
      ctx.drawImage(img, (OW - w) / 2, (OH - h) / 2, w, h);
      done(cv.toDataURL("image/jpeg", 0.86));
    };
    img.onerror = () => done(null);
    img.src = dataUrl;
  }
  function photoFieldEl(f) {
    const wrap = document.createElement("div");
    wrap.className = "field photo-field";
    const mono = () => {
      const n = String(values.property_address || "Home").trim().split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w));
      return ((n[0] || "H")[0] + (n.length > 1 ? n[1][0] : "")).toUpperCase();
    };
    const draw = () => {
      const has = !!values[f.key];
      wrap.innerHTML = fieldHead(f) +
        '<div class="photo-row">' +
        (has
          ? '<img class="photo-thumb wide" alt="The home" src="' + values[f.key] + '">'
          : '<span class="photo-thumb mono" aria-hidden="true">' + esc(mono()) + "</span>") +
        '<div class="photo-actions">' +
        '<label class="btn small photo-pick">' + (has ? "Use a different photo" : "Add a photo of the home") +
        '<input type="file" accept="image/*" hidden></label>' +
        (has ? '<button type="button" class="chip photo-remove">Remove photo</button>' : "") +
        '<p class="photo-note">' + (has
          ? "Looking good. It prints at the top of the at a glance page."
          : "No photo yet? The book looks finished without one.") + "</p>" +
        "</div></div>";
      const input = wrap.querySelector('input[type="file"]');
      input.addEventListener("change", () => {
        const file = input.files && input.files[0];
        if (!file) return;
        const rd = new FileReader();
        rd.onload = () => cropToWide(String(rd.result), (out) => {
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
    wrap.innerHTML = fieldHead(f) +
      '<span class="input-wrap"><input id="in-' + f.key + '" data-key="' + f.key + '" type="text" autocomplete="off" value="' +
      esc(values[f.key]) + '"><span class="ok"></span></span>';
    const iw = wrap.querySelector(".input-wrap"), inp = wrap.querySelector("input");
    const mark = () => iw.classList.toggle("filled", !!String(inp.value).trim());
    mark();
    inp.addEventListener("input", () => { values[f.key] = inp.value; inp.classList.remove("missing"); mark(); save(); schedulePreview(); });
    return wrap;
  }
  function header(scr, m) {
    scr.insertAdjacentHTML("beforeend", '<div class="eyebrow">' + esc(m.eyebrow) + "</div><h2>" + m.title + '</h2><p class="lede">' + esc(m.lede) + "</p>");
  }
  function renderFields(scr, step) {
    header(scr, META[step.id]);
    if (step.note) {
      const n = document.createElement("div");
      n.className = "step-note";
      n.innerHTML = "<b>In your own words</b>" + esc(window.LEGAL_NOTE || "") +
        " This book is a welcome guide, not a lease, and it never states rules of its own.";
      scr.appendChild(n);
    }
    let group = null;
    const flush = () => { group = null; };
    for (const f of step.fields) {
      if (f.key === "property_address") continue; // asked on the look screen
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
    let addrCount = 0;
    if (String(values.property_address || "").trim()) {
      addrCount = raw.split("[Property Address]").length - 1 + 2; // cover + back cover
      spots += 2;
    }
    return { spots, addrCount, pages: window.BOOK.pages.length };
  }
  function renderReview(scr) {
    const facts = countFacts(), t = themeOf(values.theme), cv = H.COVERS.find((c) => c.id === values.cover) || H.COVERS[0];
    scr.className += " finale";
    scr.innerHTML =
      '<div class="eyebrow">Ready to print</div>' +
      "<h1>Your book is <em>ready</em></h1>" +
      '<p class="lede" style="margin:0 auto">' + esc(cv.name) + " cover in " + esc(t.name) + ". Every page is filled in and laid out, ready for the printer.</p>" +
      '<div class="stage3d"><div class="book"><div class="back"></div><div class="pages"></div><div class="face">' +
      H.coverSVG(values, 'role="img" aria-label="Your finished cover"') + '</div></div><div class="book-shadow"></div></div>' +
      '<div class="facts"><div class="fact"><b data-n="' + facts.pages + '">0</b><span>pages, ready to print</span></div>' +
      '<div class="fact"><b data-n="' + facts.spots + '">0</b><span>spots filled with your details</span></div>' +
      '<div class="fact"><b data-n="' + facts.addrCount + '">0</b><span>times the address shows up</span></div></div>' +
      '<button class="btn primary dl" id="download"><span class="bar"></span><span class="lbl">Download my book</span><span class="arrow-r" aria-hidden="true"></span></button>' +
      '<p class="after" id="after">A US Letter PDF. Print it at home or at any print shop, or send it to your tenant ahead of move-in day.</p>' +
      '<div class="change"><button class="chip" data-go="0">Change cover or style</button>' +
      '<button class="chip" data-go="1">Edit my details</button></div>' +
      '<div class="summary"><details><summary>Check your details <span class="chev"></span></summary><div class="rows" id="rows"></div></details></div>' +
      '<div class="tipnote"><b>A little tip</b>Print one copy for move-in day, leave it on the kitchen counter, and keep the PDF as your master. New tenant next year? Your answers will be waiting, so the next book takes two minutes, not twenty.</div>';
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
     Trying the hosted builder is free end to end, including the sample
     book. Only the final PDF download asks for the buyer's unique
     access code (one per Etsy order, emailed to the buyer after
     purchase). Validation is SERVER-SIDE: this app calls the
     havenhostkit Supabase validate-code Edge Function (the same system
     that gates the Airbnb welcome book builder), which checks the
     code's hash in the database and returns a signed unlock token
     (30 day expiry) that we store in localStorage under this app's own
     key. A code can be revoked instantly in the database; no app
     redeploy is involved. Codes and hashes never live in this file.
     The packaged offline copy has no gate-config.js and no gate. */
  const GATE = window.TWB_GATE || { enabled: false, etsyShop: "" };
  const LS_UNLOCK = "twb-unlocked-v1";
  function storedToken() {
    try {
      const raw = localStorage.getItem(LS_UNLOCK);
      if (!raw) return null;
      const t = JSON.parse(raw);
      if (!t.token || !t.expires_at || t.expires_at * 1000 < Date.now()) return null;
      return t;
    } catch (e) { return null; }
  }
  function gateUnlocked() {
    if (!GATE.enabled) return true;
    return !!storedToken();
  }
  async function validateCode(raw) {
    const code = String(raw || "").trim().toUpperCase();
    if (!code) return { ok: false, error: "empty" };
    let res;
    try {
      res = await fetch(GATE.supabaseUrl + "/functions/v1/validate-code", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "apikey": GATE.supabaseAnonKey,
          "Authorization": "Bearer " + GATE.supabaseAnonKey
        },
        body: JSON.stringify({ code: code })
      });
    } catch (e) {
      return { ok: false, error: "network" };
    }
    if (res.status === 200) {
      try {
        const body = await res.json();
        return { ok: true, token: body.token, expires_at: body.expires_at };
      } catch (e) { return { ok: false, error: "network" }; }
    }
    let err = "invalid_code";
    try {
      const body = await res.json();
      if (body && body.error) err = body.error;
    } catch (e) {}
    return { ok: false, error: err };
  }
  const gateEl = $("gate"), gateInput = $("gate-code"), gateError = $("gate-error");
  function openGate() {
    gateError.textContent = "";
    gateEl.hidden = false;
    document.body.style.overflow = "hidden";
    setTimeout(() => gateInput.focus(), 60);
  }
  function closeGate() {
    gateEl.hidden = true;
    document.body.style.overflow = "";
  }
  async function tryUnlock() {
    const btn = $("gate-unlock");
    if (btn.disabled) return;
    btn.disabled = true;
    const result = await validateCode(gateInput.value);
    btn.disabled = false;
    if (result.ok) {
      try {
        localStorage.setItem(LS_UNLOCK, JSON.stringify({ token: result.token, expires_at: result.expires_at }));
      } catch (e) {}
      closeGate();
      download();
    } else if (result.error === "network") {
      // Never silently unlock on a failed check.
      gateError.textContent = "Couldn't check your code. Check your connection and try again.";
      gateInput.focus();
    } else if (result.error === "code_revoked") {
      gateError.textContent = "This code has been revoked. If you bought the Tenant Welcome Book Builder, reply to your order email and we will sort it out.";
      gateInput.classList.add("missing");
      gateInput.focus();
      gateInput.select();
    } else {
      gateError.textContent = "That code does not match. Check the access code in the email we sent after your purchase and try again.";
      gateInput.classList.add("missing");
      gateInput.focus();
      gateInput.select();
    }
  }
  if (gateEl) {
    $("gate-unlock").addEventListener("click", tryUnlock);
    $("gate-close").addEventListener("click", closeGate);
    gateEl.addEventListener("click", (e) => { if (e.target === gateEl) closeGate(); });
    gateInput.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); tryUnlock(); } });
    gateInput.addEventListener("input", () => gateInput.classList.remove("missing"));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !gateEl.hidden) closeGate(); });
  }

  /* Download is gated in this hosted copy: without a valid unlock token
     it opens the access code dialog instead, and a successful unlock
     continues straight into this same download. */
  function download() {
    if (!gateUnlocked()) { openGate(); return; }
    const btn = $("download"), lbl = btn.querySelector(".lbl"), after = $("after");
    if (btn.classList.contains("busy")) return;
    btn.classList.remove("done"); btn.classList.add("busy");
    lbl.textContent = "Binding your " + window.BOOK.pages.length + " pages";
    setTimeout(() => {
      try {
        const doc = H.generateBook(values);
        const slug = (values.property_address || "my-property").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
        const name = slug + "-tenant-welcome-book.pdf";
        doc.save(name);
        btn.classList.remove("busy"); btn.classList.add("done");
        lbl.textContent = "Downloaded. Download again?";
        after.textContent = "Saved as " + name + ". Welcome your tenants well.";
        celebrate();
      } catch (e) {
        btn.classList.remove("busy");
        lbl.textContent = "Try again";
        after.textContent = "Something went wrong building the book. Your answers are safe, so give it another tap.";
        if (window.console) console.error(e);
      }
    }, 60);
  }

  /* ---------- live preview ---------- */
  let pvT = 0;
  function schedulePreview() { cancelAnimationFrame(pvT); pvT = requestAnimationFrame(renderPreview); }
  function renderPreview() {
    peekThumb.innerHTML = H.coverSVG(values, 'aria-hidden="true"');
    if (pvPage === "cover") {
      previewEl.innerHTML = H.coverSVG(values, 'role="img" aria-label="Cover preview"');
      return;
    }
    const foot = '<div class="foot">' + val("property_address", "Your Address") + "&nbsp;&nbsp;·&nbsp;&nbsp;" + (pvPage === "glance" ? 3 : 4) + "</div>";
    if (pvPage === "glance") {
      const rows = [
        ["Address", val("property_address", "Your address")],
        ["Unit", val("property_unit", "Unit")],
        ["Home type", val("property_type", "apartment")],
        ["Bedrooms", val("beds", "Bedrooms")], ["Bathrooms", val("baths", "Bathrooms")],
        ["Living space", val("sqft", "Sq ft") + " sq ft"],
        ["Move-in date", val("move_in_date", "Move-in date")],
      ];
      previewEl.innerHTML = '<div class="pv"><div class="k">The Home</div><h4>Your home at a glance</h4><div class="rule"></div>' +
        rows.map(([k, v]) => '<div class="kv"><b>' + k + "</b><span>" + v + "</span></div>").join("") + foot + "</div>";
    } else {
      const how = values.rent_how ? esc(values.rent_how) : "Write how rent is paid in step 4 and it will appear here, word for word.";
      previewEl.innerHTML = '<div class="pv"><div class="k">Rent</div><h4>Rent basics</h4><div class="rule"></div>' +
        '<div class="wifi-box"><small>Monthly rent</small><div class="big">' + val("rent_amount", "Your rent") + "</div></div>" +
        "<p>" + how + "</p>" + foot + "</div>";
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
    const keys = sc.kind === "look" ? ["property_address"]
      : sc.kind === "fields" ? sc.step.fields.filter((f) => f.required && f.key !== "property_address").map((f) => f.key) : [];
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
        ? "Give the home an address first, it goes right on the cover."
        : "Just the ones marked Needed, then we keep going.";
      return;
    }
    if (cur < TOTAL - 1) go(cur + 1);
  });
  backBtn.addEventListener("click", () => { if (cur > 0) go(cur - 1); });

  applyTheme(values.theme);
  render();
})();
