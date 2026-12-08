# Wedding Day-Of Binder Builder: Compliance Check

Scope: the buyer ZIP (builder app, START-HERE.html, Quick-Start-Guide.pdf, the fillable binder), the door product (day-of-timeline-emergency-pack.pdf), the eight listing images, and the listing copy for both listings. Standard: every claim in the copy must be true of the delivered files, verified by running them, and nothing may overstate what was built. This is a self-check by the build system. It is NOT a human review, and none is claimed anywhere in the product, the copy, or these notes. The human eyeball list at the end is still open. No em dashes or en dashes in any produced text (verified by sweep, below). Nothing was published, listed, or deployed.

## Claim by claim, against what the files actually do

| Claim (where it appears) | What the files do | Verified by |
|---|---|---|
| "54 page Wedding Day-Of Binder" (title area, description, START-HERE, Quick Start, image 1, app finish screen) | Every generated binder is exactly 54 pages: all 3 themes x 2 covers with sample data, the empty edition, and the buyer simulation's own download. | pdfinfo in tools/run_qa.py (QA 3 and QA 2) |
| "US Letter, one page per sheet; not a folded booklet" (description, FAQ, START-HERE, Quick Start, app) | Pages are 612 x 792 pt (8.5 x 11 in). No imposition or booklet layout exists and none is claimed. | pdfinfo page size |
| "8 page phone itinerary, 4.25 x 7.5 in" (description, FAQ, image 8, START-HERE, Quick Start) | generateItinerary makes 8 pages at 306 x 540 pt with sample data and with empty data, and the buyer's downloaded itinerary is the same. | pdfinfo (QA 2, QA 3) |
| "Type each detail once and it appears everywhere it belongs" | Simple fields substitute into every [Placeholder] that maps to them; repeatable rows feed every page that uses them (vendors feed the directory, payment schedule, budget dues, wallet cards, emergency page, phone contacts; timeline feeds four binder pages and four phone pages). | sample binder text checks (QA 3), buyer download text checks (QA 2) |
| "Only your two names are needed" | The couple step blocks Next until both names exist; every other field and list can be empty, and the empty edition still renders 54 pages. | buyer simulation check "names are required"; empty-data matrix |
| "Three styles, two covers" (description, image 3, START-HERE) | Ivory and Gold, Sage Garden, Modern Noir; Arch and Monogram. All six combinations generate 54 pages. | matrix (QA 3); simulation counts 3 theme cards and 2 cover cards |
| "See a sample binder" fills a fictional couple | The sample button loads Maya Chen and Jordan Ellis (all values fictional: 555-01xx phone numbers, example.com emails, invented vendors and venue, public domain or invented song titles). | buyer simulation check "sample button loads Maya Chen and Jordan Ellis" |
| "No Canva, nothing to install, works offline, no account" (images 2 and 5, description, FAQ) | The app is static files opened from file:// with local fonts and a local PDF library. The simulation ran it from the unzipped ZIP on file:// with a fresh profile and no server. | buyer simulation (QA 1) |
| "Your answers never leave your device" (description, FAQ, START-HERE, Quick Start, app) | App sources contain no fetch, XMLHttpRequest, sendBeacon, WebSocket, or external URL. build_package.py asserts this before writing the ZIP. Answers live in localStorage (keys wdb-v1, wdb-step). | build_package.py gate-free and network assertion |
| "No gate, no access code" (brief requirement) | No gate files, no access code, unlock, license key, or activation code anywhere in the app; the downloads are always available. | build_package.py assertion; simulation check "no gate or access code" |
| "Answers save as you go; change and download again any time" | Autosave on every input; reload restores answers, all repeatable rows, theme, cover, and the current step. | simulation checks "answers persist after reload", "repeatable rows persist", "reload resumes on the finish screen" |
| Row limits: "72 guest list rows, 18 vendors, 19 rows for each part of the day" (FAQ) | Renderer caps (window.WDB.CAPS): guests 72, vendors 18, timeline 19 per part, party 19 per side, reception 20, ceremony 14, gifts 22, budget 44 (per category shares), guest tables 9 on the visual plan (more print as a list). The app shows "N of cap" and disables Add at the cap; field help states the cap. Rows past a cap never overflow a page. | QA cap comparison: rendered field rows per page equal the caps (guest 72, timeline 19 x 4) |
| "Also included: a fillable PDF" with typeable fields on names, dates, venues, contacts, budget, guest and timeline rows, vendor cards, notes, and tick boxes on checklists | Fillable-Binder/wedding-day-of-binder-fill-in.pdf: 54 pages, real AcroForm fields on 52 of 54 pages (the two without fields are the welcome and back cover). Same-name fields link where a value repeats (names, date, venues, coordinator, officiant, venue phone, etc.). | tools/check_fillable.py with pypdf (QA 4): field counts, every structured page (3, 10 to 13, 20 to 23, 27, 35 to 39, 49) has fields, linked kids counted, pypdf fill round trip |
| Door: "7 page fillable PDF, timeline and emergency section only, does not include the builder" | binder/day-of-timeline-emergency-pack.pdf: binder pages 35 to 41 rendered alone, renumbered 1 to 7, form fields on every page (timeline rows, contacts, kit and weather tick boxes, notes). The copy says plainly it is not the builder. | QA 4 door check |
| Door: "19 rows on each timeline page, 76 in all" | Each door timeline page renders 19 rows, each with 4 fields. | spot map row counts |
| A4 answer: "designed for US Letter; prints on A4 with Fit to page; no separate A4 edition" | True: there is no A4 edition, and the copy does not claim one. The scaling note is general printer guidance, not a tested A4 print (see eyeball list). | reading |
| Listing images "from real output" | Every page, phone screen, and app screen in the images is a render of a PDF the shipped renderer made, or a screenshot of the shipped app (tools/build_listing_images.py, tools/shoot_app.js). The comparison image draws blank generic sheets for the bundle side: no competitor images, names, or numbers, plus a line saying it is a general comparison. No price in any image. | build scripts; visual read |
| Titles and tags | Builder title 128 characters, door title 131; exactly 13 tags each, every tag 20 characters or fewer, no duplicates; builder title front-loads "wedding planner". | tools/verify_copy.py |
| No invented stats, reviews, sales counts, scarcity, or urgency | None anywhere in copy, images, app, or guides (checked by reading). | reading |
| Em and en dashes | Zero in app sources, START-HERE, Quick Start text, every generated sample, fill-in, door, and buyer-download PDF's extracted text, the listing copy, these docs, and the tools. | QA 6 dash sweep in run_qa.py |

