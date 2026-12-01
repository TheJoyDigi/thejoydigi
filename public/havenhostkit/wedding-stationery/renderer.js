/* Wedding Stationery Builder · client-side suite renderer.
   The layout engine, theme system and welcome-sign scene engine,
   forked from the Realtor Book Builder renderer:
   - THEMES: palette + display face, applied to every piece.
   - COVERS: the two welcome sign compositions, described once as a
     vector "scene" that renders both to the PDF (jsPDF) and to SVG
     for the app's live gallery and preview.
   - PIECES: the ceremony program flows through the block renderer;
     table numbers, place cards, the menu, the thank you card and the
     favor tags are drawn by dedicated piece renderers reading the
     same values, so one set of answers fills the whole suite.
   Runs entirely in the browser. No data leaves the device. */
(function () {
  "use strict";
  const PW = 612, PH = 792, MARG = 54, CW = PW - 2 * MARG, TOP = 58, BOT = PH - 52;

  /* ---------- themes ---------- */
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  // pdf: jsPDF [family, style] per role. css: the same faces for the app/SVG.
  const THEMES = [
    { id: "ivory", name: "Ivory Script", blurb: "Warm ivory, soft taupe rose and fine gold",
      pdf: { reg: ["cormorant", "normal"], ital: ["cormorant", "italic"], semi: ["cormorantb", "normal"], bold: ["cormorantb", "normal"] },
      css: { display: "Cormorant Garamond", reg: 500, semi: 700, italic: true, body: "Inter" },
      c: { ink: "#3F3A33", paper: "#FBF7EF", accent: "#B08D7A", accent2: "#8A9B8E", gold: "#C9A86A",
           goldTx: "#A07C3E", tint: "#F0EAE0", hair: "#DCD2C2", mute: "#7A7268", onInk: "#FBF7EF", onInkSoft: "#D8D0C2" } },
    { id: "botanical", name: "Garden Botanical", blurb: "Deep garden green, cream and sage",
      pdf: { reg: ["fraunces", "normal"], ital: ["fraunces", "italic"], semi: ["frauncessemi", "normal"], bold: ["fraunces", "bold"] },
      css: { display: "Fraunces", reg: 400, semi: 600, italic: true, body: "Inter" },
      c: { ink: "#22392B", paper: "#F7F4EA", accent: "#5F7A5A", accent2: "#A8B79A", gold: "#C2A15C",
           goldTx: "#96793C", tint: "#E8EBDD", hair: "#CBD2BC", mute: "#5F6C5E", onInk: "#F7F4EA", onInkSoft: "#C9D2BE" } },
  ];
  const themeById = (id) => THEMES.find((t) => t.id === id) || THEMES[0];

  // live palette + display faces (set per suite by setTheme)
  let INK, CREAM, TERRA, SAGE, GOLD, GOLD_TX, SAGE_TINT, HAIR, MUTE, ON_INK, ON_INK_SOFT, DF, STYLE_FONT, STYLE_COLOR;
  function setTheme(theme) {
    const c = {};
    for (const k in theme.c) c[k] = hex(theme.c[k]);
    INK = c.ink; CREAM = c.paper; TERRA = c.accent; SAGE = c.accent2; GOLD = c.gold; GOLD_TX = c.goldTx;
    SAGE_TINT = c.tint; HAIR = c.hair; MUTE = c.mute; ON_INK = c.onInk; ON_INK_SOFT = c.onInkSoft;
    DF = theme.pdf;
    STYLE_FONT = {
      reg: ["inter", "normal"], bold: ["inter", "bold"], ital: ["inter", "italic"],
      med: ["intermed", "normal"], semi: ["intersemi", "normal"],
      ph: ["intersemi", "normal"], phb: ["inter", "bold"],
      serif: DF.reg, serifb: DF.bold, serifi: DF.ital, serifsemi: DF.semi,
    };
    STYLE_COLOR = { ph: TERRA, phb: TERRA };
    return c;
  }
  function setF(doc, f) { doc.setFont(f[0], f[1]); }
  setTheme(THEMES[0]);

  function tokenize(text, base) {
    base = base || "reg";
    const tokens = [];
    const parts = String(text).split(/(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\])/g).filter(Boolean);
    for (let part of parts) {
      let style = base;
      if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
        style = "bold"; part = part.slice(2, -2);
      } else if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
        style = "ital"; part = part.slice(1, -1);
      } else if (part.startsWith("[") && part.endsWith("]")) {
        const st = base === "bold" ? "phb" : "ph";
        for (const w of part.split(" ")) if (w) tokens.push([w, st]);
        continue;
      }
      const subs = part.split(/(\[[^\]]+\])/g).filter(Boolean);
      for (const s of subs) {
        let st = style;
        if (s.startsWith("[") && s.endsWith("]")) st = style === "bold" ? "phb" : "ph";
        for (const w of s.split(" ")) if (w) tokens.push([w, st]);
      }
    }
    return tokens;
  }

  class Flow {
    constructor(doc) { this.doc = doc; }
    width(word, style, size) {
      const [fam, st] = STYLE_FONT[style];
      this.doc.setFont(fam, st); this.doc.setFontSize(size);
      return this.doc.getTextWidth(word);
    }
    wrap(tokens, size, width) {
      const space = this.width(" ", "reg", size);
      const lines = []; let cur = [], curw = 0;
      for (const [w, st] of tokens) {
        const ww = this.width(w, st, size);
        const add = cur.length ? ww + space : ww;
        if (cur.length && curw + add > width) { lines.push(cur); cur = [[w, st]]; curw = ww; }
        else { cur.push([w, st]); curw += add; }
      }
      if (cur.length) lines.push(cur);
      return lines;
    }
    drawLines(lines, x, y, size, lh, color, align, width) {
      color = color || INK; align = align || "L"; width = width || CW;
      const space = this.width(" ", "reg", size);
      for (const line of lines) {
        const lw = line.reduce((s, [w, st]) => s + this.width(w, st, size), 0) + space * (line.length - 1);
        let cx = align === "L" ? x : x + (width - lw) / 2;
        for (const [w, st] of line) {
          const [fam, fst] = STYLE_FONT[st];
          this.doc.setFont(fam, fst); this.doc.setFontSize(size);
          const c = STYLE_COLOR[st] || color;
          this.doc.setTextColor(c[0], c[1], c[2]);
          const ww = this.width(w, st, size);
          this.doc.text(w, cx, y + size * 0.92);
          cx += ww + space;
        }
        y += lh;
      }
      this.doc.setTextColor(INK[0], INK[1], INK[2]);
      return y;
    }
    para(text, x, y, width, o) {
      o = o || {};
      const size = o.size || 10.5, lh = o.lh || size * 1.52;
      const lines = this.wrap(tokenize(text, o.base || "reg"), size, width);
      let y2;
      if (!o.measure) y2 = this.drawLines(lines, x, y, size, lh, o.color || INK, o.align || "L", width);
      else y2 = y + lines.length * lh;
      return y2 + (o.space_after != null ? o.space_after : 7);
    }
  }

  function bg(doc, color) {
    color = color || CREAM;
    doc.setFillColor(color[0], color[1], color[2]);
    doc.rect(0, 0, PW, PH, "F");
  }
  function setC(doc, c) { doc.setTextColor(c[0], c[1], c[2]); }

  function headerBlock(f, doc, kicker, headline, y, headlineSize) {
    y = y || TOP; headlineSize = headlineSize || 27;
    doc.setFont("intersemi", "normal"); doc.setFontSize(8.5); setC(doc, GOLD_TX);
    doc.text(kicker.toUpperCase(), MARG, y + 8, { charSpace: 1.6 });
    y += 16;
    const lines = f.wrap(tokenize(headline, "serif"), headlineSize, CW);
    let yy = y;
    for (const line of lines) {
      let cx = MARG;
      for (const [w] of line) {
        const ital = w.startsWith("[") || w.endsWith("]");
        setF(doc, ital ? DF.ital : DF.reg); doc.setFontSize(headlineSize);
        setC(doc, INK);
        const ww = doc.getTextWidth(w);
        doc.text(w, cx, yy + headlineSize * 0.92);
        cx += ww + f.width(" ", "serif", headlineSize);
      }
      yy += headlineSize * 1.18;
    }
    y = yy + 8;
    doc.setDrawColor(SAGE[0], SAGE[1], SAGE[2]); doc.setLineWidth(0.9);
    doc.line(MARG, y, PW - MARG, y);
    return y + 16;
  }

  function footerNum(doc, n, prop) {
    doc.setFont("inter", "normal"); doc.setFontSize(8); setC(doc, SAGE);
    const t = prop + "   ·   " + n;
    doc.text(t, (PW - doc.getTextWidth(t)) / 2, PH - 30);
    setC(doc, INK);
  }

  function label(f, doc, text, x, y, size, measure) {
    size = size || 8.5;
    if (!measure) {
      doc.setFont("intersemi", "normal"); doc.setFontSize(size); setC(doc, GOLD_TX);
      doc.text(text.toUpperCase(), x, y + size * 0.9, { charSpace: 1.5 });
      setC(doc, INK);
    }
    return y + size + 5;
  }

  function renderBlocks(f, doc, blocks, x, y, width, size, measure) {
    const lh = size * 1.52;
    for (const b of blocks) {
      const kind = b.t;
      if (kind === "intro") {
        y = f.para(b.x, x, y, width, { size: size + 0.4, lh: lh + 1, base: "ital", color: MUTE, space_after: 10, measure });
      } else if (kind === "subhead") {
        if (!measure) y = label(f, doc, b.x, x, y + 3, 8.6, false);
        else y += 3 + 8.6 + 5;
        y += 1;
      } else if (kind === "para") {
        y = f.para(b.x, x, y, width, { size, lh, space_after: 7, measure });
      } else if (kind === "bullets") {
        for (const it of b.x) {
          const lines = f.wrap(tokenize(it), size, width - 16);
          if (!measure) {
            doc.setFillColor(TERRA[0], TERRA[1], TERRA[2]);
            doc.rect(x + 1, y + size * 0.42, 4.2, 4.2, "F");
            f.drawLines(lines, x + 16, y, size, lh);
          }
          y += lines.length * lh + 2.5;
        }
        y += 5;
      } else if (kind === "serviceRows") {
        for (const row of b.rows) {
          const ilines = f.wrap(tokenize(row.item, "serifsemi"), size + 0.5, width - 190);
          if (!measure) {
            f.drawLines(ilines, x, y, size + 0.5, (size + 0.5) * 1.3);
            if (row.leader) {
              doc.setFont("inter", "italic"); doc.setFontSize(size - 1.5); setC(doc, MUTE);
              const lw = doc.getTextWidth(row.leader);
              doc.text(row.leader, x + width - lw, y + (size + 0.5) * 0.92);
              setC(doc, INK);
            }
            const yy = y + ilines.length * (size + 0.5) * 1.3 + 3;
            doc.setDrawColor(HAIR[0], HAIR[1], HAIR[2]); doc.setLineWidth(0.6);
            doc.line(x, yy, x + width, yy);
          }
          y += ilines.length * (size + 0.5) * 1.3 + 8.5;
        }
        y += 4;
      } else if (kind === "kv") {
        for (const [lab, val] of b.x) {
          const vlines = f.wrap(tokenize(val), size, width - 168);
          if (!measure) {
            label(f, doc, lab, x, y + 1, 7.8, false);
            f.drawLines(vlines, x + 168, y, size, lh);
            const yy = y + Math.max(vlines.length * lh, 13);
            doc.setDrawColor(HAIR[0], HAIR[1], HAIR[2]); doc.setLineWidth(0.6);
            doc.line(x, yy + 1.5, x + width, yy + 1.5);
          }
          y += Math.max(vlines.length * lh, 13) + 5.5;
        }
        y += 4;
      }
    }
    return y;
  }

  /* ---------- substitution: enter once, fill everywhere ---------- */
  function sanitize(v) {
    if (v == null) return "";
    return String(v).replace(/[\n\r]/g, " ").replace(/\[/g, "(").replace(/\]/g, ")")
      .replace(/"/g, "'").replace(/\\/g, "/").trim();
  }

  function substituteBook(values) {
    const book = JSON.parse(JSON.stringify(window.BOOK));
    const F = window.FIELDS;
    const vals = {};
    const keyByPh = {};
    for (const step of F.steps) for (const f of step.fields) {
      const v = sanitize(values[f.key]);
      if (v) vals[f.key] = v;
      for (const ph of f.ph) keyByPh[ph] = f.key;
    }
    const subText = (s) => {
      if (typeof s !== "string") return s;
      let out = s;
      const pairs = [];
      for (const ph in keyByPh) if (vals[keyByPh[ph]]) pairs.push([ph, vals[keyByPh[ph]]]);
      pairs.sort((a, b) => b[0].length - a[0].length);
      for (const [ph, v] of pairs) out = out.split(ph).join(v);
      return out;
    };
    for (const page of book.pages) {
      page.headline = subText(page.headline);
      for (const b of page.blocks) {
        if (b.t === "intro" || b.t === "para" || b.t === "subhead") b.x = subText(b.x);
        else if (b.t === "bullets" || b.t === "numbers" || b.t === "checks") b.x = b.x.map(subText);
        else if (b.t === "kv") b.x = b.x.map(([l, v]) => [l, subText(v)]);
      }
    }
    return book;
  }

  /* ======================================================================
     WELCOME SIGNS (the suite's covers). Each is a function that builds a
     vector scene in PDF points (612 x 792, y down). The same scene draws
     into jsPDF for the suite and into SVG for the app, with identical
     text metrics, so what the couple picks is what prints.
     ====================================================================== */
  function roleFont(theme, role) {
    const p = theme.pdf;
    return ({
      display: p.reg, displayI: p.ital, displayS: p.semi,
      sans: ["inter", "normal"], sansS: ["intersemi", "normal"], sansB: ["inter", "bold"], sansI: ["inter", "italic"],
    })[role];
  }
  function roleCss(theme, role) {
    const c = theme.css;
    if (role === "display") return [c.display, c.reg, "normal"];
    if (role === "displayI") return [c.display, c.reg, c.italic ? "italic" : "normal"];
    if (role === "displayS") return [c.display, c.semi, "normal"];
    return ["Inter", { sans: 400, sansS: 600, sansB: 700, sansI: 400 }[role], role === "sansI" ? "italic" : "normal"];
  }

  class Scene {
    constructor(theme, measureDoc) {
      this.theme = theme; this.doc = measureDoc; this.items = [];
    }
    w(str, role, size, cs) {
      const f = roleFont(this.theme, role);
      this.doc.setFont(f[0], f[1]); this.doc.setFontSize(size);
      return this.doc.getTextWidth(str) + (cs || 0) * Math.max(0, str.length - 1);
    }
    rect(x, y, w, h, o) { this.items.push(Object.assign({ t: "rect", x, y, w, h }, o)); }
    image(data, x, y, w, h, o) { this.items.push(Object.assign({ t: "image", data, x, y, w, h }, o)); }
    circle(cx, cy, r, o) { this.items.push(Object.assign({ t: "circle", cx, cy, r }, o)); }
    path(d, o) { this.items.push(Object.assign({ t: "path", d }, o)); }
    text(s, x, y, role, size, fill, o) {
      this.items.push(Object.assign({ t: "text", s: String(s), x, y, role, size, fill }, o));
    }
    textA(s, x, y, role, size, fill, align, o) {
      const cs = (o && o.cs) || 0;
      const w = this.w(String(s), role, size, cs);
      const lx = align === "C" ? x - w / 2 : align === "R" ? x - w : x;
      this.text(s, lx, y, role, size, fill, o);
      return w;
    }
    fit(str, role, maxSize, minSize, width, maxLines, o) {
      o = o || {};
      const csr = o.csr || 0;
      const words = String(str).split(/\s+/).filter(Boolean);
      const wrapAt = (size, width) => {
        const cs = size * csr, lines = []; let cur = "";
        for (const wd of words) {
          const tryS = cur ? cur + " " + wd : wd;
          if (cur && this.w(tryS, role, size, cs) > width) { lines.push(cur); cur = wd; } else cur = tryS;
        }
        if (cur) lines.push(cur);
        return lines;
      };
      const ok = (lines, size) => lines.every((l) => this.w(l, role, size, size * csr) <= width + 0.01);
      let size = maxSize, lines = wrapAt(size, width);
      const maxH = o.maxH || Infinity, lhr = o.lh || 1.1;
      for (; size >= minSize; size -= 1) {
        lines = wrapAt(size, width);
        if (lines.length <= maxLines && ok(lines, size) && lines.length * size * lhr <= maxH) break;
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
      return { size, lines, lh: size * lhr, cs: size * csr };
    }
    block(fb, x, y, role, fill, align, o) {
      fb.lines.forEach((l, i) => this.textA(l, x, y + i * fb.lh, role, fb.size, fill, align, Object.assign({ cs: fb.cs }, o)));
      return y + (fb.lines.length - 1) * fb.lh;
    }
  }

  function initials(name) {
    const stop = /^(the|a|an|at|of|on|by|and|la|le|el)$/i;
    const ws = String(name).split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w));
    const sig = ws.filter((w) => !stop.test(w));
    const pick = (sig.length ? sig : ws).slice(0, 2).map((w) => w.replace(/[^A-Za-z0-9]/g, "")[0] || "");
    return (pick.join("") || "W").toUpperCase();
  }
  function firstInitial(name) {
    const ws = String(name).split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w));
    return ws.length ? (ws[0].replace(/[^A-Za-z0-9]/g, "")[0] || "W").toUpperCase() : "W";
  }

  function coverInfo(v) {
    const one = v.partner_one || "[Partner One]";
    const two = v.partner_two || "[Partner Two]";
    const names = one + "  &  " + two;
    const venue = [v.venue_name, v.venue_city].filter(Boolean).join(", ") || "[Venue Name]";
    return { one, two, names, date: v.wedding_date || "[Wedding Date]", venue,
             welcome: v.welcome_line || "Welcome to our wedding",
             monoA: firstInitial(one), monoB: firstInitial(two), photo: v.couple_photo || "" };
  }

  const COVERS = [
    { id: "script", name: "Script Welcome", blurb: "Ivory, a fine gold frame and your names in script serif", draw: coverScript },
    { id: "garden", name: "Garden Welcome", blurb: "Deep green, gold sprigs and ivory lettering", draw: coverGarden },
  ];
  const coverById = (id) => COVERS.find((c) => c.id === id) || COVERS[0];

  function diamond(S, cx, cy, r, fill) {
    S.path([["M", cx, cy - r], ["L", cx + r, cy], ["L", cx, cy + r], ["L", cx - r, cy], ["Z"]], { fill });
  }
  // the photo (portrait frame) or the couple's monogram roundel, centered
  function portraitOrMono(S, c, I, cy, dark) {
    if (I.photo) {
      const w = 168, h = 224, x = (PW - w) / 2, y = cy - h / 2;
      S.image(I.photo, x, y, w, h);
      S.rect(x, y, w, h, { stroke: c.gold, lw: 1 });
      S.rect(x + 5, y + 5, w - 10, h - 10, { stroke: c.gold, lw: 0.35, opacity: 0.8 });
    } else {
      S.circle(PW / 2, cy, 44, { stroke: c.gold, lw: 0.9 });
      S.circle(PW / 2, cy, 38, { stroke: c.gold, lw: 0.35 });
      S.textA(I.monoA + " · " + I.monoB, PW / 2, cy + 9, "displayI", 25, dark ? c.onInk : c.goldTx, "C", { cs: 0.5 });
    }
  }
  // bottom-anchored names stack shared by both welcome signs
  function namesStack(S, c, I, dark) {
    const nameCol = dark ? c.onInk : c.ink;
    const fb = S.fit(I.names, "display", 54, 22, 452, 3, { lh: 1.12 });
    const dateY = 648, ruleY = dateY - 30;
    const lastBase = ruleY - 30;
    const firstBase = lastBase - (fb.lines.length - 1) * fb.lh;
    S.block(fb, PW / 2, firstBase, "display", nameCol, "C");
    S.rect(PW / 2 - 30, ruleY, 60, 1, { fill: c.gold });
    S.textA(I.date.toUpperCase(), PW / 2, dateY, "sansS", 10.5, dark ? c.gold : c.goldTx, "C", { cs: 2.6 });
    const vf = S.fit(I.venue, "displayI", 16, 11, 440, 2, { lh: 1.25 });
    S.block(vf, PW / 2, dateY + 30, "displayI", dark ? c.onInkSoft : c.mute, "C");
  }

  function coverScript(S, c, v) {
    const I = coverInfo(v);
    S.rect(0, 0, PW, PH, { fill: c.paper });
    S.rect(34, 34, PW - 68, PH - 68, { stroke: c.gold, lw: 0.7 });
    S.rect(40, 40, PW - 80, PH - 80, { stroke: c.gold, lw: 0.35, opacity: 0.8 });
    S.textA(I.welcome.toUpperCase(), PW / 2, 118, "sansS", 10, c.goldTx, "C", { cs: 3.6 });
    diamond(S, PW / 2, 140, 4, c.gold);
    portraitOrMono(S, c, I, 268, false);
    namesStack(S, c, I, false);
  }

  function coverGarden(S, c, v) {
    const I = coverInfo(v);
    S.rect(0, 0, PW, PH, { fill: c.ink });
    S.rect(24, 24, PW - 48, PH - 48, { stroke: c.gold, lw: 0.6, opacity: 0.6 });
    // gold sprigs in the top corners: a stem with three leaves each side
    for (const sgn of [1, -1]) {
      const bx = sgn === 1 ? 58 : PW - 58, dir = sgn;
      S.path([["M", bx, 118], ["C", bx + dir * 6, 84, bx + dir * 20, 66, bx + dir * 40, 56]],
        { stroke: c.gold, lw: 1, opacity: 0.65 });
      for (const t of [0.25, 0.55, 0.85]) {
        const lx = bx + dir * (8 + t * 30), ly = 104 - t * 42;
        S.path([["M", lx, ly], ["C", lx + dir * 12, ly - 8, lx + dir * 18, ly - 2, lx + dir * 20, ly + 8],
                ["C", lx + dir * 10, ly + 8, lx + dir * 4, ly + 6, lx, ly], ["Z"]],
          { stroke: c.gold, lw: 0.7, opacity: 0.65 });
      }
    }
    S.textA(I.welcome.toUpperCase(), PW / 2, 118, "sansS", 10, c.gold, "C", { cs: 3.6 });
    diamond(S, PW / 2, 140, 4, c.gold);
    portraitOrMono(S, c, I, 268, true);
    namesStack(S, c, I, true);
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
      if (it.t === "image") {
        const fmt = it.data.indexOf("data:image/png") === 0 ? "PNG" : "JPEG";
        doc.addImage(it.data, fmt, it.x, it.y, it.w, it.h);
      }
      else if (it.t === "rect") doc.rect(it.x, it.y, it.w, it.h, style);
      else if (it.t === "circle") doc.circle(it.cx, it.cy, it.r, style);
      else if (it.t === "path") {
        doc.setLineJoin("round"); doc.setLineCap("round");
        const ops = it.d.map((p) => p[0] === "M" ? { op: "m", c: [p[1], p[2]] } : p[0] === "L" ? { op: "l", c: [p[1], p[2]] }
          : p[0] === "C" ? { op: "c", c: p.slice(1) } : { op: "h", c: [] });
        doc.path(ops);
        if (style === "F") doc.fill(); else if (style === "S") doc.stroke(); else doc.fillStroke();
        doc.setLineJoin("miter"); doc.setLineCap("butt");
      } else if (it.t === "text") {
        setF(doc, roleFont(scene.theme, it.role)); doc.setFontSize(it.size);
        doc.setTextColor(it.fill[0], it.fill[1], it.fill[2]);
        doc.text(it.s, it.x, it.y, it.cs ? { charSpace: it.cs } : undefined);
      }
      if (op) opacityOn(doc, 1);
    }
  }
  const rgb = (c) => "rgb(" + c.join(",") + ")";
  const xesc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
  function sceneToSVG(scene, attrs) {
    const n = (x) => Math.round(x * 100) / 100;
    let out = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 612 792" ' + (attrs || "") + ">";
    for (const it of scene.items) {
      const op = it.opacity != null && it.opacity < 1 ? ' opacity="' + it.opacity + '"' : "";
      const paint = ' fill="' + (it.fill ? rgb(it.fill) : "none") + '"' +
        (it.stroke ? ' stroke="' + rgb(it.stroke) + '" stroke-width="' + (it.lw || 1) + '"' : "");
      if (it.t === "image") out += '<image x="' + n(it.x) + '" y="' + n(it.y) + '" width="' + n(it.w) + '" height="' + n(it.h) + '" href="' + it.data + '" preserveAspectRatio="xMidYMid slice"' + op + "/>";
      else if (it.t === "rect") out += '<rect x="' + n(it.x) + '" y="' + n(it.y) + '" width="' + n(it.w) + '" height="' + n(it.h) + '"' + paint + op + "/>";
      else if (it.t === "circle") out += '<circle cx="' + n(it.cx) + '" cy="' + n(it.cy) + '" r="' + n(it.r) + '"' + paint + op + "/>";
      else if (it.t === "path") out += '<path d="' + it.d.map((p) => p[0] + (p.length > 1 ? p.slice(1).map(n).join(" ") : "")).join("") +
        '"' + paint + ' stroke-linejoin="round" stroke-linecap="round"' + op + "/>";
      else if (it.t === "text") {
        const [fam, wt, st] = roleCss(scene.theme, it.role);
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
      registerFonts(measureDoc, null);
    }
    return measureDoc;
  }
  function buildCover(values, doc) {
    const theme = themeById(values.theme), cover = coverById(values.cover);
    const c = {};
    for (const k in theme.c) c[k] = hex(theme.c[k]);
    const S = new Scene(theme, doc || getMeasureDoc());
    cover.draw(S, c, cleanValues(values));
    return S;
  }
  function coverSVG(values, attrs) { return sceneToSVG(buildCover(values), attrs); }

  // Inter is always embedded; theme display faces only when that theme
  // is used (theme null = register everything, for the measuring doc).
  const FONT_REG = {
    _base: [["inter", "inter", "normal"], ["interB", "inter", "bold"], ["interI", "inter", "italic"],
      ["interMed", "intermed", "normal"], ["interSemi", "intersemi", "normal"]],
    ivory: [["cormorant", "cormorant", "normal"], ["cormorantI", "cormorant", "italic"], ["cormorantB", "cormorantb", "normal"],
      // Fraunces rides along in ivory too: the table number numeral uses it
      // in both looks for a figure 1 that cannot be misread.
      ["fraunces", "fraunces", "normal"]],
    botanical: [["fraunces", "fraunces", "normal"], ["frauncesB", "fraunces", "bold"], ["frauncesI", "fraunces", "italic"],
      ["frauncesSemi", "frauncessemi", "normal"]],
  };
  function registerFonts(doc, themeId) {
    const F = window.FONTS;
    const add = ([key, fam, style]) => { doc.addFileToVFS(F[key].file, F[key].b64); doc.addFont(F[key].file, fam, style); };
    FONT_REG._base.forEach(add);
    for (const t of THEMES) if (themeId == null || t.id === themeId) FONT_REG[t.id].forEach(add);
  }

  function cleanValues(values) {
    const v = {};
    for (const k in values) if (k !== "picks") v[k] = sanitize(values[k]);
    return v;
  }
  function linesOf(values, key) {
    return String(values[key] || "").split(/\n|;/).map((s) => sanitize(s)).filter(Boolean);
  }

  /* ---------- dynamic block expansion ---------- */
  const SERVICE_FALLBACK = [
    ["Prelude", "[Music]"], ["Processional", ""], ["Welcome", "[Officiant]"],
    ["Reading", "[Reader]"], ["Exchange of Vows", ""], ["Ring Exchange", ""],
    ["Pronouncement", "[Officiant]"], ["Recessional", "[Music]"],
  ];
  function expandBlocks(blocks, values) {
    const out = [];
    for (const b of blocks) {
      if (b.t === "paraFrom") {
        const raw = String(values[b.key] || "").trim();
        out.push({ t: "para", x: raw ? sanitize(raw) : b.fallback });
      } else if (b.t === "serviceRows") {
        const raw = linesOf(values, b.key);
        const rows = raw.length
          ? raw.map((ln) => { const p = ln.split("|").map((s) => s.trim()); return { item: p[0], leader: p.slice(1).join(" | ") }; })
          : SERVICE_FALLBACK.map(([item, leader]) => ({ item, leader }));
        out.push({ t: "serviceRows", rows });
      } else if (b.t === "readings") {
        const chosen = ["reading_one", "reading_two"].map((k) => sanitize(values[k])).filter(Boolean);
        out.push({ t: "bullets", x: chosen.length ? chosen : ["[Reading One]", "[Reading Two]"] });
      } else out.push(b);
    }
    return out;
  }

  /* ---------- guests and place cards ---------- */
  function parseGuests(values) {
    return linesOf(values, "guest_list").map((ln) => {
      const p = ln.split("|").map((s) => s.trim());
      let table = p.slice(1).join(" | ");
      if (/^\d+$/.test(table)) table = "Table " + table;
      return { name: p[0], table };
    });
  }
  function guestsOrPlaceholders(values) {
    const g = parseGuests(values);
    if (g.length) return g;
    const out = [];
    for (let i = 0; i < 16; i++) out.push({ name: "[Guest Name]", table: "[Table]" });
    return out;
  }
  function suitePageCount(values) {
    // welcome 1 + program 1 + table numbers 12 + place cards + menu 1
    // + thank you 1 + favor tags 1. The program can spill to a second
    // page with a very long order of service; the count here is the
    // usual case and the downloaded file is the authority.
    const cards = Math.max(1, Math.ceil(guestsOrPlaceholders(values).length / 8));
    return 17 + cards;
  }

  /* ---------- the pieces ---------- */
  function ornament(doc, cx, cy, col) {
    doc.setFillColor(col[0], col[1], col[2]);
    doc.path([{ op: "m", c: [cx, cy - 4.5] }, { op: "l", c: [cx + 4.5, cy] }, { op: "l", c: [cx, cy + 4.5] }, { op: "l", c: [cx - 4.5, cy] }, { op: "h", c: [] }]);
    doc.fill();
  }
  function smallCapsCentered(doc, text, y, size, col, cs) {
    doc.setFont("intersemi", "normal"); doc.setFontSize(size); setC(doc, col || GOLD_TX);
    const t = String(text).toUpperCase();
    const w = doc.getTextWidth(t) + (cs || 2.2) * Math.max(0, t.length - 1);
    doc.text(t, (PW - w) / 2, y, { charSpace: cs || 2.2 });
    setC(doc, INK);
  }

  function tableNumberPage(doc, n, v, I) {
    doc.addPage(); bg(doc);
    doc.setDrawColor(GOLD[0], GOLD[1], GOLD[2]); doc.setLineWidth(0.7);
    doc.rect(36, 36, PW - 72, PH - 72, "D");
    doc.setLineWidth(0.35);
    doc.rect(42, 42, PW - 84, PH - 84, "D");
    smallCapsCentered(doc, "Table", 218, 13, GOLD_TX, 6);
    // Fraunces for the numeral in both looks: its figure 1 carries a clear
    // flag and foot, where the Cormorant figure reads as a capital I.
    setF(doc, ["fraunces", "normal"]); doc.setFontSize(150); setC(doc, INK);
    const t = String(n);
    doc.text(t, (PW - doc.getTextWidth(t)) / 2, 218 + 138);
    ornament(doc, PW / 2, 420, GOLD);
    doc.setFont("inter", "italic"); doc.setFontSize(11.5); setC(doc, MUTE);
    const names = I.one + " & " + I.two;
    doc.text(names, (PW - doc.getTextWidth(names)) / 2, 470);
    doc.setFont("inter", "normal"); doc.setFontSize(9.5);
    doc.text(I.date, (PW - doc.getTextWidth(I.date)) / 2, 492);
    setC(doc, INK);
  }

  function placeCardPages(f, doc, guests) {
    const cols = 2, rows = 4, mx = 36, my = 36, gap = 12;
    const cw = (PW - 2 * mx - gap) / cols, ch = (PH - 2 * my - gap * (rows - 1)) / rows;
    let page = 0;
    guests.forEach((g, i) => {
      const slot = i % (cols * rows);
      if (slot === 0) {
        doc.addPage(); bg(doc);
        page++;
        if (page === 1) {
          doc.setFont("inter", "italic"); doc.setFontSize(8.5); setC(doc, MUTE);
          const note = "Cut along the dashed guides. One card per guest.";
          doc.text(note, (PW - doc.getTextWidth(note)) / 2, 24);
          setC(doc, INK);
        }
      }
      const x = mx + (slot % cols) * (cw + gap), y = my + Math.floor(slot / cols) * (ch + gap);
      doc.setDrawColor(MUTE[0], MUTE[1], MUTE[2]); doc.setLineWidth(0.6);
      if (doc.setLineDashPattern) doc.setLineDashPattern([4, 3], 0);
      doc.rect(x, y, cw, ch, "D");
      if (doc.setLineDashPattern) doc.setLineDashPattern([], 0);
      doc.setDrawColor(GOLD[0], GOLD[1], GOLD[2]); doc.setLineWidth(0.5);
      doc.rect(x + 5, y + 5, cw - 10, ch - 10, "D");
      ornament(doc, x + cw / 2, y + 34, GOLD);
      setF(doc, DF.semi);
      let size = 19;
      doc.setFontSize(size);
      while (size > 10 && doc.getTextWidth(g.name) > cw - 36) { size -= 1; doc.setFontSize(size); }
      setC(doc, INK);
      doc.text(g.name, x + (cw - doc.getTextWidth(g.name)) / 2, y + ch / 2 + 16);
      if (g.table) {
        doc.setFont("intersemi", "normal"); doc.setFontSize(8.5); setC(doc, GOLD_TX);
        const t = g.table.toUpperCase();
        const w = doc.getTextWidth(t) + 1.8 * Math.max(0, t.length - 1);
        doc.text(t, x + (cw - w) / 2, y + ch / 2 + 40, { charSpace: 1.8 });
        setC(doc, INK);
      }
    });
  }

  function courseBlock(f, doc, heading, items, y) {
    if (!items.length) return y;
    smallCapsCentered(doc, heading, y, 9.5, GOLD_TX, 2.6);
    y += 10;
    for (const it of items) {
      const lines = f.wrap(tokenize(it, "serif"), 13, 420);
      y = f.drawLines(lines, (PW - 420) / 2, y, 13, 19, INK, "C", 420) + 3;
    }
    return y + 16;
  }
  function menuPage(f, doc, v, I) {
    doc.addPage(); bg(doc);
    doc.setDrawColor(GOLD[0], GOLD[1], GOLD[2]); doc.setLineWidth(0.6);
    doc.rect(30, 30, PW - 60, PH - 60, "D");
    let y = 108;
    smallCapsCentered(doc, "The Menu", y, 11, GOLD_TX, 4.2);
    y += 26;
    setF(doc, DF.ital); doc.setFontSize(30); setC(doc, INK);
    const t = "Dinner is served";
    doc.text(t, (PW - doc.getTextWidth(t)) / 2, y + 26);
    y += 62;
    ornament(doc, PW / 2, y, GOLD); y += 34;
    const blank = !v.partner_one && !v.partner_two;
    const course = (key, ph) => {
      const items = linesOf(v, key);
      return items.length ? items : (blank ? ph : []);
    };
    y = courseBlock(f, doc, "To Start", course("starters", ["[Starter One]", "[Starter Two]"]), y);
    y = courseBlock(f, doc, "The Main Course", course("mains", ["[Main Course One]", "[Main Course Two]"]), y);
    y = courseBlock(f, doc, "Something Sweet", course("desserts", ["[Dessert]"]), y);
    y = courseBlock(f, doc, "To Drink", course("drinks", ["[Drinks]"]), y);
    if (v.menu_note || blank) {
      y += 6;
      const lines = f.wrap(tokenize(v.menu_note || "[Menu Note]", "ital"), 10.5, 400);
      f.drawLines(lines, (PW - 400) / 2, y, 10.5, 16, MUTE, "C", 400);
    }
    doc.setFont("inter", "normal"); doc.setFontSize(9.5); setC(doc, MUTE);
    const foot = I.one + " & " + I.two;
    doc.text(foot, (PW - doc.getTextWidth(foot)) / 2, PH - 58);
    setC(doc, INK);
  }

  function thanksPage(f, doc, v, I) {
    doc.addPage(); bg(doc);
    let y = 190;
    ornament(doc, PW / 2, y, GOLD); y += 44;
    setF(doc, DF.reg); doc.setFontSize(40); setC(doc, INK);
    const t = "Thank You";
    doc.text(t, (PW - doc.getTextWidth(t)) / 2, y + 36);
    y += 84;
    const note = v.thank_you_note || "[Thank You Note]";
    const lines = f.wrap(tokenize(note), 12, 400);
    y = f.drawLines(lines, (PW - 400) / 2, y, 12, 20, INK, "C", 400);
    y += 30;
    setF(doc, DF.ital); doc.setFontSize(17); setC(doc, TERRA);
    const names = I.one + " & " + I.two;
    const nf = f.wrap(tokenize(names, "serifi"), 17, 440);
    y = f.drawLines(nf, (PW - 440) / 2, y, 17, 24, TERRA, "C", 440);
    y += 12;
    smallCapsCentered(doc, I.date, y + 10, 9.5, MUTE, 2.2);
  }

  function favorPage(doc, v, I) {
    doc.addPage(); bg(doc);
    const cols = 2, rows = 3, mx = 36, my = 36, gap = 12;
    const cw = (PW - 2 * mx - gap) / cols, ch = (PH - 2 * my - gap * (rows - 1)) / rows;
    const line = v.favor_line || "Please take a little something sweet home with you";
    for (let i = 0; i < cols * rows; i++) {
      const x = mx + (i % cols) * (cw + gap), y = my + Math.floor(i / cols) * (ch + gap);
      doc.setDrawColor(MUTE[0], MUTE[1], MUTE[2]); doc.setLineWidth(0.6);
      if (doc.setLineDashPattern) doc.setLineDashPattern([4, 3], 0);
      doc.rect(x, y, cw, ch, "D");
      if (doc.setLineDashPattern) doc.setLineDashPattern([], 0);
      doc.setDrawColor(GOLD[0], GOLD[1], GOLD[2]); doc.setLineWidth(0.7);
      doc.circle(x + cw / 2, y + 22, 6, "D");
      let ty = y + 58;
      setF(doc, DF.ital); doc.setFontSize(19); setC(doc, INK);
      const t = "Thank You";
      doc.text(t, x + (cw - doc.getTextWidth(t)) / 2, ty);
      ty += 30;
      doc.setFont("inter", "normal"); doc.setFontSize(9.8); setC(doc, MUTE);
      const wrap = new Flow(doc);
      const ll = wrap.wrap(tokenize(line), 9.8, cw - 44);
      wrap.drawLines(ll, x + 22, ty, 9.8, 14.5, MUTE, "C", cw - 44);
      ty += ll.length * 14.5 + 16;
      setF(doc, DF.semi); doc.setFontSize(12.5); setC(doc, TERRA);
      const names = I.one + " & " + I.two;
      let size = 12.5;
      doc.setFontSize(size);
      while (size > 8.5 && doc.getTextWidth(names) > cw - 32) { size -= 0.5; doc.setFontSize(size); }
      doc.text(names, x + (cw - doc.getTextWidth(names)) / 2, ty);
      ty += 20;
      doc.setFont("inter", "normal"); doc.setFontSize(8.5); setC(doc, MUTE);
      doc.text(I.date, x + (cw - doc.getTextWidth(I.date)) / 2, ty);
      setC(doc, INK);
    }
    doc.setFont("inter", "italic"); doc.setFontSize(8.5); setC(doc, MUTE);
    const note = "Cut along the dashed guides and punch the circle for ribbon or twine. Print this sheet as many times as you need.";
    doc.text(note, (PW - doc.getTextWidth(note)) / 2, PH - 18);
    setC(doc, INK);
  }

  /* ---------- the suite ---------- */
  function generateBook(values) {
    const { jsPDF } = window.jspdf;
    const theme = themeById(values.theme);
    const doc = new jsPDF({ unit: "pt", format: "letter", compress: true });
    registerFonts(doc, theme.id);
    setTheme(theme);
    const book = substituteBook(values);
    const v = cleanValues(values);
    const I = coverInfo(v);
    const f = new Flow(doc);
    const namesLine = I.one + " & " + I.two;
    let pageNo = 0;

    // 1. the welcome sign
    doc.addPage();
    drawScene(doc, buildCover(values, doc));
    setC(doc, INK);
    pageNo = 1;

    // 2. the ceremony program (one page at the largest size that fits;
    // a very long order of service spills its rows to a second page)
    const program = book.pages[0];
    const blocks = expandBlocks(program.blocks, values);
    const rowIdx = blocks.findIndex((b) => b.t === "serviceRows");
    const head = blocks.slice(0, rowIdx + 1), tail = blocks.slice(rowIdx + 1);
    const rows = rowIdx >= 0 ? blocks[rowIdx].rows : [];
    let chosen = null, splitAt = -1;
    for (const size of [10.5, 10.0, 9.6, 9.2]) {
      let yy = measureHeader(f, program.headline);
      yy = renderBlocks(f, doc, blocks, MARG, yy, CW, size, true);
      if (yy <= BOT) { chosen = size; break; }
    }
    if (chosen == null) {
      chosen = 9.2;
      // find how many rows fit on page one with the head blocks
      let yy = measureHeader(f, program.headline);
      yy = renderBlocks(f, doc, head.slice(0, rowIdx), MARG, yy, CW, chosen, true);
      splitAt = 0;
      const probe = { t: "serviceRows", rows: [] };
      while (splitAt < rows.length) {
        probe.rows = rows.slice(0, splitAt + 1);
        const y2 = renderBlocks(f, doc, [probe], MARG, yy, CW, chosen, true);
        if (y2 > BOT) break;
        splitAt++;
      }
      if (splitAt === 0) splitAt = Math.min(1, rows.length);
    }
    doc.addPage(); bg(doc);
    pageNo++;
    if (splitAt < 0) {
      let y = headerBlock(f, doc, book.kickers[program.n] || "The Ceremony", program.headline);
      y = renderBlocks(f, doc, blocks, MARG, y, CW, chosen, false);
    } else {
      const first = head.slice(0, rowIdx).concat([{ t: "serviceRows", rows: rows.slice(0, splitAt) }]);
      let y = headerBlock(f, doc, book.kickers[program.n] || "The Ceremony", program.headline);
      y = renderBlocks(f, doc, first, MARG, y, CW, chosen, false);
      footerNum(doc, pageNo, namesLine);
      doc.addPage(); bg(doc);
      pageNo++;
      const rest = [{ t: "subhead", x: "Order of service, continued" },
        { t: "serviceRows", rows: rows.slice(splitAt) }].concat(tail);
      let y2 = headerBlock(f, doc, "The Ceremony", program.headline);
      y2 = renderBlocks(f, doc, rest, MARG, y2, CW, chosen, false);
    }
    footerNum(doc, pageNo, namesLine);

    // 3. table numbers 1 to 12
    for (let n = 1; n <= 12; n++) { tableNumberPage(doc, n, v, I); pageNo++; }

    // 4. place cards, eight to a sheet, dashed cut guides
    placeCardPages(f, doc, guestsOrPlaceholders(values));
    pageNo += Math.ceil(guestsOrPlaceholders(values).length / 8);

    // 5. the menu card (carries its own footer inside the frame)
    menuPage(f, doc, v, I); pageNo++;

    // 6. the thank you card
    thanksPage(f, doc, v, I); pageNo++;
    footerNum(doc, pageNo, namesLine);

    // 7. favor tags, six to a sheet, dashed cut guides
    favorPage(doc, v, I); pageNo++;

    // remove the initial blank page jsPDF creates
    if (doc.getNumberOfPages() === pageNo + 1) doc.deletePage(1);
    return doc;
  }

  function measureHeader(f, headline) {
    let y = TOP + 16;
    const lines = f.wrap(tokenize(headline, "serif"), 27, CW);
    y += lines.length * 27 * 1.18 + 8;
    return y + 16;
  }

  window.WSB = {
    generateBook, substituteBook, sanitize, coverSVG, initials, suitePageCount, parseGuests,
    THEMES: THEMES.map((t) => ({ id: t.id, name: t.name, blurb: t.blurb, css: t.css, c: t.c })),
    COVERS: COVERS.map((c) => ({ id: c.id, name: c.name, blurb: c.blurb })),
  };
})();
