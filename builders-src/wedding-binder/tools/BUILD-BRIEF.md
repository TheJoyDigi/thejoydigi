# Build Brief: Wedding Day-Of Binder Builder (HavenHostKit)

You are building a launch package by FORKING the proven Memorial Program Builder app.
Fork source (copy, never modify the original): `../../memorial-builder-launch/`
New package root: this folder's parent, `../` (i.e. files/wedding-binder-launch/).
Study the memorial package first: app/ architecture (index.html, app.js, renderer.js,
book-data.js, fields-data.js, sample-data.js, fonts.js with embedded base64 fonts,
jspdf), tools/ (generate-book.js, simulate-buyer.js, build_package.py,
build_quickstart.py, build_listing_images.py, verify_copy.py), package-src/
(START-HERE.html, Quick-Start-Guide.pdf), COMPLIANCE-CHECK.md, LAUNCH-NOTES.md,
and its listing copy file. Mirror its structure, quality bar, and honesty rules.

DO NOT publish anything, create any Etsy listing, or deploy anywhere. Local files only.

## The product

"Wedding Day-Of Binder Builder": a fill-in web app (offline, file://, no account,
no gate, no access code) where a couple answers questions once and downloads:
1. A print-ready Wedding Day-Of Binder PDF, US Letter portrait, **54 pages**
   (must land inside 48 to 60), one page per sheet, stack-in-order printing.
2. A phone-friendly Day-Of Itinerary PDF, **8 pages**, narrow phone format
   (suggest 4.25 x 7.5 in pages), generated from the same answers: day-of
   timeline, key contacts, addresses, ceremony and reception essentials.
3. The buyer ZIP also ships a fillable-PDF fallback of the binder (see below).

Internal namespace: window.WDB. localStorage keys: wdb-v1, wdb-step.

### Binder page plan (54 pages, follow the research spec section 9.2)
1 Cover (couple names, wedding date, venue, monogram roundel; NO photo upload
  needed for this product: keep it typographic and elegant)
2 Welcome / how to use this binder
3 The wedding at a glance (names, date, ceremony venue + address, reception
  venue + address, officiant, wedding website, colors)
4 Countdown checklist: 12+ months out
5 Countdown checklist: 9 to 6 months out
6 Countdown checklist: 6 to 3 months out
7 Countdown checklist: 3 to 1 months out
8 Countdown checklist: final month
9 Countdown checklist: final week and day before
10 Budget at a glance (category totals table from budget entries)
11 Budget tracker: venue, catering, attire
12 Budget tracker: photo, video, music, flowers
13 Budget tracker: cake, rentals, stationery, gifts, other + payment due dates
14 Guest list A (rows from guest entries, name, side, party size, RSVP)
15 Guest list B (continued rows)
16 Guest list C (continued rows) + guest count summary
17 Seating chart: head table plan (visual table diagram page)
18 Seating chart: guest tables plan (visual page, tables as circles/boxes
    with names from seating entries)
19 Seating notes + place card checklist
20 Vendor directory 1 (venue, caterer, photographer: name, contact, phone,
    email, arrival time, balance due)
21 Vendor directory 2 (videographer, music/DJ/band, florist)
22 Vendor directory 3 (cake, rentals, officiant, transport, other)
23 Vendor payment schedule (due dates and balances from vendor entries)
24 Vendor wallet cards (printable cut-out cards, 4 per page, key contacts)
25 Wedding party: partner one side (names and roles from party entries)
26 Wedding party: partner two side
27 Family contacts and roles
28 Getting ready plan (where, when, who, what to bring)
29 Ceremony plan: order of the ceremony (rows from ceremony entries)
30 Ceremony plan: processional order and music cues
31 Ceremony plan: readings, vows notes, ring and license checklist
32 Reception plan: order of events (rows from reception entries)
33 Reception plan: music cues, first dance, parent dances, toasts
34 Reception plan: cake, bouquet, send-off, cleanup and pickup plan
35 Day-of timeline: morning (hour by hour rows from timeline entries)
36 Day-of timeline: ceremony window
37 Day-of timeline: reception window
38 Day-of timeline: end of night and next morning
39 Emergency contacts (one page, big type: coordinator, venue, maid of honor,
    best man, vendors on call)
