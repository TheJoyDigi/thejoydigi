# DESIGN-POLISH: Wedding Day-Of Binder Builder

Design critique and improvement pass, 2026-11-30. Nothing was published, listed, or deployed.

**What was read:** all 8 listing images at full size (2700x2025), plus a 340px thumbnail sheet of the whole set (roughly Etsy search size). From the binder: the Arch cover (Ivory, Noir), the Monogram cover (Sage), and the at a glance (p3), guest tables (p18), morning timeline (p35), emergency (p39), and vows (p44) pages. All 7 door pack pages. The app's couple screen.

**Judged against:** research spec section 9.2 (`report-appendix-technical-and-decision.md`), which asks for:
- Image 1: the finished binder plus a phone, names and date visible, with the overlay "Answer a few questions, get your finished Day-Of Binder PDF, 54 pages".
- Image 2: proof that this is not a Canva file, shown with 3 fields filled.
- Image 4: pages readable at thumbnail size.
- Image 5: says US Letter plus A4.
- All images show actual output.

**Also judged against wedding stationery standards:** hierarchy, whitespace, type scale, thumbnail legibility, and elegance.

**Marks:** **keep** = right as it was. **fix** = a problem that has now been fixed (each fix is marked done below). **improved** = it worked, but was made stronger.

The v1 images and script are backed up in `work/polish/listing-images-v1/` and `work/polish/build_listing_images.v1.py` for before and after comparison.

---

## 1. Findings

### System-wide (all listing images)
| # | Finding | Mark |
|---|---|---|
| S1 | The palette (cream canvas, Fraunces display with an italic gold second half, a short gold rule, Inter body, an italic brandmark) is consistent, quiet, and reads as wedding stationery. | keep |
| S2 | **Dead vertical bands.** Images 1, 2, 4 and 8 had 250 to 480px empty strips between the headline and the art, or under the art. That wastes thumbnail area and makes the art smaller than it needs to be. | fix (done) |
| S3 | **Thumbnail crop risk.** Headlines on 1 and 7 ran almost edge to edge (x 115 to 1885 of 2000 shown). Any Etsy crop tighter than 4:3 would clip them. All headlines now auto-fit inside x 200 to 2500 (the `SAFE_W` cap). | fix (done) |
| S4 | **Page 35 overused.** The morning timeline appeared in images 1, 4, 6 and 7, so the set felt thinner than 54 pages. p35 now appears only in image 4 and the contents grid. The cover and the at a glance page recur on purpose (images 1, 5, 6, 7), because they carry the names and date. | fix (done) |
| S5 | The heavy black pill labels on the hero were the loudest thing on the canvas. That is wrong for an ivory and gold product. They were replaced with quiet letterspaced captions. | improved |

### Image 1: hero
| # | Finding | Mark |
|---|---|---|
| 1a | Spec: the art should be a finished binder. v1 showed loose sheets on a flat canvas, which does not read as a binder at thumbnail size. | fix (done) |
| 1b | The timeline sheet sat behind the cover, and its headline was cut to "ng". It looked like a layering mistake. | fix (done) |
| 1c | Spec overlay: "54 pages" was only a small subline, about 7px at thumbnail size. | fix (done) |
| 1d | Names and date were visible on the cover. | keep |
| 1e | The phone showed the itinerary, which is right. | keep |

### Image 2: the builder
| # | Finding | Mark |
|---|---|---|
| 2a | The real app screenshot, with exactly 3 fields filled, proves "not Canva". | keep |
| 2b | **The app preview had a letterspacing bug:** the date rendered as "S ATURDAY, JUNE 12, 2 02 7". Chrome hints small SVG text, so the letterspacing came out uneven at preview scale. This was visible in the product itself, not only in the image. | fix (done, app) |
| 2c | Nothing pointed the eye at the three answers the caption talks about. | improved |
| 2d | A 140px dead band sat between the headline and the screenshot. | fix (done) |

### Image 3: contents
| # | Finding | Mark |
|---|---|---|
| 3a | A 12-page grid plus a 15-section list is a clear, honest contents image. | keep |
| 3b | The grid stopped about 330px short of the bottom, and the list was not centred against the grid. | improved |
| 3c | The guest tables thumbnail (p18) showed lopsided name columns (see P3). | fix (done, renderer) |

