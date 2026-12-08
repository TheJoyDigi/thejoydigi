# Tenant Welcome Book Builder: Launch Notes

Status: launch package built and verified locally. Nothing published, nothing deployed. This is vehicle candidate 5 from files/niche-research-vehicle-2.md (small landlord tenant welcome book), forked from the Realtor Book Builder launch package, which itself forked the HavenHostKit engine.

## What was built

A Tenant Welcome Book Builder for small landlords (1 to 20 units). The landlord answers once, on one topic per screen, and downloads a finished 17 page tenant welcome book (US Letter). Same engine as the proven packages: autosave to localStorage, enter once fills everywhere via placeholder substitution, jsPDF generation in the browser, gate-free by construction (there is no gate file and no gate code in this package at all).

- **9 steps after the look screen:** You (landlord and contacts), The Property, Rent Basics, Maintenance, Home Care, House Notes, Safety, Moving Out, The Neighborhood. 55 answer fields in total across the steps.
- **2 looks carried over and relabeled:** themes Homestead (was Gallery Light / heritage) and City Slate (was Noir Luxe / noir); covers Heritage Door (was Editorial Ink) and Minimal Luxe. Cover and theme internals are the proven vector scenes, unchanged in structure.
- **The book, 17 pages:** cover, welcome letter, at a glance, rent basics, utilities and services, maintenance requests, heating cooling and plumbing, trash recycling and appliances, parking and laundry, quiet hours guests and shared spaces, pets smoking and kind requests, safety first, first week checklist, moving out, around the neighborhood, thank you, back cover.

## The photo decision

**Kept, as a property photo, and moved off the cover.** The realtor builder prints an agent headshot on its covers. A landlord's recognizable asset is the property, not a face, so:

- The photo field lives on step 1 (You), labeled "Photo of the Home (optional)".
- It is cropped in the browser to a wide 2:1 frame (1008x504 JPEG), because a building or front door reads naturally wide, and it prints at the top of the At a Glance page (page 3) with a thin gold border.
- Covers are monogram and address only in both looks, so the covers stay identical in structure to the proven designs and the book looks finished with no photo at all (the photo block takes zero space when empty).
- Verified: generated books contain exactly one raster image, on page 3, only when a photo is added; the buyer simulation uploaded a 1200x800 photo and confirmed the stored crop is 1008x504 JPEG.

## The legal line

Communication product only, enforced in the design (full detail in COMPLIANCE-CHECK.md): every legal-sounding term is a landlord-entered free-text field printing exactly as typed; the Rent, Maintenance, House Notes, and Moving Out steps show the note "Your words print exactly as written. Check your local rules and your lease."; the Rent Basics and Moving Out pages print the footer "Terms as provided by the landlord. This book is a welcome guide, not a lease."; the welcome letter names the lease as the official agreement. Fixed copy states no fees, deadlines, statutes, or jurisdiction rules.

One defect found and fixed during the build: the printed footer note originally sat 8pt below the centered page footer and the two visually collided on the rent page. Note pages now put the note on the footer baseline itself, left aligned, with the page number at the right. Rebuilt and re-verified after the fix.

## Package contents

**tenant-welcome-book-builder.zip** (796,131 bytes, 26 files), the $39 deliverable:

- START-HERE.html (5,324 bytes): the page a buyer opens first; explains the flow, the sample button, and the not-a-lease framing.
- Quick-Start-Guide.pdf (37,037 bytes, 1 page): five steps plus the honest notes card.
- app/ (24 files): index.html, app.js, book-data.js, fields-data.js, sample-data.js, renderer.js, fonts.js, jspdf.umd.min.js, style.css, and exactly the 15 font files the stylesheet references.

**tenant-guide/tenant-welcome-book-fill-in.pdf** (82,726 bytes, 17 pages): the $19 door. The same book generated with bracket placeholders unfilled. Plain print-ready PDF (not a fillable form), and the copy says so honestly.

