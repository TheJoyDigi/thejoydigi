# CLAUDE-REPORT: Hosted Tenant Welcome Book Builder build

Run: 2026-12-01 (America/Los_Angeles).

Status: COMPLETE. The hosted copy is built locally, all checks pass, the branch was uploaded, and the pull request was opened and NOT merged.

## Files created

Hosted copy at landlord-builder-launch/hosted/ (25 files):

- Copied byte for byte from app/ (verified IDENTICAL with diff -r before any edit): app.js, book-data.js, fields-data.js, fonts.js, index.html, jspdf.umd.min.js, renderer.js, sample-data.js, style.css, and fonts/ with all 15 TTFs (cormorant-garamond 500, 500italic, 700; fraunces regular, italic, 600, 700; inter regular, italic, 500, 600, 700; montserrat regular, 600, 700).
- New: gate-config.js. window.TWB_GATE = { enabled: true, etsyShop: "https://www.etsy.com/shop/HavenHostKit", supabaseUrl: "https://qfzbfuvjskwqttodongu.supabase.co", supabaseAnonKey: public anon key copied from DEPLOYED.md }. Header comment describes this app: the hosted copy at thejoydigi.com/havenhostkit/tenant-book/ is gated; the packaged ZIP copy stays gate-free.
- Edited: index.html, style.css, app.js (details in the diff summary).
- Also created: hosted-build/upload_pr.py (the upload and PR script, modeled on the wedding one, with HOSTED set to the landlord hosted/ dir, DEST "public/havenhostkit/tenant-book", BRANCH "havenhostkit-tenant-book-hosted").

The original app/, the packaged ZIP (tenant-welcome-book-builder.zip), Etsy, and Supabase were not touched.

## Diff summary vs app/

Command: diff -r app/ hosted/

- Only in hosted/: gate-config.js (new)
- index.html: fineprint fix (answers and photo are never sent anywhere; only the typed access code is checked at download), plus the gate dialog markup after the confetti div and the gate-config.js script tag loaded before app.js. Dialog wording is exactly as specified: eyebrow "HAVENHOSTKIT", title "Enter the access code from your email", lede about trying free through the finished book, placeholder "HHK-XXXXXX", button "Unlock my book", and the specified help line about the Etsy email and the offline copy.
- style.css: pure append of the gate styles, adapted to this app's tokens (Fraunces display, theme paper, ink, gold and accent), matching the tenant app look.
- app.js: header comment updated (the stale "no access gate" wording replaced with an accurate hosted gate description), the gate block ported from the wedding hosted copy (reads window.TWB_GATE, localStorage key "twb-unlocked-v1", validateCode POST to supabaseUrl + "/functions/v1/validate-code" with apikey and Authorization headers, openGate, closeGate, tryUnlock with the three error patterns: network failure, code_revoked, no match; the revoked message names the Tenant Welcome Book Builder), and one hook line at the top of download(): if not unlocked, open the gate instead of downloading; a successful unlock continues into the real download. Everything else is identical. The sample flow does not touch the gate and keeps working without a code.
- Every other file: byte-identical.

Legal line preserved: no legal wording was added, removed, or softened. The footer "Terms as provided by the landlord. This book is a welcome guide, not a lease." is untouched, and the gate copy states no jurisdiction-specific rules or legal advice.

## Check results

- node --check on every .js in hosted/: PASS on all 8 files, including jspdf.umd.min.js and fonts.js (neither was skipped; both returned exit 0). Files: app.js, book-data.js, fields-data.js, fonts.js, gate-config.js, jspdf.umd.min.js, renderer.js, sample-data.js.
- Em dash / en dash sweep over every text file created or edited (hosted gate-config.js, index.html, style.css, app.js, plus upload_pr.py and the listing copy file): PASS, zero hits.
- Diff hosted/ vs app/: PASS. Only differences are gate-config.js (new), index.html, style.css, app.js gate changes, as summarized above.
- Local serve test (python http.server on the hosted/ dir, fetching every file and byte-comparing): PASS. All 25 files returned HTTP 200 with bytes matching the files on disk, including gate-config.js and the TTF fonts/cormorant-garamond-v21-latin-500.ttf (and all other TTFs).

