# HavenHostKit Web Filler App — MVP

> **Redesigned 2026-11-24:** cover gallery (6 covers), 5 style themes, 7-step flow, themed book. See `REDESIGN-NOTES.md` for the current state; the sections below describe the original MVP.

Operation Ten-A-Day. A simple web app that guides an Airbnb host through a
few quick questions and hands them a finished, printable 32-page welcome
book. Etsy sells the book; this app is the personalization experience.
Built 2026-11-23 under Long's direction: ease first, code fully public,
no access-code security effort — the moat is selling and product quality.

## How to run it locally

```bash
cd ~/workspace/goals/10-a-day-in-new-revenue/files/web-filler-app
python3 server.py            # then open http://localhost:8765
```

The server is a thin static file server for the app in `client/` (plus a
reference `/api/generate` endpoint used only for parity testing). The app
itself is 100% client-side: it also runs by opening `client/index.html`
from any static host.

## What works (verified 2026-11-23)

- Guided form, one topic per screen, mobile-first: Your Property →
  WiFi & Access → House Rules & Home → Safety & Nearby Help →
  Your Local Picks → Review. Progress bar reads "Step N of 6".
- Only starred fields are required; everything else is optional and
  prefilled with sensible defaults from the flagship copy.
- Autosave: answers persist in the browser (localStorage), so closing
  the tab loses nothing. Data never leaves the device.
- Enter once, fill everywhere: one WiFi password lands on the at-a-glance
  page, the WiFi page, and the back cover; the property name appears
  44 times in the finished book (cover, footers, letters, signs copy).
- Live preview of the Cover, At a Glance, and WiFi pages in the kit's
  design (Fraunces/Inter, ink #1A2E28 on cream #FAF6F0, terracotta,
  sage, gold), updating as you type.
- One big "Download my printable book" button on the review screen
  generates the full 32-page, US Letter, print-ready PDF in the browser
  (jsPDF port of the v2 Python engine — same layout code, same design).

## Verification (sample property: "Seabreeze Cottage", Laguna Beach)

- Python engine (`generate.py`): 32 pages, 612×792 pt. Sample values
  found throughout (property name ×44, host phone ×7, WiFi password ×3);
  zero leftover placeholders for any form field.
- Client renderer (`test_client.js`, Node): 32 pages, 612×792 pt, and
  text-extraction counts identical to the Python engine on every checked
  value. Fraunces and Inter embedded (pdffonts: emb = yes).
- Proof files in `sample/`: `sample-book-seabreeze-cottage.pdf` (Python),
  `sample-book-client-side.pdf` (browser renderer), page renders
  `proof-client-cover-01.png`, `proof-client-wifi-04.png`.
- Local server smoke test: `/` 200, `/renderer.js` 200,
  `POST /api/generate` returns the 32-page PDF.

## Known gaps (honest list)

- The form covers the kit's core personalization fields (the quick-start
  guide's 38 placeholders, grouped). Deeper template areas the form does
  not ask about (per-bedroom details, kitchen specifics, extra local
  guide cards beyond the 5 picks) still show the template's bracket
  placeholders in the book, exactly as in the print template. Expanding
  field coverage is the top v2 item.
- Long values are sanitized (quotes/brackets stripped) before rendering.
- The Python `/api/generate` endpoint is a local reference only; the
  deployed app does not use it.

## Builds: hosted vs packaged (read before copying files)

The same `client/` source ships in two builds. They differ ONLY in
`gate-config.js` (plus, in the zip, two font preload hints removed from
index.html because preloads throw console errors on file://):

- **Hosted** (thejoydigi.com/app/airbnb-welcome-book): `gate-config.js` has
  `enabled: true`. Trying the builder is free end to end; only the
  final book download asks for the buyer access code. Codes are stored
  as SHA-256 hashes in `app.js` (`ACCESS_CODE_HASHES`, one clearly
  marked list; add or retire codes there). A successful unlock is
  remembered in localStorage (`hhk-unlocked-v1`). The launch codes are
  printed in `publish-package/builder-access-code.pdf`. This is
  friction, not vault security, by shareholder decision (2026-11-26).
- **Packaged** (inside `publish-package/havenhostkit-builder.zip`):
  `gate-config.js` has `enabled: false`. Buyers own it outright; it
  works fully offline and never asks for a code.

When you change the app: edit `client/`, re-copy to the package with
the packaged `gate-config.js`, and rebuild the zip, so the two builds
never drift apart in anything but the gate flag.

## What is stubbed / deliberately absent

- No DRM, no accounts, no server check. The gate above is a client-side
  code prompt on the hosted download only, nothing more.
- No payments, no analytics, no data collection, no hosting accounts.
- Sample data only in tests; real host data is never stored anywhere.

## Path to production

1. Merge the PR that adds `client/` to `public/app/airbnb-welcome-book/` in
   TheJoyDigi/thejoydigi → Vercel auto-deploys →
   live at `https://thejoydigi.com/app/airbnb-welcome-book/`. Cost: $0
   (existing Vercel site, static files).
2. Etsy delivery: the listing's download file becomes a one-page PDF
   containing the app link plus a short "start here" note. Buyers open
   the link, fill the form, download their book. Re-downloads are free
   and unlimited (the form autosaves locally; a returning host on a new
   device re-enters their details).
3. Before Etsy launch, decide the one open question from the spec:
   whether the public link is acceptable as-is (current principle says
   yes — protection is distribution and quality, not secrecy).
4. v2 candidates: more form fields (bedrooms, bathrooms, kitchen),
   beach/cabin editions reusing the same engine, signs pack generation.

## Files

| File | What it is |
|---|---|
| `client/` | The deployable static app (index, styles, form, renderer, book data, fonts, jsPDF) |
| `fields.py` | Single source of truth for form fields → placeholders |
| `generate.py` | Python reference generator (reuses publish-package/build_v2.py) |
| `server.py` | Local dev server |
| `build_client_assets.py` | Regenerates `client/book-data.js`, `fields-data.js`, `fonts.js` from sources |
| `test_client.js` | Headless Node end-to-end test of the browser renderer |
| `sample/` | Sample property JSON + proof PDFs and page renders |
