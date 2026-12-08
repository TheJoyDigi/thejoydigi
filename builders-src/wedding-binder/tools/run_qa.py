#!/usr/bin/env python3
"""Wedding Day-Of Binder Builder: build everything, then run the full QA
suite and write work/qa-report.txt. Exit code 0 only if every check passes.

Build:  sample binders (3 themes x 2 covers), itineraries, the fill-in and
        door editions + spot maps, the fillable PDFs, the Quick Start Guide,
        the listing images (unless --no-images), the buyer ZIP.
QA 1:   buyer simulation (simulate-buyer.js) against the FINAL ZIP, unzipped
        to a clean folder, real headless Chrome, fresh profile, file://.
QA 2:   the simulation's downloaded binder and itinerary verified outside
        the browser with pdfinfo / pdftotext.
QA 3:   generation matrix: 3 themes x 2 covers = 54 pages each, empty data
        = 54 pages with placeholders, door pack = 7, itineraries = 8, page
        sizes checked.
QA 4:   fillable checks (check_fillable.py, pypdf) for both fillable PDFs,
        plus a review of every field name linked across pages.
QA 6:   verify_copy.py, and an em/en dash sweep across app sources,
        START-HERE, quick start text, every generated PDF's text, the
        listing copy, and the docs.
(QA 5, the visual pass, is done by reading rendered pages; see LAUNCH-NOTES.)
Run: ~/workspace/.venvs/pdfbuild/bin/python tools/run_qa.py [--no-images]"""
import glob, json, os, re, shutil, subprocess, sys, zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
L = os.path.dirname(HERE)
PY = sys.executable
W = os.path.join(L, "work")
SAMPLES = os.path.join(W, "samples")
os.makedirs(SAMPLES, exist_ok=True)
log_lines, results = [], []


def log(*a):
    s = " ".join(str(x) for x in a)
    print(s); log_lines.append(s)


def check(name, cond, extra=""):
    results.append((name, bool(cond)))
    log(("PASS " if cond else "FAIL ") + name + (" (" + str(extra) + ")" if extra != "" else ""))


def run(cmd, **kw):
    r = subprocess.run(cmd, cwd=L, capture_output=True, text=True, **kw)
    if r.returncode != 0:
        log("COMMAND FAILED:", " ".join(cmd)); log(r.stdout[-2000:]); log(r.stderr[-2000:])
    return r


def pdfinfo(p):
    out = subprocess.run(["pdfinfo", p], capture_output=True, text=True).stdout
    pages = int(re.search(r"Pages:\s+(\d+)", out).group(1))
    m = re.search(r"Page size:\s+([\d.]+) x ([\d.]+)", out)
    return pages, (round(float(m.group(1))), round(float(m.group(2))))


def text(p):
    return subprocess.run(["pdftotext", "-layout", p, "-"], capture_output=True, text=True).stdout


def gen(mode, out, theme=None, cover=None):
    cmd = ["node", "tools/generate-book.js", "app", mode, out] + ([theme, cover] if theme else [])
    return run(cmd).returncode == 0


