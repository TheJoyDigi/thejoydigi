#!/usr/bin/env python3
"""Assemble the Wedding Day-Of Binder Builder buyer ZIP, mirroring the
memorial package layout: one root folder holding START-HERE.html, the
Quick Start Guide PDF, the app folder, and (new for this product) the
Fillable-Binder folder with the 54 page fill-in PDF fallback.
The app ships gate-free: this script asserts there is no gate file and
no gate code (access codes, unlock checks, license keys, network calls)
before it writes the ZIP. Sample outputs and the test harness are not
shipped; the in-app sample button ships, with its fictional couple."""
import os, re, shutil, sys, zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
LAUNCH = os.path.dirname(HERE)
ROOT = "Wedding-Day-Of-Binder-Builder"
STAGE = os.path.join(LAUNCH, "work", "stage")
ZIP_OUT = os.path.join(LAUNCH, "wedding-day-of-binder-builder.zip")

APP_FILES = ["index.html", "app.js", "book-data.js", "fields-data.js",
             "sample-data.js", "fonts.js", "jspdf.umd.min.js",
             "renderer.js", "style.css"]
FILL_IN = os.path.join(LAUNCH, "binder", "wedding-day-of-binder-fill-in.pdf")


def assert_gate_free(app_dir):
    names = os.listdir(app_dir)
    bad_files = [n for n in names if re.search(r"gate|access|license|unlock|code", n, re.I)]
    assert not bad_files, "gate-like files in app: %s" % bad_files
    pat = re.compile(r"access.?code|unlock|license.?key|activation|fetch\(|XMLHttpRequest|sendBeacon|WebSocket|https?://(?!www\.w3\.org)", re.I)
    for n in APP_FILES:
        if n in ("fonts.js", "jspdf.umd.min.js"):
            continue
        text = open(os.path.join(app_dir, n), encoding="utf-8").read()
        hits = [m.group(0) for m in pat.finditer(text)]
        assert not hits, "gate or network code in %s: %s" % (n, hits[:5])
    print("gate-free check: passed (no gate files, no access codes, no network calls in app sources)")


def main():
    if os.path.exists(STAGE):
        shutil.rmtree(STAGE)
    root = os.path.join(STAGE, ROOT)
    app = os.path.join(root, "app")
    os.makedirs(os.path.join(app, "fonts"))
    os.makedirs(os.path.join(root, "Fillable-Binder"))
    shutil.copy(os.path.join(LAUNCH, "package-src", "START-HERE.html"), root)
    shutil.copy(os.path.join(LAUNCH, "package-src", "Quick-Start-Guide.pdf"), root)
    shutil.copy(FILL_IN, os.path.join(root, "Fillable-Binder"))
    for f in APP_FILES:
        shutil.copy(os.path.join(LAUNCH, "app", f), app)
    fonts_src = os.path.join(LAUNCH, "app", "fonts")
    for f in sorted(os.listdir(fonts_src)):
        shutil.copy(os.path.join(fonts_src, f), os.path.join(app, "fonts"))
    assert_gate_free(app)

    if os.path.exists(ZIP_OUT):
        os.remove(ZIP_OUT)
    n = total = 0
    with zipfile.ZipFile(ZIP_OUT, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for dirpath, _dirs, files in sorted(os.walk(STAGE)):
            for f in sorted(files):
                p = os.path.join(dirpath, f)
                z.write(p, os.path.relpath(p, STAGE))
                n += 1
                total += os.path.getsize(p)
    print("zip:", ZIP_OUT)
    print("files:", n, "uncompressed bytes:", total, "zip bytes:", os.path.getsize(ZIP_OUT))
    with zipfile.ZipFile(ZIP_OUT) as z:
        for i in z.infolist():
            print("  ", i.filename, i.file_size)


if __name__ == "__main__":
    sys.exit(main())
