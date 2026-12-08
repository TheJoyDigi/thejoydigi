# Tenant Welcome Book Builder: Compliance Check

Scope: the buyer ZIP (builder app, START-HERE.html, Quick-Start-Guide.pdf), the $19 fill-in PDF, the listing images, and the listing copy. Standard: every claim in copy must be true of the delivered files, verified by running them, and the product must stay on the communication side of the legal line. No em dashes or en dashes in any produced text.

## The legal line, by design

This product is a communication product: a welcome guide a landlord gives a tenant. It is not a lease, contains no lease language and no legal forms, and states no jurisdiction-specific rules. The design enforces that in four places:

1. **Every legal-sounding term is a landlord-entered free-text field.** Rent amount, due date, how to pay, late policy, entry note, quiet hours, guests, pets, smoking, move-out notice, deposit return, walk-through: all are plain text or textarea fields in fields-data.js that print exactly as typed through the renderer's placeholder substitution. The fixed book copy never fills these in. There is no field, dropdown, or default anywhere in the app that states a fee, a notice period, a deadline, or a rule.
2. **In-app step notes.** The Rent, Maintenance, House Notes (living), and Moving Out steps render a card in the app that reads: "In your own words. Your words print exactly as written. Check your local rules and your lease. This book is a welcome guide, not a lease, and it never states rules of its own." The note text is defined once (window.LEGAL_NOTE in fields-data.js) and shown on every step where a term is entered.
3. **Printed footers.** The Rent Basics page and the Moving Out page print the footer: "Terms as provided by the landlord. This book is a welcome guide, not a lease." Verified present exactly twice in generated books, on pages 4 and 14, in the sample book, the buyer simulation book, and the fill-in PDF.
4. **The welcome letter defers to the lease.** Fixed copy on page 2 states: "Your lease is the official agreement between us. This book is the friendly companion to it." START-HERE.html and the Quick Start Guide carry a matching card: terms print exactly as typed, check local rules and the lease, the lease stays the official agreement.

Fixed copy that is not landlord-entered is limited to: courtesies (quiet enjoyment, shared-space manners, a first-week checklist), general home care (filter changes, what never goes down a drain, venting a dryer), and general safety information (call 911 first, leave the home on a gas smell, poison control 1-800-222-1222, test alarms with the test button). None of it cites a statute, a code, a jurisdiction, or a deadline. Shutoff locations, alarm specifics for the home, and all contact numbers are landlord-entered fields.

## Claims checked against the delivered product

- "17 pages": generated books (both looks, with and without photo) and the fill-in PDF are 17 pages, US Letter. Verified with pdfinfo.
- "2 covers, 2 style themes": Heritage Door and Minimal Luxe covers; Homestead and City Slate themes. All four combinations generate.
- "Photo prints on the at a glance page": the property photo (wide 2:1 crop, done in the browser) renders only on page 3. Verified with pdfimages on generated books: exactly one raster image, page 3, and none when no photo is added. Listing image 4 discloses that a simple illustration stands in for the photo in the sample.
- "Answers never uploaded / runs entirely on your device": the shipped app makes no network calls. There is no fetch, XHR, beacon, or analytics code in the app sources (checked by grep over the packaged files), and all state is localStorage on the buyer's device. The privacy claim is true by construction.
- "Works offline, nothing to install, no account": verified by the buyer simulation, which ran the unzipped package from file:// with a fresh browser profile, no server, and completed the full flow including download.
- "Unlimited books / make as many as you like": true. There is no counter, license check, or gate anywhere in the package.
- "Sample data is fictional and labeled": the in-app sample landlord, company, home, and every printed value carry SAMPLE labels; phone numbers are 555 numbers; the email uses a .example domain; the street address is a fictional one. Listing images built from sample pages show the SAMPLE labels, and image 4's band says so in words.
- "The $19 door is the same book with bracket placeholders": the fill-in PDF is generated from the same book data with placeholders unfilled; verified placeholders present throughout, 17 pages, same two printed footers. Its copy states plainly that it does not include the builder, and its listing images (if the door reuses the set) must not show builder-only features. Note: the door ships as a plain print-ready PDF; copy says "type into the PDF if your reader supports typing on pages" rather than claiming fillable form fields, because it has none.
- Titles and tags: verified by script (title lengths 106 and 105 of 140 max; exactly 13 tags per listing, each 20 characters or fewer, no duplicates). The tag "landlord forms" was deliberately avoided: it would imply legal forms the product does not contain.
- No competitor numbers, no invented stats, no sales counts, no review claims anywhere in copy or images. No price appears in any listing image.

## Human eyeball list (not yet reviewed by a human)

1. **A working landlord or property manager reads the full book copy.** The fixed text was written to be jurisdiction-neutral, but a practitioner should confirm nothing reads as a rule, a promise, or a local requirement in their market, especially the safety page and the "kind requests" page.
2. **The safety page wording.** It gives general guidance only (911, gas smell procedure, poison control, alarm testing). A human should confirm this is the right level for the target market and that nothing more specific is expected by buyers.
3. **Confirm no page can be mistaken for a lease or a notice.** The footers, the step notes, and the welcome letter all point to the lease as the official agreement. A human read of the printed book, start to finish, should confirm the framing holds on every page, including pages without the footer (the footer appears on the rent and moving out pages only, by design).
4. **The sample late policy and deposit texts.** They are the fictional landlord's own words, SAMPLE labeled, and framed with "as written in your lease." A human should confirm they cannot be mistaken for the product stating a rule.
5. **Listing copy read for the same line.** Descriptions and FAQs repeat the not-a-lease framing in both listings. A human should confirm the door listing's fill-in instructions match how buyers will actually use a plain PDF.
6. **Print one book on a real printer.** Page renders were checked on screen at production resolution; a physical print pass (margins, the wide photo, the dark cover's ink coverage) has not been done.

## Files this check covers

- tenant-welcome-book-builder.zip (26 files): app behavior, START-HERE.html, Quick-Start-Guide.pdf.
- tenant-guide/tenant-welcome-book-fill-in.pdf: the $19 door.
- listing-images/twb-1-hero.png through twb-6-get.png.
- landlord-listing-copy.md: both listings.
