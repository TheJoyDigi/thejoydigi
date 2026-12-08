# CLAUDE-REPORT: Hosted Realtor Book Builder build

Run: 2026-12-01 (America/Los_Angeles).

Status: COMPLETE. The hosted copy is built locally, every check passed, the branch was uploaded byte-exact, the tree was verified, and pull request 311 was opened. The PR was NOT merged, per the task. A separate verify pass merges it.

## Files created

Hosted copy at realtor-builder-launch/hosted/ (25 files total):

- Copied byte for byte from app/ (verified with diff -r, IDENTICAL before any edit): app.js, book-data.js, fields-data.js, fonts.js, index.html, jspdf.umd.min.js, renderer.js, sample-data.js, style.css, and fonts/ with all 15 TTFs (cormorant-garamond 500, 500italic, 700; fraunces regular, italic, 600, 700; inter regular, italic, 500, 600, 700; montserrat regular, 600, 700).
- New: gate-config.js. window.RBB_GATE = { enabled: true, etsyShop: "https://www.etsy.com/shop/HavenHostKit", supabaseUrl: "https://qfzbfuvjskwqttodongu.supabase.co", supabaseAnonKey: the public anon key copied from supabase-codes/DEPLOYED.md }. Header comment describes this app: the hosted copy at thejoydigi.com/havenhostkit/realtor-book/ is gated; the packaged ZIP copy stays gate-free. The config name window.RBB_GATE cannot collide with the Airbnb window.HHK_GATE or the wedding window.WSB_GATE.
- Edited: index.html, style.css, app.js (details in the diff summary below).

Also created:

- realtor-builder-launch/hosted-build/upload_pr.py: the upload and PR script, modeled on the wedding one, with HOSTED = the realtor hosted/ dir, DEST = "public/havenhostkit/realtor-book", BRANCH = "havenhostkit-realtor-book-hosted". It uses the stored custom.github credential via dynamic_credentials; no token was printed or logged.
- This report.

The original app/, the packaged ZIP (realtor-book-builder.zip), every Etsy listing, and every Supabase function and database were not touched.

## Diff summary vs app/

diff -rq result: ONLY gate-config.js (new), index.html, style.css, and app.js differ. Every other file is byte-identical.

- index.html: fineprint under the action bar rewritten to the wedding hosted wording pattern: answers and photo are never sent anywhere; only the access code typed is checked at download. Gate dialog markup added after the confetti div: eyebrow "HAVENHOSTKIT", title "Enter the access code from your email", lede "Trying the builder is free, right through the finished book. Downloading your book asks for the personal access code from your purchase.", input placeholder "HHK-XXXXXX", button "Unlock my book", help line "Bought it on Etsy? Your code is in the email we sent right after your order. No code yet? The offline copy inside your Etsy download works with no code at all." gate-config.js is loaded as the first script, before jspdf and before app.js.
- style.css: pure append at the end (32 added lines): the gate styles adapted from the wedding hosted copy to this app. The dialog uses the live theme tokens, so it follows the chosen book style (display font, paper, ink, gold, accent), with a gold hairline border, inset frame, and an ink-tinted scrim.
- app.js: header comment updated (the stale "There is no access gate: the download is always available" claim replaced with an accurate description of the hosted gate). The "No access gate" comment before download() replaced with the ported gate block: reads window.RBB_GATE, localStorage unlock key "rbb-unlocked-v1", storedToken, gateUnlocked, validateCode POSTing to supabaseUrl + "/functions/v1/validate-code" with apikey and Authorization Bearer anon key headers, openGate, closeGate, tryUnlock with the same three error patterns (network failure: "Couldn't check your code. Check your connection and try again."; revoked: product-named message for the Realtor Book Builder; no match: "That code does not match..."). One hook line at the top of download(): if not unlocked, open the gate instead of downloading; after a successful unlock, tryUnlock stores the token, closes the dialog, and calls download() again so the real download continues. Everything else in download() and the app is identical. The sample data flow does not touch the gate, so trying the builder and loading sample data keep working with no code; only the final download is gated.

## Check results

