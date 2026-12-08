#!/usr/bin/env python3
"""Generate a personalized 32-page HavenHostKit welcome book PDF.

Reuses the v2 build engine (publish-package/build_v2.py) unchanged in spirit:
we substitute the host's values into a temp copy of the flagship markdown,
patch the engine's hardcoded cover/back-cover/footer placeholder literals
with the same values, point the engine at the temp dir, and call
build_flagship(). The original engine and source files are never modified.
"""
import os, re, sys, tempfile, shutil

APP_DIR = os.path.dirname(os.path.abspath(__file__))
NEW_SHOP = os.path.join(APP_DIR, "..", "new-shop")
NEW_SHOP = os.path.abspath(NEW_SHOP)
ENGINE = os.path.join(NEW_SHOP, "publish-package", "build_v2.py")
FLAGSHIP_MD = os.path.join(NEW_SHOP, "flagship-welcome-book.md")

sys.path.insert(0, APP_DIR)
from fields import STEPS, PICKS, all_fields

# Long "for example" placeholder variants that should collapse to the field value.
LONG_FORMS = [
    (r"\[Parking Instructions, for example:[^\n]*\]", "parking"),
    (r"\[Tap Water Answer, for example:[^\n]*\]", None),  # handled below via city
]


def sanitize(v):
    """Keep values safe for markdown, PDF text, and engine-literal patching."""
    if v is None:
        return ""
    v = str(v).replace("\n", " ").replace("\r", " ")
    v = v.replace("[", "(").replace("]", ")").replace('"', "'").replace("\\", "/")
    return v.strip()


def build_replacements(values):
    """field key -> sanitized value (only non-empty values are substituted)."""
    vals = {}
    for f in all_fields():
        v = sanitize(values.get(f["key"], ""))
        if v:
            vals[f["key"]] = v
    return vals


def substitute_markdown(md, values):
    vals = build_replacements(values)
    key_by_ph = {}
    for f in all_fields():
        for ph in f["ph"]:
            key_by_ph[ph] = f["key"]

    # 1) long example forms first
    if "parking" in vals:
        md = re.sub(r"\[Parking Instructions, for example:[^\n]*\]", vals["parking"], md)
    if "city" in vals:
        md = re.sub(r"\[Tap Water Answer, for example:[^\n]*\]",
                    f"Tap water is safe to drink in {vals['city']}", md)

    # 2) local picks, card-block scoped (generic card placeholders repeat book-wide)
    md = substitute_picks(md, values)

    # 3) named placeholders, longest first so composites win over components
    pairs = []
    for ph, key in key_by_ph.items():
        if key in vals:
            pairs.append((ph, vals[key]))
    for ph, val in sorted(pairs, key=lambda p: -len(p[0])):
        md = md.replace(ph, val)
    return md


def substitute_picks(md, values):
    picks_in = values.get("picks", {}) or {}
    lines = md.split("\n")
    # map name placeholder -> pick values
    pick_by_ph = {}
    for p in PICKS:
        pin = picks_in.get(p["key"], {}) or {}
        name = sanitize(pin.get("name", ""))
        if name:
            pick_by_ph[p["name_ph"]] = {
                "name": name,
                "distance": sanitize(pin.get("distance", "")),
                "description": sanitize(pin.get("description", "")),
                "order": sanitize(pin.get("order", "")),
                "hours": sanitize(pin.get("hours", "")),
            }
    if not pick_by_ph:
        return md
    out = []
    ctx = None  # current pick whose card block we are inside
    for ln in lines:
        hit = None
        for ph, pv in pick_by_ph.items():
            if ph in ln:
                hit = pv
                ln = ln.replace(ph, pv["name"])
                break
        if hit:
            ctx = hit
            out.append(ln)
            continue
        if ctx:
            # inside a card block: fill generic placeholders from this pick
            new = ln
            if ctx["distance"]:
                new = new.replace("[Distance]", ctx["distance"])
                new = new.replace("[Day and Time]", ctx["distance"])
            if ctx["description"]:
                new = re.sub(r"\[Short Description[^\]]*\]", ctx["description"], new)
            if ctx["order"]:
                new = new.replace("[Favorite Order]", ctx["order"])
            if ctx["hours"]:
                new = new.replace("[Hours]", ctx["hours"])
            # card block ends at a blank line followed by a new card/section,
            # or after the description line has been processed
            out.append(new)
            if new.strip() == "" or new.startswith("**[") or new.startswith("## "):
                ctx = None
            elif "[Short Description" in ln or "[Favorite Order]" in ln:
                ctx = None
            continue
        out.append(ln)
    return "\n".join(out)


def patch_engine_source(src, values):
    """The v2 engine hardcodes cover/back-cover/footer placeholder literals.
    Replace those literals (only the known set) with the host's values."""
    vals = build_replacements(values)
    cover_keys = {
        "[Property Name]": "property_name", "[Street Address]": "street_address",
        "[City]": "city", "[State]": "state", "[ZIP]": "zip",
        "[Host Name]": "host_name", "[Host Phone]": "host_phone",
        "[Host Email]": "host_email", "[Host Website]": "host_website",
        "[WiFi Network]": "wifi_network", "[WiFi Password]": "wifi_password",
    }
    for ph, key in sorted(cover_keys.items(), key=lambda p: -len(p[0])):
        if key in vals:
            src = src.replace(ph, vals[key])
    # Season line on the cover: leave the template wording if not provided.
    season = sanitize(values.get("season", ""))
    if season:
        src = src.replace("[Season / Year]", season)
    # point the engine at our temp dirs
    src = re.sub(r'^SRC = ".*"$', f'SRC = "{TMP_SRC}"', src, flags=re.M)
    src = re.sub(r'^OUT = SRC \+ "/publish-package"$', f'OUT = "{TMP_OUT}"', src, flags=re.M)
    return src


TMP_SRC = ""
TMP_OUT = ""


def generate_pdf(values, out_path):
    """values: dict from the form (plus optional 'picks'). Returns out_path."""
    global TMP_SRC, TMP_OUT
    tmp = tempfile.mkdtemp(prefix="hhk-filler-")
    TMP_SRC = os.path.join(tmp, "src")
    TMP_OUT = os.path.join(tmp, "out")
    os.makedirs(TMP_SRC); os.makedirs(TMP_OUT)
    try:
        md = open(FLAGSHIP_MD, encoding="utf-8").read()
        md = substitute_markdown(md, values)
        with open(os.path.join(TMP_SRC, "flagship-welcome-book.md"), "w", encoding="utf-8") as fh:
            fh.write(md)
        engine_src = open(ENGINE, encoding="utf-8").read()
        engine_src = patch_engine_source(engine_src, values)
        engine_path = os.path.join(tmp, "engine.py")
        with open(engine_path, "w", encoding="utf-8") as fh:
            fh.write(engine_src)
        import importlib.util
        spec = importlib.util.spec_from_file_location("hhk_engine", engine_path)
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        pages = mod.build_flagship()
        built = os.path.join(TMP_OUT, "flagship-welcome-book-v2.pdf")
        if not os.path.exists(built):
            raise RuntimeError("engine did not produce the expected PDF")
        shutil.copyfile(built, out_path)
        return {"pages": pages, "path": out_path}
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


if __name__ == "__main__":
    import json
    data = json.load(open(sys.argv[1])) if len(sys.argv) > 1 else {}
    out = sys.argv[2] if len(sys.argv) > 2 else "book.pdf"
    print(generate_pdf(data, out))
