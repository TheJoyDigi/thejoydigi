/* Pawprint Keepsakes print admin: configuration.

   supabaseUrl and supabaseAnonKey are the havenhostkit Supabase project's
   PUBLIC values (Project Settings > API), the same pair shipped in
   ../app/gate-config.js. The anon key is safe in public code: it only
   identifies the project. It reads nothing on its own. Row Level Security
   (migration 0007_print_dashboard.sql) lets print_orders rows and
   print-files objects be read ONLY by the one signed-in admin
   (adminEmail below), and the only write is the approve_print_order RPC,
   which checks the same admin.

   The browser holds only this anon key plus the signed-in admin's own
   session. The service role key must NEVER appear in this folder. */
window.PRINT_ADMIN = {
  supabaseUrl: "https://qfzbfuvjskwqttodongu.supabase.co",
  supabaseAnonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFmemJmdXZqc2t3cXR0b2Rvbmd1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU4MTM5MzIsImV4cCI6MjExMTM4OTkzMn0.I3dvwQUZuRWoOf9AN0D_L7xJl3W22Any1XOJNrFc4Dk",
  adminEmail: "hello@thejoydigi.com",
  bucket: "print-files"
};
