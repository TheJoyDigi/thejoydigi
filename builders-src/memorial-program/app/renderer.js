/* Memorial Program Builder · client-side program renderer.
   Forked from the Realtor Book Builder engine. The layout engine, theme
   system and cover scene engine:
   - THEMES: two quiet palettes with display faces, applied to every page.
   - COVERS: two cover compositions, described once as a vector "scene"
     that renders both to the PDF (jsPDF) and to SVG for the app's live
     gallery and preview, so what the family picks is what prints.
   Runs entirely in the browser. No data leaves the device. */
(function () {
  "use strict";
  const PW = 612, PH = 792, MARG = 54, CW = PW - 2 * MARG, TOP = 58, BOT = PH - 52;

  /* ---------- themes ---------- */
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  // pdf: jsPDF [family, style] per role. css: the same faces for the app/SVG.
  const THEMES = [
    { id: "garden", name: "Garden Light", blurb: "Soft sage and cream, a garden feel",
      pdf: { reg: ["fraunces", "normal"], ital: ["fraunces", "italic"], semi: ["frauncessemi", "normal"], bold: ["fraunces", "bold"] },
      css: { display: "Fraunces", reg: 400, semi: 600, italic: true, body: "Inter" },
      c: { ink: "#2E3A33", paper: "#FAF7F1", accent: "#8A9B8E", accent2: "#B7A6A0", gold: "#C9A86A",
           goldTx: "#A07C3E", tint: "#EDEBE2", hair: "#D5DAD2", mute: "#67736A", onInk: "#FAF7F1", onInkSoft: "#D8D5C8" } },
    { id: "ivory", name: "Classic Ivory", blurb: "Ivory and charcoal, formal and calm",
      pdf: { reg: ["cormorant", "normal"], ital: ["cormorant", "italic"], semi: ["cormorantb", "normal"], bold: ["cormorantb", "normal"] },
      css: { display: "Cormorant Garamond", reg: 500, semi: 700, italic: true, body: "Montserrat" },
      c: { ink: "#33302B", paper: "#FBF9F4", accent: "#A6814B", accent2: "#8C8578", gold: "#C0A062",
           goldTx: "#8A6A3B", tint: "#F0EBE0", hair: "#DED8CB", mute: "#6E6A60", onInk: "#FBF9F4", onInkSoft: "#CFC9BB" } },
  ];
  const themeById = (id) => THEMES.find((t) => t.id === id) || THEMES[0];

  // live palette + display faces (set per book by setTheme)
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

  function cardHeight(f, card, width, size) {
    size = size || 9.4;
    const nl = f.wrap(tokenize(card[0], "serifsemi"), 12, width);
    let h = nl.length * 15.5 + 13.5;
    const dl = f.wrap(tokenize(card[3]), size, width);
    h += dl.length * (size * 1.45) + 12;
    return h;
  }
  function drawCard(f, doc, card, x, y, width, size) {
    size = size || 9.4;
    const lines = f.wrap(tokenize(card[0], "serifsemi"), 12, width);
    let yy = y;
    for (const line of lines) {
      let cx = x;
      for (const [w] of line) {
        setF(doc, DF.semi); doc.setFontSize(12);
        setC(doc, (w.startsWith("[") || w.endsWith("]")) ? TERRA : INK);
        const ww = doc.getTextWidth(w);
        doc.text(w, cx, yy + 11);
        cx += ww + f.width(" ", "serifsemi", 12);
      }
      yy += 15.5;
    }
    doc.setFont("intersemi", "normal"); doc.setFontSize(7.4); setC(doc, GOLD_TX);
    const catT = card[1].toUpperCase();
    doc.text(catT, x, yy + 7.5);
    const cw = doc.getTextWidth(catT) + 7;
    doc.setFontSize(8.2); setC(doc, TERRA);
    doc.text(card[2], x + cw, yy + 7.5);
    setC(doc, INK);
    yy += 13.5;
    const dl = f.wrap(tokenize(card[3]), size, width);
    yy = f.drawLines(dl, x, yy, size, size * 1.45);
    yy += 5;
    doc.setDrawColor(HAIR[0], HAIR[1], HAIR[2]); doc.setLineWidth(0.6);
    doc.line(x, yy, x + width, yy);
    return yy + 7;
  }
  function renderCards(f, doc, cards, x, y, width, measure) {
    const colw = (width - 16) / 2;
    const cols = [y, y], xs = [x, x + colw + 16];
    for (const card of cards) {
      const c = cols[0] <= cols[1] ? 0 : 1;
      const h = cardHeight(f, card, colw);
      if (!measure) drawCard(f, doc, card, xs[c], cols[c], colw);
      cols[c] += h;
    }
    return Math.max(cols[0], cols[1]) + 2;
  }

  // the cover photo and the memory photographs, set per book by generateBook
  let CUR_PHOTO = "", CUR_MEMPHOTOS = [];
  function renderBlocks(f, doc, blocks, x, y, width, size, measure) {
    const lh = size * 1.52;
    for (const b of blocks) {
      const kind = b.t;
      if (kind === "memPhotos") {
        // a 2 x 2 grid of square photographs with captions; a slot with no
        // photograph prints as a soft frame, so the page is honest both in
        // a finished program and in the fill-in edition
        const cell = (width - 24) / 2, capH = 18, rowGap = 14;
        for (let i = 0; i < 4; i++) {
          const cx = x + (i % 2) * (cell + 24);
          const cy = y + Math.floor(i / 2) * (cell + capH + rowGap);
          const mp = CUR_MEMPHOTOS[i] || { src: "", cap: "" };
          if (!measure) {
            if (mp.src) {
              const fmt = mp.src.indexOf("data:image/png") === 0 ? "PNG" : "JPEG";
              doc.addImage(mp.src, fmt, cx, cy, cell, cell);
              doc.setDrawColor(GOLD[0], GOLD[1], GOLD[2]); doc.setLineWidth(0.8);
              doc.rect(cx, cy, cell, cell, "D");
            } else {
              doc.setFillColor(SAGE_TINT[0], SAGE_TINT[1], SAGE_TINT[2]);
              doc.rect(cx, cy, cell, cell, "F");
              doc.setDrawColor(HAIR[0], HAIR[1], HAIR[2]); doc.setLineWidth(0.7);
              doc.rect(cx, cy, cell, cell, "D");
              doc.setFont("intersemi", "normal"); doc.setFontSize(9); setC(doc, TERRA);
              const t = "[Photo]";
              doc.text(t, cx + (cell - doc.getTextWidth(t)) / 2, cy + cell / 2 + 3);
              setC(doc, INK);
            }
            if (mp.cap) {
              doc.setFont("inter", "italic"); doc.setFontSize(9); setC(doc, MUTE);
              let cap = mp.cap;
              while (cap.length > 4 && doc.getTextWidth(cap) > cell - 6) cap = cap.slice(0, -2).trim();
              if (cap !== mp.cap) cap += "...";
              doc.text(cap, cx + cell / 2, cy + cell + 13, { align: "center" });
              setC(doc, INK);
            } else {
              doc.setFont("inter", "italic"); doc.setFontSize(9); setC(doc, TERRA);
              doc.text("[Caption]", cx + cell / 2, cy + cell + 13, { align: "center" });
              setC(doc, INK);
            }
          }
        }
        y += 2 * (cell + capH) + rowGap + 6;
      } else if (kind === "serviceRows") {
        for (const row of b.x) {
          const byW = row.by ? f.width(row.by, "ital", 9.5) + 18 : 0;
          const lines = f.wrap(tokenize(row.title, "serifsemi"), size + 1, width - byW);
          if (!measure) {
            let yy = y;
            lines.forEach((line, li) => {
              let cx = x;
              for (const [w, st] of line) {
                setF(doc, DF.semi); doc.setFontSize(size + 1);
                setC(doc, (w.startsWith("[") || w.endsWith("]")) ? TERRA : INK);
                const ww = doc.getTextWidth(w);
                doc.text(w, cx, yy + (size + 1) * 0.92);
                cx += ww + f.width(" ", "serifsemi", size + 1);
              }
              if (li === 0 && row.by) {
                doc.setFont("inter", "italic"); doc.setFontSize(9.5); setC(doc, MUTE);
                doc.text(row.by, x + width - f.width(row.by, "ital", 9.5), yy + (size + 1) * 0.92);
                setC(doc, INK);
              }
              yy += (size + 1) * 1.45;
            });
            doc.setDrawColor(HAIR[0], HAIR[1], HAIR[2]); doc.setLineWidth(0.6);
            doc.line(x, yy + 2, x + width, yy + 2);
            y = yy + 12;
          } else {
            y += lines.length * (size + 1) * 1.45 + 12;
          }
        }
        y += 4;
      } else if (kind === "verses") {
        for (const line of b.x) {
          if (!line.trim()) { y += 10; continue; }
          y = f.para(line, x, y, width, { size: size + 0.6, lh: (size + 0.6) * 1.5, base: "serifi", align: "C", space_after: 1.5, measure });
        }
        y += 6;
      } else if (kind === "sourceLine") {
        y += 6;
        y = f.para(b.x, x, y, width, { size: 9.5, base: "ital", color: MUTE, align: "C", space_after: 7, measure });
      } else if (kind === "bigquote") {
        if (!measure) {
          doc.setFillColor(GOLD[0], GOLD[1], GOLD[2]);
          doc.rect(x + width / 2 - 24, y + 2, 48, 1.2, "F");
        }
        y += 16;
        y = f.para(b.x, x + 30, y, width - 60, { size: 15.5, lh: 24, base: "serifi", align: "C", space_after: 10, measure });
        y += 8;
      } else if (kind === "intro") {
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
      } else if (kind === "numbers") {
        b.x.forEach((it, i) => {
          const lines = f.wrap(tokenize(it), size, width - 22);
          if (!measure) {
            setF(doc, DF.semi); doc.setFontSize(size + 1.5); setC(doc, TERRA);
            doc.text((i + 1) + ".", x, y + size * 0.95);
            setC(doc, INK);
            f.drawLines(lines, x + 22, y, size, lh);
          }
          y += lines.length * lh + 2.5;
        });
        y += 5;
      } else if (kind === "checks") {
        for (const it of b.x) {
          const lines = f.wrap(tokenize(it), size, width - 20);
          if (!measure) {
            doc.setDrawColor(TERRA[0], TERRA[1], TERRA[2]); doc.setLineWidth(1.1);
            doc.rect(x + 0.5, y + 1.5, 8.5, 8.5, "D");
            f.drawLines(lines, x + 20, y, size, lh);
          }
          y += lines.length * lh + 3.5;
        }
        y += 5;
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
      } else if (kind === "callout") {
        const hh = renderBlocks(f, doc, b.x, x + 16, y, width - 32, size, true) - y;
        const total = hh + 20;
        if (!measure) {
          doc.setFillColor(SAGE_TINT[0], SAGE_TINT[1], SAGE_TINT[2]);
          doc.rect(x, y, width, total, "F");
          doc.setFillColor(TERRA[0], TERRA[1], TERRA[2]);
          doc.rect(x, y, 3, total, "F");
          let yy = y + 11;
          if (b.title) yy = label(f, doc, b.title, x + 16, yy, 8.4, false) + 1;
          renderBlocks(f, doc, b.x, x + 16, yy, width - 32, size, false);
        }
        y += total + 9;
      } else if (kind === "cards") {
        y = renderCards(f, doc, b.x, x, y, width, measure);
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
        if (b.t === "intro" || b.t === "para" || b.t === "subhead" || b.t === "sourceLine") b.x = subText(b.x);
        else if (b.t === "bullets" || b.t === "numbers" || b.t === "checks") b.x = b.x.map(subText);
        else if (b.t === "kv") b.x = b.x.map(([l, v]) => [l, subText(v)]);
        else if (b.t === "callout") for (const inner of b.x) {
          if (inner.t === "para") inner.x = subText(inner.x);
          if (inner.t === "numbers") inner.x = inner.x.map(subText);
        }
        else if (b.t === "cards") {
          b.x = b.x.map((card) => card.map((el) => (typeof el === "string" ? subText(el) : el)));
        }
      }
    }
    return book;
  }

  /* ======================================================================
     COVERS. Each cover is a function that builds a vector scene in PDF
     points (612 x 792, y down). The same scene draws into jsPDF for the
     program and into SVG for the app, with identical text metrics (both
     use jsPDF's font measurement), so the gallery is a true preview.
     ====================================================================== */
  // font roles available to covers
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
    // align: "L" | "C" | "R" around x (C: x is the centre, R: x is the right edge)
    textA(s, x, y, role, size, fill, align, o) {
      const cs = (o && o.cs) || 0;
      const w = this.w(String(s), role, size, cs);
      const lx = align === "C" ? x - w / 2 : align === "R" ? x - w : x;
      this.text(s, lx, y, role, size, fill, o);
      return w;
    }
    // fit text into <= maxLines lines of <= width, largest size first;
    // lines are balanced so a two-line name never strands a short word.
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
      // balance: shrink the wrap width while the line count holds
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
    // draw a fitted block; y is the first baseline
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
    return (pick.join("") || "H").toUpperCase();
  }

  function coverInfo(v) {
    const name = v.full_name || "Their Name";
    const dates = [v.birth_date, v.passing_date].filter(Boolean).join("  ·  ");
    const when = [v.service_date, v.service_time].filter(Boolean).join(", ");
    return { name, dates, when, line: v.cover_line || "", place: v.service_place || "",
             mono: initials(v.full_name || "Loved One"), photo: v.cover_photo || "" };
  }

  const COVERS = [
    { id: "portrait", name: "Portrait", blurb: "Their photograph, framed on ivory", draw: coverPortrait },
    { id: "garden", name: "Garden", blurb: "Deep green, gold, and quiet light", draw: coverGarden },
  ];
  const coverById = (id) => COVERS.find((c) => c.id === id) || COVERS[0];

  function coverPortrait(S, c, v) {
    const I = coverInfo(v);
    S.rect(0, 0, PW, PH, { fill: c.paper });
    S.rect(34, 34, PW - 68, PH - 68, { stroke: c.gold, lw: 0.7 });
    S.rect(40, 40, PW - 80, PH - 80, { stroke: c.gold, lw: 0.35, opacity: 0.8 });
    S.textA("IN LOVING MEMORY", 306, 116, "sansS", 9.5, c.goldTx, "C", { cs: 4.2 });
    if (I.photo) {
      // their photograph, portrait frame, centered
      S.image(I.photo, 180, 146, 252, 336);
      S.rect(180, 146, 252, 336, { stroke: c.gold, lw: 0.9 });
      S.rect(185, 151, 242, 326, { stroke: c.gold, lw: 0.35, opacity: 0.8 });
    } else {
      // a quiet roundel with their initials, where the photograph would sit
      S.circle(306, 314, 84, { stroke: c.gold, lw: 0.8 });
      S.circle(306, 314, 76, { stroke: c.gold, lw: 0.35 });
      S.textA(I.mono, 306, 330, "displayI", 44, c.goldTx, "C", { cs: 1 });
      S.path([["M", 306, 428], ["L", 311, 433], ["L", 306, 438], ["L", 301, 433], ["Z"]], { fill: c.gold });
    }
    const fb = S.fit(I.name, "display", 46, 20, 440, 2, { lh: 1.14 });
    // the name block always ends at the same baseline, however it wraps,
    // so the dates, cover line, and service lines below never collide
    const yEnd = S.block(fb, 306, 596 - (fb.lines.length - 1) * fb.lh, "display", c.ink, "C");
    if (I.dates) S.textA(I.dates.toUpperCase(), 306, yEnd + 34, "sans", 10.5, c.mute, "C", { cs: 2.2 });
    if (I.line) {
      const lf = S.fit(I.line, "displayI", 15.5, 11, 420, 2, { lh: 1.3 });
      S.block(lf, 306, yEnd + 66, "displayI", c.mute, "C");
    }
    if (I.place) S.textA(I.place.toUpperCase(), 306, 706, "sansS", 8.5, c.ink, "C", { cs: 3 });
    if (I.when) S.textA(I.when, 306, 724, "sans", 8.5, c.mute, "C", { cs: 1.2 });
  }

  function coverGarden(S, c, v) {
    const I = coverInfo(v);
    S.rect(0, 0, PW, PH, { fill: c.ink });
    S.rect(24, 24, PW - 48, PH - 48, { stroke: c.gold, lw: 0.6, opacity: 0.55 });
    S.textA("IN LOVING MEMORY", 306, 108, "sansS", 9.5, c.gold, "C", { cs: 4.2 });
    if (I.photo) {
      S.image(I.photo, 198, 134, 216, 288);
      S.rect(198, 134, 216, 288, { stroke: c.gold, lw: 0.9 });
    } else {
      S.circle(306, 278, 72, { stroke: c.gold, lw: 0.8, opacity: 0.9 });
      S.circle(306, 278, 65, { stroke: c.gold, lw: 0.35 });
      S.textA(I.mono, 306, 292, "displayI", 38, c.onInk, "C", { cs: 1 });
      S.path([["M", 306, 384], ["L", 311, 389], ["L", 306, 394], ["L", 301, 389], ["Z"]], { fill: c.gold });
    }
    const fb = S.fit(I.name, "display", 48, 20, 440, 2, { lh: 1.14 });
    const yEnd = S.block(fb, 306, 560 - (fb.lines.length - 1) * fb.lh, "display", c.onInk, "C");
    S.rect(282, yEnd + 28, 48, 0.9, { fill: c.gold });
    if (I.dates) S.textA(I.dates.toUpperCase(), 306, yEnd + 62, "sans", 10.5, c.gold, "C", { cs: 2.2 });
    if (I.line) {
      const lf = S.fit(I.line, "displayI", 15.5, 11, 420, 2, { lh: 1.3 });
      S.block(lf, 306, yEnd + 94, "displayI", c.onInkSoft, "C");
    }
    if (I.place) S.textA(I.place.toUpperCase(), 306, 706, "sansS", 8.5, c.onInk, "C", { cs: 3 });
    if (I.when) S.textA(I.when, 306, 724, "sans", 8.5, c.onInkSoft, "C", { cs: 1.2 });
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
  function buildCover(values, doc, fallbackName) {
    const theme = themeById(values.theme), cover = coverById(values.cover);
    const c = {};
    for (const k in theme.c) c[k] = hex(theme.c[k]);
    const S = new Scene(theme, doc || getMeasureDoc());
    const v = cleanValues(values);
    if (!v.full_name && fallbackName) v.full_name = fallbackName;
    cover.draw(S, c, v);
    return S;
  }
  // SVG of a cover for the app (values may be partial; empty name shows "Their Name")
  function coverSVG(values, attrs) { return sceneToSVG(buildCover(values), attrs); }

  function backCover(doc, v) {
    doc.addPage(); bg(doc, INK);
    let y = 236;
    doc.setFillColor(GOLD[0], GOLD[1], GOLD[2]);
    doc.rect((PW - 120) / 2, y, 120, 1.4, "F");
    y += 34;
    setF(doc, DF.ital); doc.setFontSize(15); setC(doc, ON_INK_SOFT);
    const t = "In loving memory";
    doc.text(t, (PW - doc.getTextWidth(t)) / 2, y + 15);
    y += 44;
    setF(doc, DF.reg); setC(doc, ON_INK);
    let ns = 25;
    const nm = v.full_name || "[Full Name]";
    doc.setFontSize(ns);
    while (doc.getTextWidth(nm) > CW - 40 && ns > 14) { ns -= 1; doc.setFontSize(ns); }
    doc.text(nm, (PW - doc.getTextWidth(nm)) / 2, y + ns);
    y += ns + 16;
    const dates = [v.birth_date, v.passing_date].filter(Boolean).join("  ·  ");
    if (dates) {
      doc.setFont("intersemi", "normal"); doc.setFontSize(10); setC(doc, GOLD);
      const dt = dates.toUpperCase();
      doc.text(dt, (PW - doc.getTextWidth(dt)) / 2, y + 10, { charSpace: 1.6 });
      y += 30;
    }
    y += 10;
    const when = [v.service_date || "[Service Date]", v.service_time].filter(Boolean).join(", ");
    const rows = [
      ["Service", when],
      ["Place", v.service_place || "[Service Place]"],
      ["Address", v.service_address || "[Service Address]"],
    ];
    for (const [lab, val] of rows) {
      if (!val) continue;
      doc.setFont("intersemi", "normal"); doc.setFontSize(8); setC(doc, GOLD);
      doc.text(lab.toUpperCase(), PW / 2 - 118, y + 9);
      doc.setFont("inter", "normal");
      let vs = 11;
      doc.setFontSize(vs);
      while (doc.getTextWidth(val) > PW - MARG - (PW / 2 - 52) && vs > 8) { vs -= 0.5; doc.setFontSize(vs); }
      setC(doc, ON_INK);
      doc.text(val, PW / 2 - 52, y + 10);
      y += 21;
    }
    y += 16;
    setF(doc, DF.ital); doc.setFontSize(12.5); setC(doc, ON_INK_SOFT);
    const th = "Thank you for being with us today.";
    doc.text(th, (PW - doc.getTextWidth(th)) / 2, y + 12);
    doc.setFont("intersemi", "normal"); doc.setFontSize(8.5); setC(doc, GOLD);
    const sw = "WITH GRATITUDE";
    doc.text(sw, (PW - doc.getTextWidth(sw)) / 2, PH - 64, { charSpace: 2.2 });
    setC(doc, INK);
  }
  // Inter is always embedded; theme display faces only when that theme is
  // used (theme null = register everything, for the app's measuring doc).
  const FONT_REG = {
    _base: [["inter", "inter", "normal"], ["interB", "inter", "bold"], ["interI", "inter", "italic"],
      ["interMed", "intermed", "normal"], ["interSemi", "intersemi", "normal"]],
    garden: [["fraunces", "fraunces", "normal"], ["frauncesB", "fraunces", "bold"], ["frauncesI", "fraunces", "italic"],
      ["frauncesSemi", "frauncessemi", "normal"]],
    ivory: [["cormorant", "cormorant", "normal"], ["cormorantI", "cormorant", "italic"], ["cormorantB", "cormorantb", "normal"]],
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

  // Dynamic blocks, expanded here where the raw values live, before the
  // generic renderer sees the page: the order of service rows (split on
  // the | separator), the readings (one typed line per printed line), and
  // the closing line (the family's words, or a gentle standard line).
  function expandBlocks(blocks, values) {
    const out = [];
    for (const b of blocks) {
      if (b.t === "checksFrom") {
        const chosen = b.x.filter(([k]) => String(values[k] || "").trim()).map(([, lab]) => lab);
        if (chosen.length) out.push({ t: "checks", x: chosen });
        else out.push({ t: "para", x: "We will confirm this together before the day." });
      } else if (b.t === "bulletsFrom") {
        const raw = String(values[b.key] || "").split(/\n|;/).map((s) => sanitize(s)).filter(Boolean);
        if (raw.length) out.push({ t: "bullets", x: raw });
        else out.push({ t: "bullets", x: b.fallback || [] });
      } else if (b.t === "serviceFrom") {
        const raw = String(values[b.key] || "").split(/\n/).map((s) => s.trim()).filter(Boolean);
        const rows = raw.map((line) => {
          const parts = line.split("|").map((s) => sanitize(s));
          return { title: parts[0] || "", by: parts.slice(1).join(" ").trim() };
        });
        if (rows.length) out.push({ t: "serviceRows", x: rows });
        else out.push({ t: "serviceRows", x: (b.fallback || []).map((t) => ({ title: t, by: "" })) });
      } else if (b.t === "parasFrom") {
        // a long text (the life story) that keeps the family's own
        // paragraph breaks: each line break starts a new paragraph
        const chunks = String(values[b.key] || "").split(/\n+/).map((s) => sanitize(s)).filter(Boolean);
        if (chunks.length) for (const ch of chunks) out.push({ t: "para", x: ch });
        else out.push({ t: "para", x: (b.fallback || [])[0] || "" });
      } else if (b.t === "versesFrom") {
        const raw = String(values[b.key] || "").split(/\n/).map((s) => sanitize(s));
        const lines = raw.filter((s, i) => s || (i > 0 && i < raw.length - 1));
        if (lines.filter(Boolean).length) out.push({ t: "verses", x: lines });
        else out.push({ t: "verses", x: b.fallback || [] });
      } else if (b.t === "bigquoteFrom") {
        const raw = sanitize(values[b.key]);
        out.push({ t: "bigquote", x: raw || b.fallback || "" });
      } else out.push(b);
    }
    return out;
  }

  function generateBook(values) {
    const { jsPDF } = window.jspdf;
    const theme = themeById(values.theme);
    const doc = new jsPDF({ unit: "pt", format: "letter", compress: true });
    registerFonts(doc, theme.id);
    setTheme(theme);
    const book = substituteBook(values);
    const v = cleanValues(values);
    CUR_PHOTO = v.cover_photo || "";
    CUR_MEMPHOTOS = [1, 2, 3, 4].map((i) => ({
      src: String(values["photo_" + i] || ""),
      cap: sanitize(values["cap_" + i]),
    }));
    const f = new Flow(doc);
    const prop = v.full_name || "[Full Name]";
    for (const page of book.pages) {
      const n = page.n;
      if (n === 1) {
        doc.addPage();
        drawScene(doc, buildCover(values, doc, "[Full Name]"));
        setC(doc, INK);
        continue;
      }
      if (n === book.pages.length) { backCover(doc, v); continue; }
      const blocks = expandBlocks(page.blocks, values);
      let chosen = null;
      for (const size of [10.5, 10.0, 9.6, 9.2, 8.8, 8.4]) {
        let yy = measureHeader(f, page.headline);
        yy = renderBlocks(f, doc, blocks, MARG, yy, CW, size, true);
        if (yy <= BOT) { chosen = size; break; }
      }
      const size = chosen || 8.4;
      doc.addPage(); bg(doc);
      let y = headerBlock(f, doc, book.kickers[n] || "", page.headline);
      y = renderBlocks(f, doc, blocks, MARG, y, CW, size, false);
      if (page.note) {
        doc.setFont("inter", "italic"); doc.setFontSize(8); setC(doc, MUTE);
        doc.text(page.note, MARG, BOT + 20);
        setC(doc, INK);
      }
      footerNum(doc, n, prop);
    }
    // remove the initial blank page jsPDF creates
    if (doc.getNumberOfPages() === book.pages.length + 1) doc.deletePage(1);
    return doc;
  }

  function measureHeader(f, headline) {
    let y = TOP + 16;
    const lines = f.wrap(tokenize(headline, "serif"), 27, CW);
    y += lines.length * 27 * 1.18 + 8;
    return y + 16;
  }

  window.MPB = {
    generateBook, substituteBook, sanitize, coverSVG, initials,
    THEMES: THEMES.map((t) => ({ id: t.id, name: t.name, blurb: t.blurb, css: t.css, c: t.c })),
    COVERS: COVERS.map((c) => ({ id: c.id, name: c.name, blurb: c.blurb })),
  };
})();
