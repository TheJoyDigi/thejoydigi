# Realtor Book Builder: Launch Notes

Launch-grade package, built 2026-11-28 from the local prototype in `../realtor-builder-prototype/` (untouched). Nothing is published, no listing was created, and nothing was deployed anywhere. Shop placement for the future Etsy listing is a separate decision, still open.

## What is in this folder

- `realtor-book-builder.zip` (792,690 bytes, 26 files): the buyer package. One root folder, `Realtor-Book-Builder/`, holding `START-HERE.html`, `Quick-Start-Guide.pdf` (36,495 bytes, 1 page), and `app/` (the production app: 9 code/data files plus 15 font files). Built by `tools/build_package.py`.
- `app/`: the production app source the ZIP is built from.
- `seller-guide/seller-guide-fill-in.pdf` (86,167 bytes, 16 pages): the $19 door product, the same book generated with generic bracket placeholders, clearly a fill-in PDF and not the builder.
- `listing-images/`: six listing images, 2700x2025 each, built by `tools/build_listing_images.py` from real generated pages and real app screenshots.
- `realtor-listing-copy.md`: full copy for both listings. Verified by `tools/verify_copy.py`: flagship title 118 characters, variant title 113, exactly 13 tags each, every tag 20 characters or fewer.
- `COMPLIANCE-CHECK.md`: the claim-by-claim self-check and the human eyeball list.
- `tools/`: generate-book.js (headless generator), simulate-buyer.js (CDP buyer simulation), build_quickstart.py, build_package.py, build_listing_images.py, verify_copy.py, and the test photo files.
- `work/`: verification artifacts (sample books in both looks, with and without photo, app screenshots, the buyer simulation's downloaded book).

## What was done

1. **Agent photo.** New `photo` field type, first on the Agent step. The buyer picks an image; it is center-cropped to a square on a canvas (512x512 JPEG) in the browser and stored as a data URL in the same localStorage autosave state. It prints in three places: the Editorial Ink cover footer agent block (framed, beside the name), the Minimal Luxe cover (framed, where the monogram sits), and the Meet Your Agent page (new `agentPhoto` block, with name and brokerage beside it). With no photo, the initials monogram stands in on both covers and on the About page. A Remove photo control and a live thumbnail are included; the review summary lists the photo as "Added" rather than dumping the data URL.
2. **Package.** START-HERE.html in the HavenHostKit pattern (brand mark, big open button, how it works, honest notes), a one page Quick Start Guide PDF in the kit design system, and the app folder, assembled into the ZIP by script. The app ships gate-free: no gate file, no gate code, no gate CSS. Sample outputs (generated sample PDFs, the headless harness) are excluded; the in-app sample button ships, with its fictional data labeled SAMPLE in the app itself.
3. **Dead code removal.** The four unused cover compositions (Colorblock, Coastal, Cabin, Sunset Arch) and their path helpers are deleted from renderer.js (43,012 to about 36,200 bytes). The unused FONT_REG theme entries (sunwashed, timber, citrus) are gone. fonts.js is trimmed to the 12 registered fonts (1,077,918 to 669,545 bytes). style.css loses the dead access-gate block, the five unused font families (13 @font-face rules and 14 TTF files removed; the fonts folder now holds exactly the 15 files the 15 remaining @font-face rules reference). The internal namespace is renamed from the fork's name to window.RBB, the prototype chip is removed from the header, and the two font preload links are removed (on file:// they produced the run's only console errors; the CSS font loads themselves were always fine).
4. **Compliance self-check.** See COMPLIANCE-CHECK.md. Every claim in the app, book, and copy is listed and checked; the privacy claim is backed by a grep showing no network calls in the shipped code.
5. **Listing assets.** Six images and complete copy for the $39 flagship and the $19 seller guide door, per the research pricing.

## Verification results

