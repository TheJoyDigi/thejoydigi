# Wedding Stationery Builder: Hosted Code Model Build Record

Built 2026-11-30 at Long's direction: the wedding stationery builder now
sells on the same model as the Airbnb Welcome Book Builder. What is sold
is not just a fixed template file; the builder is public to try, and the
buyer's personal access code unlocks downloading the finished suite
from the hosted copy.

## What was hosted where

- Hosted URL: https://thejoydigi.com/havenhostkit/wedding-stationery/
- Repo: TheJoyDigi/thejoydigi, folder public/havenhostkit/wedding-stationery/
  (sibling of the Airbnb app at public/havenhostkit/app/)
- 25 files: the full wedding app, byte-identical to the packaged app
  except for the gate. Local source of the hosted copy:
  files/wedding-builder-launch/hosted/
- Gate: gate-config.js defines window.WSB_GATE with enabled: true and
  the same havenhostkit Supabase project (qfzbfuvjskwqttodongu) and
  validate-code function as the Airbnb builder. Trying the builder is
  free through every step; only the final suite download asks for the
  code. Unlock state is stored under localStorage key wsb-unlocked-v1.
  One wording fix was made in the hosted copy only: the fineprint now
  says answers and photo are never sent anywhere and only the typed
  access code is checked at download.
- The packaged ZIP (wedding-stationery-builder.zip) is unchanged and
  gate-free, as is the original app/ source. Buyers who prefer offline
  never see a code prompt.

## Pull request

- PR #308: https://github.com/TheJoyDigi/thejoydigi/pull/308
- Branch havenhostkit-wedding-stationery-hosted, head SHA
  e0a1bd2c8e00eb7718308303cc28557c4a1e8ee4 (verified before merge: all
  25 changed files confined to public/havenhostkit/wedding-stationery/)
- Merged pinned to that head SHA. Merge commit:
  a6bc8d38f93e562ee3c9e9b1cd4cdb9d1216c2f1
- Check note: GitGuardian flagged the PR, the same false positive as PR
  #302. The flagged value is Supabase's public anon key, verified
  byte-identical to the key already live on main in the Airbnb app's
  gate-config.js. No new secret was introduced; nothing was rotated.

## Live verification (2026-11-30, after Vercel propagation)

Passed:
- https://www.thejoydigi.com/havenhostkit/wedding-stationery/ returns
  HTTP 200 and serves the gate dialog markup and the gate-config.js
  script tag (the apex host 308-redirects to www first, as everywhere
  on this site).
- gate-config.js serves live with enabled: true and the real project
  URL; app.js serves live and references WSB_GATE and validate-code.
- validate-code contract, tested directly against the live function
  with codes derived in memory (never printed):
  unused pool code: HTTP 401 invalid_code.
  revoked deploy-test code: HTTP 401 code_revoked.
  assigned test code: HTTP 200 with a valid unlock token (30-day
  expiry). The test code was claimed through the real assign_next_code
  RPC under order TEST-WEDDING-VERIFY-001, validated, then fully
  restored. Pool state after restore, verified by query: 199 unused,
  1 revoked (the 2026-11-27 deploy test), 0 assigned. No sellable code
  was burned.
- Local pre-merge checks (checks.py): node --check on all JS, em/en
  dash sweep zero, diff scope limited to gate-config.js plus gate
  changes in index.html, style.css, app.js, and a local serve test with
  byte-matched 200s on all 25 files.

NOT verified, stated plainly:
- The in-browser click-through (dialog opens on download click, error
  message shows, unlock continues to a real PDF download) was not
  exercised on the live page. Headless Chrome on this VM cannot load
  the site: the VM's egress proxy requires authentication, Chrome
  fails it with ERR_TUNNEL_CONNECTION_FAILED, passing credentials in
  the proxy URL returns ERR_NO_SUPPORTED_PROXIES, and CDP Fetch auth
  handling stalls requests in chrome-headless-shell. The gate code was
  ported line for line from the Airbnb builder's live gate, which runs
  this exact flow in production, and the server contract it depends on
  is verified above. First real wedding order will also exercise it;
  the manual fallback is scripts/issue-code.mjs.

## Poller wiring: DONE and deployed 2026-11-30

