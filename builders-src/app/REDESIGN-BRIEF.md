# HavenHostKit Web Builder REDESIGN — build brief for Claude

You are redesigning a working client-side web app in this directory. The app
(`client/`) guides an Airbnb host through a few questions and generates a
finished 32-page printable welcome book PDF in the browser (jsPDF). It is
live at thejoydigi.com/havenhostkit/app/ and it WORKS, but the shareholder
verdict on its design is brutal: "the style is terrible, very boring... you
not making good product please impress me... have options for cover and
styling, make it fun and style, we on the web with lot of freedom not pdf
world."

## The bar

A real Airbnb host, on their phone, opens this and within 10 seconds thinks
"this is delightful, I want to use this." Not a reskin: a redesign. If a
direction looks mediocre, kill it and try another. Use what the web gives:
motion, live rendering, generous spacing, confident type, color, delight.
No emojis as UI decoration. No em dashes in any user-facing copy (use
commas, periods, or "·" instead). Plain friendly language throughout.

## Hard requirements

1. **Cover gallery as the new first step, "Pick your cover."**
   - At least 5 genuinely DISTINCT cover designs, distinct compositions,
     not color swaps of one layout. Suggested directions (riff freely):
     Classic Editorial (refined version of the current dark ink cover),
     Bold Colorblock (modern, oversized type, strong color fields),
     Coastal (airy, sand and sea tones, wave or sun motif drawn in CSS),
     Cabin Rustic (deep forest and bark tones, woodsy, badge-like),
     Minimal Luxe (cream, hairline rules, letterspaced small caps, gold
     accent). A 6th is welcome if it is truly distinct.
   - Each gallery card renders the cover LIVE with the host's property
     name. Put a property-name input at the top of this step so the
     gallery personalizes as they type. Big tappable cards, clear selected
     state.
   - Also on this step (or its own sub-area): the style theme picker
     (requirement 2) as visual swatch cards.

2. **At least 4 style themes** (palette + font pairing). Each theme must:
   - Restyle the app itself (CSS variables: background, ink, accents,
     button, header) instantly when tapped.
   - Restyle the generated book: its cover AND headings/accents through
     the book where the renderer allows.
   - Suggested: Heritage (Fraunces + Inter, ink #1A2E28 / cream / 
     terracotta, the current kit), plus three that feel clearly
     different, e.g. a warm sunwashed theme, a deep forest theme, a
     charcoal-and-gold luxe theme. Font pairings must use real embeddable
     fonts (see Fonts below).

3. **The book must follow the choice.** `window.HHK.generateBook(values)`
   must read `values.cover` and `values.theme` and produce the 32-page
   PDF with that cover design and theme applied (cover fully per design;
   theme palette + display font through headings/accents). Keep the
   existing interface: test_client.js loads fonts.js, book-data.js,
   fields-data.js, renderer.js in Node and calls generateBook(values).

4. **Fun, web-native flow.** Smooth animated transitions between steps,
   a progress indicator that feels rewarding (labels that encourage,
   not just "Step N of 7"), friendly microcopy, a genuinely satisfying
   finish moment on the review/download screen (motion and a reveal of
   their finished cover, no emoji). Live preview stays: cover preview
   must render the SELECTED cover design and theme, updating as they
   type; keep At a Glance and WiFi preview tabs, themed.

5. **Keep the ease contract.** One topic per screen, only essentials
   required, defaults prefilled, autosave to localStorage (now including
   cover and theme; keep the existing load/merge behavior working),
   under 5 minutes end to end, big tap targets, mobile-first. Total
   steps becomes 7 with the cover step; that is fine. Do not add any
   other friction. No access code, no accounts, nothing server-side.

## Architecture notes (current state, verified)

- `client/index.html` shell: header (brand + progress), form column,
  preview column with tabs. Scripts: jspdf, fonts.js, book-data.js,
  fields-data.js, renderer.js, app.js.
