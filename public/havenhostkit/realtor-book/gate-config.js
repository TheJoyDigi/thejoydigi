/* Realtor Book Builder: access gate configuration.
   This file exists ONLY in the hosted copy of this app:
   - Hosted copy (thejoydigi.com/havenhostkit/realtor-book/):
     enabled = true. Trying the builder is free, right through the finished
     book; downloading your book asks for the buyer's unique access code,
     validated server-side by the havenhostkit Supabase project
     (validate-code Edge Function, the same system that gates the Airbnb
     welcome book builder and the Wedding Stationery Builder).
   - Packaged offline copy (inside realtor-book-builder.zip): has
     no gate-config.js and no gate code at all. Buyers own it outright
     and it never asks for a code.
   The config object is window.RBB_GATE so it can never collide with the
   Airbnb builder's window.HHK_GATE or the wedding builder's window.WSB_GATE.

   The anon key below is safe to ship in public code: Row Level Security
   denies it all direct table access; it only identifies the project to
   the Edge Function. The service role key must NEVER appear here. */
window.RBB_GATE = {
  enabled: true,
  etsyShop: "https://www.etsy.com/shop/HavenHostKit",
  supabaseUrl: "https://qfzbfuvjskwqttodongu.supabase.co",
  supabaseAnonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFmemJmdXZqc2t3cXR0b2Rvbmd1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU4MTM5MzIsImV4cCI6MjExMTM4OTkzMn0.I3dvwQUZuRWoOf9AN0D_L7xJl3W22Any1XOJNrFc4Dk"
};
