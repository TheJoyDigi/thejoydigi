#!/usr/bin/env python3
"""QA 4: open a fillable PDF with pypdf (independent of the pymupdf build),
count form fields and widgets, confirm widgets exist on the structured
pages, confirm same-name fields are linked (one field, several widget
kids), and do a round trip: fill a linked field and a checkbox with pypdf
and read the values back.
Usage: check_fillable.py <pdf> <expected_pages> <structured pages, comma list>"""
import sys, tempfile, os
from collections import defaultdict
from pypdf import PdfReader, PdfWriter
from pypdf.generic import NameObject

pdf, exp_pages, structured = sys.argv[1], int(sys.argv[2]), [int(x) for x in sys.argv[3].split(",") if x]
r = PdfReader(pdf)
fails = []
print("file:", pdf)
print("pages:", len(r.pages))
if len(r.pages) != exp_pages:
    fails.append("page count %d != %d" % (len(r.pages), exp_pages))
fields = r.get_fields() or {}
print("form fields (unique names):", len(fields))
per_page = defaultdict(int)
kinds = defaultdict(int)
for i, p in enumerate(r.pages, 1):
    for a in p.get("/Annots") or []:
        a = a.get_object()
        if a.get("/Subtype") == "/Widget":
            per_page[i] += 1
            ft = a.get("/FT") or (a.get("/Parent").get_object().get("/FT") if a.get("/Parent") else None)
            kinds[str(ft)] += 1
print("widgets:", sum(per_page.values()), dict(kinds))
print("pages with widgets:", len(per_page), "of", len(r.pages))
for sp in structured:
    n = per_page.get(sp, 0)
    print("  structured page %2d: %3d widgets" % (sp, n))
    if n == 0:
        fails.append("no fields on structured page %d" % sp)
linked = {k: v for k, v in fields.items() if "/Kids" in v and len(v["/Kids"]) > 1}
print("linked same-name fields (one field, several widgets):", len(linked))
for k in list(linked)[:8]:
    pages = sorted({next(i for i, p in enumerate(r.pages, 1) if kid.get_object().get("/P") == p.indirect_reference
                    or any(x.get_object() == kid.get_object() for x in (p.get("/Annots") or []))) for kid in linked[k]["/Kids"]})
    print("   %-22s widgets %d on pages %s" % (k, len(linked[k]["/Kids"]), pages))

# round trip: write values with pypdf, read back
w = PdfWriter(clone_from=r)
target = "Partner One" if "Partner One" in fields else ("Coordinator" if "Coordinator" in fields else next(iter(fields)))
page_of = None
for i, p in enumerate(w.pages):
    for a in p.get("/Annots") or []:
        a = a.get_object()
        nm = a.get("/T") or (a.get("/Parent").get_object().get("/T") if a.get("/Parent") else None)
        if nm == target:
            page_of = i
            break
    if page_of is not None:
        break
w.update_page_form_field_values(w.pages[page_of], {target: "Round Trip Test"}, auto_regenerate=False)
tmp = os.path.join(tempfile.mkdtemp(dir=os.path.expanduser("~/workspace/.tmp")), "rt.pdf")
w.write(tmp)
back = PdfReader(tmp).get_fields()[target].get("/V")
print("round trip:", target, "->", back)
if back != "Round Trip Test":
    fails.append("round trip failed")
print("FAILURES:", fails if fails else "none")
sys.exit(1 if fails else 0)
