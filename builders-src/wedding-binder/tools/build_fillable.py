#!/usr/bin/env python3
"""Wedding Day-Of Binder Builder: turn the empty-edition PDFs into FILLABLE
PDFs (AcroForm), following the shop's established approach in
files/new-shop/publish-package/build_fillable.py: pymupdf widgets, the real
Inter font embedded as the form font (WDInter) with hand-built appearance
streams, and same-name fields where the same value repeats, so typing once
fills every occurrence (names, date, venues, coordinator, venue phone...).

Difference from the welcome-book build: the field positions are not guessed
from the page text. The binder renderer records every fill-in spot it draws
(name, page, rectangle, kind, printed placeholder) and generate-book.js
writes them to <pdf>.spots.json. Kinds:
  text   one-line field; if the page printed a [Placeholder] there, the
         field shows that placeholder as its starting value on an opaque
         background, exactly like the welcome book fields
  multi  multi-line field over a lined writing area (notes, vows, plans)
  check  a tick box over a printed checkbox square

Run: ~/workspace/.venvs/pdfbuild/bin/python build_fillable.py <in.pdf> <out.pdf>
     (reads <in>.spots.json next to the input)"""
import json, os, sys
from collections import Counter, defaultdict

sys.path.insert(0, "/home/hatch/workspace/.pylibs")
import pymupdf
from fontTools.ttLib import TTFont

HERE = os.path.dirname(os.path.abspath(__file__))
INTER = os.path.join(os.path.dirname(HERE), "app", "fonts", "inter-v20-latin-regular.ttf")
_tt = TTFont(INTER)
_cmap = _tt.getBestCmap()
_gid = {name: i for i, name in enumerate(_tt.getGlyphOrder())}
_font = pymupdf.Font(fontfile=INTER)
FLAG_MULTILINE = 4096


def hex_text(s):
    out = []
    for ch in s:
        name = _cmap.get(ord(ch)) or _cmap.get(ord("?"))
        out.append(f"{_gid[name]:04x}")
    return "".join(out)


def hx(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))


def rgb_hex_list(c):
    # jsPDF writes page colors with two decimals; match it exactly so an
    # opaque field background is invisible against the printed page
    t = tuple(v / 255 for v in c) if isinstance(c, (list, tuple)) else hx(c)
    return tuple(round(v, 2) for v in t)


def appearance(w, h, fill, text_rgb, size, text, align):
    ops = ["q"]
    if fill is not None:
        ops += ["%.2f %.2f %.2f rg" % fill, "0 0 %.2f %.2f re f" % (w, h)]
    if text:
        while size > 5 and _font.text_length(text, fontsize=size) > w - 4:
            size -= 0.25
        tw = _font.text_length(text, fontsize=size)
        x = 2 if align == "L" else (w - tw) / 2 if align == "C" else w - tw - 2
        base = max(h / 2 - size * 0.36, 1.0)
        ops += ["BT", "%.3f %.3f %.3f rg" % text_rgb, "1 0 0 1 %.2f %.2f Tm" % (x, base),
                "/WDInter %.2f Tf" % size, "<%s> Tj" % hex_text(text), "ET"]
    ops.append("Q")
    return "\n".join(ops).encode("ascii")


def set_ap(doc, xref, font_xref, data):
    typ, val = doc.xref_get_key(xref, "AP/N")
    if typ != "xref":
        return False
    ap = int(val.split()[0])
    doc.update_stream(ap, data, compress=True)
    doc.xref_set_key(ap, "Resources/Font/WDInter", f"{font_xref} 0 R")
    return True


def set_da(doc, xref, size, text_rgb):
    doc.xref_set_key(xref, "DA", "(/WDInter %s Tf %.3f %.3f %.3f rg)" % (size, *text_rgb))