- `client/app.js` (~240 lines): screens built from window.FIELDS.steps
  plus picks plus review; values object; LS_KEY "hhk-filler-v1";
  renderPreview() hand-builds cover/glance/wifi HTML previews.
- `client/renderer.js` (~490 lines): jsPDF port of the Python engine.
  STYLE_FONT / STYLE_COLOR maps, Flow class for wrapped styled text,
  32 pages from window.BOOK data. Colors are module constants today;
  parameterize them per theme.
- `client/book-data.js`: the 32 pages as structured blocks. Do not change
  the book's words.
- `client/fields-data.js`: generated from fields.py by
  build_client_assets.py. Cover/theme are app state, NOT form fields;
  keep them out of fields.py. Store them on the same values object with
  defaults (e.g. cover: "editorial", theme: "heritage") so autosave and
  generateBook get them naturally.
- `client/style.css`: only ~80 lines today. This is where most of the
  "boring" lives. Go big: a real design system, cards, shadows, motion.

## Fonts

Only Fraunces + Inter TTFs exist locally (~/workspace/.fonts and
client/fonts/). For new pairings, download static TTFs of open-license
(OFL) fonts from Google Fonts (github.com/google/fonts raw files or the
google-webfonts-helper API). Pick families with real static TTFs that
jsPDF can embed. You need each font in two places:
- `client/fonts/` + @font-face in style.css for the app/preview.
- `client/fonts.js` (base64 bundle the renderer registers with jsPDF).
  build_client_assets.py generates fonts.js; extend or mirror its
  approach for the new families, and register them in renderer.js
  STYLE_FONT under the theme's font keys.
Keep payload sane: only the weights you actually use (regular, bold,
italic where needed), latin only. Verify embedding afterwards with
pdffonts (emb = yes) on generated sample books.

## Verification you must run before declaring done

1. `node test_client.js sample/sample-property.json /tmp/t1.pdf` still
   produces 32 pages (existing behavior intact, default cover/theme).
2. Create TWO new sample value files in redesign-samples/ (copy
   sample/sample-property.json, set different cover + theme combos, use
   a different property name in one, e.g. a beach house and a cabin) and
   generate both books into redesign-samples/. For each: pdfinfo shows
   32 pages, US Letter; pdffonts shows embedded fonts including the
   theme's display font; pdftotext contains the property name and WiFi
   password.
3. Render page 1 of each sample book with pdftoppm at ~100 dpi into
   redesign-samples/ (these are two of the deliverable sample covers).
4. Screenshots at phone width (390x844) of the live app: cover gallery,
   one form step, review/finish screen, saved into redesign-samples/.
   Serve client/ with `python3 -m http.server` and use the headless
   Chrome at /opt/meta-chromium/chrome, or a small puppeteer-core script
   (npm i puppeteer-core in a scratch folder) pointed at that binary so
   you can seed state and click through steps. Screenshots must show the
   NEW design, with a sample property name in the gallery.
5. Serve the app and click through it yourself in headless Chrome at
   least once end to end (or drive it via puppeteer-core): select a
   non-default cover and theme, advance to review, confirm no console
   errors break the flow.

## Deliverables

- Updated `client/` (the deployable app). This folder's contents deploy
  verbatim to public/havenhostkit/app/ in the site repo.
- `redesign-samples/`: 3 phone screenshots, 2 sample book PDFs, 2
  rendered sample covers, the 2 sample JSONs used.
- `REDESIGN-NOTES.md` in this directory: covers list with one-line
  descriptions, themes list (palette + fonts), what carries into the
  book, verification results with numbers, and anything you cut or
  could not do.
- Do NOT do any git/GitHub work, do NOT publish anything, do NOT spend
  money. Local files only.

Work in this directory. Take the time to iterate on the visuals: build a
first pass, screenshot it, judge it against the bar honestly, and refine.
A generic template look is a failure. Distinct, confident, warm, and fun
is the target.
