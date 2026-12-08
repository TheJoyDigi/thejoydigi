# Memorial Program Builder: Hosted Gated Copy, Build Report

## Files created

- hosted/ at ~/workspace/goals/10-a-day-in-new-revenue/files/memorial-builder-launch/hosted/
  - Byte for byte copy of the memorial app/ source: app.js, book-data.js, fields-data.js, fonts.js, index.html, jspdf.umd.min.js, renderer.js, sample-data.js, style.css, and fonts/ with all 15 TTF files.
  - New file: gate-config.js (window.MPB_GATE, enabled: true, Etsy shop URL, Supabase project URL, and the public anon key copied from supabase-codes/DEPLOYED.md).
  - Gate ported into index.html, style.css, and app.js (details below).
- hosted-build/upload_pr.py at ~/workspace/goals/10-a-day-in-new-revenue/files/memorial-builder-launch/hosted-build/upload_pr.py (modeled on the wedding upload script, extended with layout confirmation, tree verification, and PR creation; it does not merge).
- This report: hosted-build/CLAUDE-REPORT.md.

## Diff summary vs app/

Only four paths differ between hosted/ and the original app/. Everything else is byte identical, confirmed by a recursive diff and by byte comparison during the copy.

- gate-config.js: new file only. Header comment describes this app: the hosted copy at thejoydigi.com/havenhostkit/memorial-program/ is gated; the packaged ZIP copy stays gate free.
- index.html: fineprint rewritten (answers and photos are never sent anywhere; only the typed access code is checked at download), gate dialog markup added with the exact gentle wording specified (eyebrow HAVENHOSTKIT, title "Enter the access code from your email", lede about trying free through the finished program, placeholder HHK-XXXXXX, button "Unlock my program", help line pointing to the order email and the offline copy), and gate-config.js loaded before app.js.
- style.css: gate styles appended only (2312 characters), taken from the wedding hosted copy, which uses the same design tokens as this app (paper, ink, gold, accent, display font variables), with the comment wording adapted from suite to program. The dialog follows the live theme, so it matches this app's quiet look.
- app.js: header comment updated (the stale "no access gate" wording replaced with an accurate hosted copy note), the full gate logic block added (validateCode against supabaseUrl plus /functions/v1/validate-code with anon key headers, unlock token handling, openGate, closeGate, tryUnlock, the same three error patterns: network failure, revoked, no match, all worded gently), config read from window.MPB_GATE, localStorage unlock key "mpb-unlocked-v1", and download() hooked so an enabled, locked gate opens the dialog instead of downloading, and a successful unlock continues into the real download. No confetti or celebratory effects were added; this app has none. The sample flow ("See a sample program") is untouched and works without a code; only the final download is gated.

## Checks

- node --check: passed for app.js, book-data.js, fields-data.js, renderer.js, sample-data.js, and gate-config.js. fonts.js and jspdf.umd.min.js were also checked and passed, so nothing was skipped.
- Em dash and en dash sweep over every created or edited text file (gate-config.js, index.html, style.css, app.js, memorial-listing-copy.md, this report): zero hits.
- Diff hosted/ vs app/: only gate-config.js (new), index.html, style.css, and app.js differ, as summarized above.
- Local serve test: hosted/ served with python3 -m http.server; curl returned 200 for every file, including index.html, all scripts and styles, gate-config.js, and two TTF font files.

## Repo and pull request

- Layout confirmed through the API before uploading: GET /repos/TheJoyDigi/thejoydigi returned 200, and GET contents of public/havenhostkit/wedding-stationery on main returned the expected sibling layout including gate-config.js. public/havenhostkit/memorial-program returned 404 on main, as expected for a new folder.
- Branch havenhostkit-memorial-program-hosted created from main head a6bc8d38f93e562ee3c9e9b1cd4cdb9d1216c2f1.
- All 25 hosted/ files uploaded byte exact through the Contents API, one commit per file, all under public/havenhostkit/memorial-program/.
- Branch tree confirmation: the recursive tree for the branch head lists exactly the 25 hosted/ files under public/havenhostkit/memorial-program/, matching hosted/ exactly, and zero files outside that path were added.
- PR number: 309
- PR URL: https://github.com/TheJoyDigi/thejoydigi/pull/309
- PR head SHA: d8840a87ec35ef80f0b5070e1e3766c9506479d1
- The PR was NOT merged, as instructed. A separate verify pass merges it.

## Listing copy changes

- File updated: ~/workspace/goals/10-a-day-in-new-revenue/files/memorial-builder-launch/memorial-listing-copy.md, Listing 1 ($39 builder) only. Listing 2 ($19 fill in door) verified byte unchanged.
- Changes, in this product's gentle register and mirroring the wedding Listing 1 code model treatment:
  - Header note added recording the code model switch, the hosted URL, and that the updated copy goes live only after the hosted version is verified live.
  - Description now opens with the plain first line "TRY THE BUILDER FREE BEFORE YOU BUY" followed by https://thejoydigi.com/havenhostkit/memorial-program/.
  - Added a "Prefer to build online?" paragraph explaining the emailed personal access code, one time entry per device, and unlimited downloads, with the offline copy never asking for a code.
  - Added a "What is different about this builder" list instead of a comparison block, because a side by side comparison felt too salesy for this product. It covers trying first, typing each detail once, photographs placed for you, simple changes, and what the buyer receives.
  - Added a "Your personal access code, emailed to you" section.
  - HOW IT WORKS gained an online alternative line; the privacy section and the privacy FAQ now match the hosted fineprint (only the typed access code is ever sent anywhere); the closing paragraph notes the code email and the spam folder step; three FAQs added (where is my code, why the online builder asks for a code, can I try before I buy).
  - All existing accurate product facts kept. Zero em dashes or en dashes in the whole edited file.
- Grep result: memorial-builder-launch's listing does not appear in files/new-shop/publish-package/listings-final.md or files/new-shop/etsy-listings.md (zero mentions of "memorial" in either). Noted here as instructed; nothing was added to those files.

## Not done / notes

- The PR is open and unmerged by design; live verification of thejoydigi.com/havenhostkit/memorial-program/ can only happen after the verify pass merges.
- No Etsy listing was touched, the original app/ was not modified, the packaged ZIP was not modified, and no Supabase function or database was changed.
- One follow up outside this build's scope: per the DEPLOYED.md addendum of 2026-11-30, the poller code allowlist currently holds only the Airbnb builder and the Wedding Stationery Builder, so Memorial Program Builder orders will not receive a code email until the listing is added to that allowlist and the product aware email wording is extended. That is a Supabase side change and was not part of this task.
