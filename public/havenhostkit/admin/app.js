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
    },
    // adj is { dx, dy, zoom } or null (back to the automatic framing).
    // Saving never approves: it only queues a re-render.
    saveFraming: function (token, orderId, adj) {
      return api.call("/rest/v1/rpc/save_framing_adjustment", { method: "POST", token: token, body: { order_id: orderId, adj: adj } });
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
  // Framing editor working state for the selected order:
  // { orderId, updatedAt, adj, limitHit, snapX, snapY }. Reset when the
  // order changes or a new render lands (framing.updatedAt changes); a
  // poll rebuild of the pane keeps it, so an edit in progress survives.
  var framingEdit = null;
  var framingNote = {};          // order id -> { tone, text }
  var framingOverlays = { safe: true, face: true, guides: true };
  var savingFraming = null;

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
    rows = []; signed = {}; approveNote = {}; framingNote = {};
    selectedId = confirmFor = approving = framingEdit = savingFraming = null;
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
      if (Core.hasColorize(r)) chips.appendChild(el("span", "chip chip-colorize", "Colorize"));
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
    var active = document.activeElement;
    var stageHadFocus = !!(active && active.classList && active.classList.contains("frame-stage"));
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

    var framing = framingBlock(row);
    if (framing) {
      pane.appendChild(framing);
      var st = framing.querySelector(".frame-stage");
      if (st && stageHadFocus) st.focus({ preventScroll: true });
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
      ["Colorize add-on", Core.hasColorize(row) ? "Yes: this print is made in color, over the faithful black and white restore" : ""],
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

  // ------------------------------------------------------------ framing
  // The manual framing editor. The stage is one SVG whose viewBox is
  // 1000 units wide and 1000 * height / width tall, so units are the same
  // on both axes. The crop window of the photo exactly fills the frame
  // window rectangle, the same mapping Core.faceCheckFor uses.
  var SVG_NS = "http://www.w3.org/2000/svg";
  var IDENTITY = { dx: 0, dy: 0, zoom: 1 };
  var SNAP_UNITS = 8;
  var clipSeq = 0;

  function svgEl(tag, attrs) {
    var n = document.createElementNS(SVG_NS, tag);
    if (attrs) setAttrs(n, attrs);
    return n;
  }

  function setAttrs(n, attrs) {
    for (var k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k)) n.setAttribute(k, String(attrs[k]));
    return n;
  }

  function showSvg(n, on) { n.setAttribute("display", on ? "inline" : "none"); }

  function sameAdj(a, b) {
    return Math.abs(a.dx - b.dx) < 1e-6 && Math.abs(a.dy - b.dy) < 1e-6 && Math.abs(a.zoom - b.zoom) < 1e-6;
  }

  function savedAdj(row) { return Core.validateAdjustment(row.framing_adjustment) || IDENTITY; }

  function isBox(b) {
    return Array.isArray(b) && b.length === 4 && b.every(function (v) { return typeof v === "number" && isFinite(v); });
  }

  function usableFraming(f) {
    return !!f && typeof f === "object" && (f.shape === "arch" || f.shape === "circle" || f.shape === "rect") && !!f.frame &&
      !!f.render && f.render.width > 0 && f.render.height > 0 &&
      !!f.photo && f.photo.width > 0 && f.photo.height > 0 &&
      isBox(f.autoCrop) && f.autoCrop[2] > 0 && f.autoCrop[3] > 0;
  }

  function isOrnament(row) { return row.variant === "ornament" || row.variant === "ornament_memorial"; }

  // The working state for this row, reset on a new order or a new render.
  function framingState(row) {
    var stamp = String(row.framing.updatedAt || "");
    if (!framingEdit || framingEdit.orderId !== row.id || framingEdit.updatedAt !== stamp) {
      // A new render landed: the "saved, re-rendering" note has done its job.
      if (framingEdit && framingEdit.orderId === row.id && framingNote[row.id] && framingNote[row.id].tone === "ok") delete framingNote[row.id];
      framingEdit = { orderId: row.id, updatedAt: stamp, adj: savedAdj(row), limitHit: false, snapX: false, snapY: false };
    }
    return framingEdit;
  }

  // Runs a requested adjustment through the pipeline clamps and returns
  // the EFFECTIVE adjustment (the pan the clamped window really has, the
  // zoom after the DPI cap), so the working state never drifts past an
  // edge and what is saved is what renders.
  function clampAdj(f, raw) {
    var pan = function (v) { return Math.max(-Core.PAN_MAX, Math.min(Core.PAN_MAX, v)); };
    var want = { dx: pan(raw.dx), dy: pan(raw.dy), zoom: Math.max(Core.ZOOM_MIN, Math.min(Core.ZOOM_MAX, raw.zoom)) };
    var res = Core.adjustCropBox(f.autoCrop, f.photo, want, f.printAreaIn || null);
    var a = f.autoCrop, b = res.box;
    var r6 = function (v) { var x = Math.round(v * 1e6) / 1e6; return Math.abs(x) < 1e-6 ? 0 : x; };
    var adj = {
      dx: r6(pan((b[0] + b[2] / 2 - (a[0] + a[2] / 2)) / a[2])),
      dy: r6(pan((b[1] + b[3] / 2 - (a[1] + a[3] / 2)) / a[3])),
      // Round the zoom down so a capped zoom stays at or under the cap.
      zoom: Math.max(Core.ZOOM_MIN, Math.floor(res.applied.zoom * 1e6) / 1e6)
    };
    return { adj: adj, box: b, applied: res.applied };
  }

  function stageGeom(f) {
    var vbH = 1000 * f.render.height / f.render.width;
    var r = Core.frameRect(f);
    return { vbH: vbH, x: r.left * 1000, y: r.top * vbH, w: r.w * 1000, h: r.h * vbH, shape: f.shape };
  }

  // The frame shape (inset by `inset` viewBox units) as an SVG element.
  function frameShape(g, inset, cls) {
    var n;
    if (g.shape === "rect") {
      n = svgEl("rect", { x: g.x + inset, y: g.y + inset, width: Math.max(0, g.w - 2 * inset), height: Math.max(0, g.h - 2 * inset) });
    } else if (g.shape === "circle") {
      n = svgEl("circle", { cx: g.x + g.w / 2, cy: g.y + g.h / 2, r: Math.max(0, g.w / 2 - inset) });
    } else {
      var x0 = g.x + inset, x1 = g.x + g.w - inset, bottom = g.y + g.h - inset;
      var r = Math.max(0, g.w / 2 - inset), cy = g.y + g.w / 2;
      n = svgEl("path", { d: "M" + x0 + " " + bottom + " L" + x0 + " " + cy + " A" + r + " " + r + " 0 0 1 " + x1 + " " + cy + " L" + x1 + " " + bottom + " Z" });
    }
    if (cls) n.setAttribute("class", cls);
    return n;
  }

  function framingBlock(row) {
    var f = row.framing;
    var msg = framingNote[row.id];
    var box = el("section", "block framing");
    box.appendChild(el("h3", "", "Framing"));
    if (row.status !== "awaiting_review" || !usableFraming(f)) {
      // A refused save (the order moved on meanwhile) still says so.
      if (!msg || msg.tone === "ok") return null;
      box.appendChild(el("p", "note note-" + msg.tone, msg.text));
      return box;
    }
    var st = framingState(row);
    msg = framingNote[row.id];

    if (row.reframe_requested_at) {
      box.appendChild(el("p", "note note-ok", "Framing saved. The pipeline re-renders this order on its next pass (about 5 minutes); the preview updates when the new render lands."));
      if (msg && msg.tone !== "ok") box.appendChild(el("p", "note note-" + msg.tone, msg.text));
      return box;
    }

    var g = stageGeom(f);
    var area = Array.isArray(f.printAreaIn) && f.printAreaIn.length === 2 ? f.printAreaIn : null;
    var faceBox = isBox(f.faceBox) ? f.faceBox : null;
    var margin = typeof f.faceMarginFrac === "number" ? f.faceMarginFrac : 0.125;
    var target = faceBox ? [(faceBox[0] + faceBox[2]) / 2, (faceBox[1] + faceBox[3]) / 2] : [0.5, 0.5];
    var fcx = g.x + g.w / 2, fcy = g.y + g.h / 2;

    // ---- stage
    var stage = el("div", "frame-stage");
    stage.tabIndex = 0;
    stage.setAttribute("aria-label", "Framing editor");
    stage.style.aspectRatio = Number(f.render.width) + " / " + Number(f.render.height);
    var svg = svgEl("svg", { viewBox: "0 0 1000 " + g.vbH, "class": "frame-svg", "aria-hidden": "true", focusable: "false" });
    var clipId = "frame-clip-" + (++clipSeq);
    var defs = svgEl("defs");
    var clip = svgEl("clipPath", { id: clipId });
    clip.appendChild(frameShape(g, 0));
    defs.appendChild(clip);
    svg.appendChild(defs);
    svg.appendChild(svgEl("rect", { x: 0, y: 0, width: 1000, height: g.vbH, "class": "fs-bg" }));
    svg.appendChild(frameShape(g, 0, "fs-window"));

    var photoPath = Core.imagePaths(row).photo;
    var s = photoPath ? signedUrl(photoPath) : null;
    var images = [];
    var status = svgEl("text", { x: fcx, y: fcy, "class": "fs-status", "text-anchor": "middle" });
    if (s && s.url) {
      // A faint copy shows the photo beyond the window, so the admin sees
      // what a drag will bring in; the clipped copy is the print.
      var ghost = svgEl("image", { "class": "fs-ghost", preserveAspectRatio: "none" });
      var photo = svgEl("image", { "class": "fs-photo", preserveAspectRatio: "none", "clip-path": "url(#" + clipId + ")" });
      images = [ghost, photo];
      images.forEach(function (im) {
        im.setAttribute("href", s.url);
        im.addEventListener("error", function () {
          images.forEach(function (x) { showSvg(x, false); });
          status.textContent = "Could not load the photo";
          showSvg(status, true);
        });
        svg.appendChild(im);
      });
      showSvg(status, false);
    } else {
      status.textContent = !photoPath ? "Photo not available" : !s ? "Loading photo" : "Could not load the photo";
    }
    svg.appendChild(status);

    svg.appendChild(frameShape(g, 0, "fs-outline"));
    var safe = frameShape(g, 0.03 * g.w, "fs-safe");
    svg.appendChild(safe);
    var guides = svgEl("g", { "class": "fs-guides" });
    guides.appendChild(svgEl("line", { x1: fcx, y1: g.y, x2: fcx, y2: g.y + g.h }));
    guides.appendChild(svgEl("line", { x1: g.x, y1: fcy, x2: g.x + g.w, y2: fcy }));
    svg.appendChild(guides);
    var snapV = svgEl("line", { x1: fcx, y1: 0, x2: fcx, y2: g.vbH, "class": "fs-snap" });
    var snapH = svgEl("line", { x1: 0, y1: fcy, x2: 1000, y2: fcy, "class": "fs-snap" });
    svg.appendChild(snapV);
    svg.appendChild(snapH);
    var faceG = svgEl("g");
    var marginRect = svgEl("rect", { "class": "fs-face-margin" });
    var faceRect = svgEl("rect", { "class": "fs-face-box" });
    faceG.appendChild(marginRect);
    faceG.appendChild(faceRect);
    svg.appendChild(faceG);
    stage.appendChild(svg);

    // ---- controls
    var toggles = el("div", "frame-toggles");
    [["safe", "Safe zone"], ["face", "Face box"], ["guides", "Guides"]].forEach(function (t) {
      var lab = el("label", "frame-toggle");
      var cb = el("input");
      cb.type = "checkbox";
      cb.checked = framingOverlays[t[0]];
      if (t[0] === "face" && !faceBox) cb.disabled = true;
      cb.addEventListener("change", function () { framingOverlays[t[0]] = cb.checked; update(); });
      lab.appendChild(cb);
      lab.appendChild(el("span", "", t[1]));
      toggles.appendChild(lab);
    });

    var zoomRow = el("label", "frame-zoom");
    zoomRow.appendChild(el("span", "frame-zoom-label", "Zoom"));
    var slider = el("input");
    slider.type = "range";
    slider.min = String(Core.ZOOM_MIN);
    slider.max = String(Core.ZOOM_MAX);
    slider.step = "0.01";
    slider.addEventListener("input", function () { setWork({ dx: st.adj.dx, dy: st.adj.dy, zoom: Number(slider.value) }); });
    zoomRow.appendChild(slider);
    var zoomValue = el("span", "frame-zoom-value");
    zoomRow.appendChild(zoomValue);

    var buttons = el("div", "frame-buttons");
    var centerBtn = el("button", "btn btn-quiet", "Center face");
    centerBtn.type = "button";
    centerBtn.disabled = !faceBox;
    centerBtn.addEventListener("click", function () {
      var c = Core.centerFaceAdjustment(f.autoCrop, faceBox);
      // Keep the current zoom: centring is a pan.
      if (c) setWork({ dx: c.dx, dy: c.dy, zoom: st.adj.zoom });
    });
    var resetBtn = el("button", "btn btn-quiet", "Reset");
    resetBtn.type = "button";
    resetBtn.addEventListener("click", function () { setWork(IDENTITY); });
    var saveBtn = el("button", "btn btn-primary", savingFraming === row.id ? "Saving framing" : "Save framing");
    saveBtn.type = "button";
    saveBtn.addEventListener("click", function () { doSaveFraming(row.id); });
    buttons.appendChild(centerBtn);
    buttons.appendChild(resetBtn);
    buttons.appendChild(saveBtn);

    // ---- readouts
    var readouts = el("div", "frame-readouts");
    var faceLine = el("p", "frame-line");
    var qualityLine = el("p", "frame-line");
    var limitLine = el("p", "frame-line frame-limit",
      isOrnament(row) ? "Zoom limit reached: this keeps the print sharp at ornament size."
        : "Zoom limit reached: this keeps the print sharp at " + Core.canvasSizeLabel(row) + ".");
    readouts.appendChild(faceLine);
    readouts.appendChild(qualityLine);
    readouts.appendChild(limitLine);
    if (row.framing_adjustment) {
      var who = row.framing_updated_by ? " by " + row.framing_updated_by : "";
      var when = row.framing_updated_at ? ", " + Core.formatDate(row.framing_updated_at) : "";
      readouts.appendChild(el("p", "frame-line frame-saved", "Custom framing saved" + who + when + "."));
    }

    function rectAttrs(n, x0, y0, x1, y1) {
      var p0 = Core.photoToRender(f, cur.box, x0, y0), p1 = Core.photoToRender(f, cur.box, x1, y1);
      setAttrs(n, { x: p0.x * 1000, y: p0.y * g.vbH, width: Math.max(0, (p1.x - p0.x) * 1000), height: Math.max(0, (p1.y - p0.y) * g.vbH) });
    }

    var cur = null;
    var drag = null;

    // Redraws the stage and the readouts from st.adj in place (no rebuild),
    // so a drag stays smooth and keeps its pointer capture.
    function update() {
      cur = Core.adjustCropBox(f.autoCrop, f.photo, st.adj, area);
      var b = cur.box;
      var iw = g.w / b[2], ih = g.h / b[3];
      images.forEach(function (im) {
        setAttrs(im, { x: g.x - b[0] * iw, y: g.y - b[1] * ih, width: iw, height: ih });
      });

      var chk = faceBox ? Core.faceCheckFor(f, b) : null;
      if (faceBox) {
        var mw = margin * (faceBox[2] - faceBox[0]), mh = margin * (faceBox[3] - faceBox[1]);
        rectAttrs(faceRect, faceBox[0], faceBox[1], faceBox[2], faceBox[3]);
        rectAttrs(marginRect, faceBox[0] - mw, faceBox[1] - mh, faceBox[2] + mw, faceBox[3] + mh);
        faceG.setAttribute("class", "fs-face " + (chk && chk.ok ? "fs-pass" : "fs-fail"));
      }
      showSvg(faceG, !!faceBox && framingOverlays.face);
      showSvg(safe, framingOverlays.safe);
      showSvg(guides, framingOverlays.guides);
      showSvg(snapV, !!drag && st.snapX && framingOverlays.guides);
      showSvg(snapH, !!drag && st.snapY && framingOverlays.guides);

      if (!faceBox) {
        if (f.edgeCheck) {
          // Family restoration: no face check on this line; the guard is
          // the edge check. Say plainly whether the framing keeps the
          // whole photo or crops an edge, and by how much.
          var ec = f.edgeCheck, cf = ec.croppedFrac || {};
          var pct = function (v) { return String(Math.round((v || 0) * 1000) / 10) + "%"; };
          if (ec.wholePhoto) {
            faceLine.textContent = "Edge check: the whole photo sits inside the frame. Nothing is cropped.";
            faceLine.className = "frame-line frame-pass";
          } else {
            faceLine.textContent = "Edge check: this framing crops the photo (left " + pct(cf.left) + ", right " + pct(cf.right) + ", top " + pct(cf.top) + ", bottom " + pct(cf.bottom) + "). Check nobody important sits at an edge.";
            faceLine.className = "frame-line frame-fail";
          }
        } else {
          faceLine.textContent = "No face was detected in this photo, so the automatic face check cannot run. Judge the framing by eye.";
          faceLine.className = "frame-line frame-muted";
        }
      } else {
        faceLine.textContent = chk.text;
        faceLine.className = "frame-line " + (chk.ok ? "frame-pass" : "frame-fail");
      }

      var dpi = cur.applied.dpi;
      var verdict = Core.dpiVerdict(dpi);
      if (verdict) {
        qualityLine.textContent = "Print quality: " + Math.round(dpi) + " DPI, " + verdict.label;
        qualityLine.className = "frame-line frame-q-" + verdict.key;
      } else {
        qualityLine.textContent = "Print quality: not known for this order (no print size recorded).";
        qualityLine.className = "frame-line frame-muted";
      }
      limitLine.hidden = !st.limitHit;

      slider.value = String(st.adj.zoom);
      zoomValue.textContent = st.adj.zoom.toFixed(2) + "x";
      resetBtn.disabled = sameAdj(st.adj, IDENTITY);
      saveBtn.disabled = savingFraming === row.id || sameAdj(st.adj, savedAdj(row));
    }

    function setWork(raw) {
      var out = clampAdj(f, raw);
      st.adj = out.adj;
      st.limitHit = out.applied.dpiClamped;
      update();
    }

    // ---- pointer: grab the photo and move it
    function toUnits(ev) {
      var rc = svg.getBoundingClientRect();
      var k = rc.width > 0 ? 1000 / rc.width : 1;
      return { x: (ev.clientX - rc.left) * k, y: (ev.clientY - rc.top) * k };
    }
    svg.addEventListener("pointerdown", function (ev) {
      if (ev.button !== 0) return;
      ev.preventDefault();
      stage.focus({ preventScroll: true });
      drag = { id: ev.pointerId, start: toUnits(ev), box: cur.box.slice() };
      try { svg.setPointerCapture(ev.pointerId); } catch (e) { /* capture is a nicety */ }
      stage.classList.add("is-dragging");
    });
    svg.addEventListener("pointermove", function (ev) {
      if (!drag || ev.pointerId !== drag.id) return;
      var p = toUnits(ev), b = drag.box, a = f.autoCrop;
      // The window moves opposite the pointer by the same stage distance.
      var cx = b[0] + b[2] / 2 - (p.x - drag.start.x) / g.w * b[2];
      var cy = b[1] + b[3] / 2 - (p.y - drag.start.y) / g.h * b[3];
      // Smart guides: snap the face (or photo) centre onto the frame centre.
      if (Math.abs((target[0] - cx) / b[2] * g.w) < SNAP_UNITS) cx = target[0];
      if (Math.abs((target[1] - cy) / b[3] * g.h) < SNAP_UNITS) cy = target[1];
      var out = clampAdj(f, { dx: (cx - (a[0] + a[2] / 2)) / a[2], dy: (cy - (a[1] + a[3] / 2)) / a[3], zoom: st.adj.zoom });
      st.adj = out.adj;
      st.limitHit = out.applied.dpiClamped;
      var nb = out.box;
      st.snapX = Math.abs((target[0] - (nb[0] + nb[2] / 2)) / nb[2] * g.w) < 0.05;
      st.snapY = Math.abs((target[1] - (nb[1] + nb[3] / 2)) / nb[3] * g.h) < 0.05;
      update();
    });
    function endDrag(ev) {
      if (!drag || ev.pointerId !== drag.id) return;
      drag = null;
      st.snapX = st.snapY = false;
      stage.classList.remove("is-dragging");
      update();
    }
    svg.addEventListener("pointerup", endDrag);
    svg.addEventListener("pointercancel", endDrag);

    // ---- wheel zoom (the page must not scroll under the stage)
    svg.addEventListener("wheel", function (ev) {
      ev.preventDefault();
      if (!ev.deltaY) return;
      setWork({ dx: st.adj.dx, dy: st.adj.dy, zoom: st.adj.zoom * (ev.deltaY < 0 ? 1.05 : 1 / 1.05) });
    }, { passive: false });

    // ---- keyboard: arrows move the photo the way the arrow points
    stage.addEventListener("keydown", function (ev) {
      var step = ev.shiftKey ? 0.02 : 0.005;
      var a = st.adj, next = null;
      if (ev.key === "ArrowLeft") next = { dx: a.dx + step, dy: a.dy, zoom: a.zoom };
      else if (ev.key === "ArrowRight") next = { dx: a.dx - step, dy: a.dy, zoom: a.zoom };
      else if (ev.key === "ArrowUp") next = { dx: a.dx, dy: a.dy + step, zoom: a.zoom };
      else if (ev.key === "ArrowDown") next = { dx: a.dx, dy: a.dy - step, zoom: a.zoom };
      else if (ev.key === "+" || ev.key === "=") next = { dx: a.dx, dy: a.dy, zoom: a.zoom * 1.05 };
      else if (ev.key === "-" || ev.key === "_") next = { dx: a.dx, dy: a.dy, zoom: a.zoom / 1.05 };
      if (!next) return;
      ev.preventDefault();
      setWork(next);
    });

    update();

    box.appendChild(stage);
    box.appendChild(readouts);
    box.appendChild(toggles);
    box.appendChild(zoomRow);
    box.appendChild(buttons);
    box.appendChild(el("p", "hint", "Drag the photo to move it. Zoom with the slider or the mouse wheel. On the focused stage, arrow keys nudge (Shift for bigger steps) and plus or minus zooms. Saving re-renders the preview; it never approves."));
    if (msg) box.appendChild(el("p", "note note-" + msg.tone, msg.text));
    return box;
  }

  function doSaveFraming(id) {
    if (savingFraming || !framingEdit || framingEdit.orderId !== id) return;
    var row = rowById(id);
    if (!row || !Core.canApprove(row)) return;
    var work = framingEdit.adj;
    if (sameAdj(work, savedAdj(row))) return;
    // Saving the automatic framing is the reset path: adj null.
    var adj = sameAdj(work, IDENTITY) ? null : { dx: work.dx, dy: work.dy, zoom: work.zoom };
    savingFraming = id;
    delete framingNote[id];
    renderDetail(Date.now());
    authed(function (t) { return api.saveFraming(t, id, adj); }).then(function (res) {
      savingFraming = null;
      var d = res.data || {};
      if (res.ok && d.ok === true) {
        framingNote[id] = { tone: "ok", text: "Saved. The pipeline re-renders on its next pass (about 5 minutes); the preview here updates when the new render lands." };
      } else if (res.ok && d.error === "not_awaiting_review") {
        framingNote[id] = { tone: "warn", text: "Nothing was saved. This order is no longer waiting for approval." };
      } else if (res.ok && d.error === "invalid_adjustment") {
        framingNote[id] = { tone: "warn", text: "Nothing was saved. That framing is outside the allowed range." };
      } else {
        framingNote[id] = { tone: "warn", text: "Nothing was saved. Try again in a moment." };
      }
      if (session) loadOrders();
    });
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
