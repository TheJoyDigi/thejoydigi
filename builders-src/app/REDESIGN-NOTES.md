# HavenHostKit web builder · redesign notes (2026-11-24)

The app in `client/` was redesigned against REDESIGN-BRIEF.md. It is still
100% client-side: no accounts, no server, autosave in localStorage. The
deploy unit is the same, `client/` copied verbatim to
`public/havenhostkit/app/`. Nothing was published and no git work was done.

## What a host sees now

1. **Pick your look** (new first step). A fan of three live book covers
   floats at the top and shows their name as they type into a big input set
   in the theme's display font. Below it are the style swatches and a
   six-cover gallery. Every card is the real cover, drawn live, with a spine
   shade, lift-on-hover, a shine sweep and a check badge when selected.
   Tapping a style recolors and re-fonts the entire app instantly, including
   all six covers.
2. **The basics** · 3. **WiFi and arrival** · 4. **House rules** ·
   5. **Safety net** · 6. **Local favorites**. One topic per screen.
   Required fields come first in their own card ("Needed" chip). Optional
   ones sit below under "Nice extras" and are prefilled where the kit has a
   default. Filled fields get a check, missing required ones shake. Local
   picks are an accordion, so 25 inputs become 5 tidy cards.
7. **Ready to print.** Confetti in theme colors (drawn shapes, no emoji),
   then their finished cover swings in as a 3D book with page edges and a
   shine. Three counters tick up (32 pages, spots filled with their details,
   times their name appears), followed by one big download button ("Binding
   your 32 pages", then "Downloaded" with a second confetti burst), quick
   "change cover or style / edit details" chips, and a collapsible details
   check with per-section Edit links.

Throughout: a 7-segment progress bar with encouraging labels ("Great start",
"Halfway there", "Almost there", "All done"), direction-aware slide
transitions with staggered content, soft drifting color blobs in the theme's
palette, a sticky action bar with contextual buttons ("Next: WiFi and
arrival", "Finish my book"), Enter-to-advance, and reduced-motion support.
The live preview (Cover / At a Glance / WiFi, all themed) is a sticky column
on desktop. On phones it is a bottom sheet opened from a mini-cover button in
the action bar, so it never covers a field.

## Covers (6, distinct compositions)

| id | Name | One line |
|---|---|---|
| `editorial` | Classic Editorial | Full-bleed ink, giant ghost initial bleeding off the edge, monogram from the property's own initials, gold rule, two-column footer. |
| `colorblock` | Bold Colorblock | Top 2/3 is a field of accent color with the name stacked huge; a "Guest Guide" sticker circle straddles the edge; ink footer band. |
| `coastal` | Coastal | Airy paper sky, centered name, a low sun with halo rings and gulls, four rolling wave bands from light to deep; address set on the water. |
| `cabin` | Cabin Badge | Night sky with stars and a crescent moon, a ringed badge with a pine icon, the name on a notched ribbon, a two-layer pine forest, double gold frame. |
| `luxe` | Minimal Luxe | Paper, double hairline frame, diamond and hairlines, initials in a gold roundel, name in letterspaced capitals, gold dash, italic line. |
| `arch` | Sunset Arch | Retro five-band rainbow arch with a half sun on the horizon, sparkles, name centered underneath. |

Each cover is written once as a vector "scene" in `renderer.js`
(rects, circles, Bezier paths, text with exact jsPDF metrics). The same scene
renders to **jsPDF** for the book and to **SVG** for the gallery, the hero
fan, the preview and the 3D finish book, so what the host taps is exactly
what prints. Text is fitted and line-balanced (tested with 1-word,
2-word, 11-word and empty names). Covers use theme color roles, so all 30
cover-and-theme combinations work.

## Themes (5)

| id | Name | Palette (ink / paper / accent / accent 2 / gold) | Display face (app + book) | App body face |
|---|---|---|---|---|
| `heritage` | Heritage | #1A2E28 / #FAF6F0 / #C67B5C / #8A9B8E / #C9A86A (the current kit) | Fraunces | Inter |
| `sunwashed` | Sunwashed | #1F3A4D / #FBF3E8 / #E2674A / #4C9BA8 / #F0B544 | DM Serif Display | DM Sans |
| `timber` | Timber | #2B211A / #F4EDE1 / #B4452F / #647D4C / #D9A24A | Zilla Slab | Work Sans |
| `noir` | Noir & Gold | #1D1D1F / #F7F3EC / #A6814B / #6F7E88 / #C6A673 | Cormorant Garamond | Montserrat |
| `citrus` | Citrus Pop | #2E1B45 / #FFF7EC / #FF6A3D / #14A396 / #FFC23D | Bricolage Grotesque | DM Sans |

All fonts are OFL, latin-only static TTFs from Google Fonts (via
google-webfonts-helper), in `client/fonts/`, each with an `@font-face` in
`style.css`. Contrast on paper: body ink 10.8 to 15.2:1; small label color
4.5 to 4.8:1 (Heritage keeps the kit's original 3.6:1 gold).

## What carries into the book

`window.HHK.generateBook(values)` reads `values.cover` and `values.theme`
(unknown or missing ids fall back to `editorial` / `heritage`, so old
callers and `test_client.js` behave exactly as before).

- **Page 1:** the chosen cover, fully.
- **Pages 2 to 31:** the theme palette everywhere the kit used color (page
  backgrounds, kicker labels, headline rules, bullets, numbers, check boxes,
  callout tints, placeholder highlights, the emergency bar, footers, page 31
  frame). The theme display face is used for every headline, card title,
  numbered list figure and the big "03" on page 19. Body text stays Inter in
  every theme, so the tested page-fit logic is unchanged.
- **Page 32:** the back cover in theme ink with the display face.
- Only Inter plus the chosen theme's display face are embedded (the old
  renderer embedded every registered face).

## Files changed

- `client/index.html`, `client/style.css` (about 80 lines → a 410-line design system), `client/app.js` (rewritten).
- `client/renderer.js`: themes, cover scene engine (PDF + SVG), themed palette and faces, per-theme font registration. The Flow / block layout code is untouched apart from color and face names.
- `client/fonts/` + `client/fonts.js`: new faces added. All TTFs were re-subset with fontTools (latin + typographic punctuation, hinting dropped), which keeps the bundle sane: `fonts.js` is 1,077,918 bytes for 19 faces (was 715,945 for 10).
- `build_client_assets.py`: now reads TTFs from `client/fonts/` and bundles the new faces. Re-running it reproduces `book-data.js` and `fields-data.js` byte-for-byte (verified with `cmp`).
- `fields.py`, `book-data.js` and the book's words are untouched. Cover and theme are app state on the values object (defaults `editorial` / `heritage`). They autosave with everything else, and older saves without them merge cleanly.

## Verification (all run 2026-11-24)

1. `node test_client.js sample/sample-property.json /tmp/t1.pdf` → 32 pages, 612 x 792 pt (letter), Heritage + Editorial by default.
2. Two new samples in `redesign-samples/`:

   | Sample | Cover / theme | pdfinfo | Embedded fonts (pdffonts, emb = yes) | pdftotext |
   |---|---|---|---|---|
   | `sample-beach-coastal-sunwashed.json` → `book-beach-coastal-sunwashed.pdf` | Coastal / Sunwashed, "Driftwood Beach House" | 32 pages, 612 x 792 (letter) | inter x3, intermed, intersemi, **dmserif x2** | name x42, WiFi password `oceanview412` x3, 0 leftover `[Property Name]` |
   | `sample-cabin-cabin-timber.json` → `book-cabin-cabin-timber.pdf` | Cabin Badge / Timber, "The Little Pine Cabin", Big Bear Lake | 32 pages, 612 x 792 (letter) | inter x3, intermed, intersemi, **zilla x2, zillasemi** | name x42, WiFi password `smores2026` x3, 0 leftover |

   (pdftotext reports 42, not 44, because the cover sets the name on two lines.)
3. Page 1 of each sample at 100 dpi: `cover-beach-coastal-sunwashed.png`, `cover-cabin-cabin-timber.png`.
4. Phone screenshots at 390 x 844 (2x), from a scripted run with "Seabreeze Cottage", Sunwashed + Coastal:
   `phone-1-cover-gallery.png`, `phone-2-form-step-wifi.png`, `phone-3-finish.png`,
   plus extras `phone-1b-cover-step-top.png` (hero fan + name), `phone-2b-live-preview-sheet.png`, `phone-3b-after-download.png`.
5. End-to-end in headless Chrome (playwright-core driving `/opt/meta-chromium/chrome`): fresh storage, typed the name, picked Sunwashed + Coastal, filled the required fields, walked all 7 steps, opened the preview sheet and switched tabs, then clicked Download. Result: zero console errors or page errors, and the downloaded PDF is 32 pages, letter, with DM Serif Display embedded. Autosave held `cover: coastal, theme: sunwashed`. The same run at 1280 x 860 desktop also had zero errors. A legacy-save test (old values with no cover/theme and a missing pick) loaded, restored the saved step, merged the defaults and saved `editorial` plus the newly tapped `noir`, with no errors.
6. Stress: 120 books (6 covers x 5 themes x {sample, empty form, 11-word name, 1-word name}) all produced 32 pages, about 0.33 s per book in Node. Unknown ids fall back cleanly. Edge covers were checked visually.
7. Copy scan: no em dashes or en dashes in app.js, index.html, renderer.js, style.css or fields-data.js, and no emoji anywhere in the UI.

## Cut, limits, honest notes

- **Book body text stays Inter in every theme.** Only the display face changes in the book. Swapping body faces would add about 3 more embedded faces per theme and would change the page-fit measurements the engine was verified against.
- **Interior page layout is the original engine's.** Themes recolor and re-face it, but the six cover designs do not add per-cover motifs to pages 2 to 31. That would be a good next step (for example, waves in the Coastal footer or pines in the Cabin footer).
- **Payload:** the app now loads about 1.08 MB of `fonts.js` (base64, needed for the PDF and for exact text measurement) plus the TTFs that `@font-face` uses for the current theme. A future pass could load each theme's faces only when it is tapped. That needs `test_client.js` to load more than `fonts.js`, which the brief asked me to keep.
- The step restore deliberately never reopens straight onto the finish screen. A returning host lands on step 6 at most, with one tap to finish.
- README.md's "What works" section still describes the pre-redesign 6-step flow. This file is the current record.
- Local headless Chrome note for whoever reruns the screenshots: this VM's Chrome needs a WebGL policy file, and playwright had to serve the app through request interception, because the browser blocks 127.0.0.1. The harness is in `~/workspace/.tmp/hhk-dev/shot.js`.
