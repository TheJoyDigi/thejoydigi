#!/usr/bin/env python3
"""Build the client-side app assets from the same sources as the v2 engine:
- book-data.js : the 32 flagship pages as structured blocks (parsed with
  build_v2.py's own parse_flagship/body_to_blocks + its page transforms).
- fields-data.js : the form definition (from fields.py, single source).
- fonts.js : Inter + every theme display face, TTFs as base64 for jsPDF embedding.
Output: client/ folder (the deployable static app assets).
"""
import base64, importlib.util, json, os, re, sys

APP = os.path.dirname(os.path.abspath(__file__))
NEW_SHOP = os.path.abspath(os.path.join(APP, "..", "new-shop"))
ENGINE = os.path.join(NEW_SHOP, "publish-package", "build_v2.py")
FONTS_DIR = os.path.join(APP, "client", "fonts")  # all TTFs live with the app
OUT = os.path.join(APP, "client")
os.makedirs(OUT, exist_ok=True)

sys.path.insert(0, APP)
from fields import STEPS, PICKS, PICK_SUBFIELDS

spec = importlib.util.spec_from_file_location("bv2", ENGINE)
bv2 = importlib.util.module_from_spec(spec)
spec.loader.exec_module(bv2)


def ser_blocks(blocks):
    out = []
    for block in blocks:
        if block[0] == "callout":  # 3-tuple: (callout, title, inner)
            out.append({"t": "callout", "title": block[1], "x": ser_blocks(block[2])})
            continue
        kind, payload = block
        if kind in ("intro", "para", "subhead"):
            out.append({"t": kind, "x": payload})
        elif kind in ("bullets", "numbers", "checks"):
            out.append({"t": kind, "x": list(payload)})
        elif kind == "cards":
            out.append({"t": "cards", "x": [list(c) for c in payload]})
        elif kind == "kv":
            out.append({"t": "kv", "x": [list(p) for p in payload]})
        elif kind == "emergency":
            out.append({"t": "emergency"})
    return out


def transform(n, blocks):
    """Replicates build_v2.build_flagship's per-page restructuring."""
    if n == 3:
        kv, rest, mode = [], [], "kv"
        for b in blocks:
            if b[0] == "subhead" and "Quick start" in b[1]:
                mode = "quick"; continue
            if mode == "kv" and b[0] == "para":
                m = re.match(r"^\*\*(.+?):\*\*\s*(.+)$", b[1])
                if m:
                    kv.append((m.group(1), m.group(2))); continue
                rest.append(b)
            else:
                rest.append(b)
        intro = [b for b in blocks if b[0] == "intro"]
        newblocks = intro + [("kv", kv)]
        qitems = []
        for b in rest:
            if b[0] == "numbers":
                qitems = b[1]
        if qitems:
            newblocks.append(("callout", "Quick start in four steps", [("numbers", qitems)]))
        return newblocks
    if n == 4:
        nb, call = [], None
        for b in blocks:
            if b[0] == "para" and b[1].startswith("**Network name:**"):
                call = b[1]; continue
            nb.append(b)
        if call:
            pwline, nb2 = "", []
            for b in nb:
                if b[0] == "para" and b[1].startswith("**Password:**"):
                    pwline = b[1]; continue
                nb2.append(b)
            inner = [("para", call), ("para", pwline)] if pwline else [("para", call)]
            return nb2[:1] + [("callout", "Your WiFi", inner)] + nb2[1:]
        return blocks
    if n == 18:
        return [("emergency", None) if (b[0] == "subhead" and b[1].strip() == "Emergency: 911") else b
                for b in blocks]
    return blocks


pages = bv2.parse_flagship()
book = {"pages": [], "kickers": {str(k): v for k, v in bv2.KICKERS.items()}}
for n in range(1, 33):
    title, headline, raw = pages[n]
    blocks = transform(n, bv2.body_to_blocks(raw)) if n not in (1, 32) else []
    book["pages"].append({"n": n, "title": title, "headline": headline,
                          "blocks": ser_blocks(blocks)})

with open(os.path.join(OUT, "book-data.js"), "w") as fh:
    fh.write("window.BOOK = " + json.dumps(book) + ";\n")

fields_payload = {"steps": STEPS, "picks": PICKS, "pick_subfields": PICK_SUBFIELDS}
with open(os.path.join(OUT, "fields-data.js"), "w") as fh:
    fh.write("window.FIELDS = " + json.dumps(fields_payload) + ";\n")

FONT_FILES = {
    "fraunces": ("fraunces-v38-latin-regular.ttf", "normal"),
    "frauncesB": ("fraunces-v38-latin-700.ttf", "bold"),
    "frauncesI": ("fraunces-v38-latin-italic.ttf", "italic"),
    "frauncesSemi": ("fraunces-v38-latin-600.ttf", "normal"),
    "frauncesSemiI": ("fraunces-v38-latin-600italic.ttf", "italic"),
    "inter": ("inter-v20-latin-regular.ttf", "normal"),
    "interB": ("inter-v20-latin-700.ttf", "bold"),
    "interI": ("inter-v20-latin-italic.ttf", "italic"),
    "interMed": ("inter-v20-latin-500.ttf", "normal"),
    "interSemi": ("inter-v20-latin-600.ttf", "normal"),
    # theme display faces (redesign 2026-11-24), latin-only static TTFs (OFL)
    "dmserif": ("dm-serif-display-v17-latin-regular.ttf", "normal"),
    "dmserifI": ("dm-serif-display-v17-latin-italic.ttf", "italic"),
    "zilla": ("zilla-slab-v12-latin-regular.ttf", "normal"),
    "zillaI": ("zilla-slab-v12-latin-italic.ttf", "italic"),
    "zillaSemi": ("zilla-slab-v12-latin-600.ttf", "normal"),
    "cormorant": ("cormorant-garamond-v21-latin-500.ttf", "normal"),
    "cormorantI": ("cormorant-garamond-v21-latin-500italic.ttf", "italic"),
    "cormorantB": ("cormorant-garamond-v21-latin-700.ttf", "normal"),
    "bricolage": ("bricolage-grotesque-v9-latin-600.ttf", "normal"),
    "bricolageX": ("bricolage-grotesque-v9-latin-800.ttf", "normal"),
}
fonts = {}
for key, (fn, _style) in FONT_FILES.items():
    with open(os.path.join(FONTS_DIR, fn), "rb") as fh:
        fonts[key] = {"file": fn, "b64": base64.b64encode(fh.read()).decode()}
with open(os.path.join(OUT, "fonts.js"), "w") as fh:
    fh.write("window.FONTS = " + json.dumps(fonts) + ";\n")

for fn in sorted(os.listdir(OUT)):
    print(fn, os.path.getsize(os.path.join(OUT, fn)))