40 Emergency kit checklist (sewing, first aid, beauty, backup plan items)
41 Rain and backup plan (couple's own plan text + weather checklist)
42 Photo shot list: must-have family groupings (checkbox rows)
43 Photo shot list: couple, party, and detail shots + photographer notes
44 Our vows: partner one (lined writing page, their vow text if typed)
45 Our vows: partner two
46 Speeches and toasts notes
47 Marriage license and legal checklist (documents, name change notes;
    guidance text must stay general, no legal advice, no jurisdiction rules
    stated by us; couple-entered text prints as typed)
48 Thank you tracker (gift, from, thank you sent checkbox rows)
49 Honeymoon plan (destination, flights, hotel from honeymoon entries)
50 Honeymoon packing and documents checklist
51 Notes page one (lined)
52 Notes page two (lined)
53 After the wedding checklist (returns, preservation, reviews, name change)
54 Back cover (names, date, monogram, "made with the Wedding Day-Of Binder
    Builder by HavenHostKit" small line)

Checklist pages: fixed, genuinely useful checklist items written by us
(about 10 to 14 per page, checkbox squares). Timeline, ceremony, reception,
guest, budget, vendor, party, seating, thanks pages render from repeatable
entry fields with sensible bracket-placeholder fallbacks when empty, exactly
like the memorial renderer's From-blocks. Long lists must paginate across
their allotted pages without overflowing: cap rendered rows per page and
note the cap in field help.

### Fields and steps (one topic per screen, essentials first)
Steps: Look (theme + cover choice), The couple (names x2, date, website,
colors), Venues (ceremony + reception name/address), Countdown is fixed (no
fields), Budget (repeatable: category, item, estimated, actual, paid),
Guests (repeatable: name, side, party size, RSVP status), Seating
(repeatable: table name, guests at table as text), Vendors (repeatable:
role, name, contact, phone, email, arrival, balance, due date),
Wedding party (repeatable: name, role, side, phone), Ceremony (repeatable
order rows: part, who, music cue), Reception (repeatable order rows),
Timeline (repeatable: time, event, who, where), Emergency (coordinator name
and phone, venue phone, two key contacts, kit notes), Photos (shot list
extras text), Vows (two text areas), Honeymoon (destination, flight text,
hotel text), Finish (download binder, download phone itinerary, download
both). Only the two names are required. Autosave. A "See a sample binder"
button fills fictional sample data, every value clearly from the sample
couple (see sample data below). Confetti IS appropriate on the finish screen
for this product (it is a wedding, restore the fork's original celebratory
finish if the memorial fork removed it; keep it tasteful).

### Design: the highest bar yet
Wedding is design-led. Direction: modern editorial elegance. Serif display:
Fraunces (already embedded). Body: Inter (already embedded). Accent script
feel via Fraunces italic for names and kickers (no new font files unless you
embed them the same base64 way; prefer reusing the two embedded families).
Themes (3): 
- Ivory and Gold: cream paper #FBF8F3, ink #2E2A26, gold #B08D4F, blush line #E5D9C8
- Sage Garden: paper #F7F8F4, ink #26332A, sage #7D8F76, soft gold #B49B67
- Modern Noir: paper #FAFAF8, ink #17181C, charcoal #3A3D45, champagne #C2A878
Covers (2): Arch (names inside a thin double arch frame, date below) and
Monogram (two-initial roundel in a double ring, names beneath). Generous
white space, hairline rules, small caps kickers, page numbers, couple names
in the footer of content pages. It must look like a designed stationery
product, not a form printout. Read rendered pages as images and iterate on
collisions, overflow, and spacing like the memorial build did.

### Sample data (fictional couple, used in samples and listing images)
Maya Chen and Jordan Ellis, Saturday, June 12, 2027, ceremony at The Rosewood
Barn, 4820 Vineyard Lane, Napa, CA; reception same venue. Photographer:
Harper Lane Photography. Coordinator: Priya Nair. Every sample value must be
from this fictional wedding; listing images show this couple's data.

### Fillable PDF fallback + door product
- `binder/wedding-day-of-binder-fill-in.pdf`: the same 54-page binder
  generated with all fields empty (bracket placeholders), WITH real PDF form
  fields on the key fill-in spots (names, date, venues, contacts, timeline
  rows, budget rows) using the shop's established fillable approach (see
  files/new-shop/publish-package/build_fillable.py patterns: pypdf form
  fields, linked same-name fields where the same value repeats). Target:
  a genuinely fillable PDF, page count 54. If full form-field coverage of
  every row proves impractical, cover the structured pages (3, 10 to 13,
  20 to 23, 27, 35 to 39, 49) and state coverage honestly in the notes.
- Door product: `binder/day-of-timeline-emergency-pack.pdf`: binder pages
  35 to 41 content (4 timeline pages + emergency contacts + emergency kit +
  backup plan) as a standalone 7-page fillable PDF, priced separately
  ($12.99 list / $7.99 sale). Generated from the same renderer with
  placeholders, form fields on timeline and contacts.

### Listing images (2700x2025, built by script from REAL output)
Folder `listing-images/`, files wdb-1-hero.png ... wdb-8-*.png:
1 Hero: finished binder pages fanned/open look composed from real rendered
   pages (cover + timeline page visible) with the phone itinerary page beside,
   overlay text: "Answer a few questions. Get your finished Day-Of Binder."
   and "54 pages, personalised with your details". Elegant, thumbnail-legible.
2 The builder form itself: real app screenshot, 3 fields filled with sample
   data, overlay "Not another Canva file. You answer, it builds."
3 Contents spread: real contents/checklist pages grid, overlay page count
   and section names.
4 Seating chart + timeline zoom: real pages 17/18 and 35 cropped readable,
   overlay "Seating, timeline, vendors, budget, all in one binder".
5 What you need card: designed card from real elements: "No Canva. No
   software to install. Works offline. Print at home or any copy shop.
   US Letter + phone itinerary included."
6 Comparison: our finished 54-page personalised binder vs "500-page Canva
   bundle you fill in by hand" (text comparison built from our real cover,
   no competitor images or names).
