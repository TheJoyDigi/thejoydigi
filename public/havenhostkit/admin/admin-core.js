/* Pawprint Keepsakes print admin: pure logic.

   No DOM, no network, no clock reads except where a "now" is passed in.
   Loaded by index.html as a plain script (window.PrintAdminCore) and by
   the Node test suite (module.exports, or a vm sandbox with a fake
   window). Every rule the dashboard shows lives here so it can be tested. */
(function (root) {
  "use strict";

  var MINUTE = 60 * 1000;
  var HOUR = 60 * MINUTE;
  var STUCK_AFTER_MS = 30 * MINUTE;
  var SLOW_REVIEW_AFTER_MS = 48 * HOUR;

  // Columns read from print_orders. amount and etsy_created are JSON paths
  // into the stored Etsy receipt; the rest of raw is never fetched.
  var ORDER_COLUMNS = [
    "id", "etsy_order_id", "created_at", "updated_at", "status", "variant",
    "canvas_size", "print_form",
    "buyer_email", "ship_name", "pet_name", "pet_years", "photo_source",
    "composed_file_path", "preview_file_path", "printify_order_id",
    "printify_status", "tracking_number", "tracking_carrier", "tracking_url",
    "error", "manual_touch", "manual_touch_reason", "reviewed_at",
    "reviewed_by", "submitted_at", "shipped_at", "delivered_at", "claimed_at",
    "framing", "framing_adjustment", "reframe_requested_at",
    "framing_updated_at", "framing_updated_by",
    "colorize", "colorized_file_path",
    "amount:raw->grandtotal", "etsy_created:raw->create_timestamp"
  ];

  var STAGES = {
    received: "Received",
    extracted: "Received",
    upscaled: "Upscaled",
    composed: "Composed",
    awaiting_review: "Awaiting approval",
    approved: "Approved, sending",
    submitting: "Approved, sending",
    submitted: "Sent to Printify",
    shipped: "Shipped",
    delivered: "Delivered",
    failed_extract: "Flagged",
    needs_review: "Flagged",
    failed_upscale: "Flagged",
    failed_compose: "Flagged",
    failed_submit: "Flagged"
  };

  var FLAGGED = ["failed_extract", "needs_review", "failed_upscale", "failed_compose", "failed_submit"];
  var STUCK_STATUSES = ["received", "extracted", "upscaled", "composed", "approved", "submitting"];

  var PRINTIFY = {
    "on-hold": "Draft (on hold)",
    "pending": "Pending",
    "sending-to-production": "Sending to production",
    "in-production": "In production",
    "fulfilled": "Shipped",
    "partially-fulfilled": "Shipped",
    "canceled": "Canceled",
    "had-issues": "Had issues"
  };

  function has(list, v) { return list.indexOf(v) !== -1; }

  // Canvas size labels, keyed by the PRINT_SIZES tier keys the pipeline
  // stores in print_orders.canvas_size (migration 0011).
  var CANVAS_SIZES = {
    "11x14": "11 x 14 in",
    "12x16": "12 x 16 in",
    "16x20": "16 x 20 in",
    "18x24": "18 x 24 in"
  };

  // The size the approver is approving. A missing size says so plainly:
  // it must never look like a size was known when it was not.
  function canvasSizeLabel(row) {
    var s = row && row.canvas_size ? String(row.canvas_size) : "";
    if (!s) return "Size not recorded";
    if (Object.prototype.hasOwnProperty.call(CANVAS_SIZES, s)) return CANVAS_SIZES[s];
    return s;
  }

  // The size line for an order, worded for its product: canvas orders
  // carry a canvas size, ornament orders are one round size. An ornament
  // row must never read "Size not recorded": it has no size to record.
  function sizeText(row) {
    var v = row && row.variant ? String(row.variant) : "";
    if (v === "ornament" || v === "ornament_memorial") return "Ornament: round, one size";
    if (v === "colorize_addon") return "Add-on for a restoration order";
    if (v === "restoration") {
      var form = row.print_form === "poster" ? "matte poster" : row.print_form === "canvas" ? "canvas" : "form not recorded";
      return "Restoration: " + form + ", " + canvasSizeLabel(row);
    }
    return "Canvas size: " + canvasSizeLabel(row);
  }

  // The colorize add-on flag (migration 0017): set on a restoration
  // order whose receipt also carried the add-on listing. Shown as a
  // chip in the list and a fact in the detail, so the color step is
  // never a surprise at the approval gate.
  function hasColorize(row) {
    return !!(row && row.colorize === true);
  }

  // Product lines, keyed by the print_orders.variant values. The list is
  // the single source for the product filter chips and the list groups:
  // a new line (ornament is the standing example, staged before it has
  // orders) is one entry here and the dashboard separates it everywhere.
  var PRODUCT_LINES = [
    { id: "memorial", label: "Memorial canvas" },
    { id: "senior", label: "Senior canvas" },
    { id: "ornament", label: "Ornament" },
    { id: "ornament_memorial", label: "Ornament, memorial" },
    { id: "restoration", label: "Family restoration" },
    { id: "colorize_addon", label: "Colorize add-on" },
    { id: "valentine_gift", label: "Valentine gift" },
    { id: "valentine_memorial", label: "Valentine memorial" }
  ];

  function productLabel(variant) {
    if (!variant) return "Other product";
    for (var i = 0; i < PRODUCT_LINES.length; i++) {
      if (PRODUCT_LINES[i].id === variant) return PRODUCT_LINES[i].label;
    }
    return String(variant);
  }

  function productIdOf(row) { return row && row.variant ? String(row.variant) : "other"; }

  // Rows for one product line ("all" keeps everything). A line with no
  // orders yet simply returns an empty list.
  function filterByProduct(rows, product) {
    var list = (rows || []).slice();
    if (!product || product === "all") return list;
    return list.filter(function (r) { return productIdOf(r) === product; });
  }

  // Rows grouped by product line, in PRODUCT_LINES order, empty lines
  // skipped; a variant the dashboard does not know lands in a trailing
  // "Other product" group rather than disappearing.
  function groupRowsByProduct(rows) {
    var groups = [];
    var byId = {};
    PRODUCT_LINES.forEach(function (p) {
      var g = { id: p.id, label: p.label, rows: [] };
      groups.push(g);
      byId[p.id] = g;
    });
    var other = { id: "other", label: "Other product", rows: [] };
    (rows || []).forEach(function (r) { (byId[productIdOf(r)] || other).rows.push(r); });
    var out = groups.filter(function (g) { return g.rows.length > 0; });
    if (other.rows.length) out.push(other);
    return out;
  }

  // Pipeline stage label for a status. Unknown statuses are shown as-is.
  function stageLabel(status) {
    if (status && Object.prototype.hasOwnProperty.call(STAGES, status)) return STAGES[status];
    return status ? String(status) : "Unknown";
  }

  // A coarse tone for the stage chip: flagged, review, production, done, early.
  function stageTone(status) {
    if (has(FLAGGED, status)) return "flagged";
    if (status === "awaiting_review") return "review";
    if (status === "approved" || status === "submitting" || status === "submitted") return "production";
    if (status === "shipped" || status === "delivered") return "done";
    return "early";
  }

  function isFlaggedStatus(status) { return has(FLAGGED, status); }

  function printifyStatusLabel(s) {
    if (s === null || s === undefined || s === "") return "Not sent yet";
    if (Object.prototype.hasOwnProperty.call(PRINTIFY, s)) return PRINTIFY[s];
    return String(s);
  }

  function toMs(v) {
    if (v === null || v === undefined || v === "") return NaN;
    if (typeof v === "number") return v;
    var t = Date.parse(v);
    return isNaN(t) ? NaN : t;
  }

  function formatSpan(ms) {
    var min = Math.floor(ms / MINUTE);
    if (min < 120) return min + " min";
    var h = Math.floor(ms / HOUR);
    if (h < 48) return h + " hours";
    return Math.floor(h / 24) + " days";
  }

  // Red flags for one row. Each flag: { level: "red" | "amber" | "info", code, text }.
  // nowMs is injected so tests can move the clock.
  function redFlags(row, nowMs) {
    var flags = [];
    if (!row) return flags;
    var now = typeof nowMs === "number" ? nowMs : Date.now();
    var status = row.status;
    var age = now - toMs(row.updated_at);

    if (status === "needs_review") {
      var err = String(row.error || "");
      flags.push({ level: "red", code: "needs_review",
        text: /dpi gate/i.test(err) ? "Photo too weak to print" : "needs_review" });
    } else if (has(FLAGGED, status)) {
      flags.push({ level: "red", code: status, text: status });
    }

    if (has(STUCK_STATUSES, status) && age > STUCK_AFTER_MS) {
      flags.push({ level: "red", code: "stuck",
        text: "Stuck at " + stageLabel(status) + " for " + formatSpan(age) });
    }

    if (status === "awaiting_review" && age > SLOW_REVIEW_AFTER_MS) {
      flags.push({ level: "amber", code: "slow_review", text: "Waiting for approval over 2 days" });
    }

    // Ornament rows carry no canvas size by design (one round size):
    // the flag is for canvas orders only.
    if (!row.canvas_size && row.variant !== "ornament" && row.variant !== "ornament_memorial" && has(["awaiting_review", "approved", "submitting", "submitted"], status)) {
      flags.push({ level: "red", code: "size_missing",
        text: "Canvas size not recorded: do not approve until the size is known" });
    }

    if (row.printify_status === "canceled") {
      flags.push({ level: "red", code: "printify_canceled", text: "Printify canceled this order" });
    } else if (row.printify_status === "had-issues") {
      flags.push({ level: "red", code: "printify_issues", text: "Printify reports a problem with this order" });
    }

    if (row.manual_touch === true) {
      flags.push({ level: "info", code: "manual_touch",
        text: "Manual touch: " + (row.manual_touch_reason || "no reason recorded") });
    }
    return flags;
  }

  // Worst level among a row's flags: "red", "amber" or "" (info does not count).
  function attentionLevel(row, nowMs) {
    var flags = redFlags(row, nowMs);
    var level = "";
    for (var i = 0; i < flags.length; i++) {
      if (flags[i].level === "red") return "red";
      if (flags[i].level === "amber") level = "amber";
    }
    return level;
  }

  function needsAttention(row, nowMs) { return attentionLevel(row, nowMs) !== ""; }

  var FILTERS = ["all", "attention", "review", "production", "shipped"];

  // Rows for a filter chip, newest first; "attention" puts red rows on top.
  function filterRows(rows, filter, nowMs) {
    var list = (rows || []).slice().sort(function (a, b) { return orderDateMs(b) - orderDateMs(a); });
    if (filter === "attention") {
      var red = [], amber = [];
      list.forEach(function (r) {
        var lv = attentionLevel(r, nowMs);
        if (lv === "red") red.push(r); else if (lv === "amber") amber.push(r);
      });
      return red.concat(amber);
    }
    if (filter === "review") return list.filter(function (r) { return r.status === "awaiting_review"; });
    if (filter === "production") return list.filter(function (r) { return has(["approved", "submitting", "submitted"], r.status); });
    if (filter === "shipped") return list.filter(function (r) { return r.status === "shipped" || r.status === "delivered"; });
    return list;
  }

  function canApprove(row) { return !!row && row.status === "awaiting_review"; }

  // Order date: the Etsy receipt time (unix seconds) when present, else created_at.
  function orderDateMs(row) {
    if (!row) return NaN;
    var e = row.etsy_created;
    if (typeof e === "string" && /^\d+$/.test(e)) e = Number(e);
    if (typeof e === "number" && isFinite(e) && e > 0) return e * 1000;
    return toMs(row.created_at);
  }

  function formatDate(v, timeZone) {
    var ms = toMs(v);
    if (isNaN(ms)) return "";
    var opts = { year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" };
    if (timeZone) opts.timeZone = timeZone;
    return new Intl.DateTimeFormat("en-US", opts).format(new Date(ms));
  }

  // Etsy Money { amount, divisor, currency_code } to "$69.00".
  function formatAmount(money) {
    if (!money || typeof money !== "object") return "Not recorded";
    var amount = Number(money.amount);
    var divisor = Number(money.divisor) || 100;
    if (!isFinite(amount)) return "Not recorded";
    var value = amount / divisor;
    var code = money.currency_code || "USD";
    try {
      return new Intl.NumberFormat("en-US", { style: "currency", currency: code }).format(value);
    } catch (e) {
      return value.toFixed(2) + " " + code;
    }
  }

  // A usable object path inside the bucket. Empty values and local paths
  // from a dry run (starting with "/") are "not available".
  function isStoragePath(p) {
    if (typeof p !== "string") return false;
    var s = p.trim();
    if (!s || s.charAt(0) === "/" || s.charAt(0) === "\\") return false;
    if (/^[a-z]+:/i.test(s)) return false;
    if (s.split("/").indexOf("..") !== -1) return false;
    return true;
  }

  function imagePaths(row) {
    var src = row && row.photo_source && typeof row.photo_source === "object" ? row.photo_source.storage_path : null;
    return {
      photo: isStoragePath(src) ? src : null,
      preview: isStoragePath(row && row.preview_file_path) ? row.preview_file_path : null,
      full: isStoragePath(row && row.composed_file_path) ? row.composed_file_path : null
    };
  }

  function ordersUrl(baseUrl) {
    return String(baseUrl).replace(/\/+$/, "") + "/rest/v1/print_orders?select=" +
      ORDER_COLUMNS.join(",") + "&order=created_at.desc&limit=200";
  }

  function decodePart(s) {
    try { return decodeURIComponent(String(s).replace(/\+/g, " ")); } catch (e) { return String(s); }
  }

  // Parses the URL hash Supabase Auth redirects to after an invite or a
  // password recovery link. Returns null when there is nothing auth related.
  function parseAuthHash(hash, nowMs) {
    var h = String(hash || "");
    if (h.charAt(0) === "#") h = h.slice(1);
    if (!h) return null;
    var out = {};
    h.split("&").forEach(function (pair) {
      if (!pair) return;
      var i = pair.indexOf("=");
      var k = decodePart(i === -1 ? pair : pair.slice(0, i));
      out[k] = i === -1 ? "" : decodePart(pair.slice(i + 1));
    });
    if (out.error || out.error_description) {
      return { kind: "error", error: out.error || "error",
        errorCode: out.error_code || "", errorDescription: out.error_description || "" };
    }
    if (!out.access_token) return null;
    var now = typeof nowMs === "number" ? nowMs : Date.now();
    var expiresIn = Number(out.expires_in) || 3600;
    var expiresAt = Number(out.expires_at) || Math.floor(now / 1000) + expiresIn;
    var type = out.type || "";
    return {
      kind: type === "invite" || type === "recovery" ? "set_password" : "session",
      type: type,
      accessToken: out.access_token,
      refreshToken: out.refresh_token || "",
      expiresAt: expiresAt
    };
  }

  // Reads a JWT payload without verifying it (display only; the server verifies).
  function jwtPayload(token) {
    var parts = String(token || "").split(".");
    if (parts.length !== 3) return null;
    var b = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    var chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    var bits = 0, value = 0, bytes = [];
    for (var i = 0; i < b.length; i++) {
      var c = chars.indexOf(b.charAt(i));
      if (c === -1) continue;
      value = (value << 6) | c; bits += 6;
      if (bits >= 8) { bits -= 8; bytes.push((value >> bits) & 255); }
    }
    var text = "";
    for (var j = 0; j < bytes.length; j++) text += "%" + ("0" + bytes[j].toString(16)).slice(-2);
    try { return JSON.parse(decodeURIComponent(text)); } catch (e) { return null; }
  }

  // Session from a /auth/v1/token response.
  function sessionFromToken(res, nowMs) {
    if (!res || !res.access_token) return null;
    var now = typeof nowMs === "number" ? nowMs : Date.now();
    var expiresAt = Number(res.expires_at) || Math.floor(now / 1000) + (Number(res.expires_in) || 3600);
    var email = res.user && res.user.email ? res.user.email : ((jwtPayload(res.access_token) || {}).email || "");
    return { accessToken: res.access_token, refreshToken: res.refresh_token || "", expiresAt: expiresAt, email: email };
  }

  function isAdminEmail(email, adminEmail) {
    return !!email && !!adminEmail && String(email).trim().toLowerCase() === String(adminEmail).trim().toLowerCase();
  }

  // Milliseconds until the session should be refreshed (one minute early).
  function refreshDelayMs(session, nowMs) {
    if (!session || !session.expiresAt) return 0;
    var now = typeof nowMs === "number" ? nowMs : Date.now();
    return Math.max(0, session.expiresAt * 1000 - 60 * 1000 - now);
  }

  function passwordProblem(pw, confirm) {
    if (!pw || pw.length < 10) return "Use at least 10 characters.";
    if (pw !== confirm) return "The two passwords do not match.";
    return "";
  }

  // ------------------------------------------------------------ framing
  // Mirror of pipeline/core/framing.js and the compositor's face check.
  // An adjustment is { dx, dy, zoom } relative to the automatic crop
  // window: the window centre moves by (dx * autoW, dy * autoH) and its
  // size is divided by zoom. Boxes are [x, y, w, h] photo fractions.
  var DPI_FLOOR = 100;
  var ZOOM_MIN = 0.5;
  var ZOOM_MAX = 3;
  var PAN_MAX = 0.5;
  var FACE_MARGIN_FRAC = 0.125;

  function isNum(v) { return typeof v === "number" && isFinite(v); }
  function round6(v) { return Math.round(v * 1e6) / 1e6; }

  // A normalized { dx, dy, zoom } (extra keys dropped), or null for
  // anything missing, non numeric or out of range. Never throws.
  function validateAdjustment(adj) {
    if (!adj || typeof adj !== "object" || Array.isArray(adj)) return null;
    if (!isNum(adj.dx) || !isNum(adj.dy) || !isNum(adj.zoom)) return null;
    if (adj.dx < -PAN_MAX || adj.dx > PAN_MAX || adj.dy < -PAN_MAX || adj.dy > PAN_MAX) return null;
    if (adj.zoom < ZOOM_MIN || adj.zoom > ZOOM_MAX) return null;
    return { dx: adj.dx, dy: adj.dy, zoom: adj.zoom };
  }

  // Photo pixels per inch of print area held by a crop box; null without the area.
  function effectiveDpi(box, photo, areaIn) {
    if (!box || !photo || !areaIn || !(areaIn[0] > 0 && areaIn[1] > 0)) return null;
    return Math.min(box[2] * photo.width / areaIn[0], box[3] * photo.height / areaIn[1]);
  }

  // The crop box an adjustment produces, clamped exactly as the pipeline
  // clamps it: DPI zoom cap (never below 1), size clamp with the aspect
  // kept, then the window kept inside the photo.
  // Returns { box, applied: { dx, dy, zoom, dpi, dpiClamped } }.
  function adjustCropBox(autoBox, photo, adj, areaIn) {
    var ax = autoBox[0], ay = autoBox[1], aw = autoBox[2], ah = autoBox[3];
    var a = validateAdjustment(adj) || { dx: 0, dy: 0, zoom: 1 };
    var zoom = a.zoom;
    var dpiClamped = false;
    var autoDpi = effectiveDpi(autoBox, photo, areaIn || null);
    if (autoDpi !== null) {
      var cap = Math.max(1, autoDpi / DPI_FLOOR);
      if (zoom > cap) { zoom = cap; dpiClamped = true; }
    }
    if (a.dx === 0 && a.dy === 0 && zoom === 1) {
      return { box: [ax, ay, aw, ah], applied: { dx: 0, dy: 0, zoom: 1, dpi: autoDpi, dpiClamped: dpiClamped } };
    }
    var nw = aw / zoom, nh = ah / zoom;
    if (nw > 1) { nw = 1; nh = ah / aw; }
    if (nh > 1) { nh = 1; nw = aw / ah; }
    var cx = ax + aw / 2 + a.dx * aw;
    var cy = ay + ah / 2 + a.dy * ah;
    var x = Math.max(0, Math.min(Math.max(cx - nw / 2, 0), 1 - nw));
    var y = Math.max(0, Math.min(Math.max(cy - nh / 2, 0), 1 - nh));
    var box = [x, y, nw, nh];
    return { box: box, applied: { dx: a.dx, dy: a.dy, zoom: zoom, dpi: effectiveDpi(box, photo, areaIn || null), dpiClamped: dpiClamped } };
  }

  // The quality word for an effective DPI, or null when unknown.
  function dpiVerdict(dpi) {
    if (!isNum(dpi)) return null;
    if (dpi >= 250) return { key: "sharp", label: "Sharp" };
    if (dpi >= 150) return { key: "good", label: "Good" };
    if (dpi >= 100) return { key: "soft", label: "Soft" };
    return { key: "too_soft", label: "Too soft" };
  }

  // The pan that puts the face box centre ([x0, y0, x1, y1] fractions) on
  // the automatic window centre, clamped to the pan range, zoom 1.
  function centerFaceAdjustment(autoBox, faceBox) {
    if (!autoBox || !faceBox) return null;
    var fx = (faceBox[0] + faceBox[2]) / 2;
    var fy = (faceBox[1] + faceBox[3]) / 2;
    var clamp = function (v) { return Math.max(-PAN_MAX, Math.min(PAN_MAX, v)); };
    return {
      dx: round6(clamp((fx - (autoBox[0] + autoBox[2] / 2)) / autoBox[2])),
      dy: round6(clamp((fy - (autoBox[1] + autoBox[3] / 2)) / autoBox[3])),
      zoom: 1
    };
  }

  // The frame window rectangle in render fractions: { left, top, w, h }.
  // A circle's d is a fraction of the render WIDTH (the layout's dW), so
  // its height fraction is d * width / height.
  function frameRect(framing) {
    var f = framing.frame || {};
    if (framing.shape === "rect") {
      // Family restoration: the frame IS the fitted photo's placement
      // rectangle on the canvas (fractions of the render).
      return { left: f.x, top: f.y, w: f.w, h: f.h };
    }
    if (framing.shape === "circle") {
      var rd = framing.render || {};
      var dh = rd.width > 0 && rd.height > 0 ? f.d * rd.width / rd.height : f.d;
      return { left: f.cx - f.d / 2, top: f.cy - dh / 2, w: f.d, h: dh };
    }
    return { left: f.x0, top: f.top, w: f.x1 - f.x0, h: f.bottom - f.top };
  }

  // Photo fraction to render fraction, through a crop box that exactly
  // fills the frame window rectangle.
  function photoToRender(framing, cropBox, fx, fy) {
    var r = frameRect(framing);
    return {
      x: r.left + (fx - cropBox[0]) / cropBox[2] * r.w,
      y: r.top + (fy - cropBox[1]) / cropBox[3] * r.h
    };
  }

  // Signed depth (px) of a render point INSIDE the frame shape: positive
  // inside, negative outside. The arch is the compositor's arch_sdf.
  function shapeDepthPx(framing, px, py) {
    var W = framing.render.width, H = framing.render.height;
    var r = frameRect(framing);
    if (framing.shape === "circle") {
      var R = r.w * W / 2;
      var ccx = (r.left + r.w / 2) * W, ccy = (r.top + r.h / 2) * H;
      return R - Math.sqrt((px - ccx) * (px - ccx) + (py - ccy) * (py - ccy));
    }
    var x0 = r.left * W, x1 = (r.left + r.w) * W, top = r.top * H, bottom = (r.top + r.h) * H;
    var rad = (x1 - x0) / 2, cx = (x0 + x1) / 2, cy = top + rad;
    var dCirc = Math.sqrt((px - cx) * (px - cx) + (py - cy) * (py - cy)) - rad;
    var hyh = (bottom - cy) / 2;
    var qx = Math.abs(px - cx) - rad;
    var qy = Math.abs(py - (cy + bottom) / 2) - hyh;
    var dBox = Math.sqrt(Math.max(qx, 0) * Math.max(qx, 0) + Math.max(qy, 0) * Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0);
    return -Math.min(dCirc, dBox);
  }

  // The full face check for a crop box, the same rule the compositor
  // applies: the face box grown by faceMarginFrac must sit inside the
  // frame rectangle and its anatomy points inside the frame shape.
  // null when the framing has no face box.
  function faceCheckFor(framing, cropBox) {
    if (!framing || !framing.faceBox || !framing.render || !cropBox) return null;
    var fb = framing.faceBox;
    var m = isNum(framing.faceMarginFrac) ? framing.faceMarginFrac : FACE_MARGIN_FRAC;
    var fw = fb[2] - fb[0], fh = fb[3] - fb[1];
    var W = framing.render.width, H = framing.render.height;
    var p0 = photoToRender(framing, cropBox, fb[0] - m * fw, fb[1] - m * fh);
    var p1 = photoToRender(framing, cropBox, fb[2] + m * fw, fb[3] + m * fh);
    var ex0 = p0.x * W, ey0 = p0.y * H, ex1 = p1.x * W, ey1 = p1.y * H;
    var r = frameRect(framing);
    var margins = {
      left: ex0 - r.left * W,
      right: (r.left + r.w) * W - ex1,
      top: ey0 - r.top * H,
      bottom: (r.top + r.h) * H - ey1
    };
    var bw = ex1 - ex0, bh = ey1 - ey0, bcx = (ex0 + ex1) / 2;
    var earY = ey0 + 0.12 * bh, midY = ey0 + 0.45 * bh;
    var pts = [[ex0 + 0.10 * bw, earY], [ex1 - 0.10 * bw, earY], [bcx, ey0],
      [ex0, midY], [ex1, midY], [ex0, ey1], [ex1, ey1], [bcx, ey1]];
    var depth = Infinity;
    pts.forEach(function (p) { depth = Math.min(depth, shapeDepthPx(framing, p[0], p[1])); });
    var sides = ["left", "right", "top", "bottom"];
    var marginsOk = sides.every(function (k) { return margins[k] >= 0; });
    var ok = marginsOk && depth >= 0;
    var text;
    if (ok) text = "Full face inside the frame";
    else if (marginsOk) text = framing.shape === "circle" ? "The circle edge cuts into the face" : "The arch curve cuts into the face";
    else {
      var worst = "left";
      sides.forEach(function (k) { if (margins[k] < margins[worst]) worst = k; });
      var where = { left: "on the left", right: "on the right", top: "at the top", bottom: "at the bottom" };
      text = "The face is outside the frame " + where[worst];
    }
    return { ok: ok, text: text, marginsPx: margins, depthPx: depth };
  }

  var api = {
    DPI_FLOOR: DPI_FLOOR,
    ZOOM_MIN: ZOOM_MIN,
    ZOOM_MAX: ZOOM_MAX,
    PAN_MAX: PAN_MAX,
    validateAdjustment: validateAdjustment,
    effectiveDpi: effectiveDpi,
    adjustCropBox: adjustCropBox,
    dpiVerdict: dpiVerdict,
    centerFaceAdjustment: centerFaceAdjustment,
    frameRect: frameRect,
    photoToRender: photoToRender,
    faceCheckFor: faceCheckFor,
    ORDER_COLUMNS: ORDER_COLUMNS,
    FILTERS: FILTERS,
    STUCK_AFTER_MS: STUCK_AFTER_MS,
    SLOW_REVIEW_AFTER_MS: SLOW_REVIEW_AFTER_MS,
    stageLabel: stageLabel,
    stageTone: stageTone,
    canvasSizeLabel: canvasSizeLabel,
    sizeText: sizeText,
    hasColorize: hasColorize,
    PRODUCT_LINES: PRODUCT_LINES,
    productLabel: productLabel,
    filterByProduct: filterByProduct,
    groupRowsByProduct: groupRowsByProduct,
    isFlaggedStatus: isFlaggedStatus,
    printifyStatusLabel: printifyStatusLabel,
    redFlags: redFlags,
    attentionLevel: attentionLevel,
    needsAttention: needsAttention,
    filterRows: filterRows,
    canApprove: canApprove,
    orderDateMs: orderDateMs,
    formatDate: formatDate,
    formatAmount: formatAmount,
    isStoragePath: isStoragePath,
    imagePaths: imagePaths,
    ordersUrl: ordersUrl,
    parseAuthHash: parseAuthHash,
    jwtPayload: jwtPayload,
    sessionFromToken: sessionFromToken,
    isAdminEmail: isAdminEmail,
    refreshDelayMs: refreshDelayMs,
    passwordProblem: passwordProblem
  };

  root.PrintAdminCore = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : this);
