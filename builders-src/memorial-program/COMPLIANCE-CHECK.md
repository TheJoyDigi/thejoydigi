# Memorial Program Builder: Compliance Check

Scope: the buyer ZIP (builder app, START-HERE.html, Quick-Start-Guide.pdf), the $19 fill-in PDF, the listing images, and the listing copy. Standard: every claim in copy must be true of the delivered files, verified by running them, and the product must stay gentle, neutral, and honest. This is a self-check by the build system. It is NOT a human review, and none is claimed anywhere in the product or the copy. The human eyeball list at the end is still open. No em dashes or en dashes in any produced text (verified by sweep, below).

## The neutrality line, by design

This product serves grieving families of every faith and of none. The design enforces neutrality in four places:

1. **The builder ships no religious text, no poems, and no readings of its own.** There is no verse library, no scripture, no prayer, and no suggested wording for the readings pages anywhere in the app or the book data. The two readings pages are filled only from the family's own fields (reading1_text, reading2_text), typed or pasted by them. The fixed book copy was written to be faith-neutral: welcome, gratitude, story, photographs, and thanks, with no doctrine, no afterlife claims, and no religious vocabulary beyond the family-entered fields themselves (officiant name, service place, and their own readings).
2. **Every personal or faith-specific word is family-entered free text.** Name, dates, service details, order of service, life story, readings, thank yous, the in-place-of-flowers note, and the closing line are all plain fields that print exactly as typed through the renderer's placeholder substitution. Even the closing page's standard line is secular and gentle ("May the love we shared carry us, gently, through the days ahead"), and the family can replace it with their own line.
3. **The sample person is fictional, secular, and labeled.** The in-app sample (Eleanor June Hart) is invented, carries SAMPLE labels on values that print, and her sample service uses a chapel and an officiant title only as fictional sample data, labeled SAMPLE. The two sample readings are short original verses written for the sample (see the risk note in the eyeball list), credited in the sample itself as original sample verses. They exist only in the sample data, never in a buyer's own program unless the buyer keeps sample data, which the app labels clearly.
4. **No medical, legal, or funeral-industry advice anywhere.** The product makes a program document. It says nothing about funerals, burial, cremation, costs, timelines required by law, or what a family should do. The Quick Start and START-HERE give printing guidance only.

## Photo handling and consent

- Photographs are the family's own, chosen on their own device. The app crops them on a canvas in the browser (cover photo to a 720x960 portrait, memory photos to 512x512 squares) and stores them as data URLs in the same localStorage autosave state. They are never uploaded: the shipped app contains no fetch, XMLHttpRequest, sendBeacon, or WebSocket calls and no external URLs (grep over app.js, renderer.js, fields-data.js, book-data.js, sample-data.js, index.html; the only "gate" matches are comments stating there is no gate). All fonts and libraries are local files.
- Consent for using a person's photographs rests with the family, as it should: they are printing their own family's photos for their own service. The product never receives, sees, or transmits any photograph. Listing image 4 discloses in its band that the photographs shown are simple illustrations standing in for a family's own photographs, plus the builder's sample person.
- Verified placement: in the sample-photo book, raster images appear on page 1 (cover portrait) and page 7 (four memory photographs) and nowhere else. In the buyer simulation's downloaded program, images appear on pages 1 and 7 only. The no-photo sample book contains zero raster images (initials monogram path).

## Claims checked against the delivered product