- node --check on every .js in hosted/: PASS on all 8 files, including jspdf.umd.min.js and fonts.js (neither was skipped; both parsed cleanly): app.js, book-data.js, fields-data.js, fonts.js, gate-config.js, jspdf.umd.min.js, renderer.js, sample-data.js.
- Em dash / en dash sweep over every text file created or edited (hosted gate-config.js, index.html, style.css, app.js, plus upload_pr.py, this report, and the edited listing copy): PASS, zero hits. The sweep was run in Python over the Unicode code points U+2014 and U+2013.
- Diff hosted/ vs app/: PASS, scope exactly as summarized above.
- Local serve: python3 -m http.server over hosted/, then curl of every file: PASS, all HTTP 200, including gate-config.js (200, 1443 bytes) and one TTF (fonts/fraunces-v38-latin-regular.ttf, 200, 33244 bytes). Full list: index.html, style.css, app.js, gate-config.js, book-data.js, fields-data.js, sample-data.js, renderer.js, fonts.js, jspdf.umd.min.js, and the TTF, all 200.

## Repo layout confirmation

- GET /repos/TheJoyDigi/thejoydigi: OK, repo TheJoyDigi/thejoydigi.
- GET /repos/TheJoyDigi/thejoydigi/contents/public/havenhostkit/wedding-stationery on main: OK, present and contains gate-config.js, confirming the sibling-folder layout. Destination public/havenhostkit/realtor-book/ matches that layout.
- Main head SHA at branch creation: a6bc8d38f93e562ee3c9e9b1cd4cdb9d1216c2f1.

## Repo tree confirmation

- Branch havenhostkit-realtor-book-hosted created from main; 25 files uploaded via the Contents API, each returning 201, byte-exact from hosted/.
- GET git/trees for the branch head (recursive): the realtor-book file list matches hosted/ exactly (25 files, True).
- Changed paths vs main: 25, all inside public/havenhostkit/realtor-book/. Files outside that folder touched: none (empty list).

## Pull request (NOT merged)

- PR number: 311
- PR URL: https://github.com/TheJoyDigi/thejoydigi/pull/311
- Head SHA: 6b9406b725567ae82ade6181c1341166ed8c3585
- Title: "HavenHostKit: hosted Realtor Book Builder with access-code gate"
- Base main, head havenhostkit-realtor-book-hosted. Body states: hosted copy at /havenhostkit/realtor-book/, download gated by the same Supabase validate-code system as the Airbnb and wedding builders, packaged ZIP unchanged and gate-free, no other paths touched.

## Listing copy changes

File edited (files only, Etsy not touched): realtor-builder-launch/realtor-listing-copy.md, flagship $39 builder listing only. The $19 seller-guide door copy is unchanged.

- Added an update note (2026-12-01) recording the code model, the hosted URL, and that the copy goes live only after the hosted version is verified live; the door listing is noted as unchanged with no builder and no code.
- Description now opens with "TRY THE BUILDER FREE BEFORE YOU BUY" and the URL https://thejoydigi.com/havenhostkit/realtor-book/, followed by the try-free explanation and the access code download step.
- Added a "Not a fixed template" differentiation section and a "A fixed template vs this builder" comparison block (what you receive, try before you buy, your photo, changes later, what you own, help if you get stuck).
- Added a "Your personal access code, emailed to you" section: unique code assigned to the order, emailed to the Etsy account email within a few minutes, spam folder note, unlimited downloads after one entry per device, code not inside the download files, offline builder never asks for a code.
- "What is included" now lists the online builder plus the emailed code alongside the offline ZIP, which is stated to never ask for a code.
- Fixed contradicting claims: "there is no account and no server" rewritten so answers and photo are never uploaded and only the typed code is checked in the online builder; the Delivery section now covers the emailed code as separate from the download; the answers-and-photo FAQ now carries the same code-check clarification.
- Added four FAQs mirroring the wedding listing: Where is my access code? Why does the online builder ask me for a code when I download my book? Is this just a template file? Can I try it before I buy?
- All existing accurate product facts kept (16 pages, covers and styles, photo handling, numbers policy, licensing, legal limits). Whole edited file swept: zero em dashes and zero en dashes.

Other listing files checked: grep for "realtor" (case-insensitive) in new-shop/publish-package/listings-final.md and new-shop/etsy-listings.md returned no hits. This listing is absent from both files, as expected. Nothing was added to either file.

## Anything not done

- Nothing outstanding. The PR is open and unmerged by design; merging and live verification are the separate verify pass.
- Note for the verify pass: the Supabase poller allowlist currently covers only the Airbnb builder and the Wedding Stationery Builder (per DEPLOYED.md, 2026-12-01 addendum), so a Realtor Book Builder order will not auto-assign or auto-email a code until the realtor listing ID is added to the allowlist and the product email wording is extended. That change is outside this task (no Supabase changes were made) and is flagged here for the parent to decide on.
