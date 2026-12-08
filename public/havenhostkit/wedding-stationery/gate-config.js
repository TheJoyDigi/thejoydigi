/* Wedding Stationery Builder: access gate configuration (data only).
   This file exists ONLY in the hosted copy of this app:
   - Hosted copy (thejoydigi.com/havenhostkit/wedding-stationery/): enabled = true.
     Trying the builder is free; downloading the finished book asks for
     the buyer's unique access code, validated server-side by the
     havenhostkit Supabase project (validate-code Edge Function).
   - Packaged offline copy (inside wedding-stationery-builder.zip): has no gate-config.js and
     no gate at all. Buyers own it outright and it never asks for a code.
   The gate LOGIC is shared by all five hosted builders and lives in
   ../shared/gate.js (window.BuilderGate), which also holds the single
   shared copy of the Supabase URL and the public anon key (consolidated
   2026-12-07; the anon key is safe to ship in public code: Row Level
   Security denies it all direct table access, and the service role key
   must NEVER appear in client code). This file carries only this
   builder's data, under the one config name every builder now uses:
   window.BUILDER_GATE. */
window.BUILDER_GATE = {
  enabled: true,
  storageKey: "wsb-unlocked-v1",
  productName: "Wedding Stationery Builder"
};