**listing-images/** (6 images, 2700x2025): twb-1-hero.png (536,899), twb-2-inside.png (676,539), twb-3-contents.png (210,330), twb-4-photo.png (577,560), twb-5-how.png (414,287), twb-6-get.png (748,136). All art is real: pages rendered from the generated sample books and screenshots of the real app from the buyer simulation. No price in any image. Image 4's band discloses that a simple illustration stands in for the property photo in the sample.

**landlord-listing-copy.md**: both listings. Titles 106 and 105 characters (limit 140), exactly 13 tags each, every tag 20 characters or fewer, no duplicates, verified by tools/verify_copy.py. No invented stats, no competitor numbers.

**COMPLIANCE-CHECK.md**: claim-by-claim verification, the legal-line design, and the human eyeball list.

**Sample books** (work/, not in the ZIP): sample-light.pdf (95,499 bytes, Homestead), sample-noir.pdf (90,201 bytes, City Slate), sample-photo.pdf (116,913 bytes, with property photo). Fictional SAMPLE labeled data throughout: landlord Jordan Meyer (SAMPLE), SAMPLE Property Care, 555 phone numbers, a .example email, 128 Maple Court (SAMPLE), Springfield, IL.

## Verification performed

- **Generation matrix:** sample (Homestead), sample (City Slate), sample with photo, and fill-in all generate at 17 pages, US Letter (612x792), via the same renderer code the app ships.
- **Content checks:** sample values present throughout; zero unsubstituted placeholders in filled books; placeholders present throughout the fill-in book; the lease-disclaimer footer present exactly twice (pages 4 and 14) in the sample book, the fill-in book, and the simulation's downloaded book; landlord-entered late policy text prints verbatim.
- **Buyer simulation (real headless Chrome over CDP, file://, fresh profile, the unzipped ZIP): 23 of 23 checks passed, zero console errors, zero page exceptions.** It walked all 11 screens, confirmed 2 theme cards and 2 cover cards, uploaded a 1200x800 property photo through the real file input and verified the 1008x504 JPEG crop in saved state, confirmed the legal-line step note renders on the Rent, House Notes, and Moving Out screens, filled the flow, downloaded the book through the real Download button (742-evergreen-terrace-tenant-welcome-book.pdf, 100,353 bytes, 17 pages, values verified, photo on page 3 only), reloaded, and confirmed answers and photo persisted. The simulation was run twice: once on the first ZIP build and once after the footer fix and rebuild, passing both times.
- **Visual checks:** cover, at a glance with photo, rent, maintenance, and safety pages rendered and read; listing images 1, 2, and 4 read after build. One image build defect was found and fixed (a page-render cache returned the cover for interior pages in images 2 and 4; the render helper now keys renders per page, and both images were rebuilt and re-read).
- **Dash sweep:** zero em dashes and zero en dashes in the app sources, START-HERE.html, listing copy, compliance doc, and the extracted text of every generated PDF.

## Honest remaining risks and notes

- **No real-printer test.** Page renders were verified on screen only. The dark cover's ink coverage and the wide photo should be checked on paper once.
- **The fixed safety copy is general by design.** Poison control's number and the gas smell procedure are US-centric general information. If the shop ever targets non-US landlords, that page needs a second look (it is on the compliance eyeball list).
- **file:// localStorage:** in the headless shell, autosave and reload persistence work on file://. A buyer's browser with aggressive storage blocking could still clear state between sessions; the same note applies to the other builders and is stated in their notes too.
- **Fonts on file://:** Chrome blocks font preloads on file:// (the same find as the realtor build); this package's index.html carries no preload links, and the simulation ran clean.
- **Demand is the open question, not the product.** The niche research rated this the thinnest shelf of the five candidates (a 173+ item market page for the closest term) with the cheapest build. The package is ready; whether the shelf has buyers is what a listing would test.
- **The door PDF is not fillable.** Deliberate: the research scoped the door as "welcome book only," and the copy describes handwriting or typing on the page rather than form fields. If the door sells, a fillable-fields upgrade is the obvious v2.

## What was NOT done

- Nothing published to Etsy, nothing deployed, no shop changes. Listing in the HavenHostKit shop (the realtor precedent) is a parent-agent decision.
- No second door product, no bundle listing, no Pinterest or other marketing assets.
- The human eyeball items in COMPLIANCE-CHECK.md are open: no working landlord has read the book copy yet.
