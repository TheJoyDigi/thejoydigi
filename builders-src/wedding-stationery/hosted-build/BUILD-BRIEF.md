# Build Brief: Hosted Wedding Stationery Builder with Access-Code Gate

You are building ONE thing: a hosted, code-gated copy of the Wedding
Stationery Builder app, published to the TheJoyDigi/thejoydigi repo via a
pull request you must NOT merge. A separate verify pass merges it.

## Sources (read before writing anything)

- Wedding app source (gate-free original, DO NOT MODIFY IT):
  ~/workspace/goals/10-a-day-in-new-revenue/files/wedding-builder-launch/app/
  (index.html, app.js, renderer.js, book-data.js, fields-data.js,
  sample-data.js, style.css, fonts.js, jspdf.umd.min.js, fonts/ with TTFs)
- Gate pattern to port (the Airbnb builder's client source):
  ~/workspace/goals/10-a-day-in-new-revenue/files/web-filler-app/client/
  (gate-config.js, plus the gate dialog markup in index.html, the gate
  styles in style.css, and the gate logic block in app.js around the
  HHK_GATE / validateCode / openGate / tryUnlock code, roughly lines
  350 to 470)
- Deployment record for the live gate (facts, project URL, anon key):
  ~/workspace/goals/10-a-day-in-new-revenue/files/supabase-codes/DEPLOYED.md

## The build

Create the hosted copy at:
~/workspace/goals/10-a-day-in-new-revenue/files/wedding-builder-launch/hosted/

1. Copy every file from the wedding app/ source into hosted/, including
   the fonts/ directory and all TTF files, byte for byte.
2. Add hosted/gate-config.js: same shape as the Airbnb one, with
   enabled: true, etsyShop "https://www.etsy.com/shop/HavenHostKit",
   supabaseUrl "https://qfzbfuvjskwqttodongu.supabase.co", and the real
   anon key copied from DEPLOYED.md (it is public-safe; it already ships
   in the live Airbnb app). Adjust the header comment so it describes
   THIS app: hosted copy at thejoydigi.com/havenhostkit/wedding-stationery/
   is gated; the packaged ZIP copy stays gate-free. Name the config
   object window.WSB_GATE so it can never collide with the Airbnb app.
3. Port the gate into the hosted copy only:
   - index.html: add the gate dialog markup (adapted from the Airbnb
     one) and load gate-config.js BEFORE app.js. Dialog wording, wedding
     voice, no em dashes and no en dashes anywhere:
     - Eyebrow: "HAVENHOSTKIT"
     - Title: "Enter the access code from your email"
     - Lede: "Trying the builder is free, right through the last piece.
       Downloading your finished suite asks for the personal access code
       from your purchase."
     - Input placeholder: "HHK-XXXXXX"
     - Button label: "Unlock my suite"
     - Help line: "Bought it on Etsy? Your code is in the email we sent
       right after your order. No code yet? The offline copy inside your
       Etsy download works with no code at all."
   - style.css: append the gate styles, adapted from the Airbnb app's
     gate CSS to this app's class names and design tokens (the wedding
     app uses Cormorant Garamond / Fraunces and its own palette; make the
     dialog match the wedding app, not the Airbnb one).
   - app.js: port the gate logic (validateCode against
     supabaseUrl + "/functions/v1/validate-code" with the anon key
     headers, unlock token handling, openGate/closeGate/tryUnlock with
     the same three error messages pattern: network failure, revoked,
     no match). Differences from the Airbnb version:
     - Read config from window.WSB_GATE.
     - localStorage unlock key: "wsb-unlocked-v1" (NOT the Airbnb key).
     - In download(): if the gate is enabled and not unlocked, open the
       gate instead of downloading; after a successful unlock, continue
       into the real download. Everything else about download() stays
       identical. Update the stale comments in app.js that say "There is
       no access gate" so the hosted copy describes the gate accurately.
   - The sample / "See a sample suite" flow must keep working without a
     code (only the final download is gated), exactly like the Airbnb app.
4. Checks, all must pass before the PR:
   - node --check on every .js file in hosted/ (except jspdf.umd.min.js
     and fonts.js if node chokes on their size; say so if skipped).
   - Em dash / en dash sweep over every text file you created or edited:
     zero hits.
   - Diff hosted/ against the original app/: the ONLY differences are
     gate-config.js (new), index.html (gate markup + script tag),
     style.css (appended gate styles), app.js (gate logic + download
     hook + comment updates). List the diff summary in your report.
   - Serve hosted/ locally (python3 -m http.server) and curl every file
     to confirm 200s, including one TTF and gate-config.js.

## The pull request (do NOT merge it)

Use the stored GitHub credential through the helper:
python3 ~/workspace/custom-connectors/custom.legacy-github/bin/gh_api.py METHOD /path [body.json]
(It attaches the credential itself. Never print or save any token.)

1. GET /repos/TheJoyDigi/thejoydigi to confirm access, and
   GET /repos/TheJoyDigi/thejoydigi/contents/public/havenhostkit/app on
   main to confirm the repo layout (the Airbnb app lives there). The
   wedding app goes in the sibling folder:
   public/havenhostkit/wedding-stationery/
   If that layout is NOT what the repo shows, stop and report what you
   found instead of inventing a path.
2. GET /repos/TheJoyDigi/thejoydigi/git/ref/heads/main for the base SHA.
   Create branch havenhostkit-wedding-stationery-hosted from it.
3. Upload EVERY file from hosted/ to
   public/havenhostkit/wedding-stationery/<relative path> on that branch
   via the Contents API (PUT contents; base64 content; binary files like
   TTFs and jspdf included, byte-exact). One commit per file is fine.
   After uploading, GET the branch tree (git/trees with recursive=1) and
   confirm the wedding-stationery file list matches hosted/ exactly and
   that NO file outside public/havenhostkit/wedding-stationery/ was
   touched.
4. Create the PR: base main, head havenhostkit-wedding-stationery-hosted,
   title "HavenHostKit: hosted Wedding Stationery Builder with access-code gate",
   body summarizing: hosted copy of the wedding stationery builder at
   /havenhostkit/wedding-stationery/, download gated by the same Supabase
   validate-code system as the Airbnb builder, packaged ZIP unchanged
   and gate-free, no other paths touched.
5. DO NOT MERGE. Report the PR number, PR URL, and the head SHA (the
   branch tip commit) exactly.

## Report

Write ~/workspace/goals/10-a-day-in-new-revenue/files/wedding-builder-launch/hosted-build/CLAUDE-REPORT.md
containing: files created, the diff summary vs the original app, every
check result, the repo tree confirmation, PR number/URL/head SHA, and
anything you could not do. Also print the same summary to stdout.

## Hard rules

- Never print, log, or copy any credential, token, or access code value.
  The Supabase anon key in gate-config.js is the one exception: it is a
  public key already shipped in production code (see DEPLOYED.md).
- Do not modify the original wedding app/, the packaged ZIP, any Etsy
  listing, or any Supabase function or database.
- No em dashes or en dashes in anything you write.
- If a step fails twice, stop and report the failure honestly instead of
  working around it silently.
