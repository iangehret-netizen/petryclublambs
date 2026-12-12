// v94 feed short names (Dec 9, 2026; v125 Dec 10). Loaded before v90.js and bundle.js.
//
//   • Every feed record keeps its full product name. A short name ("X Factor", "NewCo") is what
//     shows everywhere: Feeds tab, pop-ups, Weekly Report, PDF / Excel, showman view.
//   • Short names are set in Settings → Manage Feeds → "Short names & dropdown order".
//     One list for all years, synced (sheepwrld:feednames). Starter short names are filled in;
//     a box left empty shows the full name. ↺ puts the starter name back.
//   • Feed dropdown: short names only. "Most used" on top, then brands in the order set in Settings.
//   • Two products with the same short name get a warning in Settings.
//   • v125: custom feeds are one list for all years (Manage Feeds, dropdown, short names).
//     Delete / edit change every year. A same-name warning on a hand-typed name has
//     "Same product — combine", which moves those feed records onto the other name.
(function () {
  "use strict";
  var LS = "pcl:", KEY = "sheepwrld:feednames", DASH = " – ";
  var GOLD = "#7A8089", INK = "#111111", SOFT = "#6B6457", CREAM = "#EEF0F2", LINE = "#F4F5F7";

  function lsGet(k) { try { var v = localStorage.getItem(LS + k); return v == null ? null : JSON.parse(v); } catch (e) { return null; } }
  function save(k, v) {
    var s = JSON.stringify(v);
    try { localStorage.setItem(LS + k, s); } catch (e) {}
    try { if (window.storage && window.storage.set) window.storage.set(k, s); } catch (e) {}
  }
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function low(s) { return String(s || "").trim().toLowerCase(); }

  // ---------------------------------------------------------------- stored settings
  function data() { var v = lsGet(KEY) || {}; return { short: v.short || {}, brands: Array.isArray(v.brands) ? v.brands : null }; }
  function write(d) {
    save(KEY, { short: d.short, brands: d.brands, ts: Date.now() });
    usageCache = null;
    try { window.dispatchEvent(new Event("gsc-feednames")); } catch (e) {}
    try { window.dispatchEvent(new Event("gsc-reload-season")); } catch (e) {}
  }

  // ---------------------------------------------------------------- catalog
  function builtins() { return window.gscBuiltinFeeds || []; }
  function fullOf(b) { return b.c + DASH + b.n; }
  var CURATED = {
    "X-Factor Show Lamb Feed": "X Factor", "Power Take Off (PTO)": "PTO", "Show Star® Show Lamb Feed": "Show Star",
    "Cherry Krave™ Lamb Creep": "Cherry Krave", "Show & Glow Supplement": "Show & Glow",
    "NewCo Lamb Feed D22.7": "NewCo", "NewCo Lamb Creep D22.7": "NewCo Creep", "Fundamental Sheep 14% D22.7": "Fundamental 14%",
    "Lamb Nutribase 800 A Plus": "Nutribase 800",
    "Honor Show Showlamb Creep Pellet DX": "Honor Creep Pellet", "Honor Show Showlamb Creep 20 DX30": "Honor Creep 20",
    "Honor Show Showlamb GR 15 DX TXT": "Honor GR 15", "Honor Show Showlamb Grower 18% DX": "Honor Grower 18%",
    "Honor Showlamb Stretch 17 TXT DX": "Honor Stretch 17", "Honor Show Grand Lamb Mixer DX": "Grand Lamb Mixer",
    "Lamb 19% (Top Choice)": "Top Choice 19%", "Rite Factor (Multi-Species)": "Rite Factor",
    "Sasquatch (formerly Nu-Grow)": "Sasquatch", "Flare (resold)": "Flare",
    "Show Road Super Charge B12 Paste": "Super Charge B12"
  };
  function clean(n) {
    return String(n || "").replace(/[®™]/g, "")
      .replace(/\s+(Show Lamb Feed|Lamb Feed|Topdress)$/i, "")
      .replace(/^High Octane\s+/i, "").replace(/^ShowBoss\s+/i, "")
      .replace(/\s+/g, " ").trim();
  }
  var defCache = null, defLen = -1;
  function defaults() {
    var b = builtins();
    if (defCache && defLen === b.length) return defCache;
    var m = {}, byShort = {};
    b.forEach(function (x) { var s = has(CURATED, x.n) ? CURATED[x.n] : clean(x.n); m[fullOf(x)] = s; (byShort[low(s)] = byShort[low(s)] || []).push(x); });
    // same starter name from two brands (e.g. Swell, Flare, Sasquatch) → add the brand so they stay apart
    Object.keys(byShort).forEach(function (k) { var l = byShort[k]; if (l.length > 1) l.forEach(function (x) { m[fullOf(x)] = m[fullOf(x)] + " (" + x.c + ")"; }); });
    defCache = m; defLen = b.length; return m;
  }
  function defaultOf(p) { var d = defaults(); return has(d, p) ? d[p] : p; }
  // The name to show for a stored full product name
  function shortOf(p) {
    if (p == null || p === "") return p;
    var s = data().short;
    if (has(s, p)) return s[p] === "" ? p : s[p];
    return defaultOf(p);
  }

  // ---------------------------------------------------------------- usage (all years)
  var usageCache = null, usageAt = 0;
  function usage() {
    if (usageCache && Date.now() - usageAt < 4000) return usageCache;
    var c = {}, years = lsGet("sheepwrld:years") || [];
    var ys = {}; years.forEach(function (y) { ys[typeof y === "object" ? (y.id || y.key || y.name) : y] = 1; });
    try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i), m = /^pcl:sheepwrld:showbarn:(.+)$/.exec(k || ""); if (m) ys[m[1]] = 1; } } catch (e) {}
    Object.keys(ys).forEach(function (y) {
      var d = lsGet("sheepwrld:showbarn:" + y); if (!d || !d.feedLog) return;
      Object.keys(d.feedLog).forEach(function (sid) {
        (d.feedLog[sid] || []).forEach(function (u) { (u && u.lines || []).forEach(function (l) { if (l && l.product) c[l.product] = (c[l.product] || 0) + 1; }); });
      });
    });
    usageCache = c; usageAt = Date.now(); return c;
  }
  // v125: every Show Lambs year key (2023, 2024 … and All Time)
  function yearKeys() {
    var out = [];
    try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (/^pcl:sheepwrld:showbarn:/.test(k || "")) out.push(k.slice(LS.length)); } } catch (e) {}
    return out;
  }
  // Custom feeds from every year, one per name. `first` (the open year's list) goes first.
  function customAll(first) {
    var out = {}, list = [];
    function add(f) { var n = f && String(f.name || "").trim(); if (n && !out[n]) { out[n] = 1; list.push(f); } }
    (first || []).forEach(add);
    yearKeys().forEach(function (k) { var d = lsGet(k); (d && d.customFeeds || []).forEach(add); });
    return list;
  }
  // Change every year at once, then tell the open screen to reload from storage
  function rewriteYears(fn) {
    var n = 0;
    yearKeys().forEach(function (k) { var d = lsGet(k); if (d && typeof d === "object" && fn(d, k)) { save(k, d); n++; } });
    usageCache = null;
    try { window.dispatchEvent(new Event("gsc-reload-season")); } catch (e) {}
    try { window.dispatchEvent(new Event("gsc-feednames")); } catch (e) {}
    return n;
  }
  function eachLine(d, fn) {
    var ch = false;
    Object.keys(d.feedLog || {}).forEach(function (sid) {
      (d.feedLog[sid] || []).forEach(function (u) { (u && u.lines || []).forEach(function (l) { if (l && fn(l)) ch = true; }); });
    });
    return ch;
  }
  function moveShort(from, to) {
    var dd = data(), ch = false;
    if (has(dd.short, from)) { if (to && !has(dd.short, to) && !isBuiltin(to)) dd.short[to] = dd.short[from]; delete dd.short[from]; ch = true; }
    if (ch) write(dd);
  }
  function isBuiltin(p) { return builtins().some(function (b) { return fullOf(b) === p; }); }

  // Remove a custom feed from the list in every year. Feed records that use it are not touched.
  function removeCustom(m) {
    var name = String(m && m.name || "").trim(); if (!name) return;
    if (!confirm("Remove \"" + name + "\" from your feed list?\n\nIt comes off the list in every year. Feed records that already use it stay as they are.")) return;
    rewriteYears(function (d) {
      var a = d.customFeeds || [], b = a.filter(function (f) { return String(f && f.name || "").trim() !== name; });
      if (b.length === a.length) return false; d.customFeeds = b; return true;
    });
  }
  // Edit a custom feed in every year. A new name carries its feed records and short name with it.
  function updateCustom(id, draft) {
    var orig = null;
    yearKeys().some(function (k) { var d = lsGet(k); (d && d.customFeeds || []).some(function (f) { if (f && f.id === id) { orig = f; return true; } return false; }); return !!orig; });
    if (!orig || !draft) return;
    var oldName = String(orig.name || "").trim(), newName = String(draft.name || "").trim();
    if (!newName) { alert("Give the feed a name."); return; }
    if (newName !== oldName && customAll().some(function (f) { return String(f.name || "").trim() === newName; }) &&
      !confirm("\"" + newName + "\" is already on your feed list. Combine \"" + oldName + "\" into it?\n\nFeed records that say \"" + oldName + "\" will say \"" + newName + "\".")) return;
    var fields = {}; ["category", "cp", "fat", "fib", "use"].forEach(function (k) { if (draft[k] !== undefined) fields[k] = draft[k]; });
    rewriteYears(function (d) {
      var ch = false, seen = {};
      d.customFeeds = (d.customFeeds || []).map(function (f) {
        if (f && String(f.name || "").trim() === oldName) { ch = true; return Object.assign({}, f, fields, { name: newName }); }
        return f;
      }).filter(function (f) { var n = String(f && f.name || "").trim(); if (!n) return true; if (seen[n]) { ch = true; return false; } seen[n] = 1; return true; });
      if (newName !== oldName && eachLine(d, function (l) { if (l.product === oldName) { l.product = newName; return true; } return false; })) ch = true;
      return ch;
    });
    if (newName !== oldName) moveShort(oldName, newName);
  }
  // Two names for the same product: change every feed record from one to the other.
  function combine(from, to) {
    var n = usage()[from] || 0;
    if (!confirm("Combine \"" + from + "\" into \"" + to + "\"?\n\n" + (n ? n + " feed record line" + (n === 1 ? "" : "s") + " in every year will say \"" + to + "\". Amounts and dates don't change." : "Nothing in your records changes.") + (customAll().some(function (f) { return f.name === from; }) ? "\n\"" + from + "\" also comes off your custom feed list." : ""))) return;
    rewriteYears(function (d) {
      var ch = eachLine(d, function (l) { if (l.product === from) { l.product = to; return true; } return false; });
      var a = d.customFeeds || [], b = a.filter(function (f) { return !(f && f.name === from); });
      if (b.length !== a.length) { d.customFeeds = b; ch = true; }
      return ch;
    });
    moveShort(from, null);
  }
  window.gscCustomAll = customAll;
  window.gscCustomFeedRemove = removeCustom;
  window.gscCustomFeedUpdate = updateCustom;

  // ---------------------------------------------------------------- brand order
  function brandOrder() {
    var base = ["Custom"].concat(window.gscBrandList || []);
    builtins().forEach(function (b) { if (base.indexOf(b.c) < 0) base.push(b.c); });
    var st = data().brands; if (!st) return base;
    var out = st.filter(function (b) { return base.indexOf(b) >= 0; });
    base.forEach(function (b) { if (out.indexOf(b) < 0) out.push(b); });
    return out;
  }

  // ---------------------------------------------------------------- dropdown groups
  // lineType: "Feed" | "Supplement" | other ; custom: the year's customFeeds
  function feedOptions(lineType, custom) {
    var bi = builtins().filter(function (m) { return lineType === "Feed" ? m.cat !== "Supplement" && m.cat !== "Mineral" : lineType === "Supplement" ? m.cat === "Supplement" || m.cat === "Mineral" : true; });
    var cu = customAll(custom).filter(function (m) { return lineType === "Feed" ? m.category !== "Supplement" : lineType === "Supplement" ? m.category === "Supplement" : true; });
    var items = cu.map(function (m) { return { value: m.name, brand: "Custom" }; }).concat(bi.map(function (m) { return { value: fullOf(m), brand: m.c }; }));
    items.forEach(function (it) { it.label = shortOf(it.value); });
    var u = usage(), groups = [];
    var used = items.filter(function (it) { return u[it.value] > 0; }).sort(function (a, b) { return u[b.value] - u[a.value] || a.label.localeCompare(b.label); }).slice(0, 8);
    if (used.length) groups.push({ key: "__used", label: "Most used", items: used });
    brandOrder().forEach(function (br) {
      var l = items.filter(function (it) { return it.brand === br; });
      if (l.length) groups.push({ key: br, label: br, items: l });
    });
    return groups;
  }

  window.gscFeedShort = shortOf;
  window.gscFeedOptions = feedOptions;
  window.gscFeedNames = { data: data, shortOf: shortOf, defaultOf: defaultOf, usage: usage, brandOrder: brandOrder };

  // ---------------------------------------------------------------- Settings card (React, built by bundle)
  window.gscFeedNamesUI = function (K) {
    var h = K.h, ge = K.ge, useState = ge.useState, useEffect = ge.useEffect;
    var btnS = { border: "1px solid " + LINE, background: "#fff", color: "#4B5058", borderRadius: 999, minWidth: 32, height: 30, padding: "0 8px", fontSize: 14, fontWeight: 600, flex: "0 0 auto" };
    var lbl = { fontSize: 10.5, letterSpacing: ".08em", textTransform: "uppercase", color: "#4B5058", fontWeight: 700 };

    function useTick() {
      var s = useState(0);
      useEffect(function () { var f = function () { s[1](function (n) { return n + 1; }); }; window.addEventListener("gsc-feednames", f); window.addEventListener("storage", f); return function () { window.removeEventListener("gsc-feednames", f); window.removeEventListener("storage", f); }; }, []);
      return s[0];
    }

    function NameRow(p) {
      var d = data(), stored = has(d.short, p.full), cur = stored ? d.short[p.full] : defaultOf(p.full);
      var st = useState(cur), v = st[0], setV = st[1];
      useEffect(function () { setV(cur); }, [cur]);
      function commit() {
        var t = String(v || "").trim(), dd = data();
        if (t === defaultOf(p.full) && t !== "") delete dd.short[p.full]; else dd.short[p.full] = t;
        write(dd);
      }
      function reset() { var dd = data(); delete dd.short[p.full]; write(dd); }
      var dup = p.dups && p.dups[low(shortOf(p.full))];
      var others = dup ? dup.filter(function (x) { return x !== p.full; }) : [];
      // hand-typed / custom names can be combined into the matching product (catalog first)
      // from → to: the hand-typed name moves onto the catalog product (or the other hand-typed name)
      var mine = !isBuiltin(p.full), typed = others.filter(function (x) { return !isBuiltin(x); });
      var pair = !others.length ? null : mine ? [p.full, others.filter(isBuiltin)[0] || others[0]] : typed.length ? [typed[0], p.full] : null;
      return h("div", { style: { padding: "8px 0", borderBottom: "1px solid #F1ECE0" } },
        h("div", { style: { fontSize: 11.5, color: SOFT, marginBottom: 4, overflowWrap: "anywhere" } }, p.full, p.count ? h("span", { style: { color: "#B0A890" } }, "  · used " + p.count + "×") : null),
        h("div", { style: { display: "flex", gap: 6, alignItems: "center" } },
          h("input", { value: v, placeholder: p.full, onChange: function (e) { setV(e.target.value); }, onBlur: commit, onKeyDown: function (e) { if (e.key === "Enter") e.target.blur(); },
            style: { flex: 1, minWidth: 0, border: "1px solid #D3D6DA", borderRadius: 10, padding: "6px 10px", fontSize: 15, color: INK, background: "#fff", boxSizing: "border-box" } }),
          stored && defaultOf(p.full) !== p.full ? h("button", { type: "button", title: "Use the starter short name", onClick: reset, style: btnS }, "↺") : null,
          p.custom ? h("button", { type: "button", title: "Remove from your feed list", onClick: function () { removeCustom({ name: p.full }); }, style: Object.assign({}, btnS, { color: "#B5534A", borderColor: "#E0B4B4" }) }, "Remove") : null),
        others.length ? h("div", { style: { fontSize: 11.5, color: "#8C6A1E", background: "#FBF3DF", borderRadius: 8, padding: "4px 8px", marginTop: 5 } },
          h("div", null, "⚠ Same short name as: " + others.join(", ")),
          pair ? h("div", { style: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6, marginTop: 5 } },
            h("button", { type: "button", onClick: function () { combine(pair[0], pair[1]); }, style: Object.assign({}, btnS, { height: 28, fontSize: 12.5 }) }, "Same product — combine"),
            h("span", { style: { color: SOFT } }, "or type a different short name above")) :
          h("div", { style: { color: SOFT, marginTop: 3 } }, "Type a different short name above to tell them apart.")) : null);
    }

    function Group(p) {
      var st = useState(!!p.open), open = st[0], setOpen = st[1];
      useEffect(function () { if (p.forceOpen) setOpen(true); }, [p.forceOpen]);
      if (!p.rows.length) return null;
      return h("div", { style: { border: "1px solid #E8EAEC", borderRadius: 10, marginBottom: 8, background: "#fff" } },
        h("button", { type: "button", onClick: function () { setOpen(!open); }, style: { width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 12px", background: "none", border: 0, fontSize: 14, fontWeight: 700, color: INK, textAlign: "left" } },
          h("span", null, p.title, h("span", { style: { fontWeight: 400, color: SOFT, fontSize: 12, marginLeft: 6 } }, "(" + p.rows.length + ")"),
            p.warn ? h("span", { style: { color: "#8C6A1E", fontSize: 12, marginLeft: 6 } }, "⚠ " + p.warn) : null),
          h("span", { style: { color: "#4B5058" } }, open ? "▾" : "▸")),
        open ? h("div", { style: { padding: "0 12px 6px" } }, p.rows.map(function (r) { return h(NameRow, { key: r, full: r, dups: p.dups, count: p.u[r] || 0, custom: !!(p.cust && p.cust[r]) }); })) : null);
    }

    function BrandOrder() {
      var list = brandOrder();
      function move(i, j) { if (j < 0 || j >= list.length) return; var a = list.slice(), x = a.splice(i, 1)[0]; a.splice(j, 0, x); var d = data(); d.brands = a; write(d); }
      function reset() { var d = data(); d.brands = null; write(d); }
      return h("div", { style: { marginBottom: 14 } },
        h("div", { style: lbl }, "Dropdown order"),
        h("div", { style: { fontSize: 12, color: SOFT, margin: "4px 0 8px" } }, "Most used feeds are always on top. Then brands in this order:"),
        list.map(function (b, i) {
          return h("div", { key: b, style: { display: "flex", alignItems: "center", gap: 6, padding: "7px 10px", marginBottom: 5, background: CREAM, border: "1px solid #E8EAEC", borderRadius: 10 } },
            h("div", { style: { flex: 1, minWidth: 0, fontWeight: 600, color: INK, fontSize: 14 } }, (i + 1) + ". " + (b === "Custom" ? "Custom (your feeds)" : b)),
            h("button", { type: "button", disabled: i === 0, onClick: function () { move(i, i - 1); }, style: Object.assign({}, btnS, { opacity: i === 0 ? .35 : 1 }) }, "↑"),
            h("button", { type: "button", disabled: i === list.length - 1, onClick: function () { move(i, i + 1); }, style: Object.assign({}, btnS, { opacity: i === list.length - 1 ? .35 : 1 }) }, "↓"));
        }),
        data().brands ? h("button", { type: "button", onClick: reset, style: Object.assign({}, btnS, { marginTop: 2 }) }, "Reset order") : null);
    }

    return function GscFeedNames(p) {
      useTick();
      var st = useState(false), open = st[0], setOpen = st[1];
      var qs = useState(""), q = qs[0], setQ = qs[1];
      if (!open) {
        return h("button", { type: "button", onClick: function () { setOpen(true); }, style: { display: "flex", width: "100%", justifyContent: "space-between", alignItems: "center", padding: "10px 12px", marginBottom: 12, background: CREAM, border: "1px solid " + LINE, borderRadius: 10, color: INK, fontWeight: 700, fontSize: 14 } },
          h("span", null, "Short names & dropdown order"), h("span", { style: { color: "#4B5058" } }, "▸"));
      }
      var u = usage(), bi = builtins();
      var cust = {}; customAll(p.customFeeds).forEach(function (f) { if (f && f.name) cust[f.name] = 1; });
      var known = {}; bi.forEach(function (b) { known[fullOf(b)] = 1; }); Object.keys(cust).forEach(function (k) { known[k] = 1; });
      var all = Object.keys(known); Object.keys(u).forEach(function (k) { if (!known[k]) all.push(k); });
      // duplicate check on what actually shows
      var dups = {}; all.forEach(function (f) { var k = low(shortOf(f)); if (!k) return; (dups[k] = dups[k] || []).push(f); });
      Object.keys(dups).forEach(function (k) { if (dups[k].length < 2) delete dups[k]; });
      var ql = low(q), match = function (f) { return !ql || low(f).indexOf(ql) >= 0 || low(shortOf(f)).indexOf(ql) >= 0; };
      var dupCount = function (rows) { return rows.filter(function (f) { return dups[low(shortOf(f))]; }).length; };
      var usedRows = all.filter(function (f) { return u[f] > 0 && match(f); }).sort(function (a, b) { return u[b] - u[a]; });
      var groups = [];
      brandOrder().forEach(function (br) {
        var rows = br === "Custom" ? Object.keys(cust).filter(match) : bi.filter(function (b) { return b.c === br; }).map(fullOf).filter(match);
        if (rows.length) groups.push({ br: br, rows: rows });
      });
      var other = all.filter(function (f) { return !known[f] && match(f); });
      var nd = dupCount(all);
      return h("div", { style: { marginBottom: 14, padding: 12, background: CREAM, border: "1px solid " + LINE, borderRadius: 12 } },
        h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 } },
          h("div", { style: { fontWeight: 700, fontSize: 15, color: INK } }, "Short names & dropdown order"),
          h("button", { type: "button", onClick: function () { setOpen(false); }, style: btnS }, "Close")),
        h("div", { style: { fontSize: 12, color: SOFT, marginBottom: 12 } }, "The short name shows everywhere in the app, the Weekly Report and PDF / Excel. The full name stays saved on every record. Leave a box empty to show the full name; ↺ puts the starter name back. Applies to all years."),
        nd ? h("div", { style: { fontSize: 12.5, color: "#8C6A1E", background: "#FBF3DF", borderRadius: 8, padding: "6px 10px", marginBottom: 12 } }, "⚠ " + nd + " products share a short name with another product. Look for ⚠ below.") : null,
        h(BrandOrder),
        h("div", { style: lbl }, "Short names"),
        h("input", { value: q, placeholder: "Search feeds…", onChange: function (e) { setQ(e.target.value); }, style: { width: "100%", boxSizing: "border-box", border: "1px solid #D3D6DA", borderRadius: 10, padding: "7px 10px", fontSize: 15, margin: "6px 0 10px", background: "#fff" } }),
        h(Group, { key: "__used", title: "Used in your records", rows: usedRows, dups: dups, u: u, cust: cust, open: true, warn: dupCount(usedRows) ? dupCount(usedRows) + " same name" : "" }),
        groups.map(function (g) { var w = dupCount(g.rows); return h(Group, { key: g.br, title: g.br === "Custom" ? "Custom (your feeds)" : g.br, rows: g.rows, dups: dups, u: u, cust: cust, forceOpen: !!ql, warn: w ? w + " same name" : "" }); }),
        h(Group, { key: "__other", title: "Other names in your records", rows: other, dups: dups, u: u, cust: cust, forceOpen: !!ql }));
    };
  };
})();