- Wedding Stationery Builder listing 4629475634 ($39) is code-bearing
  for real. pollCore.js now carries CODE_LISTING_IDS
  ["4627333374", "4627322299", "4629475634"] (A, B, and wedding) with
  earnsCodeById(); poll-etsy-orders also still honors the original
  title-keyword rule. The fill-in door 4629467407 is deliberately not
  included and earns no code.
- Tests: 39 passed, 0 failed (tests/run-tests.mjs), including wedding
  title, door title, and all ID checks.
- Deployed: poll-etsy-orders version 6, ACTIVE. Live checks right after
  deploy: wrong cron secret returned {"error":"forbidden"}; the real
  secret returned {"polled":0,"outcomes":[]}.
- Full detail: files/supabase-codes/WEDDING-CODE-WIRING.md

## The exact remaining step before the code email is correct for wedding buyers

The poller will now assign and email a code on a wedding sale, but
_shared/email.js still builds the Airbnb email for every order: its
link points at the Airbnb builder and it says "finished book". A
wedding buyer would receive a working code with the wrong link and the
wrong words. Before the live wedding listing leans on the emailed code,
make buildCodeEmail product-aware (wedding orders get
https://thejoydigi.com/havenhostkit/wedding-stationery/ and "finished
suite" wording), extend the tests with a wedding receipt asserting the
wedding URL, and redeploy poll-etsy-orders. Steps are written out in
files/supabase-codes/WEDDING-CODE-WIRING.md. The manual issue-code
script has the same Airbnb wording, so use it knowing that until the
fix lands.

## Listing copy status

- wedding-listing-copy.md Listing 1 now carries the full code model:
  the emailed unique code sections and FAQs, the NOT A FIXED TEMPLATE
  FILE differentiation section, the A FIXED TEMPLATE VS THIS BUILDER
  comparison block with the one-purchase value line, and
  try-before-you-buy FAQs. Zero em/en dashes. Listing 2 is unchanged
  (no code).
- The live Etsy listing 4629475634 still carries the earlier ZIP-model
  copy. Per the plan, the updated copy, including this differentiation
  and comparison "best listing" pass, is applied to the live listing
  only after the hosted version verifies, as a separate step. No live
  Etsy listing was edited in this build.
- Listing A (Airbnb flagship) comparison: A already carries most of the
  equivalent language: free to try every step before buying, a "Why a
  builder, not a template" section, the emailed-code bullet and FAQs,
  and the two-things-you-get FAQ. What A lacks is the explicit
  side-by-side comparison block and a direct "not the same file for
  every buyer / no two books alike" line. Verdict: A does not need the
  full pass; an optional later consistency pass could lift the
  comparison block format into A (and B) when time allows.

## Show every piece pass (2026-11-30, Long's direction)

Long: "On our listing you should show all of the template we have." Audit of the original six images found two pieces named in the contents graphic but never actually shown: the thank you card and the favor tag sheet; the table numbers appeared only as a single page. Two images were added to tools/build_listing_images.py and built in the same style from the same real sample suite (listing-images/ now holds eight):

- wsb-1-hero.png: welcome sign in both looks (Ivory Script and Garden Botanical), plus the builder itself
- wsb-2-inside.png: ceremony program, menu card
- wsb-3-contents.png: text inventory naming every piece
- wsb-4-placecards.png: place card sheet, plus the guest list step in the builder
- wsb-5-how.png: how it works (no suite piece)
- wsb-6-get.png: the builder, one table number page, the Quick Start Guide
- wsb-7-pieces.png (NEW): thank you card, favor tag sheet (all six tags, dashed guides and punch circles visible)
- wsb-8-numbers.png (NEW): table numbers 1, 5, 9, and 12 as a spread, standing for the full set of 12

Coverage confirmed: every piece of the suite (welcome sign, ceremony program, table numbers 1 to 12, place cards, menu card, thank you card, favor tag sheet) is now visibly shown in at least one image, verified by viewing the two new renders directly. One honest exception, unchanged from the original build: the photo version of the welcome sign is not pictured, because the only test photograph available is an illustration stand in; the listing copy describes the photo option and image 1 shows the monogram version. The description also gained a plain EVERYTHING IN YOUR SUITE inventory right after the comparison block, listing each piece with its size and format. The live listing currently carries the original six images; the two new images join it when the updated copy and images are applied to the live listing (the separate step owned by the parent). The same show everything principle is flagged for the Listing A (Airbnb flagship) pass afterward.