def build(src, out):
    meta = json.load(open(src.replace(".pdf", ".spots.json")))
    c = meta["c"]
    ink, ph_rgb = hx(c["ink"]), hx(c["goldTx"])
    spots = meta["spots"]
    doc = pymupdf.open(src)
    doc[0].insert_font(fontname="WDInter", fontfile=INTER)
    font_xref = next(e[0] for e in doc[0].get_fonts(full=True) if e[4] == "WDInter")

    # one starting value per field name: the first printed placeholder, if any
    start = {}
    for s in spots:
        if s["kind"] == "text" and s.get("label") and s["name"] not in start:
            start[s["name"]] = s["label"]
    # de-duplicate exact repeats (same name, page, rect)
    seen, uniq = set(), []
    for s in spots:
        k = (s["name"], s["page"], round(s["x"]), round(s["y"]))
        if k not in seen:
            seen.add(k); uniq.append(s)

    stats = {"pdf": os.path.basename(out), "pages": doc.page_count, "widgets": 0, "kinds": Counter(),
             "pages_with_fields": set()}
    names_pages = defaultdict(set)
    parent_done = set()
    for s in uniq:
        page = doc[s["page"] - 1]
        r = pymupdf.Rect(s["x"], s["y"], s["x"] + s["w"], s["y"] + s["h"])
        w = pymupdf.Widget()
        w.field_name = s["name"]
        w.rect = r
        w.border_width = 0
        if s["kind"] == "check":
            w.field_type = pymupdf.PDF_WIDGET_TYPE_CHECKBOX
            w.field_value = False
            w.text_color = ink
            page.add_widget(w)
        else:
            w.field_type = pymupdf.PDF_WIDGET_TYPE_TEXT
            label = start.get(s["name"], "") if s["kind"] == "text" else ""
            w.field_value = label
            w.text_font = "Helv"
            size = s.get("size") or 10
            w.text_fontsize = size
            w.text_color = ink
            bg = rgb_hex_list(s.get("bg")) if label else None
            if bg:
                w.fill_color = bg
            if s["kind"] == "multi":
                w.field_flags = FLAG_MULTILINE
            annot = page.add_widget(w)
            data = appearance(r.width, r.height, bg, ph_rgb, min(size, r.height * 0.72), label, s.get("align") or "L")
            set_ap(doc, annot.xref, font_xref, data)
            da_size = size if s["kind"] == "multi" else 0
            set_da(doc, annot.xref, da_size, ink)
            typ, parent = doc.xref_get_key(annot.xref, "Parent")
            if typ == "xref" and s["name"] not in parent_done:
                set_da(doc, int(parent.split()[0]), da_size, ink)
                parent_done.add(s["name"])
        stats["widgets"] += 1
        stats["kinds"][s["kind"]] += 1
        stats["pages_with_fields"].add(s["page"])
        names_pages[s["name"]].add(s["page"])

    catalog = doc.pdf_catalog()
    typ, fields_arr = doc.xref_get_key(catalog, "AcroForm/Fields")
    if typ == "xref":
        fields_arr = doc.xref_object(int(fields_arr.split()[0]))
    doc.xref_set_key(catalog, "AcroForm",
                     f"<</Fields {fields_arr} /NeedAppearances false /DA (/WDInter 0 Tf 0 g) "
                     f"/DR <</Font <</WDInter {font_xref} 0 R>>>>>>")
    doc.set_metadata({"title": "Wedding Day-Of Binder, fill-in edition", "author": "HavenHostKit",
                      "creator": "Wedding Day-Of Binder Builder"})
    doc.save(out, garbage=3, deflate=True)
    doc.close()
    linked = {n: len(p) for n, p in names_pages.items() if len(p) > 1}
    stats["unique_names"] = len(names_pages)
    stats["linked_across_pages"] = len(linked)
    stats["kinds"] = dict(stats["kinds"])
    stats["pages_with_fields"] = len(stats["pages_with_fields"])
    stats["linked_examples"] = dict(sorted(linked.items(), key=lambda kv: -kv[1])[:12])
    return stats


if __name__ == "__main__":
    print(json.dumps(build(sys.argv[1], sys.argv[2]), indent=1))