### Image 4: seating and timeline
| # | Finding | Mark |
|---|---|---|
| 4a | The headline promised "vendors, budget" too, but neither was shown. | fix (done) |
| 4b | Three cards were jammed edge to edge: the left card touched the canvas edge, and crops cut through guest names mid-line ("Theo Grant" sliced). Huge empty bands sat above and below. | fix (done) |
| 4c | The spec says "zoomed, readable at thumbnail size". Three narrow cards are less readable than two large ones. | fix (done) |

### Image 5: what you need
| # | Finding | Mark |
|---|---|---|
| 5a | "US Letter + phone itinerary included." ran into the card's right border. | fix (done) |
| 5b | The spec asks for US Letter plus A4. The A4 route (Fit to page, which is what the copy says) was missing. | fix (done) |
| 5c | The headline "What you need" sat over a list of things you don't need. | improved |
| 5d | The card's top accent bar sat on the rounded border and looked misregistered. It was removed. | improved |
| 5e | One small cover floated in a large empty left half. | improved |

### Image 6: comparison
| # | Finding | Mark |
|---|---|---|
| 6a | The tone is right: a drawn generic bundle, no competitor imagery, and a "general comparison" disclaimer. | keep |
| 6b | The left visual sat off centre in its column and looked small. On the right, the blank-sheet stack touched the first "minus" row. | fix (done) |
| 6c | The disclaimer and brandmark were crowded together at the bottom. | improved |

### Image 7: sample page
| # | Finding | Mark |
|---|---|---|
| 7a | The headline said "sample" twice. | improved |
| 7b | It showed p35 again (the 4th use), and the bottom half of that page is blank rows. It now shows p3, the at a glance page, which is the richest page and carries names, date and venues. | fix (done) |
| 7c | The fictional couple disclosure is in gold beside the page. | keep |

### Image 8: phone itinerary
| # | Finding | Mark |
|---|---|---|
| 8a | The four phones showing real itinerary pages are a strong image. | keep |
| 8b | The phone bezels overlapped each other, and the group sat high, leaving a 250px empty band below. | fix (done) |

### Binder pages (renderer)
| # | Finding | Mark |
|---|---|---|
| P1 | **Covers.** Arch: the names are optically centred in the arch, and the thin double line is elegant. Monogram: the double ring with the italic ampersand is balanced. Noir and Ivory covers look alike on paper, which follows the brief's theme colours. | keep |
| P2 | **At a glance (p3).** The venue cards left a full empty line between the venue name and its address (space held for a two-line name), so the address floated. The address now sits directly under the name, and the start time anchors the card foot. | fix (done, renderer) |
| P3 | **Guest tables (p18).** Names filled column 1 to six rows before starting column 2 (6 plus 2, 6 plus 1), and the block hung left of the circle. Names are now split into balanced columns (4 plus 4, 4 plus 3), up to 6 names use one column, and the block is centred under its table. Empty write-in tables are unchanged, so fillable spots are unaffected. | fix (done, renderer) |
| P4 | **Morning timeline (p35).** The type scale (bold serif time, sans event, italic who and where) and the hairline rows are clean. | keep |
| P5 | **Emergency (p39).** The "call first" panel with the big number, the four contact cards, and the vendor table are the clearest page in the binder. | keep |
| P6 | **Vows (p44).** The serif reading size and inset measure feel like a keepsake. The ruled lines under it are useful. | keep |

### Door product
| # | Finding | Mark |
|---|---|---|
| D1 | The door listing had no fitting images (LAUNCH-NOTES remaining step 2). | fix (done, 3 new images) |

---

## 2. What changed

**App and renderer (shipped in the ZIP):**
- `app/renderer.js` `sceneToSVG`: adds `text-rendering="geometricPrecision"` to the preview SVG root. The letterspaced kickers and the date in the live preview now render with even spacing (2b).
- `app/renderer.js` `P.seatTables`: balanced, centred guest name columns under each round table (P3).
- `app/renderer.js` `P.glance`: the venue address follows the venue name; the start time is anchored at the card foot (P2).

**Tools:**
- `tools/shoot_app.js` also writes `work/shots/app-form.rects.json`, the measured boxes of the three filled inputs. The image 2 callouts are placed from real coordinates, not guessed.
- `tools/build_listing_images.py`:
  - New helpers: `headline()` (one or two lines, auto-fit into the safe zone), `seal()` (round stationery seal), `binder_spread()` (an open three ring binder drawn around two real rendered pages), `label()` and `mark()`.
  - All 8 images re-laid out, with content vertically centred between the header and the brandmark.
  - The door set is rendered from the shipped fillable door PDF.