## Repo tree confirmation

- GET /repos/TheJoyDigi/thejoydigi returned 200, full name TheJoyDigi/thejoydigi.
- GET contents public/havenhostkit/wedding-stationery on main returned 200 with 11 entries, confirming the expected repo layout (sibling folders under public/havenhostkit/).
- Main head SHA at branch creation: a6bc8d38f93e562ee3c9e9b1cd4cdb9d1216c2f1.
- Branch havenhostkit-tenant-book-hosted created from main. All 25 hosted/ files uploaded byte-exact via the Contents API (each returned 201).
- Branch tree check (git/trees recursive, blob entries only): 25 blobs under public/havenhostkit/tenant-book/, matching hosted/ exactly. Note: the first run of upload_pr.py counted the fonts directory tree entry as a 26th item and reported a mismatch after the uploads had already succeeded; the script was fixed to count blobs only, and a follow-up verification confirmed 25 blobs exactly. No re-upload was needed.
- PR files check: GET pulls/310/files lists exactly 25 files, all added, all under public/havenhostkit/tenant-book/. No file outside that path was touched.

## Pull request (NOT merged)

- PR number: 310
- PR URL: https://github.com/TheJoyDigi/thejoydigi/pull/310
- Title: HavenHostKit: hosted Tenant Welcome Book Builder with access-code gate
- Base: main. Head branch: havenhostkit-tenant-book-hosted.
- Head SHA: 3138ed74d299cfe3d7ffbd45543cfac3d1f0881b
- The PR was not merged, per instructions. A separate verify pass merges it.

## Listing copy changes

File: landlord-builder-launch/landlord-listing-copy.md (files only; Etsy was not touched).

- Listing 1 ($39 builder) only. Listing 2 ($19 fill-in PDF) copy is unchanged, apart from the file-level update note above it that records Listing 2 as unchanged.
- Added a file-level update note (2026-12-01) recording the code model, the hosted URL, and that the ZIP stays ungated.
- Description now opens with "TRY THE BUILDER FREE BEFORE YOU BUY" and the URL https://thejoydigi.com/havenhostkit/tenant-book/ as the first lines.
- Added a "PREFER TO BUILD ONLINE?" paragraph with the emailed personal access code explanation (code emailed to the Etsy account email within a few minutes, yours alone, typed once per device, unlimited downloads after that, downloadable builder never asks for a code).
- Added a "NOT A FIXED TEMPLATE FILE" differentiation section.
- Added a "A FIXED TEMPLATE VS THIS BUILDER" comparison block covering what you receive, try before you buy, your details, your own words, changes later, what you own, and help.
- Added a "YOUR PERSONAL ACCESS CODE, EMAILED TO YOU" section, an online alternative line in HOW IT WORKS, and a code note in the closing paragraph.
- Updated the privacy wording to match the hosted model honestly: answers and photo are never sent anywhere; only the typed access code is checked at download.
- Added FAQ entries: where the access code is, why the online builder asks for a code at download, whether this is just a template file, and whether you can try before you buy. The existing uploaded-information FAQ answer was updated with the same code-check wording.
- All existing accurate product facts and all legal-line wording were kept, including both occurrences of the footer "Terms as provided by the landlord. This book is a welcome guide, not a lease." (verified: 2 occurrences after the edit, same as before). Anything contradicting the code model was rewritten. Zero em or en dashes in the whole edited file (verified).

Other listing files checked: grep for this listing in new-shop/publish-package/listings-final.md and new-shop/etsy-listings.md returned no matches for Tenant Welcome, tenant-book, Landlord, or the tenant listing ID. The listing is absent from both files, as expected. Nothing was added to them.

## Anything that could not be done

Nothing outstanding. The only hiccup was the tree-count script bug described above (directory entry counted as a file), which was fixed in upload_pr.py and re-verified; the uploads, tree, PR files list, and PR head SHA are all confirmed above.
