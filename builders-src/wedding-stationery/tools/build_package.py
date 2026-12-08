#!/usr/bin/env python3
"""Assemble the Wedding Stationery Builder buyer ZIP, mirroring the
HavenHostKit package pattern: a START-HERE page, a Quick Start Guide
PDF, and the app folder. The app ships gate-free: there is no gate
file and no gate code. Sample outputs (generated sample suites, the
headless harness) are not included; the in-app sample button ships,
with its fictional couple labeled SAMPLE in the app itself."""
import os, shutil, zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
LAUNCH = os.path.dirname(HERE)
ROOT = "Wedding-Stationery-Builder"
STAGE = os.path.join(LAUNCH, "work", "stage")
ZIP_OUT = os.path.join(LAUNCH, "wedding-stationery-builder.zip")

APP_FILES = ["index.html", "app.js", "book-data.js", "fields-data.js",
             "sample-data.js", "fonts.js", "jspdf.umd.min.js",
             "renderer.js", "style.css"]


def main():
    if os.path.exists(STAGE):
        shutil.rmtree(STAGE)
    root = os.path.join(STAGE, ROOT)
    app = os.path.join(root, "app")
    os.makedirs(os.path.join(app, "fonts"))
    shutil.copy(os.path.join(LAUNCH, "package-src", "START-HERE.html"), root)
    shutil.copy(os.path.join(LAUNCH, "package-src", "Quick-Start-Guide.pdf"), root)
    for f in APP_FILES:
        shutil.copy(os.path.join(LAUNCH, "app", f), app)
    fonts_src = os.path.join(LAUNCH, "app", "fonts")
    for f in sorted(os.listdir(fonts_src)):
        shutil.copy(os.path.join(fonts_src, f), os.path.join(app, "fonts"))

    if os.path.exists(ZIP_OUT):
        os.remove(ZIP_OUT)
    n = 0
    total = 0
    with zipfile.ZipFile(ZIP_OUT, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for dirpath, _dirs, files in os.walk(STAGE):
            for f in sorted(files):
                p = os.path.join(dirpath, f)
                arc = os.path.relpath(p, STAGE)
                z.write(p, arc)
                n += 1
                total += os.path.getsize(p)
    print("zip:", ZIP_OUT)
    print("files:", n, "uncompressed bytes:", total, "zip bytes:", os.path.getsize(ZIP_OUT))
    with zipfile.ZipFile(ZIP_OUT) as z:
        for i in z.infolist():
            print("  ", i.filename, i.file_size)


if __name__ == "__main__":
    main()
