# BUILD-DONE: Wedding Day-Of Binder Builder

Built per tools/BUILD-BRIEF.md by forking the Memorial Program Builder (copied; `../memorial-builder-launch/` untouched). Nothing published, listed, or deployed.

**Delivered**
- `app/`: offline, gate-free builder (18 screens, 3 themes, Arch and Monogram covers, repeatable rows, autosave, sample couple button, confetti on finish).
- Binder: 54 pages, US Letter. Phone itinerary: 8 pages, 4.25 x 7.5 in. Both download from the finish screen.
- `binder/wedding-day-of-binder-fill-in.pdf`: 54 pages, 2,160 form widgets on 52 pages, 18 linked shared fields.
- `binder/day-of-timeline-emergency-pack.pdf`: door product, 7 pages, 379 widgets.
- `wedding-day-of-binder-builder.zip`: START-HERE, Quick Start Guide, app, Fillable-Binder.
- `listing-images/`: 8 images, 2700x2025, built from real output.
- `wedding-binder-listing-copy.md`: two listings, 13 verified tags each.
- `COMPLIANCE-CHECK.md`, `LAUNCH-NOTES.md`, and `tools/` (all build, QA, and simulation scripts).

**QA:** `tools/run_qa.py` rebuilds everything and checks it: 48 of 48 pass. That includes the buyer simulation against the final ZIP (35 of 35, zero console errors), verification of both downloaded PDFs, the 3 x 2 theme and cover matrix plus empty and door editions, pypdf fillable checks with a round trip, verify_copy, and a zero em/en dash sweep. Every defect found in the visual pass was fixed (listed in LAUNCH-NOTES).

**Deviations:** extra fields, a part-of-day column on timeline rows, a Family side, and an added Thank yous step. All are recorded in LAUNCH-NOTES.

**Still needs a human:** Long's design read, a real printer test (US Letter and A4), the Etsy category and policy check, a read of the legal page wording, and opening the fillable PDFs in Acrobat and Preview. No human review has happened.