7 Sample finished page: real timeline page with Maya and Jordan's data at
   readable size, overlay "A sample page, made from the sample wedding".
8 The phone itinerary: real phone-format pages composed tall, overlay
   "The day-of itinerary, sized for your phone".

### Listing copy (wedding-binder-listing-copy.md)
Mirror memorial-listing-copy.md structure for TWO listings (builder $49.99
list / $29.99 sale; door pack $12.99 list / $7.99 sale). Builder title must
front-load format and head terms, 140 chars max, from: wedding planner,
wedding day binder, wedding day of binder template, wedding itinerary
template, wedding timeline template, wedding seating chart template, wedding
budget planner, wedding checklist printable, digital wedding planner, day of
coordinator binder. Exactly 13 tags per listing, each 20 chars or fewer,
verified by a verify_copy.py fork. Description: honest, warm, specific:
what it does, 54 pages contents list, how it works, how it prints (single
sheets, stack in order, not a folded booklet), no Canva, offline, one time
price, sample button, privacy (runs on your device). FAQ at least 8 Q&As
(how long, not technical, can I redo for changes, printing, A4 question:
answer honestly that the binder is US Letter and prints on A4 with margins
set to fit, or include an A4 note; do not claim an A4 edition unless built).
Door copy must state plainly it is the timeline and emergency section only
and does not include the builder.

### Package
tools/build_package.py assembles `wedding-day-of-binder-builder.zip`:
root folder `Wedding-Day-Of-Binder-Builder/` with START-HERE.html (fork the
memorial one, wedding wording, mentions both downloads and the fillable
fallback), Quick-Start-Guide.pdf (1 page, this design system, via
build_quickstart.py fork), app/ (production app, gate-free: assert no gate
files or code), and `Fillable-Binder/wedding-day-of-binder-fill-in.pdf`.
Follow the memorial package layout.

### QA (all required, record honestly in LAUNCH-NOTES.md)
1. Buyer simulation fork (simulate-buyer.js): unzip the shipped ZIP to a
   clean folder, drive real headless Chrome over CDP on file:// with a fresh
   profile: fill the full flow with the sample couple PLUS extra entries
   (at least 12 guests, 6 vendors, 10 timeline rows), download BOTH PDFs
   through the real buttons, reload and confirm persistence. Target 21+
   checks, zero console errors. Run it against the final ZIP.
2. Verify downloaded binder outside the browser: page count 54, US Letter,
   sample values present (both names, date, venue, photographer, timeline
   entries, seating names). Phone itinerary: 8 pages, phone page size,
   names/date/timeline present.
3. Generation matrix: all 3 themes x both covers render 54 pages; empty
   data renders 54 pages with placeholders; door pack 7 pages.
4. Fillable PDF check: open with pypdf, count form fields, confirm fields
   exist on the structured pages and same-name fields link.
5. Visual pass: render and READ at least: both covers, at a glance,
   checklist, budget, seating visual, timeline, emergency, vows, back cover,
   phone itinerary page, quick start, listing images 1, 2, 4, 7. Fix every
   collision/overflow you see and note fixes.
6. Copy checks: verify_copy.py passes; em dash and en dash sweep = ZERO
   across app sources, START-HERE, quick start text, sample PDFs' extracted
   text, listing copy, and these docs. Use hyphens (-) only.
7. COMPLIANCE-CHECK.md in the memorial format: claim-by-claim table against
   what the files actually do, plus a human eyeball list (design read by
   Long is item 1; real printer test; Etsy wedding category and policy
   check; A4 wording; legal checklist page wording read). Never claim human
   review happened.

### Deliverables in ../ (package root)
app/, binder/ (fill-in + door PDFs), package-src/, listing-images/ (8),
wedding-day-of-binder-builder.zip, wedding-binder-listing-copy.md,
COMPLIANCE-CHECK.md, LAUNCH-NOTES.md (build summary: what was built, design
direction, QA counts, honest shortfalls), tools/ (all build/sim scripts),
work/ (QA artifacts: sample PDFs, screenshots, simulation download).

Work autonomously. Fix what fails. If a spec item proves impractical, do the
closest honest version and record the deviation in LAUNCH-NOTES.md.
