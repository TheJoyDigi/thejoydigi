/* Pawprint Keepsakes print admin: DOM and network.

   All network calls go through the small `api` object below (plain fetch
   against the Supabase REST APIs, no client library), so a test can swap
   api.fetch. The browser holds only the public anon key from
   admin-config.js plus the signed-in admin's own session, kept in
   sessionStorage. Tokens are never logged. Every value from the database
   reaches the page through textContent or element attributes, never as
   HTML. */
(function () {
  "use strict";

  var CFG = window.PRINT_ADMIN;
  var Core = window.PrintAdminCore;
  var BASE = String(CFG.supabaseUrl).replace(/\/+$/, "");
  var SESSION_KEY = "print-admin-session";
  var SIGN_SECONDS = 300;
  var POLL_MS = 60 * 1000;

  // ------------------------------------------------------------------ api
  var api = {
    fetch: function (url, init) { return window.fetch(url, init); },

    call: function (path, opts) {
      opts = opts || {};
      var headers = { apikey: CFG.supabaseAnonKey };
      if (opts.body !== undefined) headers["Content-Type"] = "application/json";
      if (opts.token) headers.Authorization = "Bearer " + opts.token;
      var url = /^https:/.test(path) ? path : BASE + path;
      return api.fetch(url, {
        method: opts.method || "GET",
        headers: headers,
        body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
        cache: "no-store",
        referrerPolicy: "no-referrer"
      }).then(function (res) {
        return res.text().then(function (text) {
          var data = null;
          if (text) { try { data = JSON.parse(text); } catch (e) { data = null; } }
          return { ok: res.ok, status: res.status, data: data };
        });
      }, function () {
        return { ok: false, status: 0, data: null };
      });
    },

    signIn: function (email, password) {
      return api.call("/auth/v1/token?grant_type=password", { method: "POST", body: { email: email, password: password } });
    },
    refresh: function (refreshToken) {
      return api.call("/auth/v1/token?grant_type=refresh_token", { method: "POST", body: { refresh_token: refreshToken } });
    },
    signOut: function (token) {
      return api.call("/auth/v1/logout", { method: "POST", token: token });
    },
    setPassword: function (token, password) {
      return api.call("/auth/v1/user", { method: "PUT", token: token, body: { password: password } });
    },
    recover: function (email, redirectTo) {
      return api.call("/auth/v1/recover?redirect_to=" + encodeURIComponent(redirectTo), { method: "POST", body: { email: email } });
    },
    listOrders: function (token) {
      return api.call(Core.ordersUrl(BASE), { token: token });
    },
    signPaths: function (token, paths) {
      return api.call("/storage/v1/object/sign/" + encodeURIComponent(CFG.bucket), {
        method: "POST", token: token, body: { expiresIn: SIGN_SECONDS, paths: paths }
      });
    },
    approve: function (token, orderId) {
      return api.call("/rest/v1/rpc/approve_print_order", { method: "POST", token: token, body: { order_id: orderId } });
    }
  };

  // ---------------------------------------------------------------- state
  var session = null;
  var rows = [];
  var loadedOnce = false;
  var lastLoadedAt = 0;
  var loadError = "";
  var filter = "all";
  var productFilter = "all";
  var selectedId = null;
  var confirmFor = null;
  var approving = null;
  var approveNote = {};          // order id -> { tone, text }
  var signed = {};               // object path -> { url, until }
  var signing = false;
  var refreshTimer = null;
  var pollTimer = null;
  var refreshing = null;
  var pendingSetPw = null;       // { accessToken, refreshToken, expiresAt } from an invite link

  var $ = function (id) { return document.getElementById(id); };

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }

  function show(view) {
    ["view-login", "view-setpw", "view-dash"].forEach(function (v) { $(v).hidden = v !== view; });
  }

  function note(id, text, tone) {
    var n = $(id);
    n.textContent = text || "";
    n.hidden = !text;
    n.className = "note" + (tone ? " note-" + tone : "");
  }

  function serverMessage(data) {
    if (!data || typeof data !== "object") return "";
    return String(data.error_description || data.msg || data.message || "");
  }

  // ------------------------------------------------------------- sessions
  function saveSession(s) {
    session = s;
    try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(s)); } catch (e) { /* storage off: memory only */ }
    scheduleRefresh();
  }

  function loadSession() {
    try {
      var s = JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null");
      return s && s.accessToken && s.refreshToken ? s : null;
    } catch (e) { return null; }
  }

  function scheduleRefresh() {
    if (refreshTimer) clearTimeout(refreshTimer);
    refreshTimer = null;
    if (!session) return;
    refreshTimer = setTimeout(function () { refreshSession(); }, Core.refreshDelayMs(session));
  }

  function refreshSession() {
    if (refreshing) return refreshing;
    if (!session || !session.refreshToken) return Promise.resolve(false);
    refreshing = api.refresh(session.refreshToken).then(function (res) {
      refreshing = null;
      var s = res.ok ? Core.sessionFromToken(res.data) : null;
      if (!s) {
        if (res.status !== 0) { endSession("Your session ended. Please sign in again."); }
        return false;
      }
      if (!s.email) s.email = session.email;
      saveSession(s);
      return true;
    });
    return refreshing;
  }

  // Runs fn(token); refreshes first when near expiry, and once more on a 401.
  function authed(fn) {
    if (!session) return Promise.resolve({ ok: false, status: 401, data: null });
    var pre = Core.refreshDelayMs(session) === 0 ? refreshSession() : Promise.resolve(true);
    return pre.then(function () {
      if (!session) return { ok: false, status: 401, data: null };
      return fn(session.accessToken).then(function (res) {
        if (res.status !== 401) return res;
        return refreshSession().then(function (ok) {
          if (!ok || !session) {
            endSession("Your session ended. Please sign in again.");
            return res;
          }
          return fn(session.accessToken).then(function (again) {
            if (again.status === 401) endSession("Your session ended. Please sign in again.");
            return again;
          });
        });
      });
    });
  }

  function endSession(message) {
    var token = session && session.accessToken;
    session = null;
    try { sessionStorage.removeItem(SESSION_KEY); } catch (e) { /* nothing stored */ }
    if (refreshTimer) clearTimeout(refreshTimer);
    if (pollTimer) clearInterval(pollTimer);
    refreshTimer = pollTimer = null;
    rows = []; signed = {}; approveNote = {};
    selectedId = confirmFor = approving = null;
    loadedOnce = false; loadError = "";
    // Leave no order data behind in the page once signed out.
    ["order-list", "detail", "filters", "product-filters"].forEach(function (id) { clear($(id)); });
    $("signed-in-email").textContent = "";
    $("list-status").textContent = "";
    $("attention-badge").hidden = true;
    $("dash").classList.remove("show-detail");
    if (token) api.signOut(token);
    showLogin(message || "");
  }

  // Accept a fresh session: only the configured admin may continue.
  function adopt(s) {
    if (!s || !Core.isAdminEmail(s.email, CFG.adminEmail)) {
      if (s && s.accessToken) api.signOut(s.accessToken);
      session = null;
      try { sessionStorage.removeItem(SESSION_KEY); } catch (e) { /* nothing stored */ }
      showLogin("This account does not have access.", "warn");
      return;
    }
    saveSession(s);
    enterDashboard();
  }

  // ---------------------------------------------------------------- login
  function showLogin(message, tone) {
    show("view-login");
    $("forgot-form").hidden = true;
    $("login-form").hidden = false;
    $("forgot-toggle").textContent = "Forgot password";
    $("login-password").value = "";
    note("login-msg", message, tone);
  }

  function onLogin(ev) {
    ev.preventDefault();
    var email = $("login-email").value.trim();
    var password = $("login-password").value;
    if (!email || !password) { note("login-msg", "Enter your email and password.", "warn"); return; }
    var btn = $("login-submit");
    btn.disabled = true; btn.textContent = "Signing in";
    note("login-msg", "");
    api.signIn(email, password).then(function (res) {
      btn.disabled = false; btn.textContent = "Sign in";
      $("login-password").value = "";
      if (res.ok) { adopt(Core.sessionFromToken(res.data)); return; }
      if (res.status === 0) note("login-msg", "Could not reach the server. Try again in a moment.", "warn");
      else if (res.status === 400 || res.status === 401) note("login-msg", "That email and password did not match.", "warn");
      else note("login-msg", "Sign in did not work just now. Try again in a moment.", "warn");
    });
  }

  function onForgotToggle() {
    var showingForgot = $("forgot-form").hidden;
    $("forgot-form").hidden = !showingForgot;
    $("login-form").hidden = showingForgot;
    $("forgot-toggle").textContent = showingForgot ? "Back to sign in" : "Forgot password";
    if (showingForgot) $("forgot-email").value = $("login-email").value;
    note("login-msg", "");
  }

  function onForgot(ev) {
    ev.preventDefault();
    var email = $("forgot-email").value.trim();
    if (!email) { note("login-msg", "Enter your email.", "warn"); return; }
    var btn = $("forgot-submit");
    btn.disabled = true;
    api.recover(email, location.origin + location.pathname).then(function () {
      btn.disabled = false;
      note("login-msg", "If that email has access, a link to set a new password is on its way. It can take a few minutes.");
    });
  }

  // --------------------------------------------------------- set password
  function onSetPassword(ev) {
    ev.preventDefault();
    var pw = $("setpw-password").value;
    var problem = Core.passwordProblem(pw, $("setpw-confirm").value);
    if (problem) { note("setpw-msg", problem, "warn"); return; }
    var btn = $("setpw-submit");
    btn.disabled = true; btn.textContent = "Saving";
    api.setPassword(pendingSetPw.accessToken, pw).then(function (res) {
      btn.disabled = false; btn.textContent = "Save password";
      if (!res.ok) {
        var msg = serverMessage(res.data);
        if (res.status === 401 || res.status === 403) {
          note("setpw-msg", "This link has expired. Use Forgot password on the sign in page to get a new one.", "warn");
        } else {
          note("setpw-msg", "The password was not saved." + (msg ? " " + msg : " Try again in a moment."), "warn");
        }
        return;
      }
      $("setpw-password").value = ""; $("setpw-confirm").value = "";
      history.replaceState(null, "", location.pathname + location.search);
      var payload = Core.jwtPayload(pendingSetPw.accessToken) || {};
      var email = (res.data && res.data.email) || payload.email || "";
      var s = { accessToken: pendingSetPw.accessToken, refreshToken: pendingSetPw.refreshToken, expiresAt: pendingSetPw.expiresAt, email: email };
      pendingSetPw = null;
      adopt(s);
    });
  }

  // ------------------------------------------------------------ dashboard
  function enterDashboard() {
    show("view-dash");
    $("signed-in-email").textContent = session.email;
    renderAll();
    loadOrders();
    if (pollTimer) clearInterval(pollTimer);
    pollTimer = setInterval(function () {
      if (document.visibilityState === "visible" && session) loadOrders();
    }, POLL_MS);
  }

  function loadOrders() {
    if (!session) return Promise.resolve();
    if (!loadedOnce) $("list-status").textContent = "Loading orders";
    var btn = $("refresh-btn");
    btn.disabled = true;
    return authed(function (t) { return api.listOrders(t); }).then(function (res) {
      btn.disabled = false;
      if (!session) return;
      if (res.ok && Array.isArray(res.data)) {
        rows = res.data;
        loadedOnce = true;
        lastLoadedAt = Date.now();
        loadError = "";
      } else {
        loadError = loadedOnce ? "Could not refresh. Showing the last loaded list." : "Could not load orders. Try Refresh in a moment.";
      }
      renderAll();
    });
  }

  function rowById(id) {
    for (var i = 0; i < rows.length; i++) if (rows[i].id === id) return rows[i];
    return null;
  }

  var FILTER_LABELS = { all: "All", attention: "Needs attention", review: "Awaiting approval", production: "In production", shipped: "Shipped" };

  function renderAll() {
    var now = Date.now();
    renderBadge(now);
    renderFilters(now);
    renderList(now);
    renderDetail(now);
  }

  function attentionCounts(now) {
    var red = 0, amber = 0;
    rows.forEach(function (r) {
      var lv = Core.attentionLevel(r, now);
      if (lv === "red") red++; else if (lv === "amber") amber++;
    });
    return { red: red, amber: amber };
  }

  function renderBadge(now) {
    var c = attentionCounts(now);
    var total = c.red + c.amber;
    var b = $("attention-badge");
    b.hidden = total === 0;
    b.className = "badge " + (c.red ? "badge-red" : "badge-amber");
    b.textContent = total + (total === 1 ? " needs attention" : " need attention");
  }

  function renderFilters(now) {
    var wrap = $("filters");
    clear(wrap);
    Core.FILTERS.forEach(function (f) {
      var n = Core.filterRows(rows, f, now).length;
      var b = el("button", "filter");
      b.type = "button";
      b.setAttribute("aria-pressed", f === filter ? "true" : "false");
      b.appendChild(el("span", "", FILTER_LABELS[f]));
      var count = el("span", "count", n);
      if (f === "attention" && n > 0) count.className = "count " + (attentionCounts(now).red ? "count-red" : "count-amber");
      b.appendChild(count);
      b.addEventListener("click", function () { filter = f; renderAll(); });
      wrap.appendChild(b);
    });
    renderProductFilters(now);
  }

  // One chip per product line, generated from Core.PRODUCT_LINES so a new
  // line appears here on its own. Counts are within the current stage
  // filter, so "Awaiting approval" plus a product is that product's
  // approval queue.
  function renderProductFilters(now) {
    var wrap = $("product-filters");
    if (!wrap) return;
    clear(wrap);
    var staged = Core.filterRows(rows, filter, now);
    var ids = ["all"].concat(Core.PRODUCT_LINES.map(function (p) { return p.id; }));
    ids.forEach(function (pid) {
      var n = Core.filterByProduct(staged, pid).length;
      var b = el("button", "filter");
      b.type = "button";
      b.setAttribute("aria-pressed", pid === productFilter ? "true" : "false");
      b.appendChild(el("span", "", pid === "all" ? "All products" : Core.productLabel(pid)));
      b.appendChild(el("span", "count", n));
      b.addEventListener("click", function () { productFilter = pid; renderAll(); });
      wrap.appendChild(b);
    });
  }

  function stageChip(status) {
    return el("span", "chip tone-" + Core.stageTone(status), Core.stageLabel(status));
  }

  function printifyChip(status) {
    var bad = status === "canceled" || status === "had-issues";
    return el("span", "chip chip-printify" + (bad ? " tone-flagged" : ""), "Printify: " + Core.printifyStatusLabel(status));
  }

  function renderList(now) {
    var list = $("order-list");
    clear(list);
    var status = $("list-status");
    status.className = "list-status" + (loadError ? " list-status-warn" : "");
    if (loadError) status.textContent = loadError;
    else if (loadedOnce) status.textContent = "Updated " + new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(new Date(lastLoadedAt)) + ". Refreshes every minute.";
    if (!loadedOnce) return;

    var shown = Core.filterByProduct(Core.filterRows(rows, filter, now), productFilter);
    if (!shown.length) {
      list.appendChild(el("li", "empty", filter === "attention" ? "Nothing needs attention." : productFilter !== "all" ? "No orders for this product yet." : "No orders here yet."));
      return;
    }
    function renderRow(r) {
      var level = Core.attentionLevel(r, now);
      var li = el("li");
      var b = el("button", "order-row" + (level ? " flag-" + level : ""));
      b.type = "button";
      if (r.id === selectedId) b.setAttribute("aria-current", "true");

      var top = el("span", "row-top");
      top.appendChild(el("span", "row-pet", r.pet_name || "No pet name"));
      top.appendChild(el("span", "row-amount", Core.formatAmount(r.amount)));
      b.appendChild(top);

      b.appendChild(el("span", "row-meta", (r.ship_name || "No name") + " · " + Core.formatDate(Core.orderDateMs(r)) + " · " + Core.sizeText(r)));

      var chips = el("span", "row-chips");
      chips.appendChild(stageChip(r.status));
      chips.appendChild(printifyChip(r.printify_status));
      b.appendChild(chips);

      var flags = Core.redFlags(r, now).filter(function (f) { return f.level !== "info"; });
      if (flags.length) {
        var fl = el("span", "row-flag flag-text-" + flags[0].level);
        fl.appendChild(el("span", "dot", ""));
        fl.appendChild(el("span", "", flags.map(function (f) { return f.text; }).join("; ")));
        b.appendChild(fl);
      }

      b.addEventListener("click", function () { select(r.id); });
      li.appendChild(b);
      list.appendChild(li);
    }

    // In the All products view the list is grouped under one section
    // header per product line, so each product's orders (and its
    // approval queue under the review filter) read separately. A single
    // product view needs no header.
    if (productFilter === "all") {
      Core.groupRowsByProduct(shown).forEach(function (g) {
        list.appendChild(el("li", "product-head", g.label + " (" + g.rows.length + ")"));
        g.rows.forEach(renderRow);
      });
    } else {
      shown.forEach(renderRow);
    }
  }

  function select(id) {
    if (selectedId !== id) confirmFor = null;
    selectedId = id;
    $("dash").classList.add("show-detail");
    renderAll();
    var h = $("detail").querySelector("h2");
    if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
    if (window.matchMedia("(max-width: 899px)").matches) window.scrollTo(0, 0);
  }

  function backToList() {
    selectedId = null; confirmFor = null;
    $("dash").classList.remove("show-detail");
    renderAll();
  }

  // ------------------------------------------------------------- images
  function signedUrl(path) {
    var s = path && signed[path];
    return s && s.until > Date.now() ? s : null;
  }

  function ensureSigned(row) {
    var p = Core.imagePaths(row);
    var need = [p.photo, p.preview, p.full].filter(function (x) { return x && !signedUrl(x); });
    if (!need.length || signing) return;
    signing = true;
    authed(function (t) { return api.signPaths(t, need); }).then(function (res) {
      signing = false;
      var until = Date.now() + (SIGN_SECONDS - 30) * 1000;
      var got = res.ok && Array.isArray(res.data) ? res.data : [];
      need.forEach(function (path) {
        var item = null;
        for (var i = 0; i < got.length; i++) if (got[i] && got[i].path === path) item = got[i];
        var rel = item && !item.error ? (item.signedURL || item.signedUrl || "") : "";
        var url = "";
        if (rel && rel.indexOf(BASE + "/") === 0) url = rel;
        else if (rel && rel.charAt(0) === "/") url = BASE + "/storage/v1" + rel;
        // A failed sign is retried after a minute, not on every render.
        signed[path] = url ? { url: url, until: until } : { url: "", until: Date.now() + 60 * 1000 };
      });
      if (session && selectedId === row.id) renderDetail(Date.now());
    });
  }

  function imageFigure(title, path, alt) {
    var fig = el("figure", "shot");
    var frame = el("div", "shot-frame");
    var s = path ? signedUrl(path) : null;
    if (!path) {
      frame.appendChild(el("span", "shot-empty", "Not available yet"));
    } else if (!s) {
      frame.appendChild(el("span", "shot-empty", "Loading"));
    } else if (!s.url) {
      frame.appendChild(el("span", "shot-empty", "Could not load this image"));
    } else {
      var img = el("img");
      img.alt = alt;
      img.decoding = "async";
      img.referrerPolicy = "no-referrer";
      img.addEventListener("error", function () {
        clear(frame);
        frame.appendChild(el("span", "shot-empty", "Could not load this image"));
      });
      img.src = s.url;
      frame.appendChild(img);
    }
    fig.appendChild(frame);
    fig.appendChild(el("figcaption", "", title));
    return fig;
  }

  // ------------------------------------------------------------- detail
  function dl(pairs) {
    var d = el("dl", "facts");
    pairs.forEach(function (p) {
      if (p[1] === null || p[1] === undefined || p[1] === "") return;
      var row = el("div", "fact");
      row.appendChild(el("dt", "", p[0]));
      var dd = el("dd");
      if (p[1] && p[1].nodeType) dd.appendChild(p[1]); else dd.textContent = String(p[1]);
      row.appendChild(dd);
      d.appendChild(row);
    });
    return d;
  }

  function section(title, body) {
    var s = el("section", "block");
    s.appendChild(el("h3", "", title));
    s.appendChild(body);
    return s;
  }

  function safeLink(url, text) {
    if (typeof url !== "string" || !/^https:\/\//i.test(url)) return null;
    var a = el("a", "", text);
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.referrerPolicy = "no-referrer";
    return a;
  }

  function renderDetail(now) {
    var pane = $("detail");
    clear(pane);
    var row = selectedId ? rowById(selectedId) : null;
    if (!row) {
      var empty = el("div", "detail-empty");
      empty.appendChild(el("p", "", loadedOnce && rows.length ? "Select an order to see the photo, the print preview and where it is." : ""));
      pane.appendChild(empty);
      return;
    }
    ensureSigned(row);

    var back = el("button", "link-btn back-btn", "Back to orders");
    back.type = "button";
    back.addEventListener("click", backToList);
    pane.appendChild(back);

    var head = el("div", "detail-head");
    var titles = el("div");
    titles.appendChild(el("p", "eyebrow", "Etsy order " + (row.etsy_order_id || "")));
    titles.appendChild(el("h2", "", row.pet_name || "No pet name"));
    if (row.pet_years) titles.appendChild(el("p", "years", row.pet_years));
    titles.appendChild(el("p", "size-line", Core.sizeText(row)));
    head.appendChild(titles);
    head.appendChild(stageChip(row.status));
    pane.appendChild(head);

    var flags = Core.redFlags(row, now);
    if (flags.length) {
      var ul = el("ul", "flags");
      flags.forEach(function (f) { ul.appendChild(el("li", "flag-item flag-item-" + f.level, f.text)); });
      pane.appendChild(ul);
    }

    var p = Core.imagePaths(row);
    var shots = el("div", "shots");
    shots.appendChild(imageFigure("Customer's photo", p.photo, "Photo the customer uploaded"));
    shots.appendChild(imageFigure("Print preview", p.preview, "Finished canvas preview"));
    pane.appendChild(shots);
    var fullS = p.full ? signedUrl(p.full) : null;
    var fullLink = fullS && fullS.url ? safeLink(fullS.url, "Open full print file") : null;
    if (fullLink) {
      var fl = el("p", "full-link");
      fl.appendChild(fullLink);
      fl.appendChild(el("span", "hint", " (about 25 MB)"));
      pane.appendChild(fl);
    }

    pane.appendChild(approvalBlock(row));

    pane.appendChild(section("Customer", dl([
      ["Name", row.ship_name || "Not recorded"],
      ["Size", Core.sizeText(row)],
      ["Email", row.buyer_email || "Not recorded"],
      ["Order date", Core.formatDate(Core.orderDateMs(row))],
      ["Amount paid", Core.formatAmount(row.amount)],
      ["Etsy order", row.etsy_order_id],
      ["Product", Core.productLabel(row.variant)]
    ])));

    pane.appendChild(section("Pipeline", dl([
      ["Stage", Core.stageLabel(row.status)],
      ["Status", row.status],
      ["Last change", Core.formatDate(row.updated_at)],
      ["Approved by", row.reviewed_by],
      ["Approved at", Core.formatDate(row.reviewed_at)],
      ["Sent to Printify", Core.formatDate(row.submitted_at)],
      ["Problem", row.error],
      ["Manual touch", row.manual_touch ? (row.manual_touch_reason || "Yes, no reason recorded") : ""]
    ])));

    var tracking = null;
    if (row.tracking_number) {
      tracking = el("span");
      var link = safeLink(row.tracking_url, row.tracking_number);
      tracking.appendChild(link || el("span", "", row.tracking_number));
      if (row.tracking_carrier) tracking.appendChild(el("span", "hint", " " + row.tracking_carrier));
    }
    pane.appendChild(section("Printify", dl([
      ["Printify order", row.printify_order_id || "Not created yet"],
      ["Printify status", Core.printifyStatusLabel(row.printify_status)],
      ["Tracking", tracking],
      ["Shipped", Core.formatDate(row.shipped_at)],
      ["Delivered", Core.formatDate(row.delivered_at)]
    ])));
  }

  function approvalBlock(row) {
    var box = el("section", "approve");
    var msg = approveNote[row.id];
    var can = Core.canApprove(row);

    if (can && confirmFor === row.id) {
      box.classList.add("approve-confirm");
      box.appendChild(el("p", "approve-size", Core.sizeText(row)));
      box.appendChild(el("p", "approve-q", "Send to production? Printify will print and ship this canvas. This cannot be undone here."));
      var actions = el("div", "actions");
      var yes = el("button", "btn btn-primary", approving === row.id ? "Sending approval" : "Send to production");
      yes.type = "button";
      yes.disabled = approving === row.id;
      yes.addEventListener("click", function () { doApprove(row.id); });
      var no = el("button", "btn btn-quiet", "Not yet");
      no.type = "button";
      no.disabled = approving === row.id;
      no.addEventListener("click", function () { confirmFor = null; renderDetail(Date.now()); });
      actions.appendChild(yes); actions.appendChild(no);
      box.appendChild(actions);
    } else {
      var btn = el("button", "btn btn-primary", "Approve");
      btn.type = "button";
      btn.id = "approve-btn";
      btn.disabled = !can;
      btn.addEventListener("click", function () {
        if (!Core.canApprove(rowById(row.id))) return;
        confirmFor = row.id; renderDetail(Date.now());
      });
      box.appendChild(btn);
      var hint;
      if (can) hint = "Check the preview first. Approving sends this canvas to Printify for printing.";
      else if (row.reviewed_at) hint = "Approved by " + (row.reviewed_by || "the admin") + ", " + Core.formatDate(row.reviewed_at) + ".";
      else hint = "Approve opens when the order reaches Awaiting approval.";
      box.appendChild(el("p", "hint", hint));
    }
    if (msg) box.appendChild(el("p", "note note-" + msg.tone, msg.text));
    return box;
  }

  function doApprove(id) {
    if (approving) return;
    approving = id;
    renderDetail(Date.now());
    authed(function (t) { return api.approve(t, id); }).then(function (res) {
      approving = null;
      confirmFor = null;
      var d = res.data || {};
      if (res.ok && d.ok === true) {
        approveNote[id] = { tone: "ok", text: "Approved. The pipeline sends it to Printify on its next pass (within about 5 minutes)." };
      } else if (res.ok && d.error === "not_awaiting_review") {
        approveNote[id] = { tone: "warn", text: "Nothing was sent. This order is no longer waiting for approval (now " + Core.stageLabel(d.status) + ")." };
      } else if (res.ok && d.error === "not_found") {
        approveNote[id] = { tone: "warn", text: "Nothing was sent. This order could not be found." };
      } else {
        approveNote[id] = { tone: "warn", text: "Nothing was sent. The approval did not go through, so try again in a moment." };
      }
      if (session) loadOrders();
    });
  }

  // ----------------------------------------------------------------- boot
  function boot() {
    $("login-form").addEventListener("submit", onLogin);
    $("forgot-form").addEventListener("submit", onForgot);
    $("forgot-toggle").addEventListener("click", onForgotToggle);
    $("setpw-form").addEventListener("submit", onSetPassword);
    $("refresh-btn").addEventListener("click", function () { loadOrders(); });
    $("signout-btn").addEventListener("click", function () { endSession("You are signed out."); });
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState !== "visible" || !session) return;
      if (Core.refreshDelayMs(session) === 0) refreshSession();
      if (Date.now() - lastLoadedAt > POLL_MS) loadOrders();
    });

    var h = Core.parseAuthHash(location.hash);
    if (h && h.kind === "error") {
      history.replaceState(null, "", location.pathname + location.search);
      var text = h.errorDescription ? h.errorDescription + "." : "That link did not work.";
      showLogin(text.replace(/\.\.$/, ".") + " You can ask for a new link with Forgot password.", "warn");
      return;
    }
    if (h && h.kind === "set_password") {
      pendingSetPw = h;
      show("view-setpw");
      return;
    }
    if (h && h.kind === "session") {
      history.replaceState(null, "", location.pathname + location.search);
      var payload = Core.jwtPayload(h.accessToken) || {};
      adopt({ accessToken: h.accessToken, refreshToken: h.refreshToken, expiresAt: h.expiresAt, email: payload.email || "" });
      return;
    }

    var stored = loadSession();
    if (!stored) { showLogin(""); return; }
    session = stored;
    if (!Core.isAdminEmail(session.email, CFG.adminEmail)) { endSession("This account does not have access."); return; }
    if (Core.refreshDelayMs(session) === 0) {
      // A rejected refresh already showed the login card; a network failure
      // keeps the session and lets the list show its own retry message.
      refreshSession().then(function () { if (session) enterDashboard(); });
    } else {
      scheduleRefresh();
      enterDashboard();
    }
  }

  window.PrintAdminApp = { api: api };
  boot();
})();
