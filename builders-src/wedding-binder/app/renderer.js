/* Wedding Day-Of Binder Builder · client-side binder renderer.
   Forked from the Memorial Program Builder engine (itself forked from the
   Realtor Book Builder): the theme system, the cover scene engine that
   renders the same vector scene to the PDF (jsPDF) and to SVG for the
   app's live gallery, and the paragraph flow. New for this product:
   - 54 page layouts (lists, tables, seating diagrams, vendor cards,
     wallet cards, lined pages) that paginate the couple's repeatable
     entries with fixed per-page caps, so nothing ever overflows a page;
   - an 8 page phone itinerary (4.25 x 7.5 in) from the same answers;
   - field spots: every fill-in place on a page is recorded with its
     rectangle, so tools/build_fillable.py can lay real PDF form fields
     over the empty edition (same-name spots become linked fields).
   Runs entirely in the browser. No data leaves the device. */
(function () {
  "use strict";
  const PW = 612, PH = 792, MARG = 54, CW = PW - 2 * MARG;
  const CTOP = 140, BOT = 724;

  /* ---------- themes ---------- */
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const CSS = { display: "Fraunces", reg: 400, semi: 600, italic: true, body: "Inter" };
  const THEMES = [
    { id: "ivory", name: "Ivory and Gold", blurb: "Cream paper, warm ink, a gold line", css: CSS,
      c: { ink: "#2E2A26", paper: "#FBF8F3", accent: "#B08D4F", accent2: "#E5D9C8", gold: "#B08D4F", goldTx: "#86672F",
           tint: "#F4EDE2", hair: "#E5D9C8", mute: "#6E655B", onInk: "#FBF8F3", onInkSoft: "#E5D9C8" } },
    { id: "sage", name: "Sage Garden", blurb: "Soft sage, garden green, soft gold", css: CSS,
      c: { ink: "#26332A", paper: "#F7F8F4", accent: "#7D8F76", accent2: "#B49B67", gold: "#B49B67", goldTx: "#55684F",
           tint: "#ECEFE6", hair: "#D8DFD2", mute: "#5C685E", onInk: "#F7F8F4", onInkSoft: "#D8DFD2" } },
    { id: "noir", name: "Modern Noir", blurb: "Crisp white, deep ink, champagne", css: CSS,
      c: { ink: "#17181C", paper: "#FAFAF8", accent: "#C2A878", accent2: "#3A3D45", gold: "#C2A878", goldTx: "#7E6A40",
           tint: "#F1EFEA", hair: "#E2DFD8", mute: "#5C5E66", onInk: "#FAFAF8", onInkSoft: "#D9D6CE" } },
  ];
  const themeById = (id) => THEMES.find((t) => t.id === id) || THEMES[0];

  let C = {};
  let D = null; // the jsPDF document being drawn
  let PGW = PW, PGH = PH; // current page size (the phone itinerary is smaller)
  function setTheme(theme) {
    C = {};
    for (const k in theme.c) C[k] = hex(theme.c[k]);
    return C;
  }
  setTheme(THEMES[0]);

  const FM = {
    serif: ["fraunces", "normal"], serifI: ["fraunces", "italic"], serifS: ["frauncessemi", "normal"], serifB: ["fraunces", "bold"],
    sans: ["inter", "normal"], sansI: ["inter", "italic"], sansM: ["intermed", "normal"], sansS: ["intersemi", "normal"], sansB: ["inter", "bold"],
  };
  function F(role, size) { const f = FM[role]; D.setFont(f[0], f[1]); D.setFontSize(size); }
  function tc(c) { D.setTextColor(c[0], c[1], c[2]); }
  function tw(s, role, size, cs) { F(role, size); s = String(s); return D.getTextWidth(s) + (cs || 0) * Math.max(0, s.length - 1); }
  function ell(s, role, size, maxW, cs) {
    let t = String(s);
    if (tw(t, role, size, cs) <= maxW) return t;
    while (t.length > 1 && tw(t + "...", role, size, cs) > maxW) t = t.slice(0, -1);
    return t.trimEnd() + "...";
  }
  // draw one line of text; o: { align: L|C|R, cs, maxW, min } (shrinks, then ellipsis)
  function T(s, x, y, role, size, color, o) {
    s = String(s == null ? "" : s); o = o || {};
    if (!s) return 0;
    let sz = size;
    if (o.maxW) {
      const min = o.min || size * 0.8;
      while (sz > min && tw(s, role, sz, o.cs) > o.maxW) sz -= 0.25;
      s = ell(s, role, sz, o.maxW, o.cs);
    }
    const w = tw(s, role, sz, o.cs);
    const lx = o.align === "C" ? x - w / 2 : o.align === "R" ? x - w : x;
    F(role, sz); tc(color || C.ink);
    D.text(s, lx, y, o.cs ? { charSpace: o.cs } : undefined);
    return w;
  }
  function hl(x1, x2, y, color, lw) { const c = color || C.hair; D.setDrawColor(c[0], c[1], c[2]); D.setLineWidth(lw || 0.5); D.line(x1, y, x2, y); }
  function vl(x, y1, y2, color, lw) { const c = color || C.hair; D.setDrawColor(c[0], c[1], c[2]); D.setLineWidth(lw || 0.5); D.line(x, y1, x, y2); }
  function box(x, y, w, h, fill, stroke, lw) {
    if (fill) D.setFillColor(fill[0], fill[1], fill[2]);
    if (stroke) { D.setDrawColor(stroke[0], stroke[1], stroke[2]); D.setLineWidth(lw || 0.5); }
    D.rect(x, y, w, h, fill && stroke ? "FD" : fill ? "F" : "S");
  }
  function bg() { box(0, 0, PGW, PGH, C.paper); }
  function cap(s, x, y, color, size, o) { return T(String(s).toUpperCase(), x, y, "sansS", size || 7, color || C.goldTx, Object.assign({ cs: (size || 7) * 0.2 }, o || {})); }

  /* ---------- field spots (for the fillable edition) ---------- */
  let SPOTS = [], PNO = 0, FILL = false;
  function spot(name, x, y, w, h, o) {
    SPOTS.push(Object.assign({ name: String(name).replace(/\./g, ""), page: PNO, x: +x.toFixed(2), y: +y.toFixed(2), w: +w.toFixed(2), h: +h.toFixed(2), kind: "text", label: "", bg: C.paper }, o || {}));
  }
  function cbox(x, y, s, checked, name, bgc) {
    D.setDrawColor(C.accent[0], C.accent[1], C.accent[2]); D.setLineWidth(0.8);
    D.rect(x, y, s, s, "S");
    if (checked) {
      D.setDrawColor(C.ink[0], C.ink[1], C.ink[2]); D.setLineWidth(1.1);
      D.setLineCap("round"); D.setLineJoin("round");
      D.lines([[s * 0.24, s * 0.26], [s * 0.42, -s * 0.62]], x + s * 0.18, y + s * 0.5);
      D.setLineCap("butt"); D.setLineJoin("miter");
    }
    if (name) spot(name, x, y, s, s, { kind: "check", bg: bgc || C.paper });
  }

  /* ---------- values ---------- */
  function sanitize(v) {
    if (v == null) return "";
    return String(v).replace(/[\n\r\t]/g, " ").replace(/\[/g, "(").replace(/\]/g, ")")
      .replace(/[\u2013\u2014]/g, "-").replace(/\\/g, "/").replace(/\s+/g, " ").trim();
  }
  let V = {}, R = {}, A = {}, PH_MAP = {}, KEY_PH = {};
  const first = (name) => (String(name || "").trim().split(/\s+/)[0] || "");
  function lines(key, cap) {
    const out = String(R[key] || "").split(/\n/).map(sanitize).filter(Boolean);
    return cap ? out.slice(0, cap) : out;
  }
  function paras(key) { return String(R[key] || "").split(/\n+/).map(sanitize).filter(Boolean); }
  function prep(values) {
    V = {}; R = {}; A = {}; PH_MAP = {}; KEY_PH = {};
    for (const step of window.FIELDS.steps) for (const f of step.fields) {
      if (f.type === "repeat") {
        const rows = Array.isArray(values[f.key]) ? values[f.key] : [];
        A[f.key] = rows.map((r) => {
          const o = {};
          for (const c of f.cols) o[c.k] = c.type === "check" ? (r && r[c.k] ? "1" : "") : sanitize(r && r[c.k]);
          return o;
        }).filter((o) => f.cols.some((c) => c.type !== "check" && c.type !== "select" && o[c.k]));
      } else {
        R[f.key] = values[f.key] == null ? "" : String(values[f.key]);
        V[f.key] = sanitize(values[f.key]);
        if (f.ph && f.ph.length) KEY_PH[f.key] = f.ph[0];
        for (const p of f.ph || []) if (V[f.key]) PH_MAP[p] = V[f.key];
      }
    }
    if (V.partner1) PH_MAP["[One]"] = first(V.partner1);
    if (V.partner2) PH_MAP["[Two]"] = first(V.partner2);
    const ph = vendorOf("Photographer");
    if (ph) PH_MAP["[Photographer]"] = ph.name;
    const off = vendorOf("Officiant");
    if (off) PH_MAP["[Officiant]"] = off.name;
  }
  function sub(s) {
    if (typeof s !== "string") return s;
    const keys = Object.keys(PH_MAP).sort((a, b) => b.length - a.length);
    let out = s;
    for (const k of keys) out = out.split(k).join(PH_MAP[k]);
    return out;
  }
  const phOf = (key) => KEY_PH[key] || "[" + key + "]";
  const nameOf = (ph) => String(ph).replace(/^\[|\]$/g, "");
  const vendorOf = (role) => (A.vendors || []).find((v) => v.role === role);
  const sideName = (side) => side === "Partner one" ? (first(V.partner1) || "Partner one")
    : side === "Partner two" ? (first(V.partner2) || "Partner two") : side;
  const coupleShort = () => (V.partner1 || V.partner2) ? [first(V.partner1) || "[One]", first(V.partner2) || "[Two]"].join(" and ") : "";

  /* money: plain numbers in, $12,500 out */
  function num(s) {
    const t = String(s || "").replace(/[^0-9.]/g, "");
    if (!/\d/.test(t)) return null;
    const n = parseFloat(t);
    return isFinite(n) ? n : null;
  }
  function money(n) {
    if (n == null) return "";
    const neg = n < 0, r = Math.round(Math.abs(n));
    return (neg ? "-$" : "$") + String(r).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }
  const moneyCell = (s) => { const n = num(s); return n == null ? s : money(n); };
  function timeMin(s) {
    const m = String(s || "").match(/^\s*(\d{1,2})(?::(\d{2}))?\s*([ap])\.?\s*m\.?\s*$/i);
    if (m) {
      let h = parseInt(m[1], 10) % 12; if (/p/i.test(m[3])) h += 12;
      return h * 60 + (m[2] ? parseInt(m[2], 10) : 0);
    }
    const m2 = String(s || "").match(/^\s*(\d{1,2}):(\d{2})\s*$/);
    if (m2) return parseInt(m2[1], 10) * 60 + parseInt(m2[2], 10);
    return null;
  }
  function timelinePart(part) {
    const rows = (A.timeline || []).filter((r) => (r.part || "Morning") === part);
    if (rows.length && rows.every((r) => timeMin(r.time) != null)) {
      return rows.map((r, i) => [r, i]).sort((a, b) => timeMin(a[0].time) - timeMin(b[0].time) || a[1] - b[1]).map((x) => x[0]);
    }
    return rows;
  }

  /* ---------- paragraph flow ---------- */
  function tokenize(text, base) {
    const tokens = [];
    let prev = "";
    for (const part of String(text).split(/(\[[^\]]+\])/g).filter(Boolean)) {
      const st = part.startsWith("[") && part.endsWith("]") ? "ph" : base;
      // text glued to the previous token (no space between) stays glued
      const glued = tokens.length && !/^\s/.test(part) && !/\s$/.test(prev);
      prev = part;
      part.split(" ").forEach((w, i) => { if (w) tokens.push([w, st, glued && i === 0]); });
    }
    return tokens;
  }
  const STYLE = (st, base) => st === "ph" ? "sansS" : st;
  function wrap(text, role, size, width) {
    const lines = []; let cur = [], curw = 0;
    const space = tw(" ", role, size);
    for (const [w, st, g] of tokenize(text, role)) {
      const ww = tw(w, STYLE(st), size);
      const add = cur.length ? ww + (g ? 0 : space) : ww;
      if (cur.length && !g && curw + add > width) { lines.push(cur); cur = [[w, st, false]]; curw = ww; }
      else { cur.push([w, st, g]); curw += add; }
    }
    if (cur.length) lines.push(cur);
    return lines;
  }
  function drawLine(line, x, y, role, size, color, align, width) {
    const space = tw(" ", role, size);
    const lw = line.reduce((s, [w, st, g], i) => s + tw(w, STYLE(st), size) + (i && !g ? space : 0), 0);
    let cx = align === "C" ? x + (width - lw) / 2 : align === "R" ? x + width - lw : x;
    line.forEach(([w, st, g], i) => {
      if (i && !g) cx += space;
      F(STYLE(st), size); tc(st === "ph" ? C.goldTx : color);
      D.text(w, cx, y);
      cx += tw(w, STYLE(st), size);
    });
  }
  // paragraphs inside a box; shrinks to fit, then cuts with "..." as a last resort.
  // returns the y after the last line (top-based coordinates)
  function textBox(parasIn, x, y, w, maxH, o) {
    o = o || {};
    const role = o.role || "sans", color = o.color || C.ink;
    const sizes = o.sizes || [10.5, 10, 9.5, 9, 8.5];
    let pick = null;
    for (const size of sizes) {
      const lh = size * (o.lhr || 1.5);
      const all = parasIn.map((p) => wrap(p, role, size, w));
      const h = all.reduce((s, ls) => s + ls.length * lh, 0) + (all.length - 1) * (o.gap != null ? o.gap : size * 0.6);
      pick = { size, lh, all, h };
      if (h <= maxH) break;
    }
    let yy = y;
    const gap = o.gap != null ? o.gap : pick.size * 0.6;
    let budget = Math.floor((maxH + gap) / pick.lh) || 1;
    for (let pi = 0; pi < pick.all.length; pi++) {
      const ls = pick.all[pi];
      for (let li = 0; li < ls.length; li++) {
        if (budget <= 0 || yy + pick.lh > y + maxH + 0.5) return yy;
        let line = ls[li];
        const last = budget === 1 && (li < ls.length - 1 || pi < pick.all.length - 1);
        if (last) { line = line.slice(); const lw = line[line.length - 1]; line[line.length - 1] = [lw[0] + "...", lw[1], lw[2]]; }
        drawLine(line, x, yy + pick.size * 0.92, role, pick.size, color, o.align || "L", w);
        yy += pick.lh; budget--;
      }
      yy += gap;
    }
    return yy - gap;
  }
  // ruled writing lines
  function ruled(x, y, w, yEnd, step, color) {
    let n = 0;
    for (let yy = y + step; yy <= yEnd + 0.1; yy += step) { hl(x, x + w, yy, color || C.hair, 0.6); n++; }
    return n;
  }

  /* ---------- page chrome ---------- */
  function sectionOf(n) {
    for (const [name, a, b] of window.BOOK.sections) if (n >= a && n <= b) return name;
    return "";
  }
  let FOOT_TITLE = "";
  // headline with *italic* parts and [placeholders]; shrinks to one line
  function headline(s, x, y, size, maxW, align) {
    s = sub(s);
    const segs = String(s).split(/(\*[^*]+\*|\[[^\]]+\])/g).filter((t) => t !== "");
    const parts = segs.map((t) => t.startsWith("*") ? [t.slice(1, -1), "serifI", C.goldTx]
      : t.startsWith("[") ? [t, "serifI", C.goldTx] : [t, "serif", C.ink]);
    let sz = size;
    const width = (z) => parts.reduce((a, [t, r]) => a + tw(t, r, z), 0);
    while (sz > size * 0.62 && width(sz) > maxW) sz -= 0.5;
    let cx = align === "C" ? x - width(sz) / 2 : x;
    for (const [t, r, c] of parts) { F(r, sz); tc(c); D.text(t, cx, y); cx += tw(t, r, sz); }
    return sz;
  }
  function head(page) {
    bg();
    cap(page.kicker || "", MARG, 66, C.goldTx, 7.4);
    const sec = sectionOf(page.n);
    headline(page.headline || "", MARG, 103, 30, CW);
    hl(MARG, PW - MARG, 118, C.hair, 0.6);
    box(MARG, 117.3, 40, 1.4, C.accent);
    return CTOP;
  }
  function foot(num, page) {
    hl(MARG, PW - MARG, 744, C.hair, 0.5);
    const names = coupleShort();
    if (names) T(names, MARG, 760, "serifI", 9.5, C.mute, { maxW: 200 });
    else T("Wedding Day-Of Binder", MARG, 760, "serifI", 9.5, C.mute);
    const mid = FOOT_TITLE || sectionOf(page.n);
    cap(mid, PW / 2, 759.5, C.mute, 6.6, { align: "C" });
    T(String(num), PW - MARG, 760, "sansS", 8.5, C.goldTx, { align: "R" });
  }
  function intro(s, y, w) {
    return textBox([sub(s)], MARG, y, w || CW, 40, { role: "sansI", color: C.mute, sizes: [10.5, 10], lhr: 1.45 }) + 12;
  }
  // a small section heading: serif title, optional right-hand note, hairline
  function subhead(title, y, o) {
    o = o || {};
    const x = o.x != null ? o.x : MARG, w = o.w || CW;
    T(sub(title), x, y + 13, "serifS", o.size || 13, C.ink, { maxW: w - (o.right ? tw(o.right, "sansI", 8.6) + 14 : 0) });
    if (o.right) T(o.right, x + w, y + 13, "sansI", 8.6, C.mute, { align: "R" });
    hl(x, x + w, y + 20, C.accent, 0.7);
    return y + 30;
  }
  function phText(v, ph, x, y, size, role, color, o) {
    if (v) return T(v, x, y, role || "sans", size, color || C.ink, o);
    if (ph) return T(ph, x, y, "sansS", size * 0.92, C.goldTx, o);
    return 0;
  }

  /* ---------- the generic table ----------
     cols: [{ label, w, k, align, check, money, ph, role, field }]
     rows: data rows (objects); fb: fallback rows when there is no data
     Fills the remaining rows to `count` with blank ruled rows. */
  function table(x, y, cols, rows, o) {
    o = o || {};
    const rowH = o.rowH || 22, size = o.size || 9.4, count = o.count || rows.length;
    const headH = o.noHead ? 0 : 18;
    let cx = x;
    const xs = cols.map((c) => { const v = cx; cx += c.w; return v; });
    const width = cx - x;
    if (!o.noHead) {
      cols.forEach((c, i) => {
        const pad = c.align === "R" ? c.w - 4 : c.align === "C" ? c.w / 2 : 4;
        if (c.label) cap(c.label, xs[i] + pad, y + 10, C.goldTx, 6.6, { align: c.align || "L" });
      });
      hl(x, x + width, y + headH - 2, C.accent, 0.8);
    }
    const useFb = !rows.length && o.fb;
    for (let i = 0; i < count; i++) {
      const top = y + headH + i * rowH, base = top + rowH / 2 + size * 0.36;
      const row = rows[i] || null;
      const fb = useFb ? (o.fb[i] || null) : null;
      cols.forEach((c, ci) => {
        const cxl = xs[ci], cw = c.w;
        const fname = o.prefix ? o.prefix + " " + ((o.start || 0) + i + 1) + " " + (c.field || c.label || c.k) : null;
        if (c.check) {
          const s = 9;
          cbox(cxl + (cw - s) / 2, top + (rowH - s) / 2, s, !!(row && row[c.k]), fname);
          return;
        }
        if (c.num) {
          T(String((o.start || 0) + i + 1), cxl + 4, base, "sansS", 7.4, C.goldTx);
          return;
        }
        let v = row ? (typeof c.get === "function" ? c.get(row) : row[c.k]) : "";
        if (v && c.money) v = moneyCell(v);
        const ph = fb ? fb[ci] : "";
        const pad = 4, align = c.align || "L";
        const ax = align === "R" ? cxl + cw - pad : align === "C" ? cxl + cw / 2 : cxl + pad;
        phText(v, ph, ax, base, c.size || size, c.role || "sans", c.color, { maxW: cw - 2 * pad, align, min: c.min || (c.size || size) * 0.82 });
        if (fname && !c.noField) spot(fname, cxl + 1, top + 2, cw - 2, rowH - 4, { label: v ? "" : (ph || ""), size: Math.min(size, 10), align: align });
      });
      hl(x, x + width, top + rowH, C.hair, 0.5);
    }
    return y + headH + count * rowH;
  }
  const tableRows = (avail, rowH, head) => Math.floor((avail - (head == null ? 18 : head)) / rowH);

  /* ---------- page layouts ---------- */
  const P = {};

  P.welcome = (page) => {
    let y = head(page);
    const who = [V.partner1, V.partner2].filter(Boolean).join(" and ");
    if (who) y = intro("Prepared for " + who + (V.wedding_date ? ", " + V.wedding_date : "") + ".", y);
    else y = intro("Prepared for [Partner One] and [Partner Two], [Wedding Date].", y);
    for (const p of page.x) y = textBox([sub(p)], MARG, y, CW, 80, { sizes: [10.5], lhr: 1.6 }) + 12;
    y += 8;
    y = subhead("In this binder", y, { right: window.BOOK.pages.length + " pages" });
    const secs = window.BOOK.sections;
    for (const [name, a, b] of secs) {
      T(name, MARG, y + 11, "serif", 11.5, C.ink);
      const pg = a === b ? String(a) : a + " to " + b;
      T(pg, PW - MARG, y + 11, "sans", 9, C.mute, { align: "R" });
      hl(MARG, PW - MARG, y + 18, C.hair, 0.4);
      y += 22.5;
    }
  };

  function kvRow(x, y, w, label, val, ph, name, o) {
    o = o || {};
    const lw = o.lw || 132, h = o.h || 24;
    cap(label, x, y + h / 2 + 2.4, C.goldTx, 6.8);
    const vx = x + lw;
    if (val && o.wrapLines) {
      textBox([val], vx, y + 5, w - lw, h - 6, { sizes: [o.size || 10.2, 9.4, 8.8], lhr: 1.3 });
    } else phText(val, ph, vx, y + h / 2 + 3.6, o.size || 10.2, o.role || "sans", C.ink, { maxW: w - lw - 4 });
    if (name) spot(name, vx - 2, y + 3, w - lw + 2, h - 6, { label: val ? "" : (ph || ""), size: 10, bg: o.bg || C.paper });
    if (!o.noLine) hl(x, x + w, y + h, C.hair, 0.5);
    return y + h;
  }
  const KV = (x, y, w, label, key, o) => kvRow(x, y, w, label, V[key], phOf(key), nameOf(phOf(key)), o);

  P.glance = (page) => {
    let y = head(page);
    // the couple, big and centred
    const n1 = V.partner1 || "[Partner One]", n2 = V.partner2 || "[Partner Two]";
    T(n1, PW / 2 - 18, y + 30, V.partner1 ? "serif" : "serifI", 24, V.partner1 ? C.ink : C.goldTx, { align: "R", maxW: 230 });
    T("and", PW / 2, y + 28, "serifI", 13, C.goldTx, { align: "C" });
    T(n2, PW / 2 + 18, y + 30, V.partner2 ? "serif" : "serifI", 24, V.partner2 ? C.ink : C.goldTx, { maxW: 230 });
    spot("Partner One", MARG, y + 8, PW / 2 - 14 - MARG, 30, { label: V.partner1 ? "" : "[Partner One]", size: 14, align: "R" });
    spot("Partner Two", PW / 2 + 14, y + 8, PW / 2 - 14 - MARG, 30, { label: V.partner2 ? "" : "[Partner Two]", size: 14 });
    const date = V.wedding_date ? V.wedding_date.toUpperCase() : "";
    if (date) cap(date, PW / 2, y + 52, C.mute, 8.4, { align: "C", maxW: CW });
    else T("[Wedding Date]", PW / 2, y + 52, "sansS", 9, C.goldTx, { align: "C" });
    spot("Wedding Date", PW / 2 - 140, y + 41, 280, 16, { label: V.wedding_date ? "" : "[Wedding Date]", size: 10, align: "C" });
    y += 74;
    // two venue cards
    const cw = (CW - 16) / 2, ch = 128;
    const card = (x, kicker, venueKey, addrKey, timeKey, timeLabel) => {
      box(x, y, cw, ch, C.tint);
      box(x, y, cw, 1.6, C.accent);
      cap(kicker, x + 16, y + 22, C.goldTx, 7);
      const vn = V[venueKey];
      // the address sits right under the venue name (one or two lines), the start time anchors the card foot
      let nameBot = y + 66;
      if (vn) nameBot = textBox([vn], x + 16, y + 30, cw - 32, 40, { role: "serif", sizes: [16, 14, 12.5], lhr: 1.18 });
      else T(phOf(venueKey), x + 16, y + 47, "sansS", 10, C.goldTx);
      spot(nameOf(phOf(venueKey)), x + 14, y + 30, cw - 28, 22, { label: vn ? "" : phOf(venueKey), size: 11, bg: C.tint });
      const ad = V[addrKey];
      if (ad) textBox([ad], x + 16, Math.min(y + 74, nameBot + 6), cw - 32, 26, { sizes: [9.4, 8.8], lhr: 1.3, color: C.mute });
      else T(phOf(addrKey), x + 16, y + 84, "sansS", 9, C.goldTx);
      spot(nameOf(phOf(addrKey)), x + 14, y + 72, cw - 28, 20, { label: ad ? "" : phOf(addrKey), size: 9, bg: C.tint });
      cap(timeLabel, x + 16, y + 113, C.goldTx, 6.6);
      const tx = x + 16 + tw(timeLabel.toUpperCase(), "sansS", 6.6, 1.32) + 8;
      phText(V[timeKey], phOf(timeKey), tx, y + 113.5, 10, "sansS", C.ink, { maxW: cw - (tx - x) - 12 });
      spot(nameOf(phOf(timeKey)), tx - 2, y + 103, cw - (tx - x) - 12, 15, { label: V[timeKey] ? "" : phOf(timeKey), size: 9, bg: C.tint });
    };
    card(MARG, "Ceremony", "ceremony_venue", "ceremony_address", "ceremony_time", "Begins");
    card(MARG + cw + 16, "Reception", "reception_venue", "reception_address", "reception_time", "Begins");
    y += ch + 22;
    const off = vendorOf("Officiant"), pho = vendorOf("Photographer");
    y = kvRow(MARG, y, CW, "Officiant", off ? off.name : "", "[Officiant]", "Officiant");
    y = kvRow(MARG, y, CW, "Day-of coordinator", [V.coordinator, V.coordinator_phone].filter(Boolean).join(",  "), "[Coordinator]", "Coordinator");
    y = kvRow(MARG, y, CW, "Photographer", pho ? pho.name : "", "[Photographer]", "Photographer");
    y = KV(MARG, y, CW, "Wedding website", "website");
    y = KV(MARG, y, CW, "Our colors", "colors");
    // guest count from the guest list
    const g = A.guests || [];
    let gtxt = "";
    if (g.length) {
      const total = g.reduce((s, r) => s + (num(r.size) || 1), 0);
      const yes = g.filter((r) => r.rsvp === "Yes").reduce((s, r) => s + (num(r.size) || 1), 0);
      gtxt = total + " invited, " + yes + " saying yes so far";
    }
    y = kvRow(MARG, y, CW, "Guests", gtxt, "[Guest Count]", "Guest Count");
    y = kvRow(MARG, y, CW, "Getting ready, " + (first(V.partner1) || "one"), V.ready1, phOf("ready1"), nameOf(phOf("ready1")));
    y = kvRow(MARG, y, CW, "Getting ready, " + (first(V.partner2) || "two"), V.ready2, phOf("ready2"), nameOf(phOf("ready2")));
    // a short promise line
    y += 18;
    T("Keep this page at the front. It is the one everyone asks for.", PW / 2, Math.min(y + 8, BOT - 4), "serifI", 11, C.mute, { align: "C" });
  };

  // checklist rows with checkboxes; blank rows fill to the bottom
  function checkRows(items, x, y, w, yEnd, o) {
    o = o || {};
    const rowH = o.rowH || 32, size = o.size || 10.4;
    let i = 0;
    for (; y + rowH <= yEnd + 0.1; i++) {
      const it = items[i];
      const fname = o.prefix ? o.prefix + " " + (i + 1) : null;
      cbox(x + 1, y + rowH / 2 - 5, 10, false, fname ? fname + " Done" : null);
      if (it) T(sub(it), x + 24, y + rowH / 2 + size * 0.34, "sans", size, C.ink, { maxW: w - 26, min: size * 0.85 });
      else if (fname) spot(fname, x + 22, y + 4, w - 24, rowH - 8, { label: "", size: 10 });
      hl(x, x + w, y + rowH, C.hair, 0.5);
      y += rowH;
      if (!it && o.maxBlank && i - items.length + 1 >= o.maxBlank) { i++; break; }
    }
    return y;
  }

  P.checklist = (page) => {
    let y = head(page);
    y = intro(page.intro, y);
    y = checkRows(page.x, MARG, y, CW, BOT, { prefix: "Countdown p" + page.n + " item", rowH: 33 });
  };

  /* ---------- budget ---------- */
  const BCATS = ["Venue", "Catering", "Attire", "Photography", "Videography", "Music", "Flowers", "Cake", "Rentals", "Stationery", "Gifts", "Other"];
  function budgetTotals(rows) {
    let est = 0, act = 0, paid = 0, bal = 0, any = false;
    for (const r of rows) {
      const e = num(r.est), a = num(r.actual), p = num(r.paid);
      if (e != null || a != null || p != null) any = true;
      est += e || 0; act += a || 0; paid += p || 0;
      bal += Math.max(0, (a != null ? a : (e || 0)) - (p || 0));
    }
    return { est, act, paid, bal, any };
  }
  P.budgetSummary = (page) => {
    let y = head(page);
    const rows = A.budget || [];
    const t = budgetTotals(rows);
    const tiles = [
      ["Our budget", V.budget_total ? moneyCell(V.budget_total) : "", "[Total Budget]", "Total Budget"],
      ["Estimated", t.any ? money(t.est) : "", "[Estimated]", "Estimated Total"],
      ["Actual so far", t.any ? money(t.act) : "", "[Actual]", "Actual Total"],
      ["Paid so far", t.any ? money(t.paid) : "", "[Paid]", "Paid Total"],
    ];
    const tw4 = (CW - 3 * 10) / 4;
    tiles.forEach(([lab, val, ph, nm], i) => {
      const x = MARG + i * (tw4 + 10);
      box(x, y, tw4, 62, C.tint);
      cap(lab, x + 12, y + 18, C.goldTx, 6.6);
      if (val) T(val, x + 12, y + 46, "serif", 19, C.ink, { maxW: tw4 - 24 });
      else T(ph, x + 12, y + 44, "sansS", 9.5, C.goldTx);
      spot(nm, x + 10, y + 28, tw4 - 20, 24, { label: val ? "" : ph, size: 12, bg: C.tint });
    });
    y += 80;
    const left = V.budget_total && t.any ? num(V.budget_total) - (t.act || t.est) : null;
    const note = t.any ? "Still to pay: " + money(t.bal) + (left != null ? "   ·   " + (left >= 0 ? "Under budget by " + money(left) : "Over budget by " + money(-left)) : "") : "";
    y = subhead("By category", y, { right: note });
    const maxEst = Math.max(1, ...BCATS.map((c) => budgetTotals(rows.filter((r) => r.cat === c)).est));
    const cols = [
      { label: "Category", w: 128, k: "cat", role: "serif", size: 10.6, noField: true },
      { label: "Estimated", w: 78, k: "est", align: "R", field: "Estimated" },
      { label: "Actual", w: 78, k: "act", align: "R", field: "Actual" },
      { label: "Paid", w: 78, k: "paid", align: "R", field: "Paid" },
      { label: "Balance", w: 78, k: "bal", align: "R", field: "Balance" },
      { label: "Share", w: 64, k: "bar", noField: true },
    ];
    const data = BCATS.map((c) => {
      const s = budgetTotals(rows.filter((r) => r.cat === c));
      return { cat: c, est: s.any ? money(s.est) : "", act: s.any ? money(s.act) : "", paid: s.any ? money(s.paid) : "", bal: s.any ? money(s.bal) : "", _e: s.est, _any: s.any };
    });
    const y0 = y;
    table(MARG, y, cols, data, { rowH: 27, count: 12, prefix: "Budget" });
    // share bars
    data.forEach((d, i) => {
      const top = y0 + 18 + i * 27, bx = MARG + CW - 60, bw = 54;
      box(bx, top + 12, bw, 2.6, C.hair);
      if (d._any && d._e > 0) box(bx, top + 12, Math.max(2, bw * d._e / maxEst), 2.6, C.accent);
    });
    y = y0 + 18 + 12 * 27 + 16;
    textBox(["Balance is the actual cost minus what is paid. Where no actual cost is entered yet, the estimate stands in. Item by item detail is on the next three pages."],
      MARG, y, CW, 40, { role: "sansI", color: C.mute, sizes: [9] });
  };
  const BUDGET_COLS = () => [
    { label: "Item", w: 224, k: "item", field: "Item" },
    { label: "Estimated", w: 70, k: "est", align: "R", money: true, field: "Estimated" },
    { label: "Actual", w: 70, k: "actual", align: "R", money: true, field: "Actual" },
    { label: "Paid", w: 70, k: "paid", align: "R", money: true, field: "Paid" },
    { label: "Balance", w: 70, k: "bal", align: "R", field: "Balance",
      get: (r) => { const a = num(r.actual), e = num(r.est), p = num(r.paid); if (a == null && e == null) return ""; return money(Math.max(0, (a != null ? a : e) - (p || 0))); } },
  ];
  P.budget = (page) => {
    let y = head(page);
    const rows = A.budget || [];
    const compact = page.dues ? true : page.cats.length > 3;
    const rowH = compact ? 19 : 20, gap = compact ? 8 : 14;
    for (const [cat, capN] of page.cats) {
      const mine = rows.filter((r) => r.cat === cat);
      const s = budgetTotals(mine);
      const more = mine.length > capN ? "  ·  +" + (mine.length - capN) + " more in the totals" : "";
      y = subhead(cat, y, { right: s.any ? "Estimated " + money(s.est) + "   ·   Actual " + money(s.act) + more : "", size: 12.5 }) - 6;
      y = table(MARG, y, BUDGET_COLS(), mine.slice(0, capN), { rowH, count: capN, prefix: cat, fb: [["[Item]", "", "", "", ""]] }) + gap;
    }
    if (page.dues) {
      y += 4;
      y = subhead("Payment due dates", y, { size: 12.5 }) - 6;
      const dues = vendorDues().slice(0, page.dues);
      table(MARG, y, [
        { label: "Vendor", w: 214, k: "name", field: "Vendor" },
        { label: "Balance", w: 90, k: "balance", align: "R", money: true, field: "Balance" },
        { label: "Due date", w: 150, k: "due", align: "R", field: "Due Date" },
        { label: "Paid", w: 50, k: "_paid", check: true },
      ], dues, { rowH: 19, count: page.dues, prefix: "Payment Due", fb: [["[Vendor]", "[Balance]", "[Due Date]", ""]] });
    }
  };
  function vendorDues() {
    const v = (A.vendors || []).filter((r) => num(r.balance) || r.due);
    return v.map((r, i) => [r, i]).sort((a, b) => {
      const da = Date.parse(a[0].due), db = Date.parse(b[0].due);
      const na = isNaN(da), nb = isNaN(db);
      if (na !== nb) return na ? 1 : -1;
      return (na ? 0 : da - db) || a[1] - b[1];
    }).map((x) => x[0]);
  }

  /* ---------- guests ---------- */
  const G_ROW = 21, G_SUM = 136;
  const G_CAPS = [tableRows(BOT - CTOP, G_ROW), tableRows(BOT - CTOP, G_ROW), tableRows(BOT - CTOP - G_SUM, G_ROW)];
  P.guests = (page) => {
    let y = head(page);
    const g = A.guests || [];
    const start = G_CAPS.slice(0, page.part).reduce((a, b) => a + b, 0);
    const capN = G_CAPS[page.part];
    const rows = g.slice(start, start + capN);
    const cols = [
      { w: 26, num: true },
      { label: "Name or household", w: 250, k: "name", field: "Name" },
      { label: "Side", w: 104, k: "side", get: (r) => sideName(r.side), field: "Side" },
      { label: "Party", w: 50, k: "size", align: "C", field: "Party Size" },
      { label: "RSVP", w: 74, k: "rsvp", field: "RSVP" },
    ];
    y = table(MARG, y, cols, rows, { rowH: G_ROW, count: capN, start, prefix: "Guest",
      fb: page.part === 0 ? [["", "[Guest Name]", "[Side]", "[#]", "[RSVP]"]] : null });
    if (page.part === 2) {
      y += 18;
      y = subhead("Guest count", y, { right: g.length > start + capN ? (g.length - start - capN) + " more rows saved in the builder, counted here" : "" });
      const size = (r) => num(r.size) || 1;
      const sum = (f) => g.filter(f).reduce((s, r) => s + size(r), 0);
      const tiles = [
        ["Invitations", g.length ? String(g.length) : "", "Invitations"],
        ["Guests invited", g.length ? String(sum(() => true)) : "", "Guests Invited"],
        ["Saying yes", g.length ? String(sum((r) => r.rsvp === "Yes")) : "", "Saying Yes"],
        ["Waiting", g.length ? String(sum((r) => r.rsvp === "Waiting" || !r.rsvp)) : "", "Waiting"],
        ["Not coming", g.length ? String(sum((r) => r.rsvp === "No")) : "", "Not Coming"],
      ];
      const w5 = (CW - 4 * 8) / 5;
      tiles.forEach(([lab, val, nm], i) => {
        const x = MARG + i * (w5 + 8);
        box(x, y, w5, 54, C.tint);
        cap(lab, x + 10, y + 16, C.goldTx, 6.2);
        if (val) T(val, x + 10, y + 42, "serif", 20, C.ink);
        spot(nm, x + 8, y + 24, w5 - 16, 24, { label: "", size: 12, bg: C.tint });
      });
      y += 66;
      const sides = g.length ? ["Partner one", "Partner two", "Both"].map((s) => sideName(s) + "'s side " + sum((r) => r.side === s)).join("   ·   ").replace("Both's side", "Both sides") : "";
      if (sides) T(sides, MARG, y + 10, "sansI", 9.4, C.mute, { maxW: CW });
    }
  };

  /* ---------- seating ---------- */
  const splitNames = (s) => String(s || "").split(/,|;/).map((t) => t.trim()).filter(Boolean);
  const isHead = (t) => /head|sweetheart/i.test(t.table || "");
  const SEAT_GRID = 9, SEAT_NAMES = 12;
  P.seatHead = (page) => {
    let y = head(page);
    const ht = (A.seating || []).find(isHead);
    const names = ht ? splitNames(ht.names).slice(0, 16) : [];
    y = intro(ht ? "Seats are numbered left to right, as your guests see the table." : "Name a table Head table or Sweetheart in the builder and it prints here. Seats are numbered left to right, as your guests see the table.", y);
    const n = names.length || 10;
    const tw0 = Math.min(CW - 40, Math.max(220, n * 34)), tx = (PW - tw0) / 2, ty = y + 62;
    // seats behind the table, facing the room
    for (let i = 0; i < n; i++) {
      const sx = tx + tw0 * (i + 0.5) / n;
      D.setFillColor(C.paper[0], C.paper[1], C.paper[2]); D.setDrawColor(C.accent[0], C.accent[1], C.accent[2]); D.setLineWidth(0.8);
      D.circle(sx, ty - 16, 10, "FD");
      T(String(i + 1), sx, ty - 13, "sansS", 7.6, C.goldTx, { align: "C" });
    }
    D.setFillColor(C.tint[0], C.tint[1], C.tint[2]); D.setDrawColor(C.accent[0], C.accent[1], C.accent[2]); D.setLineWidth(0.9);
    D.roundedRect(tx, ty, tw0, 40, 3, 3, "FD");
    T(ht ? ht.table : "Head table", PW / 2, ty + 25, "serifI", 13, C.ink, { align: "C" });
    T("Guests face this side", PW / 2, ty + 62, "sansI", 8.4, C.mute, { align: "C" });
    y = ty + 92;
    y = subhead("Who sits where", y, { right: names.length ? names.length + " seats" : "" });
    const colW = (CW - 24) / 2, per = 8, rowH = 27;
    for (let i = 0; i < 16; i++) {
      const c = Math.floor(i / per), r = i % per;
      const x = MARG + c * (colW + 24), yy = y + r * rowH;
      T(String(i + 1), x + 2, yy + 17, "sansS", 8, C.goldTx);
      const nm = names[i] || "";
      if (nm) T(nm, x + 24, yy + 17, "serif", 11.5, C.ink, { maxW: colW - 28 });
      else if (!names.length && i === 0) T("[Seat One]", x + 24, yy + 17, "sansS", 9.4, C.goldTx);
      if (!nm) spot("Head Seat " + (i + 1), x + 22, yy + 4, colW - 24, rowH - 8, { label: !names.length && i === 0 ? "[Seat One]" : "", size: 10 });
      hl(x, x + colW, yy + rowH, C.hair, 0.5);
    }
    y += per * rowH + 22;
    y = subhead("Head table notes", y);
    const notesTop = y - 4;
    ruled(MARG, notesTop, CW, BOT, 24);
    spot("Head Table Notes", MARG, notesTop + 4, CW, BOT - notesTop - 4, { kind: "multi", size: 10 });
  };
  P.seatTables = (page) => {
    let y = head(page);
    const tables = (A.seating || []).filter((t) => !isHead(t)).slice(0, SEAT_GRID);
    const fill = !tables.length;
    const cols = 3, rowsN = 3, gx = 12;
    const cellW = (CW - (cols - 1) * gx) / cols, cellH = (BOT - y) / rowsN;
    for (let i = 0; i < cols * rowsN; i++) {
      const t = tables[i] || null;
      const cx = MARG + (i % cols) * (cellW + gx), cy = y + Math.floor(i / cols) * cellH;
      const ox = cx + cellW / 2, oy = cy + 50, r = 34;
      const names = t ? splitNames(t.names).slice(0, SEAT_NAMES) : [];
      const extra = t ? Math.max(0, splitNames(t.names).length - SEAT_NAMES) : 0;
      D.setFillColor(C.tint[0], C.tint[1], C.tint[2]); D.setDrawColor(C.accent[0], C.accent[1], C.accent[2]); D.setLineWidth(0.9);
      D.circle(ox, oy, r, "FD");
      const seats = names.length || 8;
      for (let s = 0; s < seats; s++) {
        const a = -Math.PI / 2 + s * 2 * Math.PI / seats;
        D.setFillColor(C.paper[0], C.paper[1], C.paper[2]); D.setDrawColor(C.accent[0], C.accent[1], C.accent[2]); D.setLineWidth(0.6);
        D.circle(ox + Math.cos(a) * (r + 9), oy + Math.sin(a) * (r + 9), 4, "FD");
      }
      if (t) {
        const tn = t.table || "Table " + (i + 1);
        const fsz = tw(tn, "serifI", 12) > 56 ? 9.5 : 12;
        T(tn, ox, oy + 4, "serifI", fsz, C.ink, { align: "C", maxW: 58, min: 7.5 });
      } else if (fill) T("[Table " + (i + 1) + "]", ox, oy + 3, "sansS", 8.2, C.goldTx, { align: "C" });
      if (!t) spot("Table " + (i + 1) + " Name", ox - 30, oy - 9, 60, 18, { label: fill ? "[Table " + (i + 1) + "]" : "", size: 9, bg: C.tint });
      // names, two columns under the table
      const ny = oy + r + 22, colw = (cellW - 6) / 2;
      if (names.length) {
        // balanced columns (one column up to 6 names), the block centered under the table
        const per = names.length <= 6 ? names.length : Math.ceil(names.length / 2);
        const colsN = Math.ceil(names.length / per), gap = 14;
        const widths = [];
        for (let c = 0; c < colsN; c++) widths.push(Math.min(colw - 2, Math.max(...names.slice(c * per, c * per + per).map((nm) => tw(nm, "sans", 7.6)))));
        const total = widths.reduce((s, w) => s + w, 0) + gap * (colsN - 1);
        let nx = Math.max(cx, ox - total / 2);
        for (let c = 0; c < colsN; c++) {
          names.slice(c * per, c * per + per).forEach((nm, rr) => T(nm, nx, ny + rr * 11.2, "sans", 7.6, C.ink, { maxW: colw - 2, min: 6.6 }));
          nx += widths[c] + gap;
        }
      }
      for (let k = 0; k < SEAT_NAMES; k++) {
        if (names.length) break;
        const c = Math.floor(k / 6), rr = k % 6;
        const nx = cx + c * (colw + 6), yy = ny + rr * 11.2;
        if (names[k]) T(names[k], nx, yy, "sans", 7.6, C.ink, { maxW: colw - 2, min: 6.6 });
        else if (!t) { hl(nx, nx + colw - 4, yy + 2, C.hair, 0.5); spot("Table " + (i + 1) + " Guest " + (k + 1), nx, yy - 8, colw - 4, 10.5, { size: 7 }); }
      }
      if (extra) T("+" + extra + " more, see the builder", ox, ny + 6 * 11.2 + 2, "sansI", 7, C.mute, { align: "C" });
    }
  };
  P.seatNotes = (page) => {
    let y = head(page);
    const more = (A.seating || []).filter((t) => !isHead(t)).slice(SEAT_GRID);
    if (more.length) {
      y = subhead("More tables", y, { right: more.length + " more" });
      for (const t of more.slice(0, 6)) {
        T(t.table, MARG, y + 11, "serifS", 10.5, C.ink, { maxW: 110 });
        y = textBox([splitNames(t.names).join(", ")], MARG + 120, y, CW - 120, 26, { sizes: [9, 8.4], lhr: 1.35 }) + 8;
      }
      y += 6;
    }
    y = subhead("Seating notes", y);
    const notes = paras("seating_notes");
    const boxH = more.length ? 70 : 130;
    if (notes.length) textBox(notes, MARG, y, CW, boxH, { sizes: [10.5, 10, 9.5] });
    else {
      T("[Seating Notes]", MARG, y + 12, "sansS", 9.6, C.goldTx);
      ruled(MARG, y - 4, CW, y + boxH - 4, 24);
    }
    spot("Seating Notes", MARG, y, CW, boxH, { kind: "multi", label: notes.length ? "" : "", size: 10 });
    y += boxH + 14;
    y = subhead("Place card checklist", y);
    checkRows(page.x, MARG, y - 4, CW, BOT, { prefix: "Place Cards item", rowH: 28, size: 10 });
  };

  /* ---------- vendors ---------- */
  const ALL_ROLES = ["Venue", "Caterer", "Photographer", "Videographer", "Music", "Florist", "Cake", "Rentals", "Officiant", "Transportation", "Hair and makeup", "Planner", "Other"];
  const PAGE_ROLES = [["Venue", "Caterer", "Photographer"], ["Videographer", "Music", "Florist"], ["Cake", "Rentals", "Officiant", "Transportation", "Hair and makeup", "Planner", "Other"]];
  const V_SLOTS = 6;
  function vendorsFor(pi) {
    const roles = PAGE_ROLES[pi];
    const list = [];
    for (const role of roles) for (const v of A.vendors || []) if (v.role === role) list.push(v);
    return list;
  }
  function vendorCard(x, y, w, h, v, role, idx) {
    box(x, y, w, h, null, C.hair, 0.7);
    box(x, y, w, 1.6, C.accent);
    const empty = !v, fillin = !(A.vendors || []).length;
    const base = role && fillin ? role : "Vendor " + idx;
    cap(v ? v.role : (role || "Another vendor"), x + 14, y + 20, C.goldTx, 6.8);
    if (v) T(v.name, x + 14, y + 41, "serif", 14, C.ink, { maxW: w - 28, min: 10 });
    else if (fillin && role) T("[" + role + " Name]", x + 14, y + 40, "sansS", 9.6, C.goldTx);
    spot(role && fillin ? (role === "Officiant" ? "Officiant" : role === "Photographer" ? "Photographer" : role + " Name") : "Vendor " + idx + " Name",
      x + 12, y + 27, w - 24, 19, { label: v ? "" : (fillin && role ? "[" + role + " Name]" : ""), size: 11 });
    const rows = [["Contact", "contact"], ["Phone", "phone"], ["Email", "email"], ["Arrives", "arrival"], ["Balance", "balance"], ["Due", "due"]];
    let yy = y + 52;
    const rh = (h - 58) / rows.length;
    for (const [lab, k] of rows) {
      cap(lab, x + 14, yy + rh / 2 + 2.4, C.goldTx, 6);
      let val = v ? v[k] : "";
      if (val && k === "balance") val = moneyCell(val);
      if (val) T(val, x + 70, yy + rh / 2 + 3.2, k === "phone" ? "sansS" : "sans", 9, C.ink, { maxW: w - 84, min: 7.2 });
      else {
        const nm = role && fillin ? (role === "Venue" && k === "phone" ? "Venue Phone" : role + " " + lab) : "Vendor " + idx + " " + lab;
        spot(nm, x + 68, yy + 2, w - 80, rh - 4, { size: 9 });
      }
      if (lab !== "Due") hl(x + 14, x + w - 14, yy + rh, C.hair, 0.4);
      yy += rh;
    }
    void empty; void base;
  }
  P.vendors = (page) => {
    let y = head(page);
    const pi = page.n - 20;
    const list = vendorsFor(pi);
    const fillin = !(A.vendors || []).length;
    const slots = [];
    if (fillin) {
      for (const r of page.roles) slots.push([null, r]);
    } else {
      for (const v of list.slice(0, V_SLOTS)) slots.push([v, null]);
      for (const r of page.roles) if (slots.length < V_SLOTS && r !== "Other" && !list.some((v) => v.role === r)) slots.push([null, r]);
    }
    while (slots.length < V_SLOTS) slots.push([null, null]);
    const gx = 14, gy = 12, w = (CW - gx) / 2, h = (BOT - y - 2 * gy) / 3;
    slots.slice(0, V_SLOTS).forEach(([v, role], i) => {
      vendorCard(MARG + (i % 2) * (w + gx), y + Math.floor(i / 2) * (h + gy), w, h, v, role, pi * V_SLOTS + i + 1);
    });
    if (list.length > V_SLOTS) T("+" + (list.length - V_SLOTS) + " more in this group on the payment schedule", PW - MARG, 734, "sansI", 7.6, C.mute, { align: "R" });
  };
  const PAY_ROW = 22;
  P.payments = (page) => {
    let y = head(page);
    const dues = vendorDues();
    y = intro("Sorted by due date. Tick each one as it is paid, and keep receipts in the pocket at the back of the binder.", y);
    const count = tableRows(BOT - y - 34, PAY_ROW);
    y = table(MARG, y, [
      { w: 26, num: true },
      { label: "Vendor", w: 176, k: "name", field: "Vendor" },
      { label: "Role", w: 104, k: "role", field: "Role" },
      { label: "Balance", w: 76, k: "balance", align: "R", money: true, field: "Balance" },
      { label: "Due date", w: 92, k: "due", field: "Due Date", align: "R" },
      { label: "Paid", w: 30, k: "_paid", check: true },
    ], dues.slice(0, count), { rowH: PAY_ROW, count, prefix: "Payment", fb: [["", "[Vendor]", "[Role]", "[Balance]", "[Due Date]", ""]] });
    const tot = dues.reduce((s, r) => s + (num(r.balance) || 0), 0);
    T("TOTAL STILL TO PAY", MARG, y + 22, "sansS", 7.4, C.goldTx, { cs: 1.4 });
    if (dues.length) T(money(tot), MARG + 26 + 176 + 104 + 76 - 4, y + 23, "serif", 15, C.ink, { align: "R" });
    else spot("Total Still To Pay", MARG + 210, y + 10, 172, 18, { size: 11 });
  };
  P.wallet = (page) => {
    let y = head(page);
    y = intro("Cut along the dotted lines. Keep one card in your wallet or phone case, and hand copies to your coordinator and wedding party.", y);
    const cw = 252, ch = 176, x0 = MARG, y0 = y + 4;
    const party = A.party || [];
    const byRole = (re) => party.find((p) => re.test(p.role || ""));
    const moh = byRole(/maid|matron|honou?r/i), bm = byRole(/best/i);
    const vend = (A.vendors || []).filter((v) => v.phone).slice(0, 6);
    const keyRows = [
      ["Coordinator", V.coordinator, V.coordinator_phone, "Coordinator"],
      ["Venue", V.ceremony_venue, V.venue_phone, "Venue"],
      [V.contact1_role || "Contact", V.contact1_name, V.contact1_phone, "Key Contact One"],
      [V.contact2_role || "Contact", V.contact2_name, V.contact2_phone, "Key Contact Two"]];
    const seen = new Set([V.contact1_name, V.contact2_name, V.coordinator].filter(Boolean));
    const pho = vendorOf("Photographer"), offi = vendorOf("Officiant");
    for (const [r, p] of [[moh && moh.role, moh], [bm && bm.role, bm], ["Photographer", pho && { name: pho.name, phone: pho.phone }], ["Officiant", offi && { name: offi.name, phone: offi.phone }]]) {
      if (keyRows.length >= 6) break;
      if (p && p.name && !seen.has(p.name)) { keyRows.push([r, p.name, p.phone, "Key " + keyRows.length]); seen.add(p.name); }
    }
    while (keyRows.length < 6) keyRows.push(["Contact", "", "", "Attendant " + keyRows.length]);
    const cards = [
      ["Key contacts", keyRows],
      ["Vendors on the day", vend.length ? vend.map((v, i) => [v.role, v.name, v.phone, "Wallet Vendor " + (i + 1)])
        : [1, 2, 3, 4, 5, 6].map((i) => ["Vendor", "", "", "Wallet Vendor " + i])],
      ["The day", [
        ["Date", V.wedding_date, "", "Wedding Date"],
        ["Ceremony", V.ceremony_venue, V.ceremony_time, "Ceremony Venue"],
        ["Reception", V.reception_venue, V.reception_time, "Reception Venue"],
        ["Website", V.website, "", "Wedding Website"],
        ["Send-off", V.send_off, "", "Send-Off Plan"],
        ["Colors", V.colors, "", "Our Colors"]]],
      ["Addresses", [
        ["Ceremony", V.ceremony_address, "", "Ceremony Address"],
        ["Reception", V.reception_address, "", "Reception Address"],
        ["Ready, " + (first(V.partner1) || "one"), V.ready1, "", "Getting Ready One"],
        ["Ready, " + (first(V.partner2) || "two"), V.ready2, "", "Getting Ready Two"],
        ["Honeymoon", V.hm_destination, "", "Destination"],
        ["Notes", "", "", "Wallet Notes"]]],
    ];
    D.setLineDashPattern([2.5, 2.5], 0);
    for (let i = 0; i < 4; i++) {
      const x = x0 + (i % 2) * cw, yy = y0 + Math.floor(i / 2) * ch;
      D.setDrawColor(C.mute[0], C.mute[1], C.mute[2]); D.setLineWidth(0.5);
      D.rect(x, yy, cw, ch, "S");
    }
    D.setLineDashPattern([], 0);
    cards.forEach(([title, rows], i) => {
      const x = x0 + (i % 2) * cw, yy = y0 + Math.floor(i / 2) * ch;
      const ix = x + 14, iw = cw - 28;
      cap(title, ix, yy + 22, C.goldTx, 6.8);
      const tag = coupleShort();
      if (tag) T(tag, ix + iw, yy + 22, "serifI", 8.6, C.mute, { align: "R", maxW: 110 });
      hl(ix, ix + iw, yy + 29, C.accent, 0.6);
      let ry = yy + 31;
      const rh = (ch - 40) / 6;
      rows.slice(0, 6).forEach(([lab, val, val2, nm]) => {
        cap(lab, ix, ry + rh / 2 + 2.2, C.goldTx, 5.6, { maxW: 64 });
        const rx = ix + 70, rw = iw - 70;
        if (val || val2) {
          const w2 = val2 ? tw(val2, "sansS", 8.4) + 8 : 0;
          if (val) T(val, rx, ry + rh / 2 + 3, "sans", 8.4, C.ink, { maxW: rw - w2, min: 6.8 });
          if (val2) T(val2, ix + iw, ry + rh / 2 + 3, "sansS", 8.4, C.ink, { align: "R" });
        } else spot(nm.indexOf("Wallet") === 0 || ["Coordinator", "Venue", "Key Contact One", "Key Contact Two", "Honor Attendant", "Attendant"].includes(nm) ? "Card " + (i + 1) + " " + nm : nm,
          rx - 2, ry + 2, rw + 2, rh - 4, { size: 8 });
        ry += rh;
        if (ry < yy + ch - 12) hl(ix, ix + iw, ry, C.hair, 0.4);
      });
    });
    const by = y0 + 2 * ch + 22;
    // scissors hint, drawn with two small circles and blades
    T("Cards are 3.5 x 2.45 in, a comfortable fit in a wallet or a phone case.", PW / 2, by + 2, "sansI", 8.6, C.mute, { align: "C" });
    let ey = subhead("More numbers to keep handy", by + 22);
    table(MARG, ey - 6, [
      { label: "Name", w: 210, k: "name", field: "Name" },
      { label: "Role", w: 160, k: "role", role: "sansI", field: "Role" },
      { label: "Phone", w: 134, k: "phone", role: "sansS", align: "R", field: "Phone" },
    ], [], { rowH: 24, count: tableRows(BOT - ey + 6, 24), prefix: "Extra Number" });
  };

  /* ---------- wedding party ---------- */
  const PARTY_ROW = 27;
  const PARTY_CAP = tableRows(BOT - CTOP - 30, PARTY_ROW);
  P.party = (page) => {
    let y = head(page);
    const rows = (A.party || []).filter((p) => (p.side || "Partner one") === page.side).slice(0, PARTY_CAP);
    const who = page.side === "Family" ? "Parents, grandparents, and family with a role on the day, and how to reach them."
      : "Everyone standing with [" + (page.side === "Partner one" ? "One" : "Two") + "], with a phone number for the day.";
    y = intro(who, y);
    const label = page.side === "Family" ? "Family" : page.side === "Partner one" ? "Party One" : "Party Two";
    table(MARG, y, [
      { w: 26, num: true },
      { label: "Name", w: 196, k: "name", role: "serif", size: 11, field: "Name" },
      { label: "Role", w: 150, k: "role", role: "sansI", field: "Role" },
      { label: "Phone", w: 132, k: "phone", role: "sansS", align: "R", field: "Phone" },
    ], rows, { rowH: PARTY_ROW, count: tableRows(BOT - y, PARTY_ROW), prefix: label,
      fb: [["", page.side === "Family" ? "[Family Member]" : "[Name]", "[Role]", "[Phone]"]] });
  };
  P.ready = (page) => {
    let y = head(page);
    const colW = (CW - 28) / 2;
    [1, 2].forEach((who, i) => {
      const x = MARG + i * (colW + 28);
      const nm = V["partner" + who];
      let yy = y;
      cap("Getting ready", x, yy + 8, C.goldTx, 6.8);
      if (nm) T(nm, x, yy + 32, "serif", 18, C.ink, { maxW: colW });
      else T(who === 1 ? "[Partner One]" : "[Partner Two]", x, yy + 30, "sansS", 10, C.goldTx);
      yy += 44;
      const key = "ready" + who;
      yy = kvRow(x, yy, colW, "Where", V[key], phOf(key), nameOf(phOf(key)), { lw: 52, h: 26 });
      const side = who === 1 ? "Partner one" : "Partner two";
      const withList = (A.party || []).filter((p) => p.side === side).map((p) => first(p.name)).filter(Boolean).join(", ");
      yy = kvRow(x, yy, colW, "With", withList, "[Who Is With You]", "Ready With " + who, { lw: 52, h: 38, wrapLines: true });
      const ph = vendorOf("Photographer");
      yy = kvRow(x, yy, colW, "Photos", ph && ph.arrival ? "Photographer arrives " + ph.arrival : "", "[Photographer Arrives]", "Ready Photos " + who, { lw: 52, h: 26 });
      yy += 16;
      cap("What to bring", x, yy + 8, C.goldTx, 6.8);
      yy += 14;
      for (let k = 0; k < page.x.length; k++) {
        cbox(x + 1, yy + 7, 8.5, false, "Ready " + who + " bring " + (k + 1));
        T(page.x[k], x + 18, yy + 14.5, "sans", 9.2, C.ink, { maxW: colW - 20 });
        hl(x, x + colW, yy + 22, C.hair, 0.4);
        yy += 22;
      }
      if (i === 0) y2 = yy;
    });
    let yb = y2 + 22;
    yb = subhead("Morning notes", yb);
    ruled(MARG, yb - 4, CW, BOT, 24);
    spot("Morning Notes", MARG, yb, CW, BOT - yb, { kind: "multi", size: 10 });
  };
  let y2 = 0;

  /* ---------- ceremony ---------- */
  const CER_ROW = 37;
  const CER_CAP = Math.floor((BOT - CTOP - 30) / CER_ROW);
  function orderRows(rows, y, o) {
    const count = Math.floor((BOT - y) / CER_ROW);
    const fb = !rows.length ? o.fb : null;
    for (let i = 0; i < count; i++) {
      const r = rows[i], f = fb && fb[i];
      const yy = y + i * CER_ROW;
      D.setDrawColor(C.accent[0], C.accent[1], C.accent[2]); D.setLineWidth(0.7);
      D.circle(MARG + 10, yy + 16, 9.5, "S");
      T(String(i + 1), MARG + 10, yy + 19, "sansS", 8, C.goldTx, { align: "C" });
      const tx = MARG + 30, tW = CW * 0.5;
      if (r) {
        T(r[o.k1], tx, yy + 17, "serif", 12.5, C.ink, { maxW: tW, min: 10 });
        if (r[o.k2]) T(r[o.k2], PW - MARG, yy + 17, "sansI", 9.4, C.mute, { align: "R", maxW: CW - tW - 44 });
        if (r[o.k3]) T("Music:  " + r[o.k3], tx, yy + 30, "sans", 8.2, C.goldTx, { maxW: CW - 34 });
      } else if (f) {
        T(f[0], tx, yy + 17, "sansS", 9.6, C.goldTx);
        T(f[1], PW - MARG, yy + 17, "sansS", 8.6, C.goldTx, { align: "R" });
        T(f[2], tx, yy + 30, "sansS", 7.8, C.goldTx);
      }
      if (!r) {
        spot(o.prefix + " " + (i + 1) + " " + o.l1, tx - 2, yy + 5, tW, 16, { label: f ? f[0] : "", size: 10.5 });
        spot(o.prefix + " " + (i + 1) + " " + o.l2, tx + tW + 8, yy + 5, CW - tW - 38, 16, { label: f ? f[1] : "", size: 9, align: "R" });
        spot(o.prefix + " " + (i + 1) + " " + o.l3, tx - 2, yy + 22, CW - 34, 12, { label: f ? f[2] : "", size: 8 });
      }
      hl(MARG, PW - MARG, yy + CER_ROW - 1, C.hair, 0.5);
    }
  }
  P.ceremonyOrder = (page) => {
    let y = head(page);
    const off = vendorOf("Officiant");
    y = intro(off ? "Led by " + off.name + ". Each part in order, with who leads it and the music cue." : "Each part in order, with who leads it and the music cue.", y);
    orderRows((A.ceremony || []).slice(0, CER_CAP), y, { k1: "part", k2: "who", k3: "music", prefix: "Ceremony", l1: "Part", l2: "Who", l3: "Music",
      fb: [["[Processional]", "[Who]", "[Music Cue]"], ["[Welcome]", "[Who]", ""], ["[Reading]", "[Who]", ""], ["[Vows]", "[Who]", ""],
           ["[Ring Exchange]", "[Who]", ""], ["[Pronouncement]", "[Who]", ""], ["[Recessional]", "[Who]", "[Music Cue]"]] });
  };
  P.processional = (page) => {
    let y = head(page);
    const colW = (CW - 28) / 2;
    const walk = lines("processional", 12);
    let ly = subhead("Walking order", y, { w: colW });
    const fbW = ["[Officiant]", "[Grandparents]", "[Parents]", "[Wedding Party]", "[Ring Bearer]", "[Flower Girl]", "[Partner Entrance]"];
    for (let i = 0; i < 12; i++) {
      const yy = ly + i * 28;
      T(String(i + 1), MARG + 2, yy + 17, "sansS", 8, C.goldTx);
      if (walk[i]) T(walk[i], MARG + 22, yy + 17, "sans", 10, C.ink, { maxW: colW - 24, min: 8 });
      else {
        const lab = !walk.length ? (fbW[i] || "") : "";
        if (lab) T(lab, MARG + 22, yy + 17, "sansS", 9, C.goldTx);
        spot("Walk " + (i + 1), MARG + 20, yy + 5, colW - 20, 18, { label: lab, size: 10 });
      }
      hl(MARG, MARG + colW, yy + 28, C.hair, 0.5);
    }
    const rx = MARG + colW + 28;
    let ry = subhead("Music cues", y, { x: rx, w: colW });
    const cues = (A.ceremony || []).filter((r) => r.music).slice(0, 8);
    const fbM = [["[Prelude]", "[Song]"], ["[Processional]", "[Song]"], ["[Entrance]", "[Song]"], ["[Recessional]", "[Song]"]];
    for (let i = 0; i < 8; i++) {
      const yy = ry + i * 42;
      const c = cues[i];
      if (c) {
        T(c.part, rx, yy + 15, "serifS", 10.6, C.ink, { maxW: colW });
        T(c.music, rx, yy + 31, "sansI", 9.2, C.mute, { maxW: colW });
      } else {
        const f = !(A.ceremony || []).some((r) => r.music) ? fbM[i] : null;
        if (f) { T(f[0], rx, yy + 15, "sansS", 9, C.goldTx); T(f[1], rx, yy + 31, "sansS", 8.4, C.goldTx); }
        spot("Cue " + (i + 1) + " Moment", rx - 2, yy + 4, colW, 15, { label: f ? f[0] : "", size: 10 });
        spot("Cue " + (i + 1) + " Song", rx - 2, yy + 21, colW, 14, { label: f ? f[1] : "", size: 9 });
      }
      hl(rx, rx + colW, yy + 42, C.hair, 0.5);
    }
    let by = Math.max(ly + 12 * 28, ry + 8 * 42) + 22;
    by = subhead("On the day", by);
    const mus = (A.vendors || []).filter((v) => v.role === "Music").map((v) => v.name).join(", ");
    by = kvRow(MARG, by, CW, "Ceremony music by", mus, "[Musician or DJ]", "Ceremony Music By");
    by = kvRow(MARG, by, CW, "Cues given by", V.coordinator, "[Coordinator]", "Coordinator");
  };
  P.readings = (page) => {
    let y = head(page);
    y = subhead("Readings", y);
    const rd = lines("readings", 4).map((l) => { const p = l.split("|").map((s) => s.trim()); return { t: p[0], by: p.slice(1).join(" ") }; });
    for (let i = 0; i < 3; i++) {
      const r = rd[i];
      if (r) {
        T(r.t, MARG, y + 16, "serif", 12, C.ink, { maxW: CW * 0.6 });
        if (r.by) T(r.by, PW - MARG, y + 16, "sansI", 9.4, C.mute, { align: "R", maxW: CW * 0.38 });
      } else {
        const f = !rd.length && i < 2;
        if (f) { T("[Reading]", MARG, y + 16, "sansS", 9.6, C.goldTx); T("[Reader]", PW - MARG, y + 16, "sansS", 9, C.goldTx, { align: "R" }); }
        spot("Reading " + (i + 1), MARG - 2, y + 4, CW * 0.6, 18, { label: f ? "[Reading]" : "", size: 10 });
        spot("Reader " + (i + 1), MARG + CW * 0.62, y + 4, CW * 0.38, 18, { label: f ? "[Reader]" : "", size: 9, align: "R" });
      }
      hl(MARG, PW - MARG, y + 26, C.hair, 0.5);
      y += 26;
    }
    y += 22;
    y = subhead("Vows", y);
    y = checkRows(page.vows, MARG, y - 4, CW, y - 4 + 28 * page.vows.length, { prefix: "Vows item", rowH: 28, size: 10 }) + 22;
    y = subhead("Rings and license", y);
    y = checkRows(page.rings, MARG, y - 4, CW, y - 4 + 28 * page.rings.length, { prefix: "Rings item", rowH: 28, size: 10 }) + 22;
    y = subhead("Ceremony notes", y);
    ruled(MARG, y - 4, CW, BOT, 24);
    spot("Ceremony Notes", MARG, y, CW, BOT - y, { kind: "multi", size: 10 });
  };

  /* ---------- reception ---------- */
  const REC_ROW = 26;
  const REC_CAP = tableRows(BOT - CTOP - 30, REC_ROW);
  P.receptionOrder = (page) => {
    let y = head(page);
    y = intro(V.reception_venue ? "At " + V.reception_venue + (V.reception_time ? ", from " + V.reception_time : "") + ". Every moment in order, with the music cue." : "Every moment in order, with who leads it and the music cue.", y);
    table(MARG, y, [
      { label: "Time", w: 66, k: "time", role: "serifS", size: 10.4, field: "Time" },
      { label: "Event", w: 170, k: "event", field: "Event" },
      { label: "Who", w: 136, k: "who", role: "sansI", field: "Who" },
      { label: "Music cue", w: 132, k: "music", role: "sansI", color: C.goldTx, field: "Music" },
    ], (A.reception || []).slice(0, REC_CAP), { rowH: REC_ROW, count: tableRows(BOT - y, REC_ROW), prefix: "Reception",
      fb: [["[Time]", "[Cocktail Hour]", "[Who]", "[Music]"], ["[Time]", "[Grand Entrance]", "[Who]", "[Music]"], ["[Time]", "[Dinner]", "[Who]", ""],
           ["[Time]", "[Toasts]", "[Who]", ""], ["[Time]", "[First Dance]", "[Who]", "[Music]"], ["[Time]", "[Cake Cutting]", "[Who]", ""], ["[Time]", "[Send-Off]", "[Who]", ""]] });
  };
  P.music = (page) => {
    let y = head(page);
    y = subhead("Dances", y);
    y = KV(MARG, y, CW, "First dance", "first_dance", { lw: 120 });
    const pd = lines("parent_dances", 3).map((l) => l.split("|").map((s) => s.trim()));
    for (let i = 0; i < 2; i++) {
      const p = pd[i];
      y = kvRow(MARG, y, CW, i === 0 ? "Parent dances" : "", p ? p[0] + (p[1] ? ",  " + p[1] : "") : "", i === 0 ? "[Parent Dance]" : "", "Parent Dance " + (i + 1), { lw: 120 });
    }
    y = KV(MARG, y, CW, "Last dance", "last_dance", { lw: 120 });
    y += 20;
    y = subhead("Music cues", y);
    const cues = (A.reception || []).filter((r) => r.music).slice(0, 8);
    y = table(MARG, y - 6, [
      { label: "Moment", w: 200, k: "event", role: "serif", size: 10.4, field: "Moment" },
      { label: "Time", w: 70, k: "time", field: "Time" },
      { label: "Song or playlist", w: 234, k: "music", role: "sansI", field: "Song" },
    ], cues, { rowH: 23, count: 8, prefix: "Music Cue", fb: [["[Moment]", "[Time]", "[Song]"]] }) + 22;
    y = subhead("Toasts, in speaking order", y);
    const ts = lines("toasts", 5).map((l) => { const p = l.split("|").map((s) => s.trim()); return { name: p[0], role: p.slice(1).join(" ") }; });
    table(MARG, y - 6, [
      { w: 26, num: true },
      { label: "Who", w: 250, k: "name", role: "serif", size: 11, field: "Speaker" },
      { label: "Role", w: 228, k: "role", role: "sansI", field: "Role" },
    ], ts, { rowH: 24, count: tableRows(BOT - y + 6, 24), prefix: "Toast", fb: [["", "[Speaker]", "[Role]"]] });
  };
  P.receptionDetails = (page) => {
    let y = head(page);
    const find = (re) => (A.reception || []).find((r) => re.test(r.event || ""));
    const cake = find(/cake/i), bq = find(/bouquet|garter/i);
    y = subhead("The big moments", y);
    y = kvRow(MARG, y, CW, "Cake cutting", cake ? [cake.time, cake.who].filter(Boolean).join(",  ") : "", "[Cake Cutting Time]", "Cake Cutting", { lw: 120 });
    y = kvRow(MARG, y, CW, "Bouquet toss", bq ? [bq.time, bq.who].filter(Boolean).join(",  ") : "", "[Bouquet Toss]", "Bouquet Toss", { lw: 120 });
    y = KV(MARG, y, CW, "Send-off", "send_off", { lw: 120 });
    y += 20;
    y = subhead("Cleanup and pickup plan", y);
    const cl = paras("cleanup");
    if (cl.length) textBox(cl, MARG, y, CW, 72, { sizes: [10.5, 10, 9.5] });
    else { T("[Cleanup Plan]", MARG, y + 12, "sansS", 9.6, C.goldTx); ruled(MARG, y - 4, CW, y + 68, 24); }
    spot("Cleanup Plan", MARG, y, CW, 72, { kind: "multi", size: 10 });
    y += 92;
    y = subhead("Who takes it home", y);
    for (let i = 0; i < page.x.length && y + 28 <= BOT; i++) {
      cbox(MARG + 1, y + 9, 9.5, false, "Takes Home " + (i + 1) + " Done");
      T(page.x[i], MARG + 22, y + 17, "sans", 10, C.ink, { maxW: 230 });
      cap("Taken by", MARG + 270, y + 17, C.goldTx, 6.2);
      hl(MARG + 316, PW - MARG, y + 20, C.hair, 0.6);
      spot("Takes Home " + (i + 1), MARG + 316, y + 6, CW - 316, 16, { size: 9 });
      hl(MARG, PW - MARG, y + 28, C.hair, 0.4);
      y += 28;
    }
  };

  /* ---------- the day-of timeline ---------- */
  const TL_ROW = 27;
  const TL_CAP = tableRows(BOT - CTOP - 30, TL_ROW);
  const TL_INTRO = {
    "Morning": "From the first alarm to getting dressed. Hair, makeup, deliveries, and setup.",
    "Ceremony": "Photos, arrivals, and the ceremony itself, which begins at [Ceremony Time].",
    "Reception": "Cocktails, entrances, dinner, toasts, and dancing. The reception begins at [Reception Time].",
    "End of night": "The last dance, the send-off, load-out, and anything the next morning holds.",
  };
  P.timeline = (page) => {
    let y = head(page);
    y = intro(TL_INTRO[page.part], y);
    const rows = timelinePart(page.part).slice(0, TL_CAP);
    const short = "Timeline " + { "Morning": "Morning", "Ceremony": "Ceremony", "Reception": "Reception", "End of night": "Late" }[page.part];
    table(MARG, y, [
      { label: "Time", w: 84, k: "time", role: "serifS", size: 10.6, min: 7.6, field: "Time" },
      { label: "What happens", w: 170, k: "event", field: "Event" },
      { label: "Who", w: 126, k: "who", role: "sansI", field: "Who" },
      { label: "Where", w: 124, k: "where", role: "sansI", color: C.mute, field: "Where" },
    ], rows, { rowH: TL_ROW, count: tableRows(BOT - y, TL_ROW), prefix: short,
      fb: [["[Time]", "[What Happens]", "[Who]", "[Where]"], ["[Time]", "[What Happens]", "[Who]", "[Where]"], ["[Time]", "[What Happens]", "[Who]", "[Where]"]] });
  };

  /* ---------- emergency ---------- */
  P.emergency = (page) => {
    let y = head(page);
    // call first
    box(MARG, y, CW, 92, C.tint);
    box(MARG, y, 3, 92, C.accent);
    cap("Call first  ·  Day-of coordinator", MARG + 22, y + 24, C.goldTx, 7.4);
    phText(V.coordinator, "[Coordinator]", MARG + 22, y + 62, 24, "serif", C.ink, { maxW: 230 });
    spot("Coordinator", MARG + 20, y + 38, 240, 32, { label: V.coordinator ? "" : "[Coordinator]", size: 16, bg: C.tint });
    phText(V.coordinator_phone, "[Coordinator Phone]", PW - MARG - 22, y + 62, 28, "sansS", C.ink, { align: "R", maxW: 220 });
    spot("Coordinator Phone", PW - MARG - 250, y + 36, 228, 34, { label: V.coordinator_phone ? "" : "[Coordinator Phone]", size: 18, align: "R", bg: C.tint });
    y += 106;
    const party = A.party || [];
    const off = vendorOf("Officiant");
    const tiles = [
      ["Venue", V.ceremony_venue, V.venue_phone, "Ceremony Venue", "Venue Phone", "[Ceremony Venue]", "[Venue Phone]"],
      [V.contact1_role || "Key contact", V.contact1_name, V.contact1_phone, "Key Contact One", "Contact One Phone", "[Key Contact One]", "[Contact One Phone]"],
      [V.contact2_role || "Key contact", V.contact2_name, V.contact2_phone, "Key Contact Two", "Contact Two Phone", "[Key Contact Two]", "[Contact Two Phone]"],
      ["Officiant", off ? off.name : "", off ? off.phone : "", "Officiant", "Officiant Phone", "[Officiant]", "[Officiant Phone]"],
    ];
    const w2 = (CW - 12) / 2, h2 = 80;
    tiles.forEach(([k, nm, ph, f1, f2, p1, p2], i) => {
      const x = MARG + (i % 2) * (w2 + 12), yy = y + Math.floor(i / 2) * (h2 + 12);
      box(x, yy, w2, h2, null, C.hair, 0.8);
      cap(k, x + 16, yy + 20, C.goldTx, 6.8, { maxW: w2 - 32 });
      phText(nm, p1, x + 16, yy + 42, 14, "serif", C.ink, { maxW: w2 - 32 });
      spot(f1, x + 14, yy + 28, w2 - 28, 19, { label: nm ? "" : p1, size: 11 });
      phText(ph, p2, x + 16, yy + 66, 17, "sansS", C.ink, { maxW: w2 - 32 });
      spot(f2, x + 14, yy + 51, w2 - 28, 21, { label: ph ? "" : p2, size: 13 });
    });
    y += 2 * h2 + 12 + 24;
    y = subhead("Vendors on call", y);
    const vend = (A.vendors || []).filter((v) => v.phone).slice(0, 8);
    y = table(MARG, y - 6, [
      { label: "Role", w: 120, k: "role", role: "sansI", color: C.mute, field: "Role" },
      { label: "Name", w: 230, k: "name", role: "serif", size: 10.6, field: "Name" },
      { label: "Phone", w: 154, k: "phone", role: "sansS", size: 11, align: "R", field: "Phone" },
    ], vend, { rowH: 24, count: Math.min(8, tableRows(BOT - y - 30, 24)), prefix: "On Call", fb: [["[Role]", "[Vendor]", "[Phone]"]] });
    T("In a medical or safety emergency, call your local emergency number first.", PW / 2, Math.min(y + 24, BOT), "sansI", 9, C.mute, { align: "C" });
  };
  P.kit = (page) => {
    let y = head(page);
    y = intro("Pack it the week before. Tick each item as it goes in the bag.", y);
    const colW = (CW - 28) / 2;
    let maxY = y;
    page.groups.forEach(([title, items], gi) => {
      const x = MARG + (gi % 2) * (colW + 28);
      let yy = gi < 2 ? y : y + 30 + 7 * 20 + 14;
      yy = subhead(title, yy, { x, w: colW, size: 12 }) - 4;
      for (let i = 0; i < items.length; i++) {
        cbox(x + 1, yy + 6, 8.5, false, "Kit " + title + " " + (i + 1));
        T(items[i], x + 18, yy + 13.4, "sans", 9.4, C.ink, { maxW: colW - 20 });
        hl(x, x + colW, yy + 20, C.hair, 0.4);
        yy += 20;
      }
      if (gi < 2) maxY = Math.max(maxY, yy);
    });
    let ny = y + 2 * (30 + 7 * 20) + 34;
    ny = subhead("Kit notes", ny);
    const kn = paras("kit_notes");
    if (kn.length) textBox(kn, MARG, ny, CW, BOT - ny, { sizes: [10.5, 10, 9.5] });
    else { T("[Kit Notes]", MARG, ny + 12, "sansS", 9.6, C.goldTx); ruled(MARG, ny - 4, CW, BOT, 24); }
    spot("Kit Notes", MARG, ny, CW, BOT - ny, { kind: "multi", size: 10 });
  };
  P.rain = (page) => {
    let y = head(page);
    const bp = paras("backup_plan");
    box(MARG, y, CW, 150, C.tint);
    box(MARG, y, 3, 150, C.accent);
    cap("Our backup plan", MARG + 22, y + 22, C.goldTx, 7);
    if (bp.length) textBox(bp, MARG + 22, y + 32, CW - 44, 108, { sizes: [11, 10.5, 10, 9.5], role: "serif", lhr: 1.5 });
    else { T("[Backup Plan]", MARG + 22, y + 46, "sansS", 10, C.goldTx); ruled(MARG + 22, y + 52, CW - 44, y + 140, 22); }
    spot("Backup Plan", MARG + 20, y + 32, CW - 40, 110, { kind: "multi", size: 10, bg: C.tint });
    y += 172;
    y = subhead("Weather checklist", y);
    y = checkRows(page.x, MARG, y - 4, CW, y - 4 + page.x.length * 29, { prefix: "Weather item", rowH: 29, size: 10 }) + 22;
    y = subhead("The call", y);
    y = kvRow(MARG, y, CW, "Decide by", "", FILL ? "[Decision Time]" : "", "Decision Time", { lw: 120 });
    y = kvRow(MARG, y, CW, "Who decides", "", FILL ? "[Who Decides]" : "", "Who Decides", { lw: 120 });
    y = kvRow(MARG, y, CW, "Who tells guests", "", FILL ? "[Who Tells Guests]" : "", "Who Tells Guests", { lw: 120 });
  };

  /* ---------- photographs ---------- */
  function shotList(items, x, y, w, yEnd, prefix, rowH) {
    let i = 0;
    for (; y + rowH <= yEnd + 0.1; i++) {
      const it = items[i];
      cbox(x + 1, y + rowH / 2 - 4.75, 9.5, false, prefix + " " + (i + 1) + " Done");
      if (it) T(sub(it), x + 22, y + rowH / 2 + 3.4, "sans", 9.8, C.ink, { maxW: w - 24, min: 8 });
      else spot(prefix + " " + (i + 1), x + 20, y + 3, w - 22, rowH - 6, { size: 9.5 });
      hl(x, x + w, y + rowH, C.hair, 0.45);
      y += rowH;
    }
    return y;
  }
  P.shotsFamily = (page) => {
    let y = head(page);
    y = intro("Hand this page to [Photographer]. Ask one family member who knows everyone to gather each group before it is called.", y);
    const items = page.x.concat(lines("photo_family", 6));
    shotList(items, MARG, y, CW, BOT, "Family Shot", 25);
  };
  P.shots = (page) => {
    let y = head(page);
    const items = page.x.concat(lines("photo_extras", 6));
    const colW = (CW - 24) / 2, rowH = 26;
    const perCol = 12;
    shotList(items.slice(0, perCol), MARG, y, colW, y + perCol * rowH, "Shot A", rowH);
    shotList(items.slice(perCol), MARG + colW + 24, y, colW, y + perCol * rowH, "Shot B", rowH);
    y += perCol * rowH + 24;
    const pho = vendorOf("Photographer");
    y = subhead(pho ? "Notes for " + pho.name : "Notes for your photographer", y);
    const pn = paras("photo_notes");
    if (pn.length) textBox(pn, MARG, y, CW, BOT - y, { sizes: [10.5, 10, 9.5] });
    else { T("[Photographer Notes]", MARG, y + 12, "sansS", 9.6, C.goldTx); ruled(MARG, y - 4, CW, BOT, 24); }
    spot("Photographer Notes", MARG, y, CW, BOT - y, { kind: "multi", size: 10 });
  };

  /* ---------- vows, speeches, license ---------- */
  P.vows = (page) => {
    let y = head(page);
    const who = page.who, other = who === 1 ? 2 : 1;
    const me = first(V["partner" + who]) || (who === 1 ? "[One]" : "[Two]");
    const you = first(V["partner" + other]) || (other === 1 ? "[One]" : "[Two]");
    y = intro("Spoken by " + me + " to " + you + ". Keep a copy here, and another on a card for the ceremony.", y);
    const vt = paras("vows" + who);
    if (vt.length) {
      const yEnd = textBox(vt, MARG + 34, y + 10, CW - 68, 360, { role: "serif", sizes: [13.5, 13, 12.5, 12, 11.5, 11], lhr: 1.62, gap: 10 });
      y = yEnd + 28;
      box(PW / 2 - 20, y, 40, 1.2, C.accent);
      y += 18;
      cap("Room for last changes", MARG, y + 8, C.goldTx, 6.6);
      ruled(MARG, y + 6, CW, BOT, 26);
    } else {
      T("[Vows " + (who === 1 ? "One" : "Two") + "]", MARG, y + 14, "sansS", 9.6, C.goldTx);
      ruled(MARG, y, CW, BOT, 28);
      spot("Vows " + (who === 1 ? "One" : "Two"), MARG, y + 2, CW, BOT - y - 2, { kind: "multi", size: 11 });
    }
  };
  P.speeches = (page) => {
    let y = head(page);
    const ts = lines("toasts", 6).map((l) => { const p = l.split("|").map((s) => s.trim()); return { name: p[0], role: p.slice(1).join(" ") }; });
    y = subhead("Who speaks", y);
    y = table(MARG, y - 6, [
      { w: 26, num: true },
      { label: "Speaker", w: 220, k: "name", role: "serif", size: 11, field: "Speaker" },
      { label: "Role", w: 180, k: "role", role: "sansI", field: "Role" },
      { label: "Length", w: 78, k: "len", align: "R", field: "Length" },
    ], ts, { rowH: 26, count: 6, prefix: "Speech", fb: [["", "[Speaker]", "[Role]", ""]] }) + 24;
    y = subhead("Notes on speeches", y);
    const sn = paras("speech_notes");
    if (sn.length) y = textBox(sn, MARG, y, CW, 90, { sizes: [10.5, 10] }) + 18;
    else T("[Speech Notes]", MARG, y + 12, "sansS", 9.6, C.goldTx);
    const ly = sn.length ? y : y - 4;
    ruled(MARG, ly, CW, BOT, 26);
    spot("Speech Notes", MARG, ly + 2, CW, BOT - ly - 2, { kind: "multi", size: 10 });
  };
  P.license = (page) => {
    let y = head(page);
    box(MARG, y, CW, 58, C.tint);
    textBox([page.intro], MARG + 16, y + 10, CW - 32, 42, { role: "sansI", color: C.ink, sizes: [9.6, 9.2], lhr: 1.45 });
    y += 74;
    y = subhead("Questions to ask, and things to do", y);
    y = checkRows(page.x, MARG, y - 4, CW, y - 4 + page.x.length * 27, { prefix: "License item", rowH: 27, size: 9.8 }) + 22;
    y = subhead("Our notes", y);
    const ln = paras("license_notes");
    if (ln.length) textBox(ln, MARG, y, CW, BOT - y, { sizes: [10.5, 10, 9.5] });
    else { T("[License Notes]", MARG, y + 12, "sansS", 9.6, C.goldTx); ruled(MARG, y - 4, CW, BOT, 24); }
    spot("License Notes", MARG, y, CW, BOT - y, { kind: "multi", size: 10 });
  };

  /* ---------- thank yous, honeymoon, notes ---------- */
  const THX_ROW = 24;
  const THX_CAP = tableRows(BOT - CTOP - 30, THX_ROW);
  P.thanks = (page) => {
    let y = head(page);
    y = intro("Write each gift down the day it arrives. A short note within a few weeks is plenty.", y);
    table(MARG, y, [
      { w: 26, num: true },
      { label: "Gift", w: 220, k: "gift", field: "Gift" },
      { label: "From", w: 200, k: "from", role: "serif", size: 10.4, field: "From" },
      { label: "Note sent", w: 58, k: "sent", check: true },
    ], (A.gifts || []).slice(0, THX_CAP), { rowH: THX_ROW, count: tableRows(BOT - y, THX_ROW), prefix: "Gift", fb: [["", "[Gift]", "[From]", ""]] });
  };
  P.honeymoon = (page) => {
    let y = head(page);
    cap("Destination", MARG, y + 8, C.goldTx, 7);
    phText(V.hm_destination, "[Destination]", MARG, y + 38, 26, "serif", C.ink, { maxW: CW });
    spot("Destination", MARG - 2, y + 14, CW, 30, { label: V.hm_destination ? "" : "[Destination]", size: 16 });
    phText(V.hm_dates, "[Travel Dates]", MARG, y + 60, 10.5, "sansI", C.mute, { maxW: CW });
    spot("Travel Dates", MARG - 2, y + 48, CW, 16, { label: V.hm_dates ? "" : "[Travel Dates]", size: 10 });
    y += 84;
    const blocks = [["Flights and travel", "hm_flights", 110], ["Where we are staying", "hm_hotel", 110], ["Plans and reservations", "hm_notes", 0]];
    for (const [title, key, h0] of blocks) {
      y = subhead(title, y);
      const h = h0 || BOT - y;
      const ps = paras(key);
      if (ps.length) textBox(ps, MARG, y, CW, h - 14, { sizes: [10.5, 10, 9.5, 9] });
      else { T(phOf(key), MARG, y + 12, "sansS", 9.6, C.goldTx); ruled(MARG, y - 4, CW, y + h - 16, 24); }
      spot(nameOf(phOf(key)), MARG, y, CW, h - 14, { kind: "multi", size: 10 });
      y += h + 4;
    }
  };
  P.packing = (page) => {
    let y = head(page);
    for (const [title, items] of page.groups) {
      y = subhead(title, y, { size: 12.5 });
      y = checkRows(items, MARG, y - 4, CW, y - 4 + items.length * 25, { prefix: "Pack " + title, rowH: 25, size: 9.8 }) + 18;
    }
    y = subhead("Our own list", y, { size: 12.5 });
    checkRows([], MARG, y - 4, CW, BOT, { prefix: "Pack Own", rowH: 25 });
  };
  P.notes = (page) => {
    let y = head(page);
    ruled(MARG, y - 10, CW, BOT, 26);
    spot("Notes Page " + page.n, MARG, y - 6, CW, BOT - y + 6, { kind: "multi", size: 11 });
  };
  P.after = (page) => {
    let y = head(page);
    y = intro("For the weeks after. There is no rush on any of it.", y);
    checkRows(page.x, MARG, y, CW, BOT, { prefix: "After item", rowH: 33 });
  };

  /* ======================================================================
     COVERS. Each cover builds a vector scene in PDF points (612 x 792,
     y down). The same scene draws into jsPDF for the binder and into SVG
     for the app, with identical text metrics, so the gallery is a true
     preview.
     ====================================================================== */
  function roleFont(role) {
    return ({
      display: ["fraunces", "normal"], displayI: ["fraunces", "italic"], displayS: ["frauncessemi", "normal"],
      sans: ["inter", "normal"], sansS: ["intersemi", "normal"], sansB: ["inter", "bold"], sansI: ["inter", "italic"],
    })[role];
  }
  function roleCss(role) {
    if (role === "display") return ["Fraunces", 400, "normal"];
    if (role === "displayI") return ["Fraunces", 400, "italic"];
    if (role === "displayS") return ["Fraunces", 600, "normal"];
    return ["Inter", { sans: 400, sansS: 600, sansB: 700, sansI: 400 }[role], role === "sansI" ? "italic" : "normal"];
  }
  class Scene {
    constructor(theme, measureDoc) { this.theme = theme; this.doc = measureDoc; this.items = []; this.spots = []; }
    w(str, role, size, cs) {
      const f = roleFont(role);
      this.doc.setFont(f[0], f[1]); this.doc.setFontSize(size);
      return this.doc.getTextWidth(str) + (cs || 0) * Math.max(0, str.length - 1);
    }
    rect(x, y, w, h, o) { this.items.push(Object.assign({ t: "rect", x, y, w, h }, o)); }
    circle(cx, cy, r, o) { this.items.push(Object.assign({ t: "circle", cx, cy, r }, o)); }
    path(d, o) { this.items.push(Object.assign({ t: "path", d }, o)); }
    text(s, x, y, role, size, fill, o) { this.items.push(Object.assign({ t: "text", s: String(s), x, y, role, size, fill }, o)); }
    textA(s, x, y, role, size, fill, align, o) {
      const cs = (o && o.cs) || 0;
      const w = this.w(String(s), role, size, cs);
      const lx = align === "C" ? x - w / 2 : align === "R" ? x - w : x;
      this.text(s, lx, y, role, size, fill, o);
      return w;
    }
    fit(str, role, maxSize, minSize, width, maxLines, o) {
      o = o || {};
      const words = String(str).split(/\s+/).filter(Boolean);
      const wrapAt = (size, wd) => {
        const lines = []; let cur = "";
        for (const w of words) {
          const t = cur ? cur + " " + w : w;
          if (cur && this.w(t, role, size) > wd) { lines.push(cur); cur = w; } else cur = t;
        }
        if (cur) lines.push(cur);
        return lines;
      };
      const ok = (lines, size) => lines.every((l) => this.w(l, role, size) <= width + 0.01);
      let size = maxSize, lines = wrapAt(size, width);
      for (; size >= minSize; size -= 1) {
        lines = wrapAt(size, width);
        if (lines.length <= maxLines && ok(lines, size)) break;
      }
      if (size < minSize) { size = minSize; lines = wrapAt(size, width); }
      if (lines.length > 1) {
        let lo = width * 0.4, hi = width;
        for (let i = 0; i < 12; i++) {
          const mid = (lo + hi) / 2, l2 = wrapAt(size, mid);
          if (l2.length === lines.length && ok(l2, size)) hi = mid; else lo = mid;
        }
        const l2 = wrapAt(size, hi);
        if (l2.length === lines.length) lines = l2;
      }
      return { size, lines, lh: size * (o.lh || 1.1) };
    }
    block(fb, x, y, role, fill, align) {
      fb.lines.forEach((l, i) => this.textA(l, x, y + i * fb.lh, role, fb.size, fill, align));
      return y + (fb.lines.length - 1) * fb.lh;
    }
    spot(name, x, y, w, h, o) { this.spots.push(Object.assign({ name, x, y, w, h }, o)); }
  }

  function initials(name) {
    const ws = String(name || "").split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w));
    return ((ws[0] || "").replace(/[^A-Za-z0-9]/g, "")[0] || "").toUpperCase();
  }
  function coverInfo(v, fill) {
    const p1 = v.partner1 || "", p2 = v.partner2 || "";
    return {
      n1: p1 || (fill ? "[Partner One]" : "Partner One"), n2: p2 || (fill ? "[Partner Two]" : "Partner Two"),
      ph1: !p1, ph2: !p2,
      i1: initials(p1) || (fill ? "" : "A"), i2: initials(p2) || (fill ? "" : "B"),
      date: v.wedding_date || "", venue: v.ceremony_venue || "", addr: v.ceremony_address || "", fill,
    };
  }
  const COVERS = [
    { id: "arch", name: "Arch", blurb: "Your names inside a thin double arch", draw: coverArch },
    { id: "monogram", name: "Monogram", blurb: "Two initials in a double ring", draw: coverMonogram },
  ];
  const coverById = (id) => COVERS.find((c) => c.id === id) || COVERS[0];
  function archPath(x0, x1, yTop, yB) {
    const cx = (x0 + x1) / 2, r = (x1 - x0) / 2, ys = yTop + r, k = 0.5523 * r;
    return [["M", x0, yB], ["L", x0, ys], ["C", x0, ys - k, cx - k, yTop, cx, yTop], ["C", cx + k, yTop, x1, ys - k, x1, ys], ["L", x1, yB], ["Z"]];
  }
  function namesStack(S, c, I, cy, width, maxSize) {
    const f1 = S.fit(I.n1, I.ph1 ? "displayI" : "display", maxSize, 18, width, I.ph1 ? 1 : 2, { lh: 1.08 });
    const f2 = S.fit(I.n2, I.ph2 ? "displayI" : "display", maxSize, 18, width, I.ph2 ? 1 : 2, { lh: 1.08 });
    const size = Math.min(f1.size, f2.size);
    const g1 = S.fit(I.n1, I.ph1 ? "displayI" : "display", size, size, width, I.ph1 ? 1 : 2, { lh: 1.08 });
    const g2 = S.fit(I.n2, I.ph2 ? "displayI" : "display", size, size, width, I.ph2 ? 1 : 2, { lh: 1.08 });
    const andGap = size * 1.05;
    const h = (g1.lines.length - 1) * g1.lh + andGap * 2 + (g2.lines.length - 1) * g2.lh;
    let y = cy - h / 2;
    const e1 = S.block(g1, 306, y, I.ph1 ? "displayI" : "display", I.ph1 ? c.goldTx : c.ink, "C");
    S.spot("Partner One", 306 - width / 2, y - size * 0.82, width, size * 1.05, { label: I.ph1 ? I.n1 : "", size: Math.min(22, size * 0.6), align: "C" });
    S.textA("and", 306, e1 + andGap, "displayI", size * 0.46, c.goldTx, "C");
    const y2 = e1 + andGap * 2;
    S.block(g2, 306, y2, I.ph2 ? "displayI" : "display", I.ph2 ? c.goldTx : c.ink, "C");
    S.spot("Partner Two", 306 - width / 2, y2 - size * 0.82, width, size * 1.05, { label: I.ph2 ? I.n2 : "", size: Math.min(22, size * 0.6), align: "C" });
  }
  function dateVenue(S, c, I, y) {
    if (I.date) S.textA(I.date.toUpperCase(), 306, y, "sansS", 9.4, c.ink, "C", { cs: 2.4 });
    else if (I.fill) S.textA("[Wedding Date]", 306, y, "sansS", 9.4, c.goldTx, "C");
    S.spot("Wedding Date", 306 - 160, y - 12, 320, 16, { label: I.date ? "" : (I.fill ? "[Wedding Date]" : ""), size: 10, align: "C" });
    if (I.venue) S.textA(I.venue, 306, y + 24, "displayI", 13.5, c.mute, "C");
    else if (I.fill) S.textA("[Ceremony Venue]", 306, y + 24, "sansS", 9.4, c.goldTx, "C");
    S.spot("Ceremony Venue", 306 - 160, y + 11, 320, 17, { label: I.venue ? "" : (I.fill ? "[Ceremony Venue]" : ""), size: 11, align: "C" });
    if (I.addr) {
      let a = I.addr, sz = 8.4;
      while (S.w(a, "sans", sz, 0.8) > 380 && sz > 6.6) sz -= 0.2;
      S.textA(a, 306, y + 42, "sans", sz, c.mute, "C", { cs: 0.8 });
    }
  }
  function coverArch(S, c, v, fill) {
    const I = coverInfo(v, fill);
    S.rect(0, 0, PW, PH, { fill: c.paper });
    S.textA("THE WEDDING DAY-OF BINDER", 306, 92, "sansS", 8, c.goldTx, "C", { cs: 3.4 });
    S.path(archPath(150, 462, 146, 640), { stroke: c.accent, lw: 1.1 });
    S.path(archPath(159, 453, 155, 631), { stroke: c.accent, lw: 0.45 });
    S.path([["M", 306, 196], ["L", 310, 200], ["L", 306, 204], ["L", 302, 200], ["Z"]], { fill: c.accent });
    S.rect(282, 590, 48, 0.8, { fill: c.accent });
    namesStack(S, c, I, 410, 248, 44);
    dateVenue(S, c, I, 684);
  }
  function monogramMark(S, c, I, cx, cy, r, size) {
    S.circle(cx, cy, r, { stroke: c.accent, lw: 1.1 });
    S.circle(cx, cy, r - 6, { stroke: c.accent, lw: 0.45 });
    const a = I.i1 || " ", b = I.i2 || " ";
    const amp = size * 0.4;
    const wa = S.w(a, "display", size), wb = S.w(b, "display", size), wm = S.w("&", "displayI", amp);
    const gap = size * 0.1, total = wa + wm + wb + 2 * gap;
    let x = cx - total / 2;
    const by = cy + size * 0.34;
    if (I.i1) S.text(a, x, by, "display", size, c.ink);
    x += wa + gap;
    S.text("&", x, by - size * 0.05, "displayI", amp, c.goldTx);
    x += wm + gap;
    if (I.i2) S.text(b, x, by, "display", size, c.ink);
  }
  function coverMonogram(S, c, v, fill) {
    const I = coverInfo(v, fill);
    S.rect(0, 0, PW, PH, { fill: c.paper });
    S.rect(30, 30, PW - 60, PH - 60, { stroke: c.accent, lw: 0.5 });
    S.textA("THE WEDDING DAY-OF BINDER", 306, 92, "sansS", 8, c.goldTx, "C", { cs: 3.4 });
    monogramMark(S, c, I, 306, 268, 92, 66);
    namesStack(S, c, I, 486, 420, 38);
    S.rect(258, 612, 96, 0.8, { fill: c.accent });
    dateVenue(S, c, I, 652);
  }
  function backScene(S, c, v, fill) {
    const I = coverInfo(v, fill);
    S.rect(0, 0, PW, PH, { fill: c.paper });
    monogramMark(S, c, I, 306, 300, 50, 34);
    const n = (I.ph1 && I.ph2 && !fill) ? "" : I.n1 + "  &  " + I.n2;
    let sz = 24;
    while (S.w(n, "display", sz) > 440 && sz > 14) sz -= 0.5;
    S.textA(n, 306, 410, (I.ph1 || I.ph2) ? "displayI" : "display", sz, (I.ph1 || I.ph2) ? c.goldTx : c.ink, "C");
    S.rect(282, 432, 48, 0.8, { fill: c.accent });
    if (I.date) S.textA(I.date.toUpperCase(), 306, 462, "sansS", 8.6, c.mute, "C", { cs: 2.2 });
    if (I.venue) S.textA(I.venue, 306, 484, "displayI", 12.5, c.mute, "C");
    S.textA("MADE WITH THE WEDDING DAY-OF BINDER BUILDER BY HAVENHOSTKIT", 306, 742, "sansS", 6.2, c.mute, "C", { cs: 1.4 });
  }

  /* ---------- scene renderers ---------- */
  const gsCache = new WeakMap();
  function opacityOn(doc, o) {
    let m = gsCache.get(doc);
    if (!m) { m = {}; gsCache.set(doc, m); }
    const k = String(o);
    if (!m[k]) m[k] = new doc.GState({ opacity: o, "stroke-opacity": o });
    doc.setGState(m[k]);
  }
  function drawScene(doc, scene) {
    for (const it of scene.items) {
      const op = it.opacity != null && it.opacity < 1;
      if (op) opacityOn(doc, it.opacity);
      if (it.fill) doc.setFillColor(it.fill[0], it.fill[1], it.fill[2]);
      if (it.stroke) { doc.setDrawColor(it.stroke[0], it.stroke[1], it.stroke[2]); doc.setLineWidth(it.lw || 1); }
      const style = it.fill && it.stroke ? "FD" : it.fill ? "F" : "S";
      if (it.t === "rect") doc.rect(it.x, it.y, it.w, it.h, style);
      else if (it.t === "circle") doc.circle(it.cx, it.cy, it.r, style);
      else if (it.t === "path") {
        doc.setLineJoin("round"); doc.setLineCap("round");
        const ops = it.d.map((p) => p[0] === "M" ? { op: "m", c: [p[1], p[2]] } : p[0] === "L" ? { op: "l", c: [p[1], p[2]] }
          : p[0] === "C" ? { op: "c", c: p.slice(1) } : { op: "h", c: [] });
        doc.path(ops);
        if (style === "F") doc.fill(); else if (style === "S") doc.stroke(); else doc.fillStroke();
        doc.setLineJoin("miter"); doc.setLineCap("butt");
      } else if (it.t === "text") {
        const f = roleFont(it.role);
        doc.setFont(f[0], f[1]); doc.setFontSize(it.size);
        doc.setTextColor(it.fill[0], it.fill[1], it.fill[2]);
        doc.text(it.s, it.x, it.y, it.cs ? { charSpace: it.cs } : undefined);
      }
      if (op) opacityOn(doc, 1);
    }
    for (const s of scene.spots) if (s.label || scene.fill) spot(s.name, s.x, s.y, s.w, s.h, { label: s.label || "", size: s.size, align: s.align });
  }
  const rgb = (c) => "rgb(" + c.join(",") + ")";
  const xesc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
  function sceneToSVG(scene, attrs) {
    const n = (x) => Math.round(x * 100) / 100;
    let out = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 612 792" text-rendering="geometricPrecision" ' + (attrs || "") + ">";
    for (const it of scene.items) {
      const op = it.opacity != null && it.opacity < 1 ? ' opacity="' + it.opacity + '"' : "";
      const paint = ' fill="' + (it.fill ? rgb(it.fill) : "none") + '"' +
        (it.stroke ? ' stroke="' + rgb(it.stroke) + '" stroke-width="' + (it.lw || 1) + '"' : "");
      if (it.t === "rect") out += '<rect x="' + n(it.x) + '" y="' + n(it.y) + '" width="' + n(it.w) + '" height="' + n(it.h) + '"' + paint + op + "/>";
      else if (it.t === "circle") out += '<circle cx="' + n(it.cx) + '" cy="' + n(it.cy) + '" r="' + n(it.r) + '"' + paint + op + "/>";
      else if (it.t === "path") out += '<path d="' + it.d.map((p) => p[0] + (p.length > 1 ? p.slice(1).map(n).join(" ") : "")).join("") +
        '"' + paint + ' stroke-linejoin="round" stroke-linecap="round"' + op + "/>";
      else if (it.t === "text") {
        const [fam, wt, st] = roleCss(it.role);
        out += '<text x="' + n(it.x) + '" y="' + n(it.y) + "\" font-family=\"'" + fam + "'\" font-size=\"" + it.size +
          '" font-weight="' + wt + '" font-style="' + st + '" fill="' + rgb(it.fill) + '"' +
          (it.cs ? ' letter-spacing="' + n(it.cs) + '"' : "") + op + ' style="white-space:pre">' + xesc(it.s) + "</text>";
      }
    }
    return out + "</svg>";
  }

  let measureDoc = null;
  function getMeasureDoc() {
    if (!measureDoc) {
      const { jsPDF } = window.jspdf;
      measureDoc = new jsPDF({ unit: "pt", format: "letter" });
      registerFonts(measureDoc);
    }
    return measureDoc;
  }
  function themeColors(theme) { const c = {}; for (const k in theme.c) c[k] = hex(theme.c[k]); return c; }
  function buildScene(values, doc, which, fill) {
    const theme = themeById(values.theme);
    const S = new Scene(theme, doc || getMeasureDoc());
    S.fill = !!fill;
    const v = {};
    for (const k of ["partner1", "partner2", "wedding_date", "ceremony_venue", "ceremony_address"]) v[k] = sanitize(values[k]);
    if (which === "back") backScene(S, themeColors(theme), v, fill);
    else coverById(values.cover).draw(S, themeColors(theme), v, fill);
    return S;
  }
  function coverSVG(values, attrs) { return sceneToSVG(buildScene(values, null, "cover", false), attrs); }

  const FONT_REG = [["inter", "inter", "normal"], ["interB", "inter", "bold"], ["interI", "inter", "italic"],
    ["interMed", "intermed", "normal"], ["interSemi", "intersemi", "normal"],
    ["fraunces", "fraunces", "normal"], ["frauncesB", "fraunces", "bold"], ["frauncesI", "fraunces", "italic"],
    ["frauncesSemi", "frauncessemi", "normal"]];
  function registerFonts(doc) {
    const Fz = window.FONTS;
    for (const [key, fam, style] of FONT_REG) { doc.addFileToVFS(Fz[key].file, Fz[key].b64); doc.addFont(Fz[key].file, fam, style); }
  }

  /* ---------- the binder ---------- */
  // opts.only: an array of page numbers (the door pack); opts.title: footer title
  function generateBook(values, opts) {
    opts = opts || {};
    const { jsPDF } = window.jspdf;
    const theme = themeById(values.theme);
    const doc = new jsPDF({ unit: "pt", format: "letter", compress: true });
    registerFonts(doc);
    D = doc; PGW = PW; PGH = PH;
    setTheme(theme);
    prep(values);
    SPOTS = []; PNO = 0; FOOT_TITLE = opts.title || "";
    const fill = !V.partner1 && !V.partner2;
    FILL = fill;
    const pages = window.BOOK.pages.filter((p) => !opts.only || opts.only.indexOf(p.n) >= 0);
    pages.forEach((page, i) => {
      doc.addPage(); PNO++;
      const num = opts.only ? i + 1 : page.n;
      if (page.type === "cover" || page.type === "back") {
        drawScene(doc, buildScene(values, doc, page.type, fill));
        return;
      }
      const fn = P[page.type];
      if (!fn) throw new Error("no layout for page type " + page.type);
      fn(page);
      foot(num, page);
    });
    doc.deletePage(1);
    doc.__spots = SPOTS.slice();
    return doc;
  }

  /* ======================================================================
     THE PHONE ITINERARY: 8 pages, 4.25 x 7.5 in (306 x 540 pt), made
     for reading on a phone screen: big type, one topic per page.
     ====================================================================== */
  const QW = 306, QH = 540, QM = 22, QCW = QW - 2 * QM, QTOP = 98, QBOT = 500;
  const Q_ROW = 34;
  const Q_CAP = Math.floor((QBOT - QTOP) / Q_ROW);
  function qHead(kicker, title) {
    bg();
    cap(kicker, QM, 40, C.goldTx, 6.6);
    headline(title, QM, 68, 21, QCW);
    hl(QM, QW - QM, 80, C.hair, 0.6);
    box(QM, 79.4, 28, 1.2, C.accent);
    return QTOP;
  }
  function qFoot(n) {
    hl(QM, QW - QM, 512, C.hair, 0.5);
    T(coupleShort() || "Day-of itinerary", QM, 526, "serifI", 8.6, C.mute, { maxW: 180 });
    T(n + " / 8", QW - QM, 526, "sansS", 7.6, C.goldTx, { align: "R" });
  }
  function qTimeline(rows, y, more) {
    const capN = Math.floor((QBOT - y) / Q_ROW);
    if (!rows.length) {
      T("Add timeline rows in the builder and they appear here.", QM, y + 14, "sansI", 9, C.mute, { maxW: QCW });
      return;
    }
    rows.slice(0, capN).forEach((r, i) => {
      const yy = y + i * Q_ROW;
      T(r.time, QM, yy + 15, "serifS", 10.4, C.ink, { maxW: 62, min: 7 });
      T(r.event, QM + 68, yy + 14, "sansS", 9.6, C.ink, { maxW: QCW - 68, min: 8 });
      const meta = [r.who, r.where].filter(Boolean).join("  ·  ");
      if (meta) T(meta, QM + 68, yy + 26, "sansI", 7.8, C.mute, { maxW: QCW - 68, min: 6.6 });
      hl(QM, QW - QM, yy + Q_ROW - 1, C.hair, 0.4);
    });
    const left = rows.length - capN;
    if (left > 0 || more) T((left > 0 ? "+" + left + " more " : "") + "in the binder, page " + more, QW - QM, QBOT + 4, "sansI", 7.4, C.mute, { align: "R" });
  }
  function qKV(label, val, y, big) {
    cap(label, QM, y + 10, C.goldTx, 6.2);
    if (val) {
      if (big) T(val, QM, y + 32, "serif", 17, C.ink, { maxW: QCW, min: 11 });
      else textBox([val], QM, y + 15, QCW, 28, { sizes: [10.4, 9.6, 9], lhr: 1.3 });
    } else T("Not added yet", QM, y + (big ? 30 : 26), "sansI", 9, C.mute);
    return y + (big ? 44 : 46);
  }
  function generateItinerary(values) {
    const { jsPDF } = window.jspdf;
    const theme = themeById(values.theme);
    const doc = new jsPDF({ unit: "pt", format: [QW, QH], compress: true });
    registerFonts(doc);
    D = doc; PGW = QW; PGH = QH;
    setTheme(theme);
    prep(values);
    SPOTS = []; PNO = 0;
    const page = () => { doc.addPage([QW, QH], "portrait"); PNO++; };
    // 1 cover
    page(); bg();
    const I = coverInfo(V, false);
    D.setDrawColor(C.accent[0], C.accent[1], C.accent[2]); D.setLineWidth(0.9); D.circle(QW / 2, 150, 54, "S");
    D.setLineWidth(0.4); D.circle(QW / 2, 150, 49, "S");
    const ini = (I.i1 || "") + "  " + (I.i2 || "");
    T(I.i1, QW / 2 - 8, 163, "serif", 38, C.ink, { align: "R" });
    T("&", QW / 2, 160, "serifI", 15, C.goldTx, { align: "C" });
    T(I.i2, QW / 2 + 8, 163, "serif", 38, C.ink);
    void ini;
    cap("Day-of itinerary", QW / 2, 76, C.goldTx, 7, { align: "C" });
    T(V.partner1 || "Partner One", QW / 2, 262, "serif", 24, C.ink, { align: "C", maxW: QCW });
    T("and", QW / 2, 286, "serifI", 12, C.goldTx, { align: "C" });
    T(V.partner2 || "Partner Two", QW / 2, 316, "serif", 24, C.ink, { align: "C", maxW: QCW });
    box(QW / 2 - 20, 340, 40, 0.8, C.accent);
    if (V.wedding_date) cap(V.wedding_date, QW / 2, 368, C.ink, 7.6, { align: "C", maxW: QCW });
    if (V.ceremony_venue) T(V.ceremony_venue, QW / 2, 390, "serifI", 12, C.mute, { align: "C", maxW: QCW });
    if (V.ceremony_address) T(V.ceremony_address, QW / 2, 408, "sans", 8.4, C.mute, { align: "C", maxW: QCW });
    T("Keep this on your phone for the day.", QW / 2, 486, "sansI", 8.4, C.mute, { align: "C" });
    // 2 the day at a glance
    page(); let y = qHead("The day", "At a *glance*");
    y = qKV("Date", V.wedding_date, y, true);
    y = qKV("Ceremony", [V.ceremony_venue, V.ceremony_time].filter(Boolean).join(",  "), y);
    y = qKV("Ceremony address", V.ceremony_address, y);
    y = qKV("Reception", [V.reception_venue, V.reception_time].filter(Boolean).join(",  "), y);
    y = qKV("Reception address", V.reception_address, y);
    y = qKV("Day-of coordinator", [V.coordinator, V.coordinator_phone].filter(Boolean).join(",  "), y);
    y = qKV("Website", V.website, y);
    qFoot(2);
    // 3 to 6 the timeline
    const parts = [["Morning", "The *morning*", 35], ["Ceremony", "The *ceremony*", 36], ["Reception", "The *reception*", 37], ["End of night", "End of *night*", 38]];
    parts.forEach(([part, title, bp], i) => {
      page(); const yy = qHead("Timeline", title);
      qTimeline(timelinePart(part), yy, bp);
      qFoot(3 + i);
    });
    // 7 essentials
    page(); y = qHead("Essentials", "Ceremony *and reception*");
    cap("Order of the ceremony", QM, y + 6, C.goldTx, 6.2);
    y += 14;
    const cer = (A.ceremony || []).slice(0, 7);
    if (!cer.length) { T("Add the ceremony order in the builder.", QM, y + 12, "sansI", 9, C.mute); y += 20; }
    cer.forEach((r, i) => {
      T((i + 1) + "", QM, y + 12, "sansS", 7.4, C.goldTx);
      T(r.part, QM + 14, y + 12, "sans", 9.4, C.ink, { maxW: 128 });
      if (r.who) T(r.who, QW - QM, y + 12, "sansI", 7.8, C.mute, { align: "R", maxW: QCW - 150 });
      y += 18;
    });
    y += 12;
    cap("Reception moments", QM, y + 6, C.goldTx, 6.2);
    y += 14;
    const rec = [["First dance", V.first_dance], ["Toasts", lines("toasts", 4).map((l) => l.split("|")[0].trim()).join(", ")],
      ["Last dance", V.last_dance], ["Send-off", V.send_off]];
    for (const [k, v] of rec) {
      T(k, QM, y + 12, "sansS", 8.6, C.ink);
      textBox([v || "Not added yet"], QM + 70, y + 3, QCW - 70, 26, { sizes: [8.8, 8.2], lhr: 1.3, role: v ? "sans" : "sansI", color: v ? C.ink : C.mute });
      y += 30;
    }
    qFoot(7);
    // 8 key contacts
    page(); y = qHead("Key contacts", "Who to *call*");
    box(QM, y, QCW, 64, C.tint); box(QM, y, 2.4, 64, C.accent);
    cap("Call first", QM + 14, y + 16, C.goldTx, 6.2);
    T(V.coordinator || "Coordinator", QM + 14, y + 36, "serif", 13, C.ink, { maxW: QCW - 28 });
    T(V.coordinator_phone || "Not added yet", QM + 14, y + 55, "sansS", 14, C.ink, { maxW: QCW - 28 });
    y += 76;
    const people = [["Venue", V.ceremony_venue, V.venue_phone], [V.contact1_role || "Key contact", V.contact1_name, V.contact1_phone],
      [V.contact2_role || "Key contact", V.contact2_name, V.contact2_phone]];
    for (const v of (A.vendors || []).filter((x) => x.phone)) people.push([v.role, v.name, v.phone]);
    const seenPh = new Set();
    for (const [r, n, ph] of people) {
      if (y + 34 > QBOT + 8) break;
      if (!n && !ph) continue;
      if (ph && seenPh.has(ph)) continue;
      if (ph) seenPh.add(ph);
      cap(r, QM, y + 10, C.goldTx, 5.8, { maxW: 120 });
      T(n || "", QM, y + 24, "sans", 9.4, C.ink, { maxW: QCW - 100 });
      T(ph || "", QW - QM, y + 24, "sansS", 10.4, C.ink, { align: "R" });
      hl(QM, QW - QM, y + 31, C.hair, 0.4);
      y += 34;
    }
    qFoot(8);
    doc.deletePage(1);
    return doc;
  }

  // caps, so the app can say exactly how many rows print
  const CAPS = {
    budget: 44, guests: G_CAPS.reduce((a, b) => a + b, 0), seating: SEAT_GRID, vendors: V_SLOTS * 3,
    party: PARTY_CAP, ceremony: CER_CAP, reception: REC_CAP, timeline: TL_CAP, gifts: THX_CAP, phoneTimeline: Q_CAP,
  };

  window.WDB = {
    generateBook, generateItinerary, sanitize, coverSVG, initials, money, num, timeMin, CAPS,
    THEMES: THEMES.map((t) => ({ id: t.id, name: t.name, blurb: t.blurb, css: t.css, c: t.c })),
    COVERS: COVERS.map((c) => ({ id: c.id, name: c.name, blurb: c.blurb })),
    PAGES: () => window.BOOK.pages.length,
  };
})();
