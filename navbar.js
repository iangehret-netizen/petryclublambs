// navbar.js — v128 floating bottom bar + Today view (spec: claude/bottom-bar-today-spec.md).
// Sits on top of the app. Every original tab, button and setting still works.
// To turn it off, remove the <script src="./navbar.js"> line from index.html.
(function () {
  "use strict";
  if (window.__gscNavbar) return; window.__gscNavbar = true;

  var INK = "#111111", GOLD = "#C9CDD3", GOLD2 = "#D3D6DA", GOLDD = "#4B5058", CREAM = "#F4F5F6", LINE = "#D3D6DA", SOFT = "#6B6457", MUTE = "#8F8A7E";
  var SHEEP = "M544,20 L538,15 L526,11 L462,9 L456,11 L441,26 L438,26 L416,15 L408,16 L402,19 L401,26 L404,35 L414,45 L420,48 L437,51 L442,56 L443,60 L440,99 L435,131 L430,142 L420,150 L338,162 L157,180 L143,185 L133,199 L112,238 L101,263 L99,276 L100,317 L97,325 L86,338 L51,362 L38,376 L31,403 L18,474 L18,483 L21,489 L42,505 L63,517 L88,517 L103,515 L111,510 L115,492 L122,419 L127,396 L133,384 L184,324 L194,315 L202,316 L241,337 L254,340 L264,340 L269,344 L273,344 L408,300 L417,299 L420,302 L422,309 L422,461 L427,474 L434,480 L441,483 L462,486 L471,493 L482,497 L498,497 L509,494 L511,490 L494,299 L495,276 L499,267 L507,257 L510,235 L510,204 L502,150 L499,85 L503,77 L546,38 L547,26Z";
  function svg(inner) { return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + "</svg>"; }
  var ICONS = {
    today: svg('<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/><path d="M9 15h2v2H9z"/>'),
    showbarn: '<svg viewBox="-20 -20 616 572" width="24" height="22" fill="currentColor" aria-hidden="true"><path d="' + SHEEP + '"/></svg>',
    herd: svg('<path d="M3 21V10l4-5h10l4 5v11z"/><path d="M9 21v-7h6v7"/>'),
    otherfarms: svg('<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>'),
    settings: svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>')
  };

  // ---------- helpers ----------
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function mk(tag, id, html) { var e = document.createElement(tag); if (id) e.id = id; if (html != null) e.innerHTML = html; return e; }
  function later(fn, ms) { setTimeout(fn, ms || 60); }
  function lsGet(k) { try { var v = localStorage.getItem("pcl:" + k); return v == null ? null : JSON.parse(v); } catch (e) { return null; } }
  function lsSet(k, v) { var s = JSON.stringify(v); try { if (window.storage && window.storage.set) window.storage.set(k, s); else localStorage.setItem("pcl:" + k, s); } catch (e) { try { localStorage.setItem("pcl:" + k, s); } catch (e2) {} } }
  function num(v) { var n = parseFloat(String(v == null ? "" : v).replace(/[^0-9.\-]/g, "")); return isFinite(n) ? n : null; }
  function dnum(s) {
    if (!s) return null; s = String(s).trim();
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s); if (m) return new Date(+m[1], +m[2] - 1, +m[3], 12).getTime();
    m = /^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/.exec(s); if (m) { var y = +m[3]; if (y < 100) y += 2000; return new Date(y, +m[1] - 1, +m[2], 12).getTime(); }
    var t = Date.parse(s); return isFinite(t) ? t : null;
  }
  var DAY = 864e5, MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], DOW = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  function today0() { var d = new Date(); d.setHours(12, 0, 0, 0); return d.getTime(); }
  function fmtD(s) { var t = dnum(s); if (t == null) return s || ""; var d = new Date(t); return (d.getMonth() + 1) + "/" + d.getDate() + "/" + String(d.getFullYear()).slice(2); }
  function curYear() {
    if (window.__gscYear) return window.__gscYear;
    var sel = document.querySelector(".gx-hdr select"); if (sel && sel.value) return sel.value;
    return String(new Date().getFullYear());
  }
  function yearData(y) { return lsGet("sheepwrld:showbarn:" + (y || curYear())) || {}; }
  function isSM() { return !!window.__gscShowman; }
  function sheepName(s) { return s.name || s.nickname || s.lEar || s.rEar || s.tag || "Lamb"; }

  // ---------- where am I ----------
  function rootBtn(r) { return document.querySelector('.gx-rootbar button[data-root="' + r + '"]'); }
  function activeRoot() {
    var bs = document.querySelectorAll(".gx-rootbar button[data-root]");
    for (var i = 0; i < bs.length; i++) if (/font-weight:\s*700/.test(bs[i].getAttribute("style") || "")) return bs[i].getAttribute("data-root");
    return "showbarn";
  }
  function tabBtns() { return [].slice.call(document.querySelectorAll(".gx-body .gx-tabs > button")); }
  function activeTabBtn() { var b = tabBtns(); for (var i = 0; i < b.length; i++) if (/background:\s*rgb\((17, 17, 17|27, 27, 27|122, 128, 137)\)/.test(b[i].getAttribute("style") || "")) return b[i]; return null; }
  function tabLabel() { var b = activeTabBtn(); return b ? b.textContent.trim() : ""; }
  function tabKey() { return window.__gscTab || ""; }
  function isSettingsTab() { var k = tabKey(); if (/:(years|hsettings)$/.test(k)) return true; return /^settings$/i.test(tabLabel()); }
  function goRoot(r) { var b = rootBtn(r); if (b && activeRoot() !== r) b.click(); }
  function goTabWhere(test) { var b = tabBtns().filter(test)[0]; if (b) { b.click(); return true; } return false; }
  function goTab(label) { return goTabWhere(function (x) { return x.textContent.trim() === label; }); }
  function goSettingsTab() { return goTabWhere(function (x) { return /^settings$/i.test(x.textContent.trim()); }) || (function () { var b = tabBtns(); if (b.length) { b[b.length - 1].click(); return true; } return false; })(); }
  function inToday() { return document.documentElement.classList.contains("gsc-today"); }

  // ---------- CSS ----------
  var css = [
    ".gx-rootbar button[data-root]{display:none!important}",
    ".gx-rootbar{margin-top:0!important}",
    "body{padding-bottom:calc(92px + env(safe-area-inset-bottom))!important}",
    "#gsc-update-banner{bottom:calc(88px + env(safe-area-inset-bottom))!important}",
    "#gsc-sync-pill{bottom:calc(84px + env(safe-area-inset-bottom))!important}",
    "#gsc-nav{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(10px + env(safe-area-inset-bottom));z-index:9980;width:calc(100vw - 20px);max-width:460px;box-sizing:border-box;background:" + INK + ";border:1px solid " + GOLD + ";border-radius:999px;display:flex;align-items:stretch;gap:2px;padding:5px}",
    "#gsc-nav button{flex:1 1 0;min-width:0;background:none;border:0;color:" + MUTE + ";display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:6px 0 5px;border-radius:999px;letter-spacing:-.01em;font:600 10px -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;cursor:pointer;-webkit-tap-highlight-color:transparent}",
    "#gsc-nav button svg{flex-shrink:0}",
    "#gsc-nav button span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}",
    "#gsc-nav button.on{background:" + GOLD + ";color:" + INK + ";flex-grow:1.4;padding-left:8px;padding-right:8px}",
    "@media print{#gsc-nav,#gsc-today{display:none!important}}",
    "#gsc-nav button{transition:background-color .18s ease,color .18s ease,flex-grow .18s ease}",
    ".gx-body,#gsc-today,#gsc-xp{transition:opacity .12s ease}",
    "html.gsc-sw .gx-body,html.gsc-sw #gsc-today,html.gsc-sw #gsc-xp{opacity:0}",
    ".gx-hdr,#gsc-topcap{transition:background-color .25s ease}",
    "@media (prefers-reduced-motion: reduce){#gsc-nav button,.gx-body,#gsc-today,#gsc-xp,.gx-hdr,#gsc-topcap{transition:none!important}}",
    // Today
    "html.gsc-today .gx-body{display:none!important}",
    "html:not(.gsc-today) #gsc-today{display:none!important}",
    "#gsc-today{max-width:72rem;margin:0 auto;padding:16px 16px 24px;box-sizing:border-box;color:" + INK + ";font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;overflow-x:hidden}",
    "#gsc-today .gt-day,#gsc-pt .gt-day{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;font-size:15px;color:" + GOLD + ";font-weight:600;letter-spacing:.04em}",
    "#gsc-today .gt-yr,#gsc-pt .gt-yr{font-size:13px;font-weight:700;border:1px solid " + GOLD + ";border-radius:999px;padding:4px 12px;letter-spacing:0}",
    "#gsc-today .gt-ttl,#gsc-pt .gt-ttl{font-size:22px;font-weight:700;margin:2px 0 12px;color:" + CREAM + "}",
    "#gsc-today .gt-show,#gsc-pt .gt-show{display:block;width:100%;text-align:left;background:" + INK + ";color:" + GOLD2 + ";border:1px solid " + GOLD + ";border-radius:16px;padding:14px 16px;margin:0 0 10px;cursor:pointer;font:inherit;box-sizing:border-box}",
    "#gsc-today .gt-show .k,#gsc-pt .gt-show .k{font-size:11px;color:" + GOLD + ";font-weight:700;letter-spacing:.08em;text-transform:uppercase}",
    "#gsc-today .gt-show .n,#gsc-pt .gt-show .n{font-size:20px;font-weight:700;margin-top:3px;overflow-wrap:anywhere}",
    "#gsc-today .gt-show .s,#gsc-pt .gt-show .s{font-size:13px;color:" + CREAM + ";margin-top:3px}",
    "#gsc-today .gt-show .d,#gsc-pt .gt-show .d{float:right;text-align:right;margin-left:10px}",
    "#gsc-today .gt-show .d b,#gsc-pt .gt-show .d b{display:block;font-size:30px;line-height:1;color:" + GOLD2 + "}",
    "#gsc-today .gt-show .d small,#gsc-pt .gt-show .d small{font-size:11px;color:" + GOLD + "}",
    "#gsc-today .gt-tiles,#gsc-pt .gt-tiles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}",
    "#gsc-today .gt-tile,#gsc-pt .gt-tile{background:#fff;border:1px solid " + LINE + ";border-radius:16px;padding:12px 13px;min-width:0;text-align:left;cursor:pointer;font:inherit;color:" + INK + "}",
    "#gsc-today .gt-tile .k,#gsc-pt .gt-tile .k{font-size:10.5px;letter-spacing:.08em;text-transform:uppercase;color:" + GOLDD + ";font-weight:700}",
    "#gsc-today .gt-tile .v,#gsc-pt .gt-tile .v{font-size:24px;font-weight:700;line-height:1.15;margin-top:4px}",
    "#gsc-today .gt-tile .s,#gsc-pt .gt-tile .s{font-size:12px;color:" + SOFT + ";margin-top:2px;overflow-wrap:anywhere}",
    "#gsc-today .gt-h,#gsc-pt .gt-h{font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:" + GOLD + ";font-weight:700;margin:18px 2px 8px}",
    "#gsc-today .gt-li,#gsc-pt .gt-li{display:flex;align-items:center;gap:10px;background:#fff;border:1px solid " + LINE + ";border-radius:14px;padding:10px 14px;margin-bottom:8px;cursor:pointer;min-width:0}",
    "#gsc-today .gt-li .t,#gsc-pt .gt-li .t{flex:1;min-width:0}",
    "#gsc-today .gt-li .t b,#gsc-pt .gt-li .t b{display:block;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    "#gsc-today .gt-li .t small,#gsc-pt .gt-li .t small{display:block;font-size:12px;color:" + SOFT + ";overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    "#gsc-today .gt-li .r,#gsc-pt .gt-li .r{font-size:12px;color:" + MUTE + ";flex-shrink:0}",
    "#gsc-today .gt-empty,#gsc-pt .gt-empty{font-size:13px;color:" + GOLD2 + ";padding:10px 2px}",
    // filtered-tab banner
    "#gsc-filter{display:flex;align-items:center;gap:10px;background:" + INK + ";color:" + GOLD2 + ";border:1px solid " + GOLD + ";border-radius:12px;padding:9px 12px;margin:0 0 12px;font-size:13px;box-sizing:border-box;max-width:100%}",
    "#gsc-filter span{flex:1;min-width:0}",
    "#gsc-filter button{background:" + GOLD + ";color:" + INK + ";border:0;border-radius:999px;padding:5px 12px;font-weight:700;font-size:12px;flex-shrink:0;cursor:pointer}",
    ".gsc-fhide{display:none!important}",
    // weigh-in reminders (Show Lambs Settings)
    "#gsc-weighset{background:#fff;border:1px solid " + LINE + ";border-radius:14px;padding:14px;margin:0 0 16px;box-sizing:border-box;max-width:100%;color:" + INK + "}",
    "#gsc-weighset h3{font-size:16px;font-weight:700;margin:0 0 4px}",
    "#gsc-weighset p{font-size:12.5px;color:" + SOFT + ";margin:0 0 10px}",
    "#gsc-weighset .row{display:flex;align-items:center;gap:10px;padding:7px 0;border-top:1px solid #ECEEF1;min-width:0}",
    "#gsc-weighset .row:first-of-type{border-top:0}",
    "#gsc-weighset .row b{flex:1;min-width:0;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    "#gsc-weighset input{width:64px;padding:6px 8px;border:1px solid #D3D6DA;border-radius:10px;font-size:16px;text-align:center;box-sizing:border-box}",
    "#gsc-weighset small{font-size:12px;color:" + SOFT + ";flex-shrink:0}",
    "#gsc-weighset label.rm{display:flex;align-items:center;gap:5px;font-size:13px;font-weight:600;color:" + INK + ";flex-shrink:0;cursor:pointer}",
    "#gsc-weighset label.rm input{width:18px;height:18px;padding:0;margin:0;accent-color:" + GOLD + "}"
  ].join("\n");
  var st = mk("style", "gsc-nav-css"); st.textContent = css; document.head.appendChild(st);

  // ---------- weigh-in frequency ----------
  var WK = "sheepwrld:weighdays";
  function weighCfg() { var c = lsGet(WK) || {}; if (!(c.def > 0)) c.def = 14; if (!c.per || typeof c.per !== "object") c.per = {}; if (!c.off || typeof c.off !== "object") c.off = {}; return c; }
  // v144: per-lamb reminder on/off (e.g. a sold lamb not picked up yet)
  function weighOff(y, id) { return !!weighCfg().off[y + "|" + id]; }
  window.gscWeighOff = weighOff;
  function weighEveryFor(y, id) { var c = weighCfg(), v = +c.per[y + "|" + id]; return v > 0 ? v : c.def; }

  // ---------- data ----------
  function barnSheep(d) {
    var all = (d.sheep || []).filter(Boolean), inb = all.filter(function (s) { return s.inBarn !== false && s.inBarn !== "false" && !s.sold && !s.removed; });
    return inb.length ? inb : all;
  }
  function wts(d, id) {
    return ((d.weights || {})[id] || []).map(function (w) { return { t: dnum(w.date), w: num(w.weight), date: w.date }; })
      .filter(function (x) { return x.t != null && x.w != null; }).sort(function (a, b) { return a.t - b.t; });
  }
  function adg(list) { if (list.length < 2) return null; var a = list[0], b = list[list.length - 1], dd = (b.t - a.t) / DAY; return dd > 0 ? (b.w - a.w) / dd : null; }
  function eventsOf(y) { return ((lsGet("sheepwrld:events") || {})[y]) || []; }
  function lambsGoing(y, show) {
    var ids = (show.attendees || []).concat(show.sheepIds || []);
    if (show.eventId && !(show.attendees && show.attendees.length)) { var ev = eventsOf(y).filter(function (e) { return e.id === show.eventId; })[0]; if (ev) ids = ids.concat(ev.going || []); }
    var seen = {}; return ids.filter(function (x) { if (x == null || seen[x]) return false; seen[x] = 1; return true; }).length;
  }
  function nextShow(y, d) {
    var t0 = today0();
    return (d.shows || []).filter(function (s) { var t = dnum(s.date); return t != null && t >= t0; }).sort(function (a, b) { return dnum(a.date) - dnum(b.date); })[0] || null;
  }
  function dueList(y, d) {
    var t0 = today0(), out = [];
    barnSheep(d).forEach(function (s) {
      var l = wts(d, s.id), last = l.length ? l[l.length - 1].t : null, days = last == null ? null : Math.round((t0 - last) / DAY);
      if (weighOff(y, s.id)) return;
      if (last == null || days >= weighEveryFor(y, s.id)) out.push({ s: s, days: days });
    });
    return out;
  }
  function recent(y, d) {
    var out = [], byId = {}; (d.sheep || []).forEach(function (s) { if (s) byId[s.id] = s; });
    Object.keys(d.weights || {}).forEach(function (id) { var s = byId[id]; if (!s) return; (d.weights[id] || []).forEach(function (w) { if (w && w.date && num(w.weight) != null) out.push({ date: w.date, title: sheepName(s) + " weighed " + num(w.weight) + " lb", sub: "Weigh-in", s: s, tab: "Weights" }); }); });
    (d.showResults || []).forEach(function (r) {
      var s = byId[r.sheepId]; if (!s) return;
      var sh = (d.shows || []).filter(function (x) { return x.id === r.showId || (r.showName && x.name === r.showName); })[0];
      out.push({ date: (sh && sh.date) || r.date || "", title: sheepName(s) + " — " + (r.placing || r.showedAs || "result"), sub: r.showName || (sh && sh.name) || "Show result", s: s, tab: "Show Results" });
    });
    return out.filter(function (a) { var t = dnum(a.date); return t != null && t <= today0() + DAY && t >= today0() - 30 * DAY; }).sort(function (a, b) { return dnum(b.date) - dnum(a.date); }).slice(0, 5);
  }

  // ---------- filtered tab (tile tap) ----------
  var filt = null; // {names:[], label, root, tab}
  function nameRe(n) { return new RegExp("(^|[^A-Za-z])" + String(n).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "([^a-z]|$)"); }
  function applyFilter() {
    var body = document.querySelector(".gx-body"); if (!body) return;
    var ban = document.getElementById("gsc-filter");
    var on = filt && !inToday() && activeRoot() === filt.root && tabLabel() === filt.tab;
    if (!on) {
      if (ban) ban.remove();
      [].forEach.call(document.querySelectorAll(".gsc-fhide"), function (e) { e.classList.remove("gsc-fhide"); });
      if (filt && !inToday() && (activeRoot() !== filt.root || (tabLabel() && tabLabel() !== filt.tab))) filt = null;
      return;
    }
    var res = filt.names.map(nameRe);
    var rows = [].slice.call(body.querySelectorAll("tbody > tr")).concat([].slice.call(body.querySelectorAll("button.w-full.text-left")));
    var groups = [];
    rows.forEach(function (r) {
      var txt = (r.textContent || "").replace(/^[\s↑↓]+/, ""), hit = res.some(function (re) { return re.test(txt); });
      var g = r.parentNode, grp = groups.filter(function (x) { return x.g === g; })[0];
      if (!grp) { grp = { g: g, rows: [], any: false }; groups.push(grp); }
      grp.rows.push([r, hit]); if (hit) grp.any = true;
    });
    groups.forEach(function (grp) {
      grp.rows.forEach(function (x) { var hide = grp.any && !x[1]; if (x[0].classList.contains("gsc-fhide") !== hide) x[0].classList.toggle("gsc-fhide", hide); });
    });
    if (!ban) {
      ban = mk("div", "gsc-filter", "<span></span><button type=\"button\">Show all</button>");
      ban.querySelector("button").addEventListener("click", function () { filt = null; applyFilter(); });
    }
    var tabs = body.querySelector(".gx-tabs"), anchor = tabs ? tabs.nextSibling : body.firstChild;
    if (ban.parentNode !== body || (tabs && ban.previousSibling !== tabs)) body.insertBefore(ban, anchor);
    var sp = ban.querySelector("span"), t = filt.label; if (sp.textContent !== t) sp.textContent = t;
  }
  function navTo(root, tab, f) {
    showToday(false);
    goRoot(root);
    later(function () {
      if (tab && tabLabel() !== tab) goTab(tab);
      filt = f ? { names: f.names, label: f.label, root: root, tab: tab } : null;
      later(function () { applyFilter(); render(); try { window.scrollTo(0, 0); } catch (e) {} }, 80);
    }, 60);
  }

  // ---------- Today ----------
  function showToday(on) {
    if (on && isSM()) on = false;
    document.documentElement.classList.toggle("gsc-today", !!on);
    if (on) { filt = null; applyFilter(); renderToday(); try { window.scrollTo(0, 0); } catch (e) {} }
    renderBar();
  }
  // the season shown, kept apart from the date ("Wednesday, Dec 16" and "2027 lambs")
  function yrTag(y) { return y ? '<span class="gt-yr">' + esc(y === "All Time" ? "All years" : y + " lambs") + "</span>" : ""; }
  function renderToday() {
    var body = document.querySelector(".gx-body"); if (!body) return;
    var box = document.getElementById("gsc-today");
    if (!box) { box = mk("div", "gsc-today"); box.addEventListener("click", todayClick); }
    if (box.parentNode !== body.parentNode || box.nextSibling !== body) body.parentNode.insertBefore(box, body);
    var y = curYear(), d = yearData(y), t0 = today0(), now = new Date();
    var due = dueList(y, d), nx = nextShow(y, d), g = [];
    barnSheep(d).forEach(function (s) { var a = adg(wts(d, s.id)); if (a != null) g.push(a); });
    var ga = g.length ? g.reduce(function (a, b) { return a + b; }, 0) / g.length : null;
    // v149: each snapshot is built on its own; groups.js puts them in the order picked in Settings
    var C = {};
    if (nx) {
      var dd = Math.round((dnum(nx.date) - t0) / DAY), n = lambsGoing(y, nx);
      C.next = '<button type="button" class="gt-show" data-go="show"><div class="d"><b>' + (dd === 0 ? "0" : dd) + "</b><small>" + (dd === 0 ? "today" : dd === 1 ? "day" : "days") + '</small></div><div class="k">Next show</div><div class="n">' + esc(nx.name || "Show") + '</div><div class="s">' + fmtD(nx.date) + (n ? " · " + n + (n === 1 ? " lamb" : " lambs") + " entered" : "") + "</div></button>";
    } else C.next = "";
    var names = due.slice(0, 3).map(function (x) { return sheepName(x.s); }).join(", ") + (due.length > 3 ? " +" + (due.length - 3) : "");
    C.due = !barnSheep(d).length ? "" : '<button type="button" class="gt-tile" data-go="due"><div class="k">Weigh-ins due</div><div class="v">' + due.length + '</div><div class="s">' + (due.length ? esc(names) : "All weighed") + "</div></button>";
    C.adg = ga == null ? "" : '<button type="button" class="gt-tile" data-go="adg"><div class="k">Group ADG</div><div class="v">' + (ga == null ? "—" : ga.toFixed(2)) + '</div><div class="s">' + (ga == null ? "Needs 2 weigh-ins" : "lb/day · all show lambs") + "</div></button>";
    var acts = recent(y, d);
    C.recent = '<div class="gt-h">Recent activity</div>' + (acts.length ? "" : '<div class="gt-empty">No weights or results in the last 30 days.</div>');
    acts.forEach(function (a, i) { C.recent += '<div class="gt-li" data-act="' + i + '"><div class="t"><b>' + esc(a.title) + "</b><small>" + esc(a.sub) + '</small></div><div class="r">' + fmtD(a.date) + "</div></div>"; });
    var h = '<div class="gt-day">' + "<span>" + DOW[now.getDay()] + ", " + MON[now.getMonth()] + " " + now.getDate() + "</span>" + yrTag(y) + '</div><div class="gt-ttl">Today</div>';
    if (window.gscTodayBody) h += window.gscTodayBody(C, { y: y, d: d });
    else h += C.next + '<div class="gt-tiles">' + C.due + C.adg + "</div>" + C.recent;
    box.__acts = acts; box.__due = due;
    if (box.__html !== h) { box.innerHTML = h; box.__html = h; }
  }
  function todayClick(e) {
    var box = document.getElementById("gsc-today"), t = e.target.closest("[data-go],[data-act]"); if (!t || !box) return;
    var k = t.getAttribute("data-go");
    if (k === "show") return navTo("showbarn", "Show Calendar");
    if (k === "adg") return navTo("showbarn", "Weights");
    if (k === "due") {
      var due = box.__due || [];
      if (!due.length) return navTo("showbarn", "Roster");
      return navTo("showbarn", "Roster", { names: due.map(function (x) { return sheepName(x.s); }), label: "Showing " + due.length + (due.length === 1 ? " lamb" : " lambs") + " due for a weigh-in" });
    }
    if (t.hasAttribute("data-act")) {
      var a = (box.__acts || [])[+t.getAttribute("data-act")]; if (!a) return;
      navTo("showbarn", a.tab, { names: [sheepName(a.s)], label: "Showing " + sheepName(a.s) });
    }
  }

  // ---------- bottom bar ----------
  var lastSec = "showbarn";
  var TABS = [["today", "Today"], ["showbarn", "Show Lambs"], ["herd", "Herd"], ["otherfarms", "Farms"], ["settings", "Settings"]];
  function renderBar() {
    if (!document.querySelector(".gx-body") && !inToday()) { var old = document.getElementById("gsc-nav"); if (old) old.style.display = "none"; return; }
    var bar = document.getElementById("gsc-nav");
    if (!bar) {
      bar = mk("nav", "gsc-nav"); bar.setAttribute("aria-label", "Main");
      TABS.forEach(function (a) {
        var b = mk("button", null, ICONS[a[0]] + "<span>" + a[1] + "</span>"); b.type = "button"; b.setAttribute("data-k", a[0]);
        b.addEventListener("click", function () { barTap(a[0]); });
        bar.appendChild(b);
      });
      document.body.appendChild(bar);
    }
    bar.style.display = "";
    var sm = isSM();
    [].forEach.call(bar.children, function (b) {
      var k = b.getAttribute("data-k"), show = true;
      if (k === "today") show = !sm;
      else if (k === "herd" || k === "otherfarms") show = !!rootBtn(k);
      else if (k === "settings") show = !sm || (activeRoot() === "showbarn" && tabBtns().some(function (x) { return /^settings$/i.test(x.textContent.trim()); }));
      var v = show ? "" : "none"; if (b.style.display !== v) b.style.display = v;
    });
    var r = activeRoot();
    if (r !== "otherfarms") lastSec = r;
    var on = inToday() ? "today" : (isSettingsTab() && r !== "otherfarms") ? "settings" : r;
    if (pendOn && Date.now() - pendOn.t < 700) on = pendOn.k; else pendOn = null;
    [].forEach.call(bar.children, function (b) { var x = b.getAttribute("data-k") === on; if (b.classList.contains("on") !== x) b.classList.toggle("on", x); });
  }
  var pendOn = null;
  function barTap(k) {
    pendOn = { k: k, t: Date.now() };
    var bar = document.getElementById("gsc-nav");
    if (bar) [].forEach.call(bar.children, function (b) { b.classList.toggle("on", b.getAttribute("data-k") === k); });
    document.documentElement.classList.add("gsc-sw");
    requestAnimationFrame(function () { setTimeout(function () {
      try { barSwitch(k); } finally { setTimeout(function () { document.documentElement.classList.remove("gsc-sw"); }, 140); }
    }, 90); });
  }
  function barSwitch(k) {
    if (k === "today") {
      if (activeRoot() === "otherfarms") { goRoot(lastSec || "showbarn"); later(function () { showToday(true); }, 80); return; }
      showToday(true); return;
    }
    filt = null;
    showToday(false);
    if (k === "settings") {
      var r = activeRoot(); if (r === "otherfarms") r = lastSec;
      goRoot(r);
      later(function () { goSettingsTab(); later(render, 80); try { window.scrollTo(0, 0); } catch (e) {} }, 60);
      return;
    }
    if (activeRoot() === k && isSettingsTab()) { var first = tabBtns()[0]; if (first) first.click(); }
    else goRoot(k);
    later(function () { render(); try { window.scrollTo(0, 0); } catch (e) {} }, 80);
  }

  // ---------- weigh-in reminders card in Show Lambs Settings ----------
  function renderWeighSet() {
    var body = document.querySelector(".gx-body"), box = document.getElementById("gsc-weighset");
    var want = body && !inToday() && !isSM() && activeRoot() === "showbarn" && isSettingsTab();
    if (!want) { if (box) box.remove(); return; }
    var y = curYear(), d = yearData(y), lambs = barnSheep(d), c = weighCfg();
    var sig = y + "|" + lambs.map(function (s) { return s.id + ":" + sheepName(s); }).join(",") + "|" + JSON.stringify(c);
    if (!box) {
      box = mk("div", "gsc-weighset");
      box.addEventListener("change", function (e) {
        var inp = e.target; if (!inp || inp.tagName !== "INPUT") return;
        var cfg = weighCfg(), v = Math.round(+inp.value);
        if (inp.hasAttribute("data-off")) { var ok = inp.getAttribute("data-off"); if (inp.checked) delete cfg.off[ok]; else cfg.off[ok] = 1; lsSet(WK, cfg); box.__sig = ""; renderWeighSet(); return; }
        if (inp.hasAttribute("data-def")) { cfg.def = v > 0 ? v : 14; }
        else { var key = inp.getAttribute("data-key"); if (v > 0 && v !== cfg.def) cfg.per[key] = v; else delete cfg.per[key]; }
        lsSet(WK, cfg); box.__sig = ""; renderWeighSet();
      });
    }
    var tabs = body.querySelector(".gx-tabs"), anchor = tabs ? tabs.nextSibling : body.firstChild;
    if (box.parentNode !== body || (tabs && box.previousSibling !== tabs)) body.insertBefore(box, anchor);
    if (box.__sig === sig || (document.activeElement && box.contains(document.activeElement))) return;
    box.__sig = sig;
    var h = "<h3>Weigh-in Reminders</h3><p>A lamb shows up under Weigh-ins due on Today once this many days pass since its last weight. Turn Remind off for a lamb you don't want reminders on (like one sold but not picked up yet).</p>";
    h += '<div class="row"><b>Every lamb (default)</b><input type="number" inputmode="numeric" min="1" max="120" data-def="1" value="' + c.def + '"><small>days</small></div>';
    lambs.forEach(function (s) {
      var key = y + "|" + s.id, v = +c.per[key] > 0 ? +c.per[key] : "", off = !!c.off[key];
      h += '<div class="row"' + (off ? ' style="opacity:.55"' : "") + '><b>' + esc(sheepName(s)) + '</b><label class="rm"><input type="checkbox" data-off="' + esc(key) + '"' + (off ? "" : " checked") + '>Remind</label><input type="number" inputmode="numeric" min="1" max="120" data-key="' + esc(key) + '" placeholder="' + c.def + '" value="' + v + '"' + (off ? " disabled" : "") + '><small>days</small></div>';
    });
    box.innerHTML = h;
  }

  // ---------- open on Today ----------
  var opened = false;
  function maybeOpenToday() {
    if (opened || !document.querySelector(".gx-body")) return;
    opened = true;
    var pf = lsGet("sheepwrld:prefs") || {};
    if (pf.openToday && !isSM()) showToday(true);
  }

  // ---------- keep in step with the app ----------
  // the black bar over the clock takes the header's own color (Other Farms has the farm's color)
  function capColor() {
    var cap = document.getElementById("gsc-topcap"), hd = document.querySelector(".gx-hdr"); if (!cap || !hd) return;
    var el = hd, bg = "";
    for (var i = 0; i < 4 && el; i++, el = el.parentElement) { var c = getComputedStyle(el).backgroundColor; if (c && c !== "transparent" && !/rgba\(\d+, \d+, \d+, 0\)/.test(c)) { bg = c; break; } }
    bg = bg || "#111111"; if (cap.style.background !== bg) cap.style.background = bg;
  }
  // Barn Notebook has its own "Search notes" box, so the animal search above it is hidden there
  function notebookSearch() {
    var nb = tabKey() === "hd:notebook";
    [].forEach.call(document.querySelectorAll('.gx-body input[placeholder^="Search tag"]'), function (i) { var w = i.parentElement; if (!w) return; var v = nb ? "none" : ""; if (w.style.display !== v) w.style.display = v; });
  }
  function render() {
    capColor(); notebookSearch();
    maybeOpenToday();
    if (inToday() && isSM()) showToday(false);
    renderBar();
    if (inToday()) renderToday();
    applyFilter();
    renderWeighSet();
  }
  var pend = false;
  function schedule() { if (pend) return; pend = true; requestAnimationFrame(function () { pend = false; try { render(); } catch (e) { if (window.console) console.warn("navbar", e); } }); }
  function start() {
    render();
    new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++) { var t = ms[i].target; if (t && t.closest && (t.closest("#gsc-nav") || t.closest("#gsc-today") || t.closest("#gsc-filter") || t.closest("#gsc-weighset") || t.closest("#gsc-gp") || t.closest("#gsc-pt") || t.closest("#gsc-gpm") || t.closest("#gsc-tcset"))) continue; schedule(); return; }
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["style"] });
    window.addEventListener("storage", schedule);
  }
  // tap anywhere else closes an open ••• menu
  document.addEventListener("click", function (e) { if (e.target.closest && (e.target.closest(".gx-lrmenu") || e.target.closest('button[aria-label="Options"]'))) return; [].forEach.call(document.querySelectorAll(".gx-lrmenu"), function (m) { if (m.style.display !== "none") m.style.display = "none"; }); }, true);
  window.gscShowToday = showToday;
  window.gscRenderToday = renderToday;
  window.gscNav = { dueList: dueList, nextShow: nextShow, recent: recent, adg: adg, wts: wts, barnSheep: barnSheep, yearData: yearData, curYear: curYear, yrTag: yrTag, lambsGoing: lambsGoing, sheepName: sheepName, navTo: navTo, esc: esc, fmtD: fmtD, dnum: dnum, num: num, today0: today0, activeRoot: activeRoot, goRoot: goRoot, inToday: inToday, isSM: isSM, render: function () { schedule(); }, todayClick: todayClick, lsGet: lsGet, lsSet: lsSet, DOW: DOW, MON: MON };
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
})();
