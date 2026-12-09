/* Shared buyer access-code gate for the five hosted builders
   (app/airbnb-welcome-book, app/wedding-stationery,
   app/realtor-welcome-book, app/tenant-welcome-packet,
   app/memorial-program). Consolidated 2026-12-07: this logic previously
   lived as five near-identical copies inside each builder's app.js,
   parameterized only by a per-builder config global, a localStorage
   key, and a product name. Now the logic lives ONCE here; each builder
   supplies only its data via gate-config.js (window.BUILDER_GATE:
   { enabled, storageKey, productName }) and calls

     window.BuilderGate.create({
       config: window.BUILDER_GATE,
       onUnlocked: function () { download(); }
     });

   How the gate works (unchanged from the per-builder copies):
   trying a builder is free end to end; only the final PDF download
   asks for the buyer's unique access code (one per Etsy order, emailed
   after purchase). Validation is SERVER-SIDE: this script calls the
   havenhostkit Supabase validate-code Edge Function, which checks the
   code's hash in the database and returns a signed unlock token
   (30 day expiry) stored in localStorage under the builder's own key.
   A code can be revoked instantly in the database; no redeploy is
   involved. Codes and hashes never live in this file.

   The Supabase URL and anon key below are the single shared copy (they
   were previously pasted into all five gate-config.js files). The anon
   key is safe to ship in public code: Row Level Security denies it all
   direct table access; it only identifies the project to the Edge
   Function. The service role key must NEVER appear here. */
window.BuilderGate = (function () {
  "use strict";

  var SUPABASE_URL = "https://qfzbfuvjskwqttodongu.supabase.co";
  var SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFmemJmdXZqc2t3cXR0b2Rvbmd1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU4MTM5MzIsImV4cCI6MjExMTM4OTkzMn0.I3dvwQUZuRWoOf9AN0D_L7xJl3W22Any1XOJNrFc4Dk";

  function create(opts) {
    opts = opts || {};
    var config = opts.config || { enabled: false };
    var storageKey = config.storageKey || "";
    var productName = config.productName || "this builder";
    var onUnlocked = typeof opts.onUnlocked === "function" ? opts.onUnlocked : function () {};

    function storedToken() {
      try {
        var raw = localStorage.getItem(storageKey);
        if (!raw) return null;
        var t = JSON.parse(raw);
        if (!t.token || !t.expires_at || t.expires_at * 1000 < Date.now()) return null;
        return t;
      } catch (e) { return null; }
    }

    function unlocked() {
      if (!config.enabled) return true;
      return !!storedToken();
    }

    async function validateCode(raw) {
      var code = String(raw || "").trim().toUpperCase();
      if (!code) return { ok: false, error: "empty" };
      var res;
      try {
        res = await fetch(SUPABASE_URL + "/functions/v1/validate-code", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "apikey": SUPABASE_ANON_KEY,
            "Authorization": "Bearer " + SUPABASE_ANON_KEY
          },
          body: JSON.stringify({ code: code })
        });
      } catch (e) {
        return { ok: false, error: "network" };
      }
      if (res.status === 200) {
        try {
          var body = await res.json();
          return { ok: true, token: body.token, expires_at: body.expires_at };
        } catch (e) { return { ok: false, error: "network" }; }
      }
      var err = "invalid_code";
      try {
        var errBody = await res.json();
        if (errBody && errBody.error) err = errBody.error;
      } catch (e) {}
      return { ok: false, error: err };
    }

    var gateEl = document.getElementById("gate");
    var gateInput = document.getElementById("gate-code");
    var gateError = document.getElementById("gate-error");

    function open() {
      if (!gateEl) return;
      gateError.textContent = "";
      gateEl.hidden = false;
      document.body.style.overflow = "hidden";
      setTimeout(function () { gateInput.focus(); }, 60);
    }

    function close() {
      if (!gateEl) return;
      gateEl.hidden = true;
      document.body.style.overflow = "";
    }

    async function tryUnlock() {
      var btn = document.getElementById("gate-unlock");
      if (btn.disabled) return;
      btn.disabled = true;
      var result = await validateCode(gateInput.value);
      btn.disabled = false;
      if (result.ok) {
        try {
          localStorage.setItem(storageKey, JSON.stringify({ token: result.token, expires_at: result.expires_at }));
        } catch (e) {}
        close();
        onUnlocked();
      } else if (result.error === "network") {
        // Never silently unlock on a failed check.
        gateError.textContent = "Couldn't check your code. Check your connection and try again.";
        gateInput.focus();
      } else if (result.error === "code_revoked") {
        gateError.textContent = "This code has been revoked. If you bought " + productName + ", reply to your order email and we will sort it out.";
        gateInput.classList.add("missing");
        gateInput.focus();
        gateInput.select();
      } else {
        gateError.textContent = "That code does not match. Check the access code in the email we sent after your purchase and try again.";
        gateInput.classList.add("missing");
        gateInput.focus();
        gateInput.select();
      }
    }

    if (gateEl) {
      document.getElementById("gate-unlock").addEventListener("click", tryUnlock);
      document.getElementById("gate-close").addEventListener("click", close);
      gateEl.addEventListener("click", function (e) { if (e.target === gateEl) close(); });
      gateInput.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); tryUnlock(); } });
      gateInput.addEventListener("input", function () {
        gateError.textContent = "";
        gateInput.classList.remove("missing");
      });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !gateEl.hidden) close(); });
    }

    return { unlocked: unlocked, open: open, close: close };
  }

  return { create: create };
})();
