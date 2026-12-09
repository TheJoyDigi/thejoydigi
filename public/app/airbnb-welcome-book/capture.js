/* HavenHostKit email capture (hosted build only).
   Wires the two .hhk-capture-form forms on this page (the slim banner
   under the topbar and the section on the finish screen) to the
   capture-email Edge Function in the havenhostkit Supabase project.
   The finish screen is re-rendered by app.js per step, so submits are
   handled by delegation on document rather than per-form listeners.
   On success the form resets and shows an inline thank you; no page
   reload, no redirect. Copy for the forms lives in index.html and in
   app.js renderReview; the source of truth is
   files/marketing-push/email-capture-and-sequence.md (SITE-EMAIL-1). */
(function () {
  var GATE = window.HHK_GATE || {};
  if (!GATE.supabaseUrl || !GATE.supabaseAnonKey) return;

  document.addEventListener("submit", function (ev) {
    var form = ev.target;
    if (!form.classList || !form.classList.contains("hhk-capture-form")) return;
    ev.preventDefault();

    var input = form.querySelector('input[name="email"]');
    var btn = form.querySelector('button[type="submit"]');
    var msg = form.querySelector(".hhk-capture-msg");
    var email = (input.value || "").trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      msg.textContent = "That email does not look complete. One more try?";
      input.focus();
      return;
    }

    btn.disabled = true;
    msg.textContent = "Sending...";

    fetch(GATE.supabaseUrl + "/functions/v1/capture-email", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": GATE.supabaseAnonKey,
        "Authorization": "Bearer " + GATE.supabaseAnonKey
      },
      body: JSON.stringify({
        email: email,
        source: form.getAttribute("data-source") || "demo"
      })
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (body) {
        return { status: res.status, body: body };
      });
    }).then(function (r) {
      btn.disabled = false;
      if (r.status === 200 && r.body && r.body.ok) {
        form.reset();
        msg.textContent = r.body.resent
          ? "Sent again. Check your inbox for the sample."
          : "Done. Your sample is on its way to your inbox.";
      } else if (r.status === 429) {
        msg.textContent = "Too many tries in a row. Give it a few minutes.";
      } else {
        msg.textContent = "Something hiccuped. Try once more in a moment.";
      }
    }).catch(function () {
      btn.disabled = false;
      msg.textContent = "No connection just now. Try once more in a moment.";
    });
  });
})();