**Regenerated:** all six sample binders, both itineraries, the fill-in and door base PDFs and both fillable PDFs (via `run_qa.py`), all 8 listing images, 3 new door images, and the ZIP. The ZIP went from 924,413 to 924,775 bytes (the size moves by a few bytes per rebuild) and still holds 21 files.

## 3. Before and after, per image

| Image | Before (v1) | After |
|---|---|---|
| 1 hero | Loose cover sheet over a timeline sheet whose headline was cut to "ng". Black pills. "54 pages" as a small gold subline. One-line headline nearly edge to edge. | An open three ring binder: the Arch cover (names, date, venue) and the at a glance page side by side, with the rings at the spine. A phone with the itinerary timeline. A large "54 PAGES" seal, readable at thumbnail. Two-line headline that says "Get your finished Day-Of Binder PDF.", matching the spec overlay. Quiet captions. |
| 2 builder | Screenshot with a dead band above. The preview date read "S ATURDAY ... 2 02 7". | Screenshot moved up and centred. Numbered 1, 2, 3 callouts on the three answered fields. The preview date renders evenly. |
| 3 contents | Grid stopped short of the bottom, with a 330px empty band. | Larger page thumbnails (336px wide) filling the height. The section list is centred against the grid. p18 shows the balanced name columns. |
| 4 seating and timeline | Three small cards, one touching the canvas edge, with crops cutting names in half. Headline promised vendors and budget. | Two large cards (guest tables, morning timeline), each cropped cleanly at a row boundary. Headline "Seating chart and timeline, from your answers". 54px captions. |
| 5 what you need | Last item overflowed the card border. No A4. Lone small cover. | "Everything you need, nothing you don't". A4 line added ("US Letter sheets. On A4, choose Fit to page."). Cover plus phone itinerary, with the phone clear of the names. Every item auto-fits inside the card. |
| 6 comparison | Left visual off centre. The stack touched the first row. Disclaimer crowding the brandmark. | Columns centred on the canvas. Larger cover and at a glance pair centred in the left column. The stack is centred, with clear space above the rows. Disclaimer has its own line. |
| 7 sample page | p35 (4th use), half blank rows. "sample" twice. | p3 at a glance, full height, with names, date, both venues and the key people. Headline "A finished page, from the sample wedding". The fictional couple disclosure is kept. |
| 8 phone itinerary | Bezels overlapping, group sitting high, empty band below. | Phones spaced with clear gaps and vertically centred. Caption follows the group. |
| door 1 hero (new) | None | "The day-of timeline and emergency pack". Subline "7 fillable pages. Type into it, or print it and write." A cascade of the morning timeline, who to call, and emergency kit pages, with every page headline visible. "7 PAGES" seal. The brandmark is the door product's name, so nothing suggests the app is included. |
| door 2 inside (new) | None | All 7 pages as delivered (bracketed labels mark the typeable fields), in rows of 4 and 3, each named. |
| door 3 detail (new) | None | "Ready for every what if". Large crops of the who to call page and the emergency kit tick boxes, cut cleanly above "Kit notes". |

The thumbnail sheet of all 11 images at 340px wide is in `work/polish/thumbs.png`. Every headline, both seals, the binder and phone, and the image 4 page titles read at that size.

## 4. QA

`tools/run_qa.py`, full run after all changes: **48 of 48 checks passed.**
- The buyer simulation against the rebuilt ZIP passed 35 of 35, with zero console errors.
- The fillable binder still has 2,160 widgets, 2,135 unique names and 18 linked fields on 52 pages. The door pack still has 379 widgets on 7 pages. Both pypdf round trips pass, and the field counts are identical to before.
- The em and en dash sweep (which covers this file) found zero.

Run log: `work/polish/qa-run.log`; report: `work/qa-report.txt`.

## 5. Left for a human

- Long's eyeball read of the new set, especially the drawn binder on the hero (it is drawn around real pages, with no stock photo).
- The door images show the pack exactly as delivered, with bracketed labels where you type. A typed-in example was considered but skipped. Generating field appearances in Inter outside a real PDF reader could show text that Acrobat or Preview would render differently. Revisit after the fillable PDF is tested in real readers.