- **Buyer simulation (the headline check).** The shipped ZIP was unzipped to a clean folder and driven in the real Chrome headless shell (Chrome for Testing 131) over CDP, on file://, with a fresh browser profile, exactly as a buyer: 18 of 18 checks passed and the console held zero errors, zero exceptions. The run filled the whole flow, uploaded an 800x600 photo through the real file input (stored value verified as a 512x512 JPEG data URL), downloaded the book through the real Download button (742-evergreen-terrace-listing-presentation.pdf), and reloaded the page to confirm the answers and photo persisted. The downloaded book was then verified outside the browser: 16 pages, US Letter, every test value present (agent, brokerage, address, price, license line, timeline date, stats footer), and a raster image on pages 1 and 11 only.
- **Generation matrix (headless harness, shipped app).** Sample data in Gallery Light: 16 pages. Sample data in Noir Luxe: 16 pages. Sample data plus photo: 16 pages, image on pages 1 and 11, none elsewhere. No-photo sample: zero raster images in the whole book (monogram path). Fill-in values (all empty): 16 pages with bracket placeholders intact.
- **Text checks.** Sample book extracted text contains the agent name, brokerage, address, $685,000 list price, square footage, a feature line, a comp line, the chosen strategy paragraph, testimonials, the SAMPLE license line, and the stats footer line "Figures provided by the listing agent."
- **Visual checks.** The photo cover, the photo About page, the Quick Start Guide, the app look screen, the app agent screen (photo thumbnail and live cover preview both showing the photo), and listing images 1 and 5 were rendered and read. Both covers look premium; the photo placements look deliberate, not pasted on.
- **Copy checks.** `tools/verify_copy.py` passes (titles and tags above). Em and en dash sweep: zero in all shipped app sources, START-HERE.html, the Quick Start Guide text, both sample books, the fill-in PDF, and the listing copy.

## Remaining human steps

1. Work through the human eyeball list in COMPLIANCE-CHECK.md (Equal Housing decision, license line guidance, fair housing read, pricing paragraph wording, testimonial consent, the REALTOR name question). Nothing in the package claims this review has happened.
2. Decide shop placement for the two listings (existing shop, new shop, or Gumroad first), then create the listings from `realtor-listing-copy.md` and `listing-images/`. No listing exists yet.
3. A real printer test of the downloaded book on a home or office printer (the prototype notes flagged this too; it is still undone).
4. A 30-second human open of `app/index.html` in a desktop browser as a final sanity check. The buyer simulation covered this in headless Chrome, but a human eye on the real thing is cheap insurance.

## Honest remaining risks

- **file:// font preload quirk, fixed and noted.** Chrome blocks font preloads from a file:// page (opaque origin). The preload links were removed; the @font-face loads from the same folder work (the simulation screenshots render in the real Fraunces and Inter). If a future browser tightens file:// font loading further, the app UI falls back to Georgia and system sans; the printed book is unaffected because its fonts are embedded as base64 in fonts.js.
- **localStorage on file://.** Works in the tested Chrome build and persists across reload. Some locked-down or private browsing modes clear it between sessions; the app already tells buyers answers live in "this browser, on this device," and the Quick Start tells them to keep the ZIP as the master copy.
- **Photo size.** The crop is fixed at 512x512 JPEG, about 14KB as stored, so localStorage limits are not a practical concern. Very large or unusual image formats depend on the browser's own image decoding; the app reports a plain failure message and keeps the old value if an image will not load.
- **Strategy paragraphs are fixed once picked.** Carried over from the prototype by design; the listing FAQ discloses it. Making them editable is a possible v2 improvement, not a launch blocker.
- **The known cosmetic quirk persists:** pdftotext prints "Unknown character collection" warnings for the subset fonts. Text extracts correctly and the PDFs print fine; the HavenHostKit books share it.
- **Content freshness.** If brokerage, state, or industry rules shift (the research flagged settlement-era copy changes among competitors), the book copy needs a review pass. Nothing in the book depends on a specific rule, which limits the exposure.