## The legal checklist page, by design

Page 47 (Marriage license and paperwork) stays general on purpose. Its fixed text says that rules differ by place and change, and tells the couple to ask the office that issues licenses where they are marrying and follow what that office tells them. The checklist items are questions to ask and errands to run (which office, which documents, any waiting period, witnesses, who signs and returns the license, certified copies). It states no waiting periods, fees, document lists, deadlines, or name change rules for any place, and gives no legal advice. The countdown items about the license are phrased the same way ("find out what the marriage license office asks of you"). The after-the-wedding item reads "Start any name change you have chosen, one account at a time." The couple's own license notes print exactly as typed (the sample couple's note is clearly their own appointment detail).

## Inclusive by default

The binder never assumes a bride and a groom: it says partner one and partner two in the app, and uses the couple's first names on the pages ("Maya's side", "Jordan's vows"). Role names (maid of honor, best man) come only from what the couple types. The fixed checklists avoid gendered attire terms.

## Human eyeball list (not yet reviewed by a human)

1. **Design read by Long.** The design bar for this product is the highest yet. Every page was rendered and read by the build system (see LAUNCH-NOTES), but a human design read of the full binder in all three themes, both covers, the phone itinerary, the app, and the eight listing images is the first item before anything goes live.
2. **Real printer test.** Print the full sample binder single sided on a home printer and at a copy shop: margins, the gold and sage hairlines, the light tint fills, checkbox legibility, and the wallet card cut size (3.5 x 2.45 in). Print the phone itinerary on a phone screen and paper. Only on-screen renders have been checked.
3. **Etsy wedding category and policy check.** Confirm the listing category and attributes for a digital wedding planner, that a browser app delivered in a ZIP is acceptable as a digital download in this category, and the shop's placement for the two listings.
4. **A4 wording.** The FAQ says the binder prints on A4 with Fit to page. That is standard printer behavior but has not been test printed on A4 here; confirm the wording or test it.
5. **Legal checklist page wording read.** A human should read page 47, the license items on pages 6 and 7, and the after-the-wedding page, and confirm nothing reads as legal advice or a rule for any place.
6. **Sample data read.** Confirm the fictional sample couple, vendors, guests, venue, and the invented song and band names read as clearly fictional and contain no real business by accident.
7. **Fillable PDF in real readers.** The fillable PDFs were checked with pypdf and rendered with poppler. Open them in Adobe Acrobat Reader, macOS Preview, and Chrome's viewer, type into linked fields, and tick boxes, before launch.
8. **Download both in a desktop browser.** In some browsers the "Download both" button triggers a one-time "allow multiple downloads" prompt. The separate buttons always work. A human should click through once in Chrome, Safari, and Firefox.

## Files this check covers

- wedding-day-of-binder-builder.zip: START-HERE.html, Quick-Start-Guide.pdf, app/ (9 code and data files plus 9 font files), Fillable-Binder/wedding-day-of-binder-fill-in.pdf.
- binder/day-of-timeline-emergency-pack.pdf: the door product.
- binder/wedding-day-of-binder-fill-in.pdf: the fillable fallback (also inside the ZIP).
- listing-images/wdb-1-hero.png through wdb-8-phone-itinerary.png.
- wedding-binder-listing-copy.md: both listings.