def main():
    images = "--no-images" not in sys.argv
    log("=== BUILD ===")
    for t in ("ivory", "sage", "noir"):
        for c in ("arch", "monogram"):
            gen("sample", os.path.join(SAMPLES, "sample-%s-%s.pdf" % (t, c)), t, c)
    gen("itinerary", os.path.join(SAMPLES, "sample-itinerary.pdf"))
    gen("empty-itin", os.path.join(SAMPLES, "empty-itinerary.pdf"))
    gen("fillin", os.path.join(SAMPLES, "fillin-base.pdf"))
    gen("door", os.path.join(SAMPLES, "door-base.pdf"))
    os.makedirs(os.path.join(L, "binder"), exist_ok=True)
    fb = run([PY, "tools/build_fillable.py", os.path.join(SAMPLES, "fillin-base.pdf"), os.path.join(L, "binder", "wedding-day-of-binder-fill-in.pdf")])
    fd = run([PY, "tools/build_fillable.py", os.path.join(SAMPLES, "door-base.pdf"), os.path.join(L, "binder", "day-of-timeline-emergency-pack.pdf")])
    fstats = json.loads(fb.stdout); dstats = json.loads(fd.stdout)
    log("fillable binder:", json.dumps({k: fstats[k] for k in ("widgets", "kinds", "unique_names", "linked_across_pages", "pages_with_fields")}))
    log("door pack:", json.dumps({k: dstats[k] for k in ("widgets", "kinds", "unique_names", "pages_with_fields")}))
    run([PY, "tools/build_quickstart.py"])
    if images:
        run(["node", "tools/shoot_app.js", "app", os.path.join(W, "shots")])
        run([PY, "tools/build_listing_images.py"])
    pk = run([PY, "tools/build_package.py"])
    log(pk.stdout.strip())

    log("\n=== QA 3: generation matrix ===")
    for f in sorted(glob.glob(os.path.join(SAMPLES, "sample-*-*.pdf"))):
        if "itinerary" in f:
            continue
        n, size = pdfinfo(f)
        check("matrix %s: 54 pages, US Letter" % os.path.basename(f), n == 54 and size == (612, 792), "%d pages %s" % (n, size))
    n, size = pdfinfo(os.path.join(SAMPLES, "fillin-base.pdf"))
    t = text(os.path.join(SAMPLES, "fillin-base.pdf"))
    ph = {k: t.count(k) for k in ("[Partner One]", "[Wedding Date]", "[Ceremony Venue]", "[Guest Name]", "[What Happens]", "[Coordinator]", "[Vows One]")}
    check("empty data: 54 pages with placeholders", n == 54 and all(ph.values()), json.dumps(ph))
    check("empty data: no sample values leak in", "Maya" not in t and "Rosewood" not in t)
    n, size = pdfinfo(os.path.join(SAMPLES, "door-base.pdf"))
    check("door pack: 7 pages, US Letter", n == 7 and size == (612, 792), "%d pages %s" % (n, size))
    for f in ("sample-itinerary.pdf", "empty-itinerary.pdf"):
        n, size = pdfinfo(os.path.join(SAMPLES, f))
        check("itinerary %s: 8 pages, 4.25 x 7.5 in" % f, n == 8 and size == (306, 540), "%d pages %s" % (n, size))
    st = text(os.path.join(SAMPLES, "sample-ivory-arch.pdf"))
    for v in ("Maya Chen", "Jordan Ellis", "Saturday, June 12, 2027", "The Rosewood Barn", "4820 Vineyard Lane, Napa, CA",
              "Harper Lane Photography", "Priya Nair", "707-555-0101", "Hair and makeup begins", "Sparkler send-off", "Kenji Nakamura"):
        check("sample binder text has %r" % v, v in st)
    check("sample binder has no unfilled couple placeholders", "[Partner One]" not in st and "[One]" not in st)

    log("\n=== QA 4: fillable PDFs ===")
    structured = "3,10,11,12,13,20,21,22,23,27,35,36,37,38,39,49"
    r = run([PY, "tools/check_fillable.py", "binder/wedding-day-of-binder-fill-in.pdf", "54", structured])
    log(r.stdout.strip())
    check("fillable binder: pypdf check (54 pages, fields on structured pages, links, round trip)", r.returncode == 0)
    r = run([PY, "tools/check_fillable.py", "binder/day-of-timeline-emergency-pack.pdf", "7", "1,2,3,4,5,6,7"])
    log(r.stdout.strip())
    check("door pack: pypdf check (7 pages, fields on every page, round trip)", r.returncode == 0)
    spots = json.load(open(os.path.join(SAMPLES, "fillin-base.spots.json")))["spots"]
    pages_by = {}
    for s in spots:
        pages_by.setdefault(s["name"], set()).add(s["page"])
    linked = sorted(n for n, p in pages_by.items() if len(p) > 1)
    intended = re.compile(r"^(Partner One|Partner Two|Wedding Date|Ceremony (Venue|Address|Time)|Reception (Venue|Address|Time)|Officiant|"
                          r"Coordinator( Phone)?|Photographer|Officiant Phone|Wedding Website|Our Colors|Getting Ready (One|Two)|Venue Phone|"
                          r"Key Contact (One|Two)|Contact (One|Two) Phone|Destination|Send-Off Plan|Cleanup Plan)$")
    unintended = [n for n in linked if not intended.match(n)]
    log("linked across pages:", ", ".join(linked))
    check("every cross-page linked field is an intended shared value", not unintended, unintended)

    log("\n=== QA 1 + 2: buyer simulation against the final ZIP ===")
    clean = os.path.join(W, "buyer-unzip")
    if os.path.exists(clean):
        shutil.rmtree(clean)
    with zipfile.ZipFile(os.path.join(L, "wedding-day-of-binder-builder.zip")) as z:
        z.extractall(clean)
    root = os.path.join(clean, "Wedding-Day-Of-Binder-Builder")
    check("ZIP has one root folder with START-HERE, Quick Start, app, Fillable-Binder",
          sorted(os.listdir(root)) == ["Fillable-Binder", "Quick-Start-Guide.pdf", "START-HERE.html", "app"], sorted(os.listdir(root)))
    dl, shots = os.path.join(W, "sim", "downloads"), os.path.join(W, "sim", "shots")
    sim = run(["node", "tools/simulate-buyer.js", root, dl, shots], timeout=600)
    log(sim.stdout.strip())
    m = re.search(r"checks: (\d+)/(\d+)", sim.stdout)
    check("buyer simulation: all checks pass, zero console errors", sim.returncode == 0 and m and m.group(1) == m.group(2), m.group(0) if m else "no result")
    b = os.path.join(shots, "buyer-binder.pdf"); i = os.path.join(shots, "buyer-itinerary.pdf")
    if os.path.exists(b):
        n, size = pdfinfo(b); bt = text(b)
        check("downloaded binder: 54 pages, US Letter", n == 54 and size == (612, 792), "%d %s" % (n, size))
        for v in ("Maya Chen", "Jordan Ellis", "Saturday, June 12, 2027", "The Rosewood Barn", "Harper Lane Photography",
                  "Hair and makeup begins", "Shuttle to the hotel", "Grace Whitaker", "Robert Chen"):
            check("downloaded binder has %r" % v, v in bt)
        check("downloaded binder: seating names on the seating pages", "Mei Chen" in text_pages(b, 17, 18) and "Lena Chen" in text_pages(b, 17, 17))
    else:
        check("downloaded binder exists", False)
    if os.path.exists(i):
        n, size = pdfinfo(i); it = text(i)
        check("downloaded itinerary: 8 pages, 4.25 x 7.5 in", n == 8 and size == (306, 540), "%d %s" % (n, size))
        for v in ("Maya Chen", "Jordan Ellis", "Saturday, June 12, 2027", "Coordinator arrives", "Sparkler send-off", "707-555-0101"):
            check("downloaded itinerary has %r" % v, v in it)
    else:
        check("downloaded itinerary exists", False)

    log("\n=== QA 6: copy checks ===")
    r = run([PY, "tools/verify_copy.py", "wedding-binder-listing-copy.md"])
    log(r.stdout.strip())
    check("verify_copy.py passes", r.returncode == 0)
    dash = re.compile("[\\u2013\\u2014]")
    targets = glob.glob(os.path.join(L, "app", "*.js")) + glob.glob(os.path.join(L, "app", "*.html")) + glob.glob(os.path.join(L, "app", "*.css"))
    targets = [t for t in targets if not t.endswith(("fonts.js", "jspdf.umd.min.js"))]
    targets += [os.path.join(L, "package-src", "START-HERE.html"), os.path.join(L, "wedding-binder-listing-copy.md")]
    targets += glob.glob(os.path.join(L, "*.md")) + glob.glob(os.path.join(L, "tools", "*.py")) + glob.glob(os.path.join(L, "tools", "*.js"))
    bad = []
    for t in sorted(set(targets)):
        if dash.search(open(t, encoding="utf-8").read()):
            bad.append(os.path.relpath(t, L))
    pdfs = glob.glob(os.path.join(SAMPLES, "*.pdf")) + glob.glob(os.path.join(L, "binder", "*.pdf")) + \
        [os.path.join(L, "package-src", "Quick-Start-Guide.pdf")] + glob.glob(os.path.join(shots, "*.pdf"))
    for p in pdfs:
        if dash.search(text(p)):
            bad.append(os.path.relpath(p, L))
    check("em and en dash sweep: zero across %d text files and %d PDFs" % (len(set(targets)), len(pdfs)), not bad, bad)

    passed = sum(1 for _, c in results if c)
    log("\n=== SUMMARY: %d of %d checks passed ===" % (passed, len(results)))
    open(os.path.join(W, "qa-report.txt"), "w").write("\n".join(log_lines) + "\n")
    return 0 if passed == len(results) else 1


def text_pages(p, a, b):
    return subprocess.run(["pdftotext", "-f", str(a), "-l", str(b), "-layout", p, "-"], capture_output=True, text=True).stdout


if __name__ == "__main__":
    sys.exit(main())
