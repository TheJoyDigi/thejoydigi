# Builder sources — the canonical copies

Folded into this repo on 2026-12-07 (Operation Ten-A-Day builder
consolidation, Phase 3) so each builder's source lives in exactly one
place: here, beside the live build it produces.

## What lives where

| Builder | Source (this folder) | Live build (deployed) |
|---|---|---|
| Airbnb Welcome Book Builder | `builders-src/app/` | `public/app/airbnb-welcome-book/` |
| Wedding Stationery Builder | `builders-src/wedding-stationery/` | `public/app/wedding-stationery/` |
| Realtor Book Builder | `builders-src/realtor-book/` | `public/app/realtor-welcome-book/` |
| Tenant Welcome Book Builder | `builders-src/tenant-book/` | `public/app/tenant-welcome-packet/` |
| Memorial Program Builder | `builders-src/memorial-program/` | `public/app/memorial-program/` |
| Wedding Day-Of Binder Builder | `builders-src/wedding-binder/` | not hosted (ZIP-only product) |

- `builders-src/` is the canonical SOURCE: the app projects, the
  offline-package sources (`package-src/`), hosted-build tooling, and
  each launch's notes and listing copy.
- `public/app/<slug>/` is the canonical LIVE BUILD: what
  Vercel serves at thejoydigi.com. (Moved from `public/havenhostkit/`
  on 2026-12-08; the old URLs redirect permanently.) Fixes to live
  behavior are made
  there (as they have been since launch) and should be mirrored back
  into the source here in the same piece of work.
- The shared frontend stack (gate script, fonts, jsPDF) lives in
  `public/app/shared/` and belongs to the live builds; see
  that folder's gate.js header.

## Two reconciliation notes

- **Airbnb gate wiring**: the hosted `app/` build wires its download
  gate through `../shared/gate.js` (since the 2026-12-07 Phase 2
  consolidation). The source in `builders-src/app/client/` still
  carries the older self-contained gate. If the hosted app is ever
  regenerated from that source, reapply the shared-gate wiring (three
  lines in app.js plus the slim gate-config.js) before deploying.
- **The other four builders' sources** contain their own pre-2026-12-07
  hosted snapshots under `hosted/` in the old launch folders; those
  were deliberately NOT folded in — the live builds in `public/` are
  the only hosted copies now.

## What was not folded in, and where it stays

The goal-workspace launch folders (`files/<niche>-builder-launch/`
and `files/web-filler-app/` in the Operation Ten-A-Day workspace)
remain as frozen snapshots. Not copied here: `work/` build scratch,
`listing-images/` (marketing assets), the built `*.zip` packages
(Etsy holds the delivered copies), and the `hosted/` snapshots
mentioned above. Each launch folder carries a
`STALE-SOURCE-MOVED.md` pointer to this folder.
