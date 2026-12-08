/* Wedding Day-Of Binder Builder.
   Choose a look, answer one topic per screen, download a finished
   54 page day-of binder and an 8 page phone itinerary. Autosave to
   localStorage, enter once and it fills everywhere. There is no access
   gate: the downloads are always available. Everything runs in this
   browser. Nothing is sent anywhere. */
(function () {
  "use strict";
  const F = window.FIELDS, H = window.WDB;
  const LS_KEY = "wdb-v1";
  const LS_STEP = "wdb-step";
  const $ = (id) => document.getElementById(id);
  const stage = $("stage"), backBtn = $("back"), nextBtn = $("next"), nextLbl = $("next-label");
  const statusEl = $("status"), previewEl = $("preview"), sideEl = $("preview-side");
  const peekBtn = $("peek"), peekThumb = $("peek-thumb"), scrim = $("scrim");

  /* ---------- screens ---------- */
  const META = {
    look: { label: "Choose a look", cheer: "Let's begin" },
    couple: { label: "The couple", cheer: "Here we go", eyebrow: "The couple",
      title: "Start with <em>you two</em>", lede: "Your names go on the cover and the footer of every page. Only the two names are needed; everything else can wait.", next: "Next: venues" },
    venues: { label: "Venues", cheer: "Nice start", eyebrow: "Venues",
      title: "Where it <em>happens</em>", lede: "The ceremony and reception, with addresses and start times, plus where each of you gets ready.", next: "Next: the countdown" },
    countdown: { label: "Countdown", cheer: "Already written", eyebrow: "Countdown checklists",
      title: "The countdown is <em>written for you</em>", lede: "Six checklist pages, from twelve months out to the night before. Nothing to fill in here. Each page leaves blank rows for your own to-dos.", next: "Next: budget" },
    budget: { label: "Budget", cheer: "Numbers, gently", eyebrow: "Budget",
      title: "The <em>budget</em>", lede: "Add a row per cost. The binder totals each category and shows what is still to pay.", next: "Next: guests" },
    guests: { label: "Guests", cheer: "Your people", eyebrow: "Guest list",
      title: "The <em>guest list</em>", lede: "One row per invitation or household. The binder counts heads and RSVPs for you.", next: "Next: seating" },
    seating: { label: "Seating", cheer: "Good company", eyebrow: "Seating",
      title: "Who sits <em>where</em>", lede: "One row per table. The binder draws the head table and each round table with the names at it.", next: "Next: vendors" },
    vendors: { label: "Vendors", cheer: "Your team", eyebrow: "Vendors",
      title: "Your <em>vendors</em>", lede: "Contacts, arrival times, and balances. They fill the directory, the payment schedule, the wallet cards, and the emergency page.", next: "Next: wedding party" },
    party: { label: "Wedding party", cheer: "Halfway there", eyebrow: "Wedding party",
      title: "The <em>wedding party</em>", lede: "Everyone standing with you, plus family with a role on the day.", next: "Next: ceremony" },
    ceremony: { label: "Ceremony", cheer: "The heart of it", eyebrow: "Ceremony",
      title: "The <em>ceremony</em>", lede: "The order of the ceremony, who walks in when, and the readings.", next: "Next: reception" },
    reception: { label: "Reception", cheer: "Party time", eyebrow: "Reception",
      title: "The <em>reception</em>", lede: "The order of events, the songs that matter, the toasts, and the end of the night.", next: "Next: timeline" },
    timeline: { label: "Timeline", cheer: "Hour by hour", eyebrow: "Day-of timeline",
      title: "The day, <em>hour by hour</em>", lede: "This is the page your coordinator and wedding party live by. It also fills the phone itinerary.", next: "Next: emergency" },
    emergency: { label: "Emergency", cheer: "Just in case", eyebrow: "Emergency and backup",
      title: "Who to call, and <em>plan B</em>", lede: "The people to call first, and what happens if the weather turns.", next: "Next: photos" },
    photos: { label: "Photos", cheer: "Say cheese", eyebrow: "Photo shot list",
      title: "The <em>shot list</em>", lede: "The classic family groupings are already listed with your names. Add the extras that matter to you.", next: "Next: vows" },
    vows: { label: "Vows", cheer: "The words", eyebrow: "Vows and speeches",
      title: "Your <em>vows</em>", lede: "Type them here to keep a printed copy, or leave them blank for lined pages to write on by hand.", next: "Next: honeymoon" },
    honeymoon: { label: "Honeymoon", cheer: "Almost there", eyebrow: "Honeymoon",
      title: "The <em>honeymoon</em>", lede: "Where you are going, how you are getting there, and where you are staying.", next: "Next: thank yous" },
    thanks: { label: "Thank yous", cheer: "Last step", eyebrow: "Thank you tracker",
      title: "Gifts and <em>thank yous</em>", lede: "Gifts that have already arrived. The tracker page keeps blank rows for the rest.", next: "Finish the binder" },
    review: { label: "Ready to print", cheer: "Congratulations" },
  };
  const screens = [{ kind: "look", id: "look" }];
  F.steps.forEach((s) => screens.push({ kind: s.id === "countdown" ? "countdown" : "fields", id: s.id, step: s }));
  screens.push({ kind: "review", id: "review" });
  const TOTAL = screens.length;
  const COUPLE_AT = screens.findIndex((s) => s.id === "couple");

  /* ---------- state + autosave ---------- */
  const fieldsOf = () => { const out = []; for (const s of F.steps) for (const f of s.fields) out.push(f); return out; };
  function defaults() {
    const v = { cover: "arch", theme: "ivory" };
    for (const f of fieldsOf()) v[f.key] = f.type === "repeat" ? [] : (f.default || "");
    return v;
  }
  function load() {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (!raw) return null;
      const v = JSON.parse(raw);
      const d = defaults();
      for (const k in d) if (v[k] === undefined || (Array.isArray(d[k]) && !Array.isArray(v[k]))) v[k] = d[k];
      return v;
    } catch (e) { return null; }
  }
  let values = load() || defaults();
  let saveT = 0;
  function saveNow() { try { localStorage.setItem(LS_KEY, JSON.stringify(values)); } catch (e) {} }
  function save() { clearTimeout(saveT); saveT = setTimeout(saveNow, 120); }
  window.addEventListener("pagehide", saveNow);
  const namesIn = () => String(values.partner1 || "").trim() && String(values.partner2 || "").trim();
  let cur = 0;
  try { cur = Math.min(Math.max(parseInt(localStorage.getItem(LS_STEP), 10) || 0, 0), TOTAL - 1); } catch (e) {}
  if (!namesIn()) cur = Math.min(cur, COUPLE_AT);
  let pvPage = "cover";

  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const val = (key, fallback) => values[key] ? esc(values[key]) : '<span class="val">' + esc(fallback) + "</span>";
  const themeOf = (id) => H.THEMES.find((t) => t.id === id) || H.THEMES[0];
  const first = (s) => String(s || "").trim().split(/\s+/)[0] || "";

  /* ---------- theme: restyle the whole app ---------- */
  function applyTheme(id) {
    const t = themeOf(id), c = t.c, r = document.documentElement.style;
    const map = { ink: "--ink", paper: "--paper", accent: "--accent", accent2: "--accent2", gold: "--gold", goldTx: "--gold-tx",
      tint: "--tint", hair: "--hair", mute: "--mute", onInk: "--on-ink" };
    for (const k in map) r.setProperty(map[k], c[k]);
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
    else if (sc.kind === "countdown") renderCountdown(scr);
    else if (sc.kind === "fields") renderFields(scr, sc.step);
    else renderReview(scr);
    [...scr.children].forEach((el, i) => el.style.setProperty("--i", Math.min(i, 8)));
    stage.replaceChildren(scr);
    if (sc.kind !== "review") $("confetti").innerHTML = "";
    nextLbl.textContent = sc.kind === "look" ? "This looks right, next" : (META[sc.id].next || "Next");
    renderPreview();
    try { localStorage.setItem(LS_STEP, String(cur)); } catch (e) {}
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (sc.kind === "review") setTimeout(celebrate, 450);
  }

  // ---- step 1: style and cover ----
  function renderLook(scr) {
    scr.innerHTML =
      '<div class="look-hero"><div class="fan" id="fan" aria-hidden="true"><div class="fan-card l"></div><div class="fan-card r"></div><div class="fan-card m"></div></div>' +
      '<div class="look-copy"><div class="eyebrow">Your wedding day, in one binder</div>' +
      "<h1>First, choose a <em>look</em></h1>" +
      '<p class="lede">Pick a style and a cover. Then answer a few questions, one topic at a time, and download a finished 54 page day-of binder plus a phone itinerary. Your answers save as you go, so you can stop and come back any time.</p></div></div>' +
      '<div class="section-label"><h3>Choose a style</h3><small>Colors for the app and the binder</small></div>' +
      '<div class="themes" id="themes" role="radiogroup" aria-label="Style"></div>' +
      '<div class="section-label"><h3>Choose a cover</h3><small>Tap one to make it yours</small></div>' +
      '<div class="covers" id="covers" role="radiogroup" aria-label="Cover"></div>' +
      '<div class="sample-row"><button class="sample-btn" id="sample-fill" type="button">See a sample binder</button>' +
      '<p class="sample-note">Fills the builder with a fictional couple, Maya Chen and Jordan Ellis, so you can see a finished binder before you begin. Your own answers replace it whenever you like.</p></div>';
    const themesEl = scr.querySelector("#themes"), coversEl = scr.querySelector("#covers");
    for (const t of H.THEMES) {
      const b = document.createElement("button");
      b.type = "button"; b.className = "theme-card" + (values.theme === t.id ? " on" : "");
      b.setAttribute("role", "radio"); b.setAttribute("aria-checked", values.theme === t.id);
      b.dataset.id = t.id;
      b.style.setProperty("--tp", t.c.paper); b.style.setProperty("--ti", t.c.ink);
      b.innerHTML = '<span class="tick"></span><span class="sw"><i style="background:' + t.c.paper + '"></i><i style="background:' + t.c.accent +
        '"></i><i style="background:' + t.c.ink + '"></i><i style="background:' + t.c.accent2 + '"></i></span>' +
        '<span class="tc-body"><span class="aa">Aa<span style="color:' + t.c.accent + '">.</span></span><span class="tn">' + esc(t.name) +
        '</span><span class="tb">' + esc(t.blurb) + "</span></span>";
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
    scr.querySelector("#sample-fill").addEventListener("click", () => {
      values = Object.assign(defaults(), JSON.parse(JSON.stringify(window.SAMPLE_VALUES || {})));
      saveNow(); applyTheme(values.theme); go(0);
      statusEl.textContent = "Sample wedding loaded: Maya Chen and Jordan Ellis are a fictional couple.";
    });
    drawGallery(scr);
  }
  function drawGallery(root) {
    root = root || stage;
    const fan = root.querySelector("#fan");
    if (fan) {
      const ids = H.COVERS.map((c) => c.id), i = Math.max(0, ids.indexOf(values.cover));
      const themes = H.THEMES.map((t) => t.id), ti = Math.max(0, themes.indexOf(values.theme));
      const pick = {
        m: { cover: ids[i] },
        l: { cover: ids[(i + 1) % ids.length], theme: themes[(ti + 1) % themes.length] },
        r: { cover: ids[(i + 1) % ids.length], theme: themes[(ti + 2) % themes.length] },
      };
      for (const k in pick) fan.querySelector(".fan-card." + k).innerHTML = H.coverSVG(Object.assign({}, values, pick[k]));
    }
    root.querySelectorAll(".cover-card").forEach((b) => {
      const v = Object.assign({}, values, { cover: b.dataset.id });
      b.querySelector(".art").innerHTML = H.coverSVG(v, 'role="img" aria-label="' + esc(b.querySelector(".cn").textContent) + ' cover"');
    });
  }

  // ---- countdown: a fixed section, shown not asked ----
  function renderCountdown(scr) {
    header(scr, META.countdown);
    const pages = window.BOOK.pages.filter((p) => p.type === "checklist");
    let html = '<div class="card-group countdown-list">';
    for (const p of pages) {
      html += '<div class="cd-row"><span class="cd-n">' + p.n + '</span><span class="cd-t">' + p.headline.replace(/\*/g, "") +
        '</span><span class="cd-c">' + p.x.length + " tasks</span></div>";
    }
    scr.insertAdjacentHTML("beforeend", html + "</div>");
    scr.insertAdjacentHTML("beforeend", '<p class="fineprint" style="text-align:left;margin-top:14px">The countdown is general planning guidance, written to suit most weddings. Cross out anything that does not fit yours.</p>');
  }

  // ---- form steps ----
  function capOf(f) { return H.CAPS[f.key] || 99; }
  function helpOf(f) { return String(f.help || "").replace("{cap}", String(capOf(f))); }
  function fieldHead(f) {
    return '<span class="field-label">' + esc(f.label) + (f.required ? ' <span class="req">Needed</span>' : "") + "</span>" +
      (f.help ? '<span class="field-help">' + esc(helpOf(f)) + "</span>" : "");
  }
  function fieldEl(f) {
    if (f.type === "repeat") return repeatEl(f);
    const wrap = document.createElement("label");
    wrap.className = "field";
    if (f.type === "area" || f.type === "lines") {
      wrap.innerHTML = fieldHead(f) +
        '<span class="input-wrap area"><textarea id="in-' + f.key + '" data-key="' + f.key + '" rows="' + (f.rows || 3) +
        '" autocomplete="off">' + esc(values[f.key]) + '</textarea><span class="ok"></span></span>';
      const ta = wrap.querySelector("textarea"), iw = wrap.querySelector(".input-wrap");
      const mark = () => iw.classList.toggle("filled", !!String(ta.value).trim());
      mark();
      ta.addEventListener("input", () => { values[f.key] = ta.value; mark(); save(); schedulePreview(); });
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

  /* repeatable rows: a card per row, columns as small labeled inputs */
  function sideLabel(o) {
    if (o === "Partner one") return first(values.partner1) ? first(values.partner1) + "'s side" : "Partner one";
    if (o === "Partner two") return first(values.partner2) ? first(values.partner2) + "'s side" : "Partner two";
    return o;
  }
  function repeatEl(f) {
    const wrap = document.createElement("div");
    wrap.className = "field rep";
    wrap.dataset.key = f.key;
    const capN = capOf(f);
    const rows = () => (Array.isArray(values[f.key]) ? values[f.key] : (values[f.key] = []));
    const draw = (focusRow) => {
      const list = rows();
      let html = '<div class="rep-head">' + fieldHead(f) + "</div>" +
        '<div class="rep-count" aria-live="polite">' + list.length + " of " + capN + " " + esc(f.noun) + (capN === 1 ? "" : "s") + " print</div>" +
        '<div class="rep-rows">';
      list.forEach((r, i) => {
        html += '<div class="rep-row" data-i="' + i + '"><div class="rep-top"><span class="rep-n">' + (i + 1) + "</span>" +
          '<button type="button" class="rep-del" data-del="' + i + '" aria-label="Remove ' + esc(f.noun) + " " + (i + 1) + '">Remove</button></div><div class="rep-cells">';
        for (const c of f.cols) {
          const id = "rep-" + f.key + "-" + i + "-" + c.k;
          const v = r[c.k] == null ? "" : r[c.k];
          html += '<label class="rc s' + (c.span || 3) + (c.type === "check" ? " chk" : "") + '"><span>' + esc(c.label) + "</span>";
          if (c.type === "select") {
            html += '<select id="' + id + '" data-c="' + c.k + '" data-i="' + i + '">' + c.options.map((o) =>
              '<option value="' + esc(o) + '"' + (o === v ? " selected" : "") + ">" + esc(f.key === "party" || f.key === "guests" ? sideLabel(o) : o) + "</option>").join("") + "</select>";
          } else if (c.type === "check") {
            html += '<input type="checkbox" id="' + id + '" data-c="' + c.k + '" data-i="' + i + '"' + (v ? " checked" : "") + ">";
          } else {
            html += '<input type="text" id="' + id + '" data-c="' + c.k + '" data-i="' + i + '" autocomplete="off"' + (c.num ? ' inputmode="decimal"' : "") +
              ' value="' + esc(v) + '">';
          }
          html += "</label>";
        }
        html += "</div></div>";
      });
      html += "</div>";
      const full = list.length >= capN;
      html += '<button type="button" class="btn small rep-add" id="add-' + f.key + '"' + (full ? " disabled" : "") + ">" +
        (full ? "All " + capN + " rows are in use" : "Add " + (/^[aeiou]/i.test(f.noun) ? "an " : "a ") + esc(f.noun)) + "</button>";
      wrap.innerHTML = html;
      wrap.querySelectorAll("input[data-c], select[data-c]").forEach((el) => {
        const ev = el.type === "checkbox" || el.tagName === "SELECT" ? "change" : "input";
        el.addEventListener(ev, () => {
          const i = parseInt(el.dataset.i, 10), k = el.dataset.c;
          rows()[i][k] = el.type === "checkbox" ? (el.checked ? "1" : "") : el.value;
          save(); schedulePreview();
        });
      });
      wrap.querySelectorAll("[data-del]").forEach((b) => b.addEventListener("click", () => {
        rows().splice(parseInt(b.dataset.del, 10), 1); save(); draw(); schedulePreview();
      }));
      wrap.querySelector(".rep-add").addEventListener("click", () => {
        if (rows().length >= capN) return;
        const row = {};
        const prev = rows()[rows().length - 1];
        for (const c of f.cols) row[c.k] = c.type === "select" ? (prev && c.k === "part" ? prev[c.k] : (prev && c.k === "side" ? prev[c.k] : c.options[0])) : "";
        rows().push(row); save(); draw(rows().length - 1);
      });
      if (focusRow != null) {
        const firstText = wrap.querySelector('.rep-row[data-i="' + focusRow + '"] input[type="text"]');
        if (firstText) firstText.focus({ preventScroll: false });
      }
    };
    draw();
    return wrap;
  }
  function header(scr, m) {
    scr.insertAdjacentHTML("beforeend", '<div class="eyebrow">' + esc(m.eyebrow) + "</div><h2>" + m.title + '</h2><p class="lede">' + esc(m.lede) + "</p>");
  }
  function renderFields(scr, step) {
    header(scr, META[step.id]);
    let group = null;
    for (const f of step.fields) {
      if (f.type === "repeat") { scr.appendChild(fieldEl(f)); group = null; continue; }
      if (!group) {
        group = document.createElement("div"); group.className = "card-group";
        scr.appendChild(group);
      }
      group.appendChild(fieldEl(f));
    }
    wireEnter(scr);
  }
  function wireEnter(scr) {
    const inputs = [...scr.querySelectorAll('.card-group input[type="text"]')];
    inputs.forEach((inp, i) => inp.addEventListener("keydown", (e) => {
      if (e.key !== "Enter") return;
      e.preventDefault();
      if (inputs[i + 1] && inputs[i + 1].offsetParent) inputs[i + 1].focus(); else nextBtn.click();
    }));
  }

  // ---- finish ----
  function countFacts() {
    let rows = 0, details = 0;
    for (const f of fieldsOf()) {
      if (f.type === "repeat") rows += Math.min((values[f.key] || []).length, capOf(f));
      else if (String(values[f.key] || "").trim()) details++;
    }
    return { pages: H.PAGES(), rows, details };
  }
  function renderReview(scr) {
    const facts = countFacts(), t = themeOf(values.theme), cv = H.COVERS.find((c) => c.id === values.cover) || H.COVERS[0];
    scr.className += " finale";
    const names = [first(values.partner1), first(values.partner2)].filter(Boolean).join(" and ");
    scr.innerHTML =
      '<div class="eyebrow">Ready to print</div>' +
      "<h1>Your binder is <em>ready</em></h1>" +
      '<p class="lede" style="margin:0 auto">' + (names ? esc(names) + ", congratulations. " : "") + esc(cv.name) + " cover in " + esc(t.name) +
      ". Every page is laid out and ready for the printer.</p>" +
      '<div class="stage3d"><div class="book"><div class="back"></div><div class="pages"></div><div class="face">' +
      H.coverSVG(values, 'role="img" aria-label="Your finished cover"') + '</div></div><div class="book-shadow"></div></div>' +
      '<div class="facts"><div class="fact"><b data-n="' + facts.pages + '">0</b><span>binder pages, ready to print</span></div>' +
      '<div class="fact"><b data-n="8">0</b><span>phone itinerary pages</span></div>' +
      '<div class="fact"><b data-n="' + (facts.rows + facts.details) + '">0</b><span>answers placed for you</span></div></div>' +
      '<button class="btn primary dl" id="download-binder"><span class="bar"></span><span class="lbl">Download the binder</span><span class="arrow-r" aria-hidden="true"></span></button>' +
      '<button class="btn dl dl2" id="download-itinerary"><span class="bar"></span><span class="lbl">Download the phone itinerary</span><span class="arrow-r" aria-hidden="true"></span></button>' +
      '<button class="chip dl-both" id="download-both">Download both</button>' +
      '<p class="after" id="after">The binder is a US Letter PDF, one page per sheet: print single sided, stack the pages in order, and keep them in a binder. The itinerary is a small 4.25 x 7.5 in PDF, made for phones.</p>' +
      '<div class="change"><button class="chip" data-go="0">Change cover or style</button>' +
      '<button class="chip" data-go="' + COUPLE_AT + '">Edit your details</button></div>' +
      '<div class="summary"><details><summary>Check your answers <span class="chev"></span></summary><div class="rows" id="rows"></div></details></div>' +
      '<div class="tipnote"><b>A note on printing</b>Print one test copy first and read it through. Plans change, so keep the builder: update any answer and download a fresh copy whenever you need to. Blank rows on the list pages are there for anything that changes after you print.</div>';
    let rows = "";
    screens.forEach((s, i) => {
      if (s.kind !== "fields") return;
      let r = "";
      for (const f of s.step.fields) {
        const v = values[f.key];
        if (f.type === "repeat") {
          if (Array.isArray(v) && v.length) r += '<div class="row"><span>' + esc(f.label) + "</span><span>" + v.length + " " + esc(f.noun) + (v.length === 1 ? "" : "s") + "</span></div>";
          continue;
        }
        if (!v) continue;
        const shown = String(v).length > 110 ? String(v).slice(0, 110) + "..." : String(v);
        r += '<div class="row"><span>' + esc(f.label) + "</span><span>" + esc(shown) + "</span></div>";
      }
      rows += '<div class="grp"><b>' + esc(META[s.id].label) + '</b><button data-go="' + i + '">Edit</button></div>' + r;
    });
    scr.querySelector("#rows").innerHTML = rows;
    scr.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => go(parseInt(b.dataset.go, 10))));
    scr.querySelector("#download-binder").addEventListener("click", () => download("binder"));
    scr.querySelector("#download-itinerary").addEventListener("click", () => download("itinerary"));
    scr.querySelector("#download-both").addEventListener("click", () => { download("binder", () => setTimeout(() => download("itinerary"), 700)); });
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
  // a short, soft confetti fall in the theme's own colors
  function celebrate() {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = $("confetti"), c = themeOf(values.theme).c;
    const cols = [c.accent, c.gold, c.accent2, c.hair];
    box.innerHTML = "";
    for (let i = 0; i < 60; i++) {
      const s = document.createElement("i");
      if (i % 3 === 0) s.className = "c";
      s.style.left = (Math.random() * 100) + "vw";
      s.style.background = cols[i % cols.length];
      s.style.setProperty("--x", ((Math.random() - 0.5) * 30) + "vw");
      s.style.setProperty("--r", (Math.random() * 900 - 450) + "deg");
      s.style.setProperty("--d", (2.4 + Math.random() * 1.8) + "s");
      s.style.setProperty("--w", (Math.random() * 0.9) + "s");
      box.appendChild(s);
    }
    setTimeout(() => { box.innerHTML = ""; }, 5400);
  }

  /* No access gate: the downloads are always open. */
  const slug = () => [first(values.partner1), first(values.partner2)].filter(Boolean).join("-").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "our";
  function download(kind, then) {
    const btn = $(kind === "binder" ? "download-binder" : "download-itinerary"), lbl = btn.querySelector(".lbl"), after = $("after");
    if (btn.classList.contains("busy")) return;
    btn.classList.remove("done"); btn.classList.add("busy");
    lbl.textContent = kind === "binder" ? "Binding your " + H.PAGES() + " pages" : "Folding your itinerary";
    setTimeout(() => {
      try {
        saveNow();
        const doc = kind === "binder" ? H.generateBook(values) : H.generateItinerary(values);
        const name = slug() + (kind === "binder" ? "-wedding-day-of-binder.pdf" : "-day-of-itinerary.pdf");
        doc.save(name);
        btn.classList.remove("busy"); btn.classList.add("done");
        lbl.textContent = "Downloaded. Download again?";
        after.textContent = "Saved as " + name + ". Print one test copy first and read it through.";
        if (then) then();
      } catch (e) {
        btn.classList.remove("busy");
        lbl.textContent = "Try again";
        after.textContent = "Something went wrong building the PDF. Your answers are safe, so give it another tap.";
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
    const names = values.partner1 || values.partner2 ? esc(first(values.partner1) || "Partner one") + " and " + esc(first(values.partner2) || "Partner two") : "Your names";
    if (pvPage === "glance") {
      const rows = [
        ["Date", val("wedding_date", "Wedding date")],
        ["Ceremony", val("ceremony_venue", "Ceremony venue")],
        ["Begins", val("ceremony_time", "Start time")],
        ["Reception", val("reception_venue", "Reception venue")],
        ["Begins", val("reception_time", "Start time")],
        ["Coordinator", val("coordinator", "Coordinator")],
        ["Website", val("website", "Website")],
      ];
      previewEl.innerHTML = '<div class="pv"><div class="k">At a glance</div><h4>The wedding <em>at a glance</em></h4><div class="rule"></div>' +
        rows.map(([k, v]) => '<div class="kv"><b>' + k + "</b><span>" + v + "</span></div>").join("") +
        '<div class="foot">' + names + "&nbsp;&nbsp;·&nbsp;&nbsp;3</div></div>";
    } else {
      const tl = (values.timeline || []).filter((r) => r && (r.event || r.time)).slice(0, 11);
      const list = tl.length
        ? tl.map((r) => '<div class="kv"><b>' + esc(r.time || "") + "</b><span>" + esc(r.event || "") + "</span></div>").join("")
        : '<p style="color:var(--mute)">Add rows on the timeline step and they appear here, hour by hour.</p>';
      previewEl.innerHTML = '<div class="pv"><div class="k">Day-of timeline</div><h4>The day, <em>hour by hour</em></h4><div class="rule"></div>' + list +
        '<div class="foot">' + names + "&nbsp;&nbsp;·&nbsp;&nbsp;35</div></div>";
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
    const keys = sc.kind === "fields" ? sc.step.fields.filter((f) => f.required).map((f) => f.key) : [];
    const missing = keys.filter((k) => !String(values[k] || "").trim());
    missing.forEach((k) => { const el = $("in-" + k); if (el) { el.classList.remove("missing"); void el.offsetWidth; el.classList.add("missing"); } });
    if (missing.length) { const el = $("in-" + missing[0]); if (el) { el.focus({ preventScroll: true }); el.scrollIntoView({ behavior: "smooth", block: "center" }); } }
    return missing;
  }
  function go(i) {
    openSheet(false);
    dir = i < cur ? "back" : "fwd";
    cur = Math.max(0, Math.min(TOTAL - 1, i));
    if (cur > COUPLE_AT && !namesIn()) cur = COUPLE_AT;
    render();
  }
  nextBtn.addEventListener("click", () => {
    const missing = requiredMissing();
    if (missing.length) { statusEl.textContent = "Both names go on the cover. Add them, then we keep going."; return; }
    if (cur < TOTAL - 1) go(cur + 1);
  });
  backBtn.addEventListener("click", () => { if (cur > 0) go(cur - 1); });

  applyTheme(values.theme);
  render();
})();
