# Wedding Day-Of Binder Builder: Launch Notes

Launch-grade package, built 2026-11-29 to 2026-11-30 by forking the Memorial Program Builder launch app (`../memorial-builder-launch/`, copied, never modified). Nothing is published, no listing was created, and nothing was deployed anywhere. Shop placement for the two future Etsy listings is a separate decision, still open.

## What is in this folder

- `wedding-day-of-binder-builder.zip` (924,775 bytes, 21 files): the buyer package. One root folder, `Wedding-Day-Of-Binder-Builder/`, holding `START-HERE.html`, `Quick-Start-Guide.pdf` (1 page), `app/` (9 code and data files plus 9 font files), and `Fillable-Binder/wedding-day-of-binder-fill-in.pdf`. Built by `tools/build_package.py`, which asserts the app is gate-free and makes no network calls before writing the ZIP.
- `app/`: the production app the ZIP is built from (namespace `window.WDB`, localStorage keys `wdb-v1` and `wdb-step`).
- `binder/wedding-day-of-binder-fill-in.pdf` (54 pages, fillable): the fallback that ships in the ZIP.
- `binder/day-of-timeline-emergency-pack.pdf` (7 pages, fillable): the $12.99 list / $7.99 sale door product.
- `listing-images/wdb-1-hero.png` to `wdb-8-phone-itinerary.png`: eight images, 2700x2025, built from real output. `listing-images/door/door-1-hero.png` to `door-3-detail.png`: three door product images from the shipped door PDF.
- `DESIGN-POLISH.md`: the design critique and polish pass (2026-11-30), with findings, changes, before and after per image, and QA.
- `wedding-binder-listing-copy.md`: both listings ($49.99 list / $29.99 sale builder; $12.99 / $7.99 door).
- `COMPLIANCE-CHECK.md`: claim-by-claim check and the human eyeball list.
- `package-src/`: START-HERE.html and Quick-Start-Guide.pdf.
- `tools/`: generate-book.js (headless generator), simulate-buyer.js (CDP buyer simulation), shoot_app.js (app screenshots), build_fillable.py, check_fillable.py, build_quickstart.py, build_package.py, build_listing_images.py, verify_copy.py, qa_sheet.py (render and tile pages for reading), run_qa.py (builds everything and runs the whole suite).
- `work/`: QA artifacts. `work/samples/` (all six theme and cover sample binders, sample and empty itineraries, the fill-in and door base PDFs with their field spot maps), `work/sim/` (the buyer simulation's downloaded binder and itinerary, and app screenshots), `work/shots/` (listing screenshots), `work/qa/` (visual pass renders), `work/qa-report.txt` (the last full QA run).

## The product

A fill-in web app that runs offline from file://, with no account, no gate, and no access code. The couple answers one topic per screen and downloads:

1. **The binder:** 54 pages, US Letter portrait, one page per sheet, stacked in order. The page plan follows the brief exactly, from the cover (1) to the back cover (54), with the "made with the Wedding Day-Of Binder Builder by HavenHostKit" line on the back.
2. **The phone itinerary:** 8 pages at 4.25 x 7.5 in: cover, the day at a glance, the four timeline parts, ceremony and reception essentials, and key contacts.
3. **The fillable fallback** inside the ZIP.

18 screens: look, the couple, venues, countdown (fixed, no fields), budget, guests, seating, vendors, wedding party, ceremony, reception, timeline, emergency, photos, vows, honeymoon, thank yous, finish. Only the two names are required. Repeatable lists (budget, guests, seating, vendors, party, ceremony, reception, timeline, gifts) are edited as rows with Add and Remove, show "N of cap print", and stop at the cap. Confetti plays on the finish screen in the theme's own colors, short and soft, and is skipped under reduced motion.

## Design direction

Modern editorial elegance. Fraunces for display (with Fraunces italic in the accent color for the second half of each headline, names, and kickers) and Inter for body, both reused from the fork's embedded base64 fonts; Cormorant and Montserrat were dropped, which trimmed fonts.js from 670 KB to 476 KB. Three themes with the brief's exact colors (Ivory and Gold, Sage Garden, Modern Noir), each with a darker accent text tone so small gold or sage type stays legible. Two covers built as vector scenes that render identically to the PDF and to SVG in the app: Arch (names inside a thin double arch with a small diamond at the apex) and Monogram (two initials and an italic ampersand in a double ring, names beneath, a hairline frame). Content pages share one chrome: a letterspaced small caps kicker, a 30pt headline, a hairline rule with a short accent bar, generous margins, and a footer with the couple's first names in italic, the section name in small caps, and the page number.

## Deviations from the brief, recorded honestly

- **Fields added beyond the brief's list:** ceremony and reception start times, where each partner gets ready, a total budget, seating notes, a processional order, readings, marriage license notes (printed exactly as typed), reception extras (first dance, parent dances, toasts, last dance, send-off, cleanup plan), photographer notes, speech notes, travel dates and plans, and the contact role for each key contact. Each feeds a page the brief describes.
- **Timeline rows carry a "Part of day" choice** (Morning, Ceremony, Reception, End of night). Splitting rows into the four timeline pages by parsing free-typed times was too fragile, so each row says which page it belongs on. Rows sort by time within a part when every time in that part reads like 9:30 AM; otherwise they keep the order typed.
- **Wedding party "side" has a third option, Family**, which feeds page 27 (family contacts and roles).
- **A "Thank yous" step was added** (gift, from, note sent) so the thank you tracker renders from entries as the brief asks for that page; it was not in the brief's step list.
- **The fillable PDF covers far more than the structured minimum:** 2,160 widgets (1,829 one-line text fields, 17 multi-line note fields, 314 tick boxes) on 52 of 54 pages. Only page 2 (welcome) and page 54 (back cover) have none. 18 field names are linked across pages because the same value repeats there (both names, wedding date, ceremony and reception venue and address, officiant, officiant phone, coordinator, photographer, website, colors, getting ready places, venue phone, destination, send-off). The fields are placed from a spot map the renderer records while drawing, rather than guessed from extracted text as the welcome book build did. The door pack has 379 widgets on all 7 pages.
- **A4:** no A4 edition was built. The copy says the binder is US Letter and prints on A4 with Fit to page, and says there is no separate A4 edition.

## QA results (from the last full run, work/qa-report.txt)

`tools/run_qa.py` rebuilds every output from source and then checks it: **48 of 48 checks passed.**

1. **Buyer simulation against the final ZIP: 35 of 35, zero console errors, zero exceptions.** The ZIP was unzipped to a clean folder and driven in real headless Chrome (chrome-headless-shell, Chrome for Testing) over CDP on file://, with a fresh profile. The run opened START-HERE, followed its button into the app, confirmed 3 themes, 2 covers, the sample button, and no gate, picked Sage Garden and Monogram, confirmed Next is blocked without both names, then typed the sample couple through the real inputs and added rows with the real Add buttons: 3 budget items, 14 guests, 3 tables, 7 vendors, 3 party members, 3 ceremony parts, 2 reception events, 12 timeline rows, and a gift. On the finish screen it confirmed confetti, downloaded the binder and the phone itinerary through their own buttons, reloaded and confirmed persistence (names, date, theme, cover, all row counts, and the resume step), then pressed the sample button and confirmed it loads Maya Chen and Jordan Ellis.
2. **Downloads verified outside the browser:** the binder is 54 pages, US Letter, and contains both names, the date, the venue, the photographer, timeline entries, guest names, and the seating names on the seating pages. The itinerary is 8 pages at 306 x 540 pt with the names, date, timeline rows, and coordinator number.
3. **Generation matrix:** all 6 theme and cover combinations render 54 pages, US Letter. Empty data renders 54 pages with bracket placeholders and no sample values leaking in. The door pack is 7 pages. Both itineraries (sample and empty) are 8 pages. The sample binder's text contains every key sample value and no unfilled couple placeholders.
4. **Fillable checks (pypdf, independent of the pymupdf build):** the binder has 54 pages, 2,135 unique field names, 2,160 widgets, and fields on every structured page (3, 10 to 13, 20 to 23, 27, 35 to 39, 49). 18 linked fields were checked as one field with several widget kids, and a pypdf fill and read-back round trip succeeded. The door pack has 7 pages, fields on all 7, and a successful round trip. A guard checks that every cross-page link is an intended shared value.
5. **Visual pass (rendered and read):** all 54 pages of the Ivory and Gold Arch sample as contact sheets, all 54 pages of the empty edition, the Sage Monogram cover, at a glance, guest tables, and morning timeline, the Noir Arch cover and emergency page, the back cover, all 8 itinerary pages, the fillable cover and at a glance (with fields drawn), the Quick Start Guide, the app (look, couple form, guests, timeline, finish), and listing images 1 to 8, with 1, 2, 4, and 7 also read at full size. Fixes made from the visual pass:
   - The wallet "Key contacts" card listed the maid of honor and best man twice (once as key contacts). It now de-duplicates and fills spare rows with the photographer and officiant. A "More numbers to keep handy" write-in table now uses the empty lower half of the page.
   - The rain page printed bracket placeholders in a finished binder for rows no field feeds. They now print only in the empty edition.
   - The emergency kit's bottom two groups started at different heights. They are now aligned.
   - The time column truncated "Sunday 10:00 AM". It is now wider, with a smaller minimum size.
   - On the empty edition cover, "[Partner One]" wrapped to two lines. Placeholder names now stay on one line.
   - A placeholder followed by a comma printed with a stray space ("[One] ,"). A follow-up fix then dropped a needed space ("with[One]"). Token gluing was fixed and the text verified.
   - The footer's italic ampersand read like a dollar sign at 9pt, so the footer now says "Maya and Jordan". The at a glance page uses "and" too, and its label column is now uniform.
   - The phone contacts page listed the venue twice. It now de-duplicates by phone number.
   - Fillable fields on the cream paper showed a faint lighter box, because jsPDF writes colors with 2 decimals and the fields used 3. Fixed to match exactly (pixel-verified).
   - App: confetti kept falling after leaving the finish screen, and some row editors wrapped badly (the timeline's Where column alone on a second line, clipped selects). Spans were rebalanced.
   - Listing images: the hero's timeline page covered the cover names, the comparison text touched its box, the headline rule cut italic descenders, and image 4 was too small to read. All fixed.
6. **Copy checks:** verify_copy.py passes. Builder title 128 characters, front-loading "wedding planner". Door title 131. Exactly 13 tags each, all 20 characters or fewer, no duplicates. The em and en dash sweep found zero across 23 text files (app sources, START-HERE, listing copy, these docs, tools) and the extracted text of 15 PDFs (all samples, the fill-in and door PDFs, the quick start, and the buyer downloads). The sweep caught two real cases during the build: literal dash characters that had slipped into a regex in renderer.js and in run_qa.py. Both were replaced with escape sequences.
7. **COMPLIANCE-CHECK.md** has the claim-by-claim table and the human eyeball list.

Two QA bugs worth knowing about, both caught by the suite and fixed:
- **Copy overstated the rows.** The listing copy first said 21 timeline rows per part; the renderer prints 19. The copy now says 19.
- **Accidental field links.** The timeline and reception order fields shared names ("Reception 1 Time" on pages 32 and 37), so typing on one page would have filled the other. The timeline fields now have their own prefix, and the linked-field guard keeps it that way.

## Honest shortfalls and remaining risks

- **No human has reviewed anything.** The eyeball list in COMPLIANCE-CHECK.md is open; item 1 is Long's design read.
- **No real printer test**, and no A4 print test.
- **The fillable PDFs were tested with pypdf and poppler only.** They have not yet been opened in Acrobat Reader, macOS Preview, or Chrome's PDF viewer. Field appearances are hand-built in Inter (WDInter) like the welcome book build; how a reader regenerates appearances after typing can vary.
- **Download both** fires two downloads in a row; some desktop browsers ask once to allow multiple downloads. The separate buttons are unaffected, and the simulation used them.
- **Caps are fixed per page.** Past a cap, rows stay saved in the builder but do not print (guest counts and budget totals still include them, and the pages say so). The caps are stated in the field help and the FAQ.
- **localStorage on file://** behaves as in the memorial build: it persists in normal windows (verified by the simulation's reload), and private windows may clear it. START-HERE says to use a normal window.
- **Inherited cosmetic quirk:** pdftotext prints "Unknown character collection" warnings for the subset fonts. Text extracts correctly.
- **The phone itinerary timeline** shows up to 11 rows per part and then notes how many more are on the binder page.

## Remaining human steps

1. Work through the eyeball list in COMPLIANCE-CHECK.md (design read, printer test, Etsy category and policy, A4 wording, legal page read, sample data read, fillable PDF in real readers, Download both in desktop browsers).
2. Decide shop placement, then create the two listings from `wedding-binder-listing-copy.md`: the builder uses `listing-images/wdb-*.png`, the door uses `listing-images/door/` (3 images built 2026-11-30 from the door PDF; the eight builder images do not fit the door listing).
3. A 30-second human open of `app/index.html` in a desktop browser as a final sanity check.
