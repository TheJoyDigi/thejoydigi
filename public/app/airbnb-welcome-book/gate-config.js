/* HavenHostKit builder: access gate configuration (data only).
   This file is the ONLY functional difference between the two builds of
   this app (see "Builds" in the web-filler-app README):
   - Hosted copy (thejoydigi.com/app/airbnb-welcome-book): enabled = true.
     Trying the builder is free; the final book download asks for the
     buyer's unique access code, validated server-side by the
     havenhostkit Supabase project (validate-code Edge Function).
   - Packaged offline copy (inside havenhostkit-builder.zip): enabled =
     false. Buyers own it outright and it never asks for a code.
   When updating the app, copy this file last and set the flag for the
   target build. Everything else must stay identical between builds.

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
  storageKey: "hhk-unlocked-v2",
  productName: "HavenHostKit"
};
