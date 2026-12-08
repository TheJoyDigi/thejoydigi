# Realtor Book Builder: Compliance Self-Check

Scope: every claim made by the shipped app (UI copy, book copy), START-HERE.html, Quick-Start-Guide.pdf, and realtor-listing-copy.md, checked against the launch rules: no legal, lending, or fair housing advice; no invented statistics; the license line is agent-entered plain text; the stats footer is present. This is a self-check by the build system. It is NOT a human legal or compliance review, and none is claimed anywhere in the product or the copy. The human eyeball list at the end is still open.

## Claim by claim

### Numbers and statistics

- Claim: the book is 16 pages, US Letter. Verified: every generated book (sample data, near-empty data, fill-in) is 16 pages at 612 x 792 pts.
- Claim: "Figures provided by the listing agent." Present as the printed footer note on the track record page (page 12) in every generated book, verified in extracted text.
- Claim: every figure in the book is agent-entered. True by construction: the renderer substitutes only values from the agent's own fields. The five stat fields (homes sold, volume, years, days on market, list-to-sale ratio) have no defaults and no sample values in a buyer's own run.
- Claim (track record page): "Past results never guarantee a future sale, and every home and market is different." Present in the book copy, a softening statement directly under the agent's own numbers.
- No market statistics, no commission figures, no brokerage rankings, and no competitor numbers appear anywhere in the app, the book, or the listing copy. The sample data is fictional, uses the reserved (555) phone range and a .example email domain, and every value that prints is labeled SAMPLE.

### Advice boundaries

- Legal advice: none. The book contains no contract language, no listing agreement, and no form. The "From Offer to Closing" page describes the usual order of events in plain English and carries its own limit line: "Timelines and steps vary by state and by contract, so treat this page as the usual order of events rather than a rulebook."
- Lending advice: none. The appraisal step is described in one neutral sentence ("their lender usually orders an appraisal to confirm the value supports the loan"). No rates, products, or qualification guidance anywhere.
- Fair housing: no protected-class language, no neighborhood demographic claims, no steering language anywhere in the book or app copy. The prep checklist item "Put away personal photos and paperwork, so buyers picture their own life here" is standard staging advice; it is on the human eyeball list below because a reviewer should confirm the framing.
- Pricing strategy paragraphs: three ready written paragraphs. They describe pricing approaches in general terms ("Homes priced at the market from day one tend to see the strongest early interest"). These are soft market tendency claims, not guarantees, and they are on the human eyeball list.

### Identity and licensing

- The license line is a free text field. The field help says "Printed exactly as you type it, exactly as your brokerage requires." It prints verbatim on the Meet Your Agent page and nowhere else. The product never generates, formats, or validates a license number.
- Testimonials: the field help says "Paste a quote from a past client, exactly as they wrote it" and, for the attribution, "Name and neighborhood, as the client agreed to share." Quotes print word for word. The consent framing exists in the app; its adequacy is on the human eyeball list.
- Photo: uploaded by the agent, cropped on a canvas in the browser, stored as a data URL in the same localStorage autosave state. Verified in the buyer simulation: an 800x600 upload was stored as a 512x512 JPEG and printed on pages 1 and 11 only.

### Privacy claims

- Claim (app fine print, START-HERE, Quick Start, listing copy): answers and photo are saved only in this browser on this device and nothing is sent anywhere.
- Evidence: the shipped app code contains no fetch, XMLHttpRequest, sendBeacon, or WebSocket calls and no external URLs (grep over app.js, renderer.js, fields-data.js, book-data.js, sample-data.js, index.html; the only match class excluded was the SVG XML namespace string inside the jsPDF library). All fonts and libraries are local files. localStorage is the only storage used.

### Product honesty claims

- "Not a Canva template," "no account," "no subscription," "works offline after download," "unlimited books for your own listings": all true of the shipped ZIP, verified in the buyer simulation run against the unzipped package on file://.
- The $19 variant copy states plainly that it is a fill-in PDF, does not include the builder, and has no photo placement. The delivered file matches: 16 pages, bracket placeholders throughout, monogram cover.
- Sample imagery in the listing images uses the builder's own SAMPLE labeled data; the photo feature image states in its band that a simple illustration stands in for a photo.

## Human eyeball list (NOT yet reviewed by a human)

These items need a human reviewer, ideally a working agent or broker, before launch. The build system flags them; it does not clear them.

1. Equal Housing Opportunity: the book carries no Equal Housing logo or notice, and no brokerage logo slot. A human must decide whether the book, the listing copy, or the agent's own license line should carry them for the markets this sells into.
2. State license line requirements vary (some states require the brokerage license number, firm address, or specific wording). The product prints the line verbatim; a human should confirm the field help is strong enough guidance.
3. Fair housing read of the full book copy, in particular the prep checklist and the "What Buyers Will Love" framing, by someone who works under these rules daily.
4. The three pricing strategy paragraphs: confirm the tendency claims are worded softly enough for advertising standards in target states.
5. Testimonial consent language: confirm "as the client agreed to share" is the right instruction, and whether a written-consent reminder should be added.
6. The "From Offer to Closing" page: confirm the plain-English sequence (inspection, appraisal, walkthrough, closing) reads as education, not advice, in the reviewer's market.
7. Trademark and naming: "Realtor Book Builder" uses the word Realtor descriptively. A human should decide whether to add a disclaimer that the product is not affiliated with the National Association of REALTORS, or adjust the name, before it sells under it.
