// sirepick.js — v141 Ref. Sires dropdown on every sire box, Herd ewes dropdown on dam boxes.
// Spec: project doc claude/sire-dropdown-preroster-spec.md
//
// Works on top of the app: any text box labeled Sire / Dam Sire / Dam's Sire (forms, pop-ups,
// table edits) gets type-ahead suggestions from Ref. Sires (Active first, then Reference),
// each row "Name · breeder". The box stays typeable. Picking fills the exact Ref. Sires name,
// so the lamb is linked to that sire by name (tap the name on the card for the 4-gen tree; if
// the sire's lineage is updated later, the lamb follows). A name not in Ref. Sires stays as
// typed, with a "+ Add to Ref. Sires" row.
// Dam boxes (Dam, Dam Tag) get a dropdown of Herd ewes, unless the box already has its own
// list (Other Farms dams come from that farm's ewes and are left alone).
// The Breeding Records Buck box keeps its own dropdown. Owner and showman views both get it.
(function () {
  "use strict";
  if (window.__gscSirePick) return; window.__gscSirePick = true;

  var GOLD = "#C9CDD3", INK = "#111111", LINE = "#D3D6DA", SOFT = "#6B6457", CREAM = "#F4F5F6";
  var MAX = 30;
  function norm(s) { return String(s == null ? "" : s).trim().toLowerCase(); }

  // ---------------------------------------------------------------- what kind of box is this?
  function labelText(inp) {
    var al = inp.getAttribute("aria-label"); if (al) return al;
    var td = inp.closest && inp.closest("td");
    var el = inp;
    for (var n = 0; n < 4; n++) {
      var p = el.parentElement; if (!p || p === td) break;
      var c = p.firstElementChild;
      if (c && c !== el && !c.contains(inp) && !/^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(c.tagName)) {
        var t = (c.textContent || "").trim();
        if (t && t.length < 40) return t;
      }
      el = p;
    }
    if (td) {
      var tr = td.parentElement, tbl = td.closest("table"), i = Array.prototype.indexOf.call(tr.children, td);
      var th = tbl && tbl.querySelector("thead tr");
      if (th && th.children[i]) return th.children[i].textContent || "";
    }
    return "";
  }
  function kindOf(inp) {
    if (!inp || inp.tagName !== "INPUT") return null;
    var ty = (inp.getAttribute("type") || "text").toLowerCase();
    if (ty !== "text" && ty !== "search") return null;
    if (inp.readOnly || inp.disabled || inp.closest("#gsc-sp")) return null;
    if (inp.__gscList === "buck-suggestions" || inp.getAttribute("list") === "buck-suggestions") return null;
    var lb = labelText(inp).replace(/\s+/g, " ").trim(), ph = inp.getAttribute("placeholder") || "";
    if (/first name in lineage|lineage/i.test(lb)) return null;
    if (/^(sire|dam'?s?\s*sire|sire'?s?\s*sire)\b/i.test(lb) || (!lb && /^sire\b/i.test(ph))) return "sire";
    if (/^(dam|dam tag)$/i.test(lb)) {
      if (inp.getAttribute("list") || inp.__gscList) return null; // has its own ewe list (Other Farms)
      return "dam";
    }
    return null;
  }

  // ---------------------------------------------------------------- the lists
  var cache = null, cacheAt = 0;
  function sires() {
    var cs = localStorage.getItem("pcl:sheepwrld:customsires") || "[]", ov = localStorage.getItem("pcl:sheepwrld:siresoverrides") || "";
    if (cache && cache.cs === cs && cache.ov === ov && Date.now() - cacheAt < 60000) return cache.list;
    var raw = window.gscSireCatalog ? window.gscSireCatalog() : [], cust = [];
    try { cust = JSON.parse(cs) || []; } catch (e) {}
    var st = window.gscSireStatus || function () { return "active"; };
    var all = [].concat(window.gscBuckSires ? window.gscBuckSires() : [], cust.map(function (c) { return Object.assign({}, c, { __custom: true }); }), raw || []);
    var seen = {}, list = [];
    all.forEach(function (s) {
      if (!s || !s.name) return; var k = norm(s.name); if (seen[k]) return; seen[k] = 1;
      var top = s.__custom || s.cat === "gehret";
      list.push({ name: String(s.name).trim(), k: k, by: s.cat === "gehret" ? "Gehret" : (s.breeder || s.owner || ""), grp: top ? 0 : (st(s) === "reference" ? 2 : 1) });
    });
    cache = { cs: cs, ov: ov, list: list }; cacheAt = Date.now();
    return list;
  }
  function ewes() {
    var h = window.gscHerdEwes ? window.gscHerdEwes() : [];
    return (h || []).filter(function (a) { return a && !/^(ram|wether|buck)/i.test(a.sex || ""); }).map(function (a) {
      var tag = a.rEar || a.lEar || a.tag || "";
      return { name: String(a.name || tag).trim(), k: norm(a.name || tag), by: tag && tag !== a.name ? tag : "", grp: 1, tag: norm(tag) };
    }).filter(function (x) { return x.name; });
  }
  function datalistOpts(inp) {
    var id = inp.__gscList; if (!id) return [];
    var dl = document.getElementById(id); if (!dl) return [];
    return Array.prototype.map.call(dl.querySelectorAll("option"), function (o) { return o.value; }).filter(Boolean);
  }

  // ---------------------------------------------------------------- popup
  var box = null, cur = null, curKind = null, rows = [];
  function el(tag, st, txt) { var e = document.createElement(tag); if (st) e.setAttribute("style", st); if (txt != null) e.textContent = txt; return e; }
  function ensureBox() {
    if (box) return box;
    box = el("div", "position:fixed;z-index:100002;background:#fff;border:1px solid " + LINE + ";border-radius:12px;box-shadow:0 10px 28px rgba(0,0,0,.16);overflow-y:auto;-webkit-overflow-scrolling:touch;max-height:260px;display:none;font-family:inherit");
    box.id = "gsc-sp";
    box.addEventListener("mousedown", function (e) { e.preventDefault(); });
    box.addEventListener("click", function (e) {
      var r = e.target.closest("[data-i]"); if (!r) return;
      var it = rows[+r.getAttribute("data-i")]; if (!it) return;
      e.preventDefault(); e.stopPropagation();
      if (it.add) addSire(it.add); else pick(it.name);
    });
    document.body.appendChild(box);
    return box;
  }
  function hide() { if (box) box.style.display = "none"; cur = null; rows = []; }
  function place() {
    if (!cur || !box || box.style.display === "none") return;
    if (!document.body.contains(cur)) { hide(); return; }
    var r = cur.getBoundingClientRect(), vw = window.innerWidth, vh = window.innerHeight;
    var w = Math.min(Math.max(r.width, 260), vw - 16), left = Math.min(Math.max(8, r.left), vw - w - 8);
    var below = vh - r.bottom, up = below < 200 && r.top > below;
    box.style.width = w + "px"; box.style.left = left + "px";
    box.style.maxHeight = Math.max(140, Math.min(260, (up ? r.top : below) - 12)) + "px";
    if (up) { box.style.top = ""; box.style.bottom = (vh - r.top + 4) + "px"; } else { box.style.bottom = ""; box.style.top = (r.bottom + 4) + "px"; }
  }
  function setVal(inp, v) {
    var setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
    inp.__gscSet = v;
    setter.call(inp, v);
    inp.dispatchEvent(new Event("input", { bubbles: true }));
    inp.dispatchEvent(new Event("change", { bubbles: true }));
  }
  function pick(name) { var inp = cur; hide(); if (inp) { setVal(inp, name); try { inp.focus(); } catch (e) {} } }
  function addSire(name) {
    var inp = cur; hide();
    var ok = false;
    if (window.gscAddCustomSire) { window.gscAddCustomSire(name, ""); ok = true; }
    else {
      try {
        var cur0 = JSON.parse(localStorage.getItem("pcl:sheepwrld:customsires") || "[]") || [];
        if (!cur0.some(function (s) { return norm(s.name) === norm(name); })) cur0.push({ name: name, lineage: "", id: "sp" + Date.now().toString(36) });
        window.storage.set("sheepwrld:customsires", JSON.stringify(cur0)); ok = true;
      } catch (e) {}
    }
    cache = null;
    if (ok) {
      setTimeout(function () { alert("“" + name + "” was added to Ref. Sires. Add his lineage there (Herd › Ref. Sires) when you have it."); }, 30);
    }
    if (inp) setVal(inp, name);
  }
  function rank(list, q) {
    var out = [];
    list.forEach(function (s) {
      var i = s.k.indexOf(q), j = s.tag ? s.tag.indexOf(q) : -1;
      if (i < 0 && j < 0) return;
      out.push({ s: s, sc: (i === 0 || j === 0 ? 0 : 1) });
    });
    out.sort(function (a, b) { return a.s.grp - b.s.grp || a.sc - b.sc || a.s.name.localeCompare(b.s.name, void 0, { numeric: true, sensitivity: "base" }); });
    return out.map(function (x) { return x.s; });
  }
  function render(inp, kind) {
    var q = norm(inp.value);
    if (q.length < (kind === "dam" ? 1 : 2)) { hide(); return; }
    var list = kind === "dam" ? ewes() : sires();
    var hits = rank(list, q).slice(0, MAX), extra = [];
    if (kind === "sire") {
      datalistOpts(inp).forEach(function (v) { var k = norm(v); if (k.indexOf(q) >= 0 && !hits.some(function (h) { return h.k === k; }) && !list.some(function (s) { return s.k === k; })) extra.push({ name: v, k: k, by: "on this farm", grp: 0 }); });
      hits = extra.slice(0, 8).concat(hits);
    }
    rows = hits.slice();
    var exact = hits.some(function (h) { return h.k === q; }) || list.some(function (s) { return s.k === q; });
    if (kind === "sire" && !exact) rows.push({ add: inp.value.trim() });
    if (!rows.length) { hide(); return; }
    var b = ensureBox(); b.innerHTML = ""; cur = inp; curKind = kind;
    var lastGrp = null;
    rows.forEach(function (it, i) {
      if (!it.add && kind === "sire" && it.grp === 2 && lastGrp !== 2) {
        var dv = el("div", "padding:6px 12px 2px;font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:" + GOLD + ";border-top:1px solid " + LINE, "Reference sires");
        b.appendChild(dv);
      }
      if (!it.add) lastGrp = it.grp;
      var r = el("div", "padding:9px 12px;border-top:1px solid #F1ECE1;cursor:pointer;display:flex;gap:6px;align-items:baseline;min-width:0");
      r.setAttribute("data-i", i);
      if (it.add) {
        r.appendChild(el("span", "color:" + GOLD + ";font-weight:700;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap", "+ Add “" + it.add + "” to Ref. Sires"));
      } else {
        r.appendChild(el("span", "color:" + INK + ";font-weight:600;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:0 1 auto;min-width:0", it.name));
        if (it.by) r.appendChild(el("span", "color:" + SOFT + ";font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1 1 auto;min-width:0", "· " + it.by));
      }
      r.addEventListener("mouseenter", function () { r.style.background = CREAM; });
      r.addEventListener("mouseleave", function () { r.style.background = ""; });
      b.appendChild(r);
    });
    if (b.firstChild) b.firstChild.style.borderTop = "none";
    b.style.display = "block"; b.scrollTop = 0; place();
  }

  function take(inp) {
    var kind = kindOf(inp);
    if (!kind) return null;
    // a box with its own native list: keep the options, show ours instead of the browser's
    var l = inp.getAttribute("list");
    if (kind === "sire" && l) { inp.__gscList = l; inp.removeAttribute("list"); }
    if (!inp.getAttribute("autocomplete")) inp.setAttribute("autocomplete", "off");
    return kind;
  }
  document.addEventListener("input", function (e) {
    var t = e.target; if (!t || t.tagName !== "INPUT" || t.closest("#gsc-sp")) return;
    if (t.__gscSet != null && t.__gscSet === t.value) return; // our own fill
    t.__gscSet = null;
    var k = take(t); if (k) render(t, k); else if (cur === t) hide();
  }, true);
  document.addEventListener("focusin", function (e) {
    var t = e.target; if (!t || t.tagName !== "INPUT") return;
    if (cur && cur !== t) hide();
    take(t);
  }, true);
  document.addEventListener("pointerdown", function (e) {
    if (!cur) return; if (box && box.contains(e.target)) return; if (e.target === cur) return; hide();
  }, true);
  document.addEventListener("keydown", function (e) {
    if (!cur) return;
    if (e.key === "Escape") { hide(); return; }
    if (e.key === "Enter" && rows.length === 1 && !rows[0].add && e.target === cur) { e.preventDefault(); pick(rows[0].name); }
  }, true);
  window.addEventListener("resize", place);
  document.addEventListener("scroll", function (e) { if (box && e.target === box) return; place(); }, true);

  // test hook
  window.gscSirePick = { kindOf: kindOf, sires: sires, ewes: ewes, render: render, hide: hide };
})();
