/* Memorial Program Builder.
   Choose a look, answer a few gentle questions, download a finished
   memorial service program. One topic per screen, autosave to
   localStorage, enter once and it fills everywhere. This is the HOSTED
   copy: trying the builder is free end to end, and only the final
   program download asks for the buyer's access code (see the gate
   block below and gate-config.js). The packaged offline copy in the
   Etsy download has no gate. Your answers stay in this browser; the
   only thing ever sent anywhere is the access code you type, to the
   code check service. */
(function () {
  "use strict";
  const F = window.FIELDS, H = window.MPB;
  const LS_KEY = "mpb-v1";
  const LS_STEP = "mpb-step";
  const $ = (id) => document.getElementById(id);
  const stage = $("stage"), backBtn = $("back"), nextBtn = $("next"), nextLbl = $("next-label");
  const statusEl = $("status"), previewEl = $("preview"), sideEl = $("preview-side");
  const peekBtn = $("peek"), peekThumb = $("peek-thumb"), scrim = $("scrim");

  /* ---------- screens ---------- */
  const META = {
    look: { label: "Choose a look", cheer: "Take your time" },
    details: { label: "Their details", cheer: "One step at a time", eyebrow: "Step 2 · Their details",
      title: "Start with <em>them</em>", lede: "Their name, their dates, and a favorite photograph if you would like one. You can change any of this later.", next: "Next: the service" },
    service: { label: "The service", cheer: "You are doing well", eyebrow: "Step 3 · The service",
      title: "The <em>service</em>", lede: "When and where everyone will gather. Only the details you add will print.", next: "Next: the order of service" },
    order: { label: "Order of service", cheer: "Nearly halfway", eyebrow: "Step 4 · Order of service",
      title: "The order of <em>service</em>", lede: "One part per line, in the order it happens. Add who leads a part after a | if you like. This is your family's service, and it can be as simple as you need.", next: "Next: their story" },
    story: { label: "Life story", cheer: "Take your time", eyebrow: "Step 5 · Life story",
      title: "Their <em>story</em>", lede: "Their life, in your words. There is no perfect way to write this. The honest way is the right way.", next: "Next: readings" },
    readings: { label: "Readings", cheer: "Nearly there", eyebrow: "Step 6 · Readings",
      title: "Words that <em>matter</em>", lede: "Paste or type readings your family loves. The builder includes no poems or readings of its own, so every word here is one your family chose.", next: "Next: photos" },
    photos: { label: "Photos", cheer: "Lovely", eyebrow: "Step 7 · Photos",
      title: "Photographs you <em>treasure</em>", lede: "Up to four photographs, printed together on one page. Add captions if you like: a place, a year, a moment.", next: "Next: thank you" },
    thanks: { label: "Thank you", cheer: "Last little bit", eyebrow: "Step 8 · Thank you",
      title: "With <em>gratitude</em>", lede: "Your thanks, the gathering afterwards if there is one, and a closing line. Skip anything that does not fit your family.", next: "Finish the program" },
    review: { label: "Ready to print", cheer: "It is ready" },
  };
  const screens = [{ kind: "look", id: "look" }];
  F.steps.forEach((s) => screens.push({ kind: "fields", id: s.id, step: s }));
  screens.push({ kind: "review", id: "review" });
  const TOTAL = screens.length;

  /* ---------- state + autosave ---------- */
  function defaults() {
    const v = { cover: "portrait", theme: "garden" };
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
  if (!String(values.full_name || "").trim()) cur = 0;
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
    nextLbl.textContent = sc.kind === "look" ? "This looks right, next" : (META[sc.id].next || "Next");
    renderPreview();
    try { localStorage.setItem(LS_STEP, String(cur)); } catch (e) {}
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // ---- step 1: their name, style, cover ----
  function renderLook(scr) {
    scr.innerHTML =
      '<div class="look-hero"><div class="fan" id="fan" aria-hidden="true"><div class="fan-card l"></div><div class="fan-card r"></div><div class="fan-card m"></div></div>' +
      '<div class="look-copy"><div class="eyebrow">There is no hurry</div>' +
      "<h1>First, choose a <em>look</em></h1>" +
      '<p class="lede">Type their name and see how each cover holds it. Most families finish the whole program in under an hour, and you can stop and come back at any point.</p>' +
      '<div class="name-field"><label for="in-full_name">Who are we remembering?</label>' +
      '<input id="in-full_name" type="text" autocomplete="off" maxlength="80" placeholder="e.g. Margaret Rose Ellis" value="' + esc(values.full_name) + '"></div></div></div>' +
      '<div class="section-label"><h3>Choose a style</h3><small>Colors and type, for the app and the program</small></div>' +
      '<div class="themes" id="themes" role="radiogroup" aria-label="Style"></div>' +
      '<div class="section-label"><h3>Choose a cover</h3><small>Tap one to make it yours</small></div>' +
      '<div class="covers" id="covers" role="radiogroup" aria-label="Cover"></div>' +
      '<div class="sample-row"><button class="sample-btn" id="sample-fill" type="button">See a sample program</button>' +
      '<p class="sample-note">A fictional person, every value labeled SAMPLE, so you can see a finished program before you begin with your own.</p></div>';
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
    const inp = scr.querySelector("#in-full_name");
    inp.addEventListener("input", () => {
      values.full_name = inp.value; inp.classList.remove("missing"); save(); scheduleGallery();
    });
    inp.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); inp.blur(); } });
    scr.querySelector("#sample-fill").addEventListener("click", () => {
      values = Object.assign(defaults(), JSON.parse(JSON.stringify(window.SAMPLE_VALUES || {})));
      save(); applyTheme(values.theme); go(0);
      statusEl.textContent = "Sample program loaded. Every value is fictional and labeled SAMPLE.";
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
  // ---- photo field: pick an image, crop it in the browser (portrait
  // ---- 3:4 for the cover, square for the memory page), store the result
  // ---- as a data URL in the same autosave state ----
  function cropImage(dataUrl, mode, done) {
    const img = new Image();
    img.onload = () => {
      let OW, OH, sw, sh;
      if (mode === "portrait") {
        OW = 720; OH = 960;
        const target = 3 / 4;
        if (img.naturalWidth / img.naturalHeight > target) { sh = img.naturalHeight; sw = sh * target; }
        else { sw = img.naturalWidth; sh = sw / target; }
      } else {
        OW = 512; OH = 512;
        sw = sh = Math.min(img.naturalWidth, img.naturalHeight);
      }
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
    const mono = () => H.initials(String(values.full_name || "Loved One"));
    const draw = () => {
      const has = !!values[f.key];
      const portrait = f.crop === "portrait";
      wrap.innerHTML = fieldHead(f) +
        '<div class="photo-row">' +
        (has
          ? '<img class="photo-thumb' + (portrait ? " portrait" : "") + '" alt="Chosen photograph" src="' + values[f.key] + '">'
          : '<span class="photo-thumb mono' + (portrait ? " portrait" : "") + '" aria-hidden="true">' + esc(mono()) + "</span>") +
        '<div class="photo-actions">' +
        '<label class="btn small photo-pick">' + (has ? "Use a different photo" : "Add a photo") +
        '<input type="file" accept="image/*" hidden></label>' +
        (has ? '<button type="button" class="chip photo-remove">Remove photo</button>' : "") +
        '<p class="photo-note">' + (has
          ? "Saved. It will print in the program, and it never leaves this device."
          : "No photo yet is fine. Their initials stand in, in the same place.") + "</p>" +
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
    let group = null;
    const flush = () => { group = null; };
    for (const f of step.fields) {
      if (f.key === "full_name") continue; // asked on the look screen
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
    let nameCount = 0;
    if (String(values.full_name || "").trim()) {
      nameCount = raw.split("[Full Name]").length - 1 + 2; // cover + back cover
      spots += 2;
    }
    return { spots, nameCount, pages: window.BOOK.pages.length };
  }
  function renderReview(scr) {
    const facts = countFacts(), t = themeOf(values.theme), cv = H.COVERS.find((c) => c.id === values.cover) || H.COVERS[0];
    scr.className += " finale";
    scr.innerHTML =
      '<div class="eyebrow">Ready to print</div>' +
      "<h1>Your program is <em>ready</em></h1>" +
      '<p class="lede" style="margin:0 auto">' + esc(cv.name) + " cover in " + esc(t.name) + ". Every page is laid out gently and ready for the printer.</p>" +
      '<div class="stage3d"><div class="book"><div class="back"></div><div class="pages"></div><div class="face">' +
      H.coverSVG(values, 'role="img" aria-label="Your finished cover"') + '</div></div><div class="book-shadow"></div></div>' +
      '<div class="facts"><div class="fact"><b data-n="' + facts.pages + '">0</b><span>pages, ready to print</span></div>' +
      '<div class="fact"><b data-n="' + facts.spots + '">0</b><span>places your details appear</span></div>' +
      '<div class="fact"><b data-n="' + facts.nameCount + '">0</b><span>times their name is honored</span></div></div>' +
      '<button class="btn primary dl" id="download"><span class="bar"></span><span class="lbl">Download the program</span><span class="arrow-r" aria-hidden="true"></span></button>' +
      '<p class="after" id="after">A US Letter PDF, one page per sheet. Print the pages in order at home or at any copy shop, then stack them in order and staple or clip the stack along the left edge.</p>' +
      '<div class="change"><button class="chip" data-go="0">Change cover or style</button>' +
      '<button class="chip" data-go="1">Edit their details</button></div>' +
      '<div class="summary"><details><summary>Check your details <span class="chev"></span></summary><div class="rows" id="rows"></div></details></div>' +
      '<div class="tipnote"><b>A gentle note on printing</b>Print a single test copy first and read it slowly, the way a guest will. Names and dates deserve one quiet proofread. Keep the PDF as your master copy, and print only as many as you need.</div>';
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

  /* ---------- buyer access code (hosted copy only) ----------
     Trying the hosted builder is free end to end, including the sample
     program. Only the final PDF download asks for the buyer's unique
     access code (one per Etsy order, emailed to the buyer after
     purchase). Validation is SERVER-SIDE: this app calls the
     havenhostkit Supabase validate-code Edge Function (the same system
     that gates the Airbnb welcome book builder), which checks the
     code's hash in the database and returns a signed unlock token
     (30 day expiry) that we store in localStorage under this app's own
     key. A code can be revoked instantly in the database; no app
     redeploy is involved. Codes and hashes never live in this file.
     The packaged offline copy has no gate-config.js and no gate. */
  const GATE = window.MPB_GATE || { enabled: false, etsyShop: "" };
  const LS_UNLOCK = "mpb-unlocked-v1";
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
      gateError.textContent = "This code has been revoked. If you bought the Memorial Program Builder, reply to your order email and we will sort it out.";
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
    lbl.textContent = "Preparing your " + window.BOOK.pages.length + " pages";
    setTimeout(() => {
      try {
        const doc = H.generateBook(values);
        const slug = (values.full_name || "memorial").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
        const name = slug + "-memorial-program.pdf";
        doc.save(name);
        btn.classList.remove("busy"); btn.classList.add("done");
        lbl.textContent = "Downloaded. Download again?";
        after.textContent = "Saved as " + name + ". Print one test copy first, and read it slowly.";
      } catch (e) {
        btn.classList.remove("busy");
        lbl.textContent = "Try again";
        after.textContent = "Something went wrong building the program. Your answers are safe, so give it another tap.";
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
    const foot = '<div class="foot">' + val("full_name", "Their Name") + "&nbsp;&nbsp;·&nbsp;&nbsp;" + (pvPage === "service" ? 3 : 4) + "</div>";
    if (pvPage === "service") {
      const rows = [
        ["Date", val("service_date", "Service date")],
        ["Time", val("service_time", "Service time")],
        ["Place", val("service_place", "Service place")],
        ["Address", val("service_address", "Service address")],
        ["Led by", val("officiant", "Officiant")],
        ["Music", val("music_by", "Music by")],
      ];
      previewEl.innerHTML = '<div class="pv"><div class="k">The Service</div><h4>The service</h4><div class="rule"></div>' +
        rows.map(([k, v]) => '<div class="kv"><b>' + k + "</b><span>" + v + "</span></div>").join("") + foot + "</div>";
    } else {
      const items = String(values.service_items || "").split(/\n/).map((s) => s.trim()).filter(Boolean);
      const list = items.length
        ? items.slice(0, 8).map((it) => {
            const parts = it.split("|").map((s) => s.trim());
            return '<div class="kv"><b>' + esc(parts[0]) + "</b><span>" + esc(parts.slice(1).join(" ")) + "</span></div>";
          }).join("")
        : '<p style="color:var(--mute)">Add the parts of the service in step 4, one per line, and they will appear here in order.</p>';
      previewEl.innerHTML = '<div class="pv"><div class="k">The Service</div><h4>Order of service</h4><div class="rule"></div>' + list + foot + "</div>";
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
    const keys = sc.kind === "look" ? ["full_name"]
      : sc.kind === "fields" ? sc.step.fields.filter((f) => f.required && f.key !== "full_name").map((f) => f.key) : [];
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
        ? "Their name goes on the cover. Add it whenever you are ready."
        : "Just the ones marked Needed, then we keep going.";
      return;
    }
    if (cur < TOTAL - 1) go(cur + 1);
  });
  backBtn.addEventListener("click", () => { if (cur > 0) go(cur - 1); });

  applyTheme(values.theme);
  render();
})();