- "12 pages": generated programs (both looks, with and without photographs, near-empty fill-in) and the buyer simulation download are 12 pages, US Letter (612 x 792 pts). Verified with pdfinfo.
- "2 covers, 2 style themes": Portrait and Garden covers; Garden Light and Classic Ivory themes. All four combinations generate.
- "Most families finish in under an hour": this is the shop's honest framing, also stated in the app itself. The flow is 9 screens with mostly optional fields; only the name is required. The claim is soft ("most families") and the app and copy both stress there is no deadline and answers save as you go. It is on the eyeball list for a human to confirm the wording stays.
- "Prints as single US Letter sheets, stack in order, staple or clip along the left edge; not a folded booklet layout": stated plainly in the app review screen, START-HERE, the Quick Start, and both listings, including the FAQ. No imposition or booklet claim is made anywhere, because none is built.
- "Answers and photographs never uploaded / runs entirely on your device": true by construction (see photo section for the grep evidence), and verified by the buyer simulation, which ran the unzipped package from file:// with a fresh browser profile, no server, and completed the full flow including download.
- "Unlimited programs / make one for every service": true. There is no counter, license check, or gate anywhere in the package.
- "Sample data is fictional and labeled": the sample person, chapel, dates, and every printed sample value carry SAMPLE labels. Listing images built from sample pages show the SAMPLE labels; image 4's band discloses the illustration stand-ins.
- "The $19 door is the same program with bracket placeholders": the fill-in PDF is generated from the same book data with placeholders unfilled; verified placeholders throughout ([Full Name] x16 including repeated placements, [Photo] x4, [Caption] x4, [Life Story], [Reading One Text], [Service Date] x2). Its copy states plainly that it does not include the builder, and that its photographs page takes printed photographs attached by hand rather than placed photos. Its listing should use only images that do not show builder-only features (the door's own image set should be the fill-in pages; if the shared set is reused, images 1, 5, and 6 show the builder app and must not be used for the door).
- Titles and tags: verified by script (titles 111 and 104 of 140 max; exactly 13 tags per listing, each 20 characters or fewer, no duplicates).
- No competitor numbers, no invented stats, no sales counts, no review claims anywhere in copy or images. No price appears in any listing image. No scarcity, countdown, or urgency language anywhere in the app, the guides, or the copy (checked by reading; the only time references are "under an hour" and "the service is very soon" framed as help, not pressure).
- Em and en dash sweep: zero in all shipped app sources, START-HERE.html, the Quick Start Guide text, all three sample books, the fill-in PDF, the buyer simulation program, and the listing copy.

## Human eyeball list (not yet reviewed by a human)

1. **A human reads every fixed word for tone and neutrality.** The fixed copy was written to be faith-neutral and calm, but a human reader (ideally more than one, of different backgrounds) should read the full program start to finish and confirm nothing assumes a faith, an afterlife view, a family shape, or a kind of service, and that the tone stays gentle on every page.
2. **The two sample readings.** They are original verses written for the sample data and credited as such inside the sample. A human should confirm they read as neutral and kind, or replace them. They never ship in a buyer's own program unless the buyer keeps the sample fill.
3. **Support readiness.** Buyers may be grieving and on a deadline of days. Before launch, a human should confirm who answers Etsy messages for this product, that replies will be prompt and kind, and that the "message us and we will help you finish" promise in the copy can actually be kept at the expected volume.
4. **Etsy category and policy check for funeral items.** A human should confirm the listing category, any Etsy rules about memorial or funeral products, and that the shop is comfortable fielding sensitive support conversations before the listings go live.
5. **The "under an hour" wording.** Confirm the soft claim ("most families finish in under an hour") is a fair description of the 9-screen flow, or soften it further.
6. **Print one program on a real printer.** Page renders were checked on screen at production resolution; a physical print pass (margins, the dark Garden cover's ink coverage, photograph color) has not been done.
7. **Spanish edition.** Competitor evidence in the research file shows a Spanish line sells in this category. This package is English only; nothing in the copy may imply otherwise. A Spanish edition is a possible follow-up, not part of this launch.

## Files this check covers

- memorial-program-builder.zip (26 files): app behavior, START-HERE.html, Quick-Start-Guide.pdf.
- program/memorial-program-fill-in.pdf: the $19 door.
- listing-images/mpb-1-hero.png through mpb-6-get.png.
- memorial-listing-copy.md: both listings.
