// groups.js — v146 group pills inside each part (spec: project doc claude/group-pills-spec.md)
// The bottom bar stays. Inside Show Lambs, Herd and Other Farms, the long tab row becomes a short
// row of group pills (Show Lambs: Today · Lambs · Data · Shows · More). Tap a group to go to the tab
// you last used in it; tap the selected group again for a menu of its tabs. The real tab buttons
// are only hidden, so every tab, field and screen works exactly as before.
// Also: each part's Today (Show Lambs, Herd), the Farms list, Today snapshot switches in each
// part's Settings, the Herd + Farms sections on the bottom-bar Today, and an "Overall" switch next
// to every Placing box (3rd vs 3rd Overall).
(function () {
  "use strict";
  if (window.__gscGroups) return; window.__gscGroups = true;
  var INK = "#111111", GOLD = "#C9CDD3", GOLD2 = "#D3D6DA", GOLDD = "#4B5058", CREAM = "#F4F5F6", LINE = "#D3D6DA", SOFT = "#6B6457";
  var N = function () { return window.gscNav || null; };

  var GROUPS = {
    showbarn: [["today", "Summary", ["__today", "weekly"]], ["lambs", "Lambs", ["roster", "preroster"]], ["data", "Data", ["weights", "feeds", "exercise", "health"]], ["shows", "Shows", ["calendar", "results"]], ["more", "More", ["years"]]],
    herd: [["today", "Summary", ["__today"]], ["lambs", "Lambs", ["lambroster", "hsales"]], ["ewes", "Ewes", ["roster", "breeding", "lambing", "results"]], ["bucks", "Bucks", ["bucks", "refsires"]], ["other", "Other", ["hhealth", "soldewes", "notebook", "activity", "hsettings"]]],
    otherfarms: [["farms", "Farms", ["__farms"]], ["lambs", "Lambs", ["quick", "roster", "sales", "results"]], ["stock", "Stock", ["ewes", "bucks"]], ["more", "More", ["notes", "settings"]]]
  };
  var VIRT = { __today: "Summary", __farms: "Farms" };

  // ---------- small helpers ----------
  function mk(tag, id, html) { var e = document.createElement(tag); if (id) e.id = id; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function lsGet(k) { try { var v = localStorage.getItem("pcl:" + k); return v == null ? null : JSON.parse(v); } catch (e) { return null; } }
  function lsSet(k, v) { var s = JSON.stringify(v); try { if (window.storage && window.storage.set) window.storage.set(k, s); else localStorage.setItem("pcl:" + k, s); } catch (e) { try { localStorage.setItem("pcl:" + k, s); } catch (e2) {} } }
  function root() { var n = N(); return n ? n.activeRoot() : "showbarn"; }
  function inBarToday() { return document.documentElement.classList.contains("gsc-today"); }
  function isSM() { return !!window.__gscShowman; }
  function tabsEl() {
    var body = document.querySelector(".gx-body"); if (!body) return null;
    var t = body.querySelectorAll(".gx-tabs"); return t.length ? t[0] : null;
  }
  function tabBtns(te) { return te ? [].slice.call(te.querySelectorAll(":scope > button[data-tab]")) : []; }
  function activeTab(te) {
    var b = tabBtns(te);
    for (var i = 0; i < b.length; i++) if (b[i].style.fontWeight === "600") return b[i].getAttribute("data-tab");
    return b[0] ? b[0].getAttribute("data-tab") : null;
  }
  function labelOf(te, id) {
    if (VIRT[id]) return VIRT[id];
    var b = te && te.querySelector(':scope > button[data-tab="' + id + '"]'); if (!b) return id;
    var t = (b.textContent || "").trim(); return t.replace(/\s+/g, " ");
  }

  // ---------- state ----------
  var virt = {};   // root -> "__today" / "__farms" while that panel is open
  var openMenu = false;
  var LAST_K = "gx:grouplast";
  function lastGet(r, g) { var o = lsGet(LAST_K) || {}; return (o[r] || {})[g]; }
  function lastSet(r, g, t) { var o = lsGet(LAST_K) || {}; o[r] = o[r] || {}; o[r][g] = t; try { localStorage.setItem("pcl:" + LAST_K, JSON.stringify(o)); } catch (e) {} }

  function groupsFor(r, te) {
    var defs = GROUPS[r]; if (!defs) return null;
    var have = tabBtns(te).map(function (b) { return b.getAttribute("data-tab"); }), used = {};
    var out = defs.map(function (g) {
      var items = g[2].filter(function (id) {
        if (id === "__today") return true;
        if (id === "__farms") return true;
        return have.indexOf(id) >= 0;
      });
      items.forEach(function (id) { used[id] = 1; });
      return { id: g[0], label: g[1], items: items };
    });
    // any tab not in a group (new or renamed ids) joins the last group, so nothing is ever lost
    var extra = have.filter(function (id) { return !used[id]; });
    if (extra.length) out[out.length - 1].items = out[out.length - 1].items.concat(extra);
    return out.filter(function (g) { return g.items.length; });
  }
  function curItem(r, te) { return virt[r] || activeTab(te); }
  function groupOf(groups, item) { for (var i = 0; i < groups.length; i++) if (groups[i].items.indexOf(item) >= 0) return groups[i]; return null; }

  function goItem(r, te, id) {
    openMenu = false;
    var g = groupOf(groupsFor(r, te) || [], id); if (g) lastSet(r, g.id, id);
    if (VIRT[id]) { virt[r] = id; draw(); try { window.scrollTo(0, 0); } catch (e) {} return; }
    virt[r] = null;
    var b = te && te.querySelector(':scope > button[data-tab="' + id + '"]');
    if (b) b.click();
    setTimeout(draw, 30);
    try { window.scrollTo(0, 0); } catch (e) {}
  }
  function tapGroup(r, te, gid) {
    var groups = groupsFor(r, te), g = groups.filter(function (x) { return x.id === gid; })[0]; if (!g) return;
    var cur = curItem(r, te), cg = groupOf(groups, cur);
    if (cg && cg.id === gid) { if (g.items.length > 1) { openMenu = !openMenu; draw(); } return; }
    var last = lastGet(r, gid), pick = g.items.indexOf(last) >= 0 ? last : g.items[0];
    goItem(r, te, pick);
  }

  // ---------- the pill row ----------
  var CSS = [
    "html.gsc-gp-on .gx-tabs.gsc-gp-hide{display:none!important}",
    // v148: same look as the old tab buttons, one row that scrolls sideways on a phone
    "#gsc-gp{display:flex;gap:8px;flex-wrap:nowrap;overflow-x:auto;margin:0 0 24px;scrollbar-width:none;-webkit-overflow-scrolling:touch}",
    "#gsc-gp::-webkit-scrollbar{display:none}",
    "#gsc-gp button.gp{flex-shrink:0;white-space:nowrap;border:1px solid #D3D6DA;background:#FFFFFF;color:#555;border-radius:10px;padding:10px 12px;min-height:42px;font-family:inherit;font-size:14px;line-height:20px;font-weight:600;cursor:pointer;box-sizing:border-box}",
    "#gsc-gp button.gp.on{background:#111111;color:#C9CDD3;border-color:#C9CDD3;font-weight:800}",
    "@media (max-width:767px){#gsc-gp{gap:6px;margin:0 -10px 12px;padding:0 10px 2px}#gsc-gp button.gp{padding:6px 12px;min-height:38px}}",
    "#gsc-gpm{position:fixed;z-index:9990;background:#fff;border:1px solid " + LINE + ";border-radius:14px;box-shadow:0 12px 30px rgba(0,0,0,.18);overflow:hidden;min-width:210px;max-width:calc(100vw - 32px)}",
    "#gsc-gpm .k{font-size:10.5px;letter-spacing:.09em;text-transform:uppercase;color:" + GOLDD + ";font-weight:700;padding:10px 14px 6px}",
    "#gsc-gpm button{display:flex;justify-content:space-between;gap:12px;width:100%;background:#fff;border:0;border-top:1px solid #EEF0F2;padding:12px 14px;font:600 15px inherit;font-family:inherit;color:" + INK + ";text-align:left;cursor:pointer}",
    "#gsc-gpm button.on{background:#EEF0F2}#gsc-gpm button span{color:" + GOLDD + "}",
    "html.gsc-pt .gx-body > :not(#gsc-gp):not(#gsc-pt):not(.gx-tabs){display:none!important}",
    "html.gsc-ptf #gsc-ofhost > :not(#gsc-gp):not(#gsc-pt):not(.gx-tabs){display:none!important}",
    "#gsc-pt{color:" + INK + ";padding-bottom:24px}#gsc-pt .gt-ttl{color:" + INK + "!important}",
    "#gsc-pt .gt-card{background:#fff;border:1px solid " + LINE + ";border-radius:16px;padding:12px 14px;margin-bottom:10px;cursor:pointer}",
    "#gsc-pt .gt-card .k,#gsc-today .gt-card .k{font-size:10.5px;letter-spacing:.08em;text-transform:uppercase;color:" + GOLDD + ";font-weight:700}",
    "#gsc-today .gt-card{background:#fff;border:1px solid " + LINE + ";border-radius:16px;padding:12px 14px;margin-bottom:10px;cursor:pointer;color:" + INK + "}",
    ".gt-sec{font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:" + GOLD + ";font-weight:800;margin:22px 2px 8px;padding-top:12px;border-top:1px solid " + LINE + "}",
    ".gt-farm{display:flex;align-items:center;gap:12px;background:#fff;border:1px solid " + LINE + ";border-radius:14px;padding:12px 14px;margin-bottom:8px;cursor:pointer;width:100%;text-align:left;font:inherit;color:" + INK + "}",
    ".gt-farm img{width:44px;height:44px;object-fit:contain;border-radius:8px;flex-shrink:0}.gt-farm b{flex:1;min-width:0;font-size:16px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    "#gsc-tcset{background:#fff;border:1px solid " + LINE + ";border-radius:14px;padding:14px;margin:0 0 16px;color:" + INK + "}",
    "#gsc-tcset h3{font-size:16px;font-weight:700;margin:0 0 4px}#gsc-tcset p{font-size:12.5px;color:" + SOFT + ";margin:0 0 8px}",
    "#gsc-tcset .tcr{display:flex;align-items:center;gap:6px;border-top:1px solid #EEF0F2;padding:4px 0}#gsc-tcset .tcr:first-of-type{border-top:0}",
    "#gsc-tcset label{display:flex;align-items:center;gap:10px;padding:6px 0;font-size:14px;cursor:pointer;flex:1;min-width:0}#gsc-tcset label span{min-width:0;overflow-wrap:anywhere}",
    "#gsc-tcset .tcr button{flex-shrink:0;width:34px;height:34px;border:1px solid " + GOLD + ";border-radius:10px;background:#fff;color:" + GOLDD + ";font-weight:700;font-size:15px;cursor:pointer}#gsc-tcset .tcr button:disabled{opacity:.35;cursor:default}",
    "#gsc-tcset details>summary{list-style:none;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:10px}#gsc-tcset details>summary::-webkit-details-marker{display:none}",
    "#gsc-tcset .tcc>summary::after,#gsc-tcset .tcs>summary::after{content:'▾';font-size:14px;color:" + SOFT + ";transition:transform .15s}#gsc-tcset details:not([open])>summary::after{transform:rotate(-90deg)}",
    "#gsc-tcset .tcc>summary h3{margin:0}#gsc-tcset .tcc>p{margin-top:6px}",
    "#gsc-tcset .tcs{border:1px solid " + LINE + ";border-radius:12px;padding:0 12px;margin-top:10px}#gsc-tcset .tcs>summary{padding:11px 0;font-weight:700;font-size:14.5px}#gsc-tcset .tcs>summary em{font-style:normal;font-weight:500;font-size:12px;color:" + SOFT + ";margin-left:auto}",
    "#gsc-tcset .tcs[open]>summary{border-bottom:1px solid " + LINE + "}#gsc-tcset .tcs .tcr:first-of-type{border-top:0}",
    "#gsc-tcset input{width:20px;height:20px;accent-color:" + GOLD + ";margin:0}",
    ".gsc-ovr{margin-top:6px;border:1px solid #D3D6DA;background:#fff;color:#555;border-radius:999px;padding:4px 12px;font:600 12.5px inherit;font-family:inherit;cursor:pointer}",
    ".gsc-ovr.on{background:" + INK + ";color:" + GOLD2 + ";border-color:" + GOLD + "}",
    "@media print{#gsc-gp,#gsc-gpm,#gsc-pt{display:none!important}}"
  ].join("\n");
  var st = mk("style", "gsc-gp-css"); st.textContent = CSS; document.head.appendChild(st);

  var NOPILLS = true; // Petry: Today snapshots only — keep the normal tab row, no group pills (Ian, 12/14/2026)
  function draw() {
    var r = root(), te = tabsEl(), body = document.querySelector(".gx-body");
    var gp = document.getElementById("gsc-gp");
    if (NOPILLS) { if (gp) gp.remove(); closeMenuEl(); setPT(null); document.documentElement.classList.remove("gsc-gp-on"); return; }
    if (isSM()) { smDraw(r, te, body); return; }
    var ok = te && body && !inBarToday() && GROUPS[r];
    document.documentElement.classList.toggle("gsc-gp-on", !!ok);
    if (!ok) {
      if (gp) gp.remove(); closeMenuEl(); setPT(null);
      [].forEach.call(document.querySelectorAll(".gsc-gp-hide"), function (x) { x.classList.remove("gsc-gp-hide"); });
      return;
    }
    if (!te.classList.contains("gsc-gp-hide")) te.classList.add("gsc-gp-hide");
    var groups = groupsFor(r, te);
    if (virt[r] && !groupOf(groups, virt[r])) virt[r] = null;
    var cur = curItem(r, te), cg = groupOf(groups, cur);
    if (!gp) { gp = mk("div", "gsc-gp"); gp.addEventListener("click", function (e) { var b = e.target.closest("button[data-g]"); if (!b) return; e.stopPropagation(); tapGroup(root(), tabsEl(), b.getAttribute("data-g")); }); }
    if (gp.parentNode !== te.parentNode || gp.nextSibling !== te) te.parentNode.insertBefore(gp, te);
    var h = groups.map(function (g) {
      var on = cg && cg.id === g.id, lab = esc(g.label);
      if (on && g.items.length > 1) lab += cur === "__today" ? " ▾" : " · " + esc(labelOf(te, cur)) + " ▾";
      return '<button type="button" class="gp' + (on ? " on" : "") + '" data-g="' + g.id + '">' + lab + "</button>";
    }).join("");
    if (gp.__h !== h) { gp.innerHTML = h; gp.__h = h; var onb = gp.querySelector("button.gp.on"); if (onb && gp.scrollWidth > gp.clientWidth) { var l = onb.offsetLeft - 10; if (l < gp.scrollLeft || onb.offsetLeft + onb.offsetWidth > gp.scrollLeft + gp.clientWidth) gp.scrollLeft = Math.max(0, l); } }
    // menu
    if (openMenu && cg && cg.items.length > 1) drawMenu(gp, te, r, cg, cur); else closeMenuEl();
    // part panels (Today / Farms)
    setPT(virt[r] ? { r: r, id: virt[r], te: te } : null);
  }
  function closeMenuEl() { var m = document.getElementById("gsc-gpm"); if (m) m.remove(); }
  function drawMenu(gp, te, r, g, cur) {
    var m = document.getElementById("gsc-gpm");
    if (!m) { m = mk("div", "gsc-gpm"); m.addEventListener("click", function (e) { var b = e.target.closest("button[data-i]"); if (!b) return; e.stopPropagation(); goItem(root(), tabsEl(), b.getAttribute("data-i")); }); }
    if (m.parentNode !== document.body) document.body.appendChild(m);
    var on = gp.querySelector("button.gp.on"), rc = (on || gp).getBoundingClientRect();
    m.style.left = Math.max(8, rc.left) + "px"; m.style.top = (rc.bottom + 6) + "px";
    var h = '<div class="k">' + esc(g.label) + "</div>" + g.items.map(function (id) { return '<button type="button" data-i="' + esc(id) + '"' + (id === cur ? ' class="on"' : "") + "><b style=\"font-weight:600\">" + esc(labelOf(te, id)) + "</b><span>" + (id === cur ? "✓" : "") + "</span></button>"; }).join("");
    if (m.__h !== h) { m.innerHTML = h; m.__h = h; }
    // keep it on screen
    var rr = m.getBoundingClientRect(); if (rr.right > window.innerWidth - 8) m.style.left = Math.max(8, window.innerWidth - 8 - rr.width) + "px";
  }
  window.addEventListener("scroll", function () { if (openMenu) { openMenu = false; closeMenuEl(); schedule(); } }, true);
  document.addEventListener("click", function (e) { if (!openMenu) return; if (e.target.closest && (e.target.closest("#gsc-gpm") || e.target.closest("#gsc-gp"))) return; openMenu = false; closeMenuEl(); draw(); }, true);


  // ---------- showman phones (v147): their groups ARE the bottom bar ----------
  var SMICON = {
    today: '<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>',
    lambs: '<circle cx="12" cy="11" r="6"/><path d="M8 19l1-3M16 19l-1-3"/>',
    data: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',
    shows: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM12 13v4M8 20h8"/>',
    more: '<circle cx="6" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="18" cy="12" r="1.6"/>'
  };
  var SMCSS = [
    "html.gsc-sm #gsc-nav{display:none!important}",
    "html.gsc-sm .gx-tabs.gsc-gp-hide{display:none!important}",
    "html.gsc-sm body{padding-bottom:calc(92px + env(safe-area-inset-bottom))!important}",
    "#gsc-smbar{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(10px + env(safe-area-inset-bottom));z-index:9980;width:calc(100vw - 20px);max-width:460px;box-sizing:border-box;background:" + INK + ";border:1px solid " + GOLD + ";border-radius:999px;padding:5px;display:flex;gap:2px;box-shadow:0 8px 24px rgba(0,0,0,.28)}",
    "#gsc-smbar button{flex:1 1 0;min-width:0;background:none;border:0;color:#8F8A7E;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:6px 0 5px;border-radius:999px;font:600 10px -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;cursor:pointer}",
    "#gsc-smbar button.on{background:" + GOLD + ";color:" + INK + ";flex-grow:1.35}",
    "#gsc-smbar svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}",
    "@media print{#gsc-smbar{display:none!important}}"
  ].join("\n");
  function smDraw(r, te, body) {
    var de = document.documentElement;
    if (!de.classList.contains("gsc-sm")) { de.classList.add("gsc-sm"); var s2 = mk("style", "gsc-sm-css"); s2.textContent = SMCSS; document.head.appendChild(s2); }
    var bar = document.getElementById("gsc-smbar"), gp = document.getElementById("gsc-gp");
    if (!te || !body || r !== "showbarn") { if (bar) bar.style.display = "none"; return; }
    if (!te.classList.contains("gsc-gp-hide")) te.classList.add("gsc-gp-hide");
    de.classList.add("gsc-gp-on");
    var groups = groupsFor(r, te);
    if (virt[r] && !groupOf(groups, virt[r])) virt[r] = null;
    var cur = curItem(r, te), cg = groupOf(groups, cur);
    if (!bar) {
      bar = mk("nav", "gsc-smbar"); bar.setAttribute("aria-label", "Main");
      bar.addEventListener("click", function (e) {
        var b = e.target.closest("button[data-g]"); if (!b) return;
        var r2 = root(), te2 = tabsEl(), gs = groupsFor(r2, te2), g = gs.filter(function (x) { return x.id === b.getAttribute("data-g"); })[0]; if (!g) return;
        var last = lastGet("sm", g.id), pick = g.items.indexOf(last) >= 0 ? last : g.items[0];
        smGo(r2, te2, g.id, pick);
      });
      document.body.appendChild(bar);
    }
    bar.style.display = "";
    var bh = groups.map(function (g) { return '<button type="button" data-g="' + g.id + '"' + (cg && cg.id === g.id ? ' class="on"' : "") + '><svg viewBox="0 0 24 24" aria-hidden="true">' + (SMICON[g.id] || SMICON.more) + "</svg><span>" + esc(g.label) + "</span></button>"; }).join("");
    if (bar.__h !== bh) { bar.innerHTML = bh; bar.__h = bh; }
    // the group's own tabs as a pill row at the top (only when it has more than one)
    if (cg && cg.items.length > 1) {
      if (!gp) { gp = mk("div", "gsc-gp"); gp.addEventListener("click", function (e) { var b = e.target.closest("button[data-i]"); if (!b) return; var r2 = root(), te2 = tabsEl(), g2 = groupOf(groupsFor(r2, te2), b.getAttribute("data-i")); smGo(r2, te2, g2 ? g2.id : "", b.getAttribute("data-i")); }); }
      if (gp.parentNode !== te.parentNode || gp.nextSibling !== te) te.parentNode.insertBefore(gp, te);
      var h = cg.items.map(function (id) { return '<button type="button" class="gp' + (id === cur ? " on" : "") + '" data-i="' + esc(id) + '">' + esc(id === "__today" ? "Summary" : labelOf(te, id)) + "</button>"; }).join("");
      if (gp.__h !== h) { gp.innerHTML = h; gp.__h = h; }
    } else if (gp) gp.remove();
    if (virt[r] === "__today") smToday(te); else setPT(null);
  }
  function smGo(r, te, gid, id) {
    if (gid) lastSet("sm", gid, id);
    if (id === "__today") { virt[r] = "__today"; draw(); try { window.scrollTo(0, 0); } catch (e) {} return; }
    virt[r] = null; setPT(null);
    var b = te && te.querySelector(':scope > button[data-tab="' + id + '"]'); if (b) b.click();
    setTimeout(draw, 30); try { window.scrollTo(0, 0); } catch (e) {}
  }
  function smToday(te) {
    var n = N(); if (!n) return;
    var de = document.documentElement; de.classList.add("gsc-pt");
    var host = te.parentNode, box = document.getElementById("gsc-pt");
    if (!box) { box = mk("div", "gsc-pt"); box.addEventListener("click", function (e) { var t = e.target.closest("[data-smgo]"); if (!t) return; var r2 = root(), te2 = tabsEl(), id = t.getAttribute("data-smgo"), g = groupOf(groupsFor(r2, te2), id); smGo(r2, te2, g ? g.id : "", id); }); }
    if (box.parentNode !== host) host.insertBefore(box, te.nextSibling);
    var y = n.curYear(), d = n.yearData(y), now = new Date(), t0v = n.today0();
    var lambs = n.barnSheep(d), due = n.dueList(y, d), nx = n.nextShow(y, d);
    var sm = window.__gscShowman || {}, who = sm.name || sm.showman || "";
    var h = '<div class="gt-day">' + "<span>" + n.DOW[now.getDay()] + ", " + n.MON[now.getMonth()] + " " + now.getDate() + "</span>" + n.yrTag(y) + '</div><div class="gt-ttl">Summary' + (who ? " · " + esc(who) : "") + "</div>";
    if (nx) { var dd = Math.round((n.dnum(nx.date) - t0v) / DAY); h += '<button type="button" class="gt-show" data-smgo="calendar"><div class="d"><b>' + dd + "</b><small>" + (dd === 1 ? "day" : "days") + '</small></div><div class="k">Next show</div><div class="n">' + esc(nx.name || "Show") + '</div><div class="s">' + n.fmtD(nx.date) + "</div></button>"; }
    else h += '<button type="button" class="gt-show" data-smgo="calendar"><div class="k">Next show</div><div class="n">Nothing on the calendar</div></button>';
    h += '<div class="gt-tiles"><button type="button" class="gt-tile" data-smgo="weights"><div class="k">Weigh-ins due</div><div class="v">' + due.length + '</div><div class="s">' + (due.length ? esc(due.slice(0, 3).map(function (x) { return n.sheepName(x.s); }).join(", ")) : "All weighed") + "</div></button></div>";
    h += '<div class="gt-h">My lambs</div>';
    var exAll = (lsGet("__smbase:" + y) || {}).exercise || {};
    if (!lambs.length) h += '<div class="gt-empty">No lambs yet.</div>';
    lambs.forEach(function (s) {
      var w = n.wts(d, s.id), lw = w[w.length - 1], a = n.adg(w), tw = num(s.targetWeight), tg = lw && tw != null ? tw - lw.w : null;
      var fl = ((d.feedLog || {})[s.id] || []).slice().sort(function (p, q) { return String(p.date).localeCompare(String(q.date)); }).pop();
      var feed = fl ? (fl.lines || []).map(function (l) { return (l.product && window.gscFeedShort ? window.gscFeedShort(l.product) : l.product) || l.type; }).filter(Boolean).join(", ") : "";
      var ex = (exAll[s.id] || []).slice().sort(function (p, q) { return String(p.date).localeCompare(String(q.date)) || (p.ts || 0) - (q.ts || 0); }).pop();
      var exs = ex ? (ex.lines || []).map(function (l) { return l.type; }).filter(Boolean).join(", ") : "";
      h += '<div class="gt-card" data-smgo="weights"><div style="display:flex;justify-content:space-between;gap:10px;align-items:baseline"><b style="font-size:16px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(n.sheepName(s)) + '</b><span style="font-weight:700;white-space:nowrap">' + (lw ? lw.w + " lb" : "—") + "</span></div>" +
        '<div style="font-size:13px;color:' + SOFT + ';margin-top:3px">ADG ' + (a == null ? "—" : a.toFixed(2)) + (tg == null ? "" : " · " + (tg > 0 ? tg.toFixed(1) + " lb to target" : tg === 0 ? "at target" : (-tg).toFixed(1) + " lb over target")) + "</div>" +
        '<div style="font-size:13px;margin-top:6px"><span class="k">Feed</span> ' + esc(feed || "Not set") + "</div>" +
        '<div style="font-size:13px;margin-top:2px"><span class="k">Exercise</span> ' + esc(exs || "Not set") + "</div></div>";
    });
    if (box.__h !== h) { box.innerHTML = h; box.__h = h; }
  }
  // ---------- Today snapshot switches ----------
  var TC_K = "sheepwrld:todaycards";
  var TC = {
    sl: [["next", "Next show"], ["due", "Weigh-ins due"], ["adg", "Group ADG"], ["offpace", "Lambs off pace for target weight"], ["shows3", "Upcoming shows (next 3)"], ["gainers", "Top 3 gainers this week"], ["lost", "Lambs that lost weight"], ["recent", "Recent activity (last 30 days)"], ["weekly", "Weekly Report"]],
    herd: [["due", "Ewes due to lamb"], ["births", "Recent births (last 30 days)"], ["tally", "Lambing tally this year (born, alive, M/F)"], ["sold", "Lambs sold this year + total $"], ["unsold", "Unsold lambs born this year"], ["open", "Ewes open / not bred this season"], ["recentwins", "Recent wins (last 30 days)"], ["bestwins", "Best wins (Grand, Reserve, Top 5 Overall)"]]
  };
  function tcOn(part, k) { var c = lsGet(TC_K) || {}; return !(c[part] && c[part][k] === false); }
  // v149: order picked in Settings (↑↓); anything new goes at the end
  function tcOrder(part) {
    var c = lsGet(TC_K) || {}, o = ((c.order || {})[part] || []).slice(), all = TC[part].map(function (x) { return x[0]; });
    o = o.filter(function (k) { return all.indexOf(k) >= 0; });
    all.forEach(function (k) { if (o.indexOf(k) < 0) o.push(k); });
    return o;
  }
  function tcMove(part, k, dir) {
    var o = tcOrder(part), i = o.indexOf(k), j = i + dir; if (i < 0 || j < 0 || j >= o.length) return;
    var t = o[i]; o[i] = o[j]; o[j] = t;
    var c = lsGet(TC_K) || {}; c.order = c.order || {}; c.order[part] = o; lsSet(TC_K, c);
  }
  // lay out cards in order; tiles that sit next to each other share a 2-across row
  function layout(items) {
    var h = "", run = [];
    var flush = function () { if (!run.length) return; h += '<div class="gt-tiles">' + run.join("") + "</div>"; run = []; };
    items.forEach(function (it) { if (!it || !it.html || /class="gt-empty"/.test(it.html)) return; if (it.tile) run.push(it.html); else { flush(); h += it.html; } });
    flush(); return h;
  }
  window.gscTodayOn = tcOn;

  // ---------- data for snapshots ----------
  function num(v) { var n = parseFloat(String(v == null ? "" : v).replace(/[^0-9.\-]/g, "")); return isFinite(n) ? n : null; }
  function dnum(s) { return N() ? N().dnum(s) : null; }
  function herd() { return lsGet("sheepwrld:herd") || {}; }
  var DAY = 864e5;
  function t0() { return N() ? N().today0() : Date.now(); }
  function fmtD(s) { return N() ? N().fmtD(s) : s; }
  function showDates() {
    // show name -> date, from every Show Lambs year (herd results have no date of their own)
    var out = {}, yrs = lsGet("sheepwrld:years") || [];
    yrs.forEach(function (y) { var d = lsGet("sheepwrld:showbarn:" + y) || {}; (d.shows || []).forEach(function (s) { if (s && s.name && s.date) out[String(s.name).trim().toLowerCase()] = s.date; }); });
    var ev = lsGet("sheepwrld:events") || {}; Object.keys(ev).forEach(function (y) { (ev[y] || []).forEach(function (e) { if (e && e.name && e.date && !out[String(e.name).trim().toLowerCase()]) out[String(e.name).trim().toLowerCase()] = e.date; }); });
    return out;
  }
  function rankOf(p) {
    p = String(p || "").toLowerCase();
    if (/\bgrand\b|\bsupreme\b/.test(p)) return 1;
    if (/\breserve\b/.test(p)) return 2;
    var m = /(\d+)\s*(st|nd|rd|th)?\s+overall/.exec(p); if (m && +m[1] <= 5) return 2 + +m[1];
    return 0;
  }
  function lambName(L, id) { var l = (L || []).filter(function (x) { return x.id === id; })[0]; return l ? (l.tag || l.name || "Lamb") + (l.dam ? " · out of " + l.dam : "") : "Lamb"; }
  function herdSnaps() {
    var H = herd(), now = t0(), out = {}, yr = new Date().getFullYear();
    out.due = (H.breeding || []).filter(function (b) { var t = dnum(b.expectedLambing); return t != null && !b.actualLambing && t >= now - 7 * DAY && t <= now + 45 * DAY; })
      .sort(function (a, b) { return dnum(a.expectedLambing) - dnum(b.expectedLambing); });
    out.births = (H.lambing || []).filter(function (l) { var t = dnum(l.dob); return t != null && t <= now + DAY && t >= now - 30 * DAY; });
    var sd = showDates(), res = (H.herdShowResults || []).map(function (r) { return Object.assign({ _d: sd[String(r.showName || "").trim().toLowerCase()] || r.date || "" }, r); });
    out.recentwins = res.filter(function (r) { var t = dnum(r._d); return r.placing && t != null && t <= now + DAY && t >= now - 30 * DAY; }).sort(function (a, b) { return dnum(b._d) - dnum(a._d); });
    out.bestwins = res.filter(function (r) { return rankOf(r.placing) > 0; }).sort(function (a, b) { return rankOf(a.placing) - rankOf(b.placing) || (dnum(b._d) || 0) - (dnum(a._d) || 0); }).slice(0, 5);
    out.L = H.lambing || [];
    // this lambing year = lambs born this calendar year
    var yearOf = function (s) { var t = dnum(s); return t == null ? null : new Date(t).getFullYear(); };
    var lambed = (H.breeding || []).filter(function (b) { return yearOf(b.actualLambing) === yr; });
    var sum = function (k) { return lambed.reduce(function (a, b) { return a + (num(b[k]) || 0); }, 0); };
    out.tally = { ewes: lambed.length, born: sum("carriedToTerm"), alive: sum("bornAlive"), m: sum("males"), f: sum("females") };
    var mine = out.L.filter(function (l) { return yearOf(l.dob) === yr; });
    var isSold = function (l) { return !!(String(l.soldTo || "").trim() || num(l.price)); };
    out.sold = mine.filter(isSold); out.soldTotal = out.sold.reduce(function (a, l) { return a + (num(l.price) || 0); }, 0);
    out.unsold = mine.filter(function (l) { return !isSold(l); });
    var bred = {}; (H.breeding || []).forEach(function (b) { var t = dnum(b.breedingDate); if (t != null && t >= now - 300 * DAY) [b.ewe, b.eweTag].forEach(function (k) { k = String(k || "").trim().toLowerCase(); if (k) bred[k] = 1; }); });
    var isBred = function (s) { return [s.name, s.rEar, s.lEar].some(function (k) { k = String(k || "").trim().toLowerCase(); return k && bred[k]; }); };
    out.open = (H.herdSheep || []).filter(function (s) { return /^ewe/i.test(s.sex || "Ewe") && s.active !== false && !isBred(s); });
    return out;
  }
  var isMale = function (l) { return /^(male|ram|wether|buck)/i.test(l.sex || ""); };
  function herdCards() {
    var s = herdSnaps(), names = function (arr, f, n) { n = n || 3; return arr.slice(0, n).map(f).join(", ") + (arr.length > n ? " +" + (arr.length - n) : ""); };
    var tile = function (go, k, v, sub) { return { tile: true, html: '<button type="button" class="gt-tile" data-hgo="' + go + '"><div class="k">' + k + '</div><div class="v">' + v + '</div><div class="s">' + sub + "</div></button>" }; };
    var list = function (title, arr, empty) {
      var h = '<div class="gt-h">' + title + "</div>";
      if (!arr.length) return { html: h + '<div class="gt-empty">' + empty + "</div>" };
      arr.forEach(function (r) { h += '<div class="gt-li" data-hgo="results"><div class="t"><b>' + esc(r.placing) + " · " + esc(lambName(s.L, r.lambId)) + "</b><small>" + esc(r.showName || "Show") + (r.showedAs ? " · " + esc(r.showedAs) : "") + '</small></div><div class="r">' + (r._d ? fmtD(r._d) : "") + "</div></div>"; });
      return { html: h };
    };
    var m = s.births.filter(isMale).length, um = s.unsold.filter(isMale).length, t = s.tally;
    return {
      due: tile("lambing", "Ewes due to lamb", s.due.length, s.due.length ? esc(names(s.due, function (b) { return b.ewe || b.eweTag; })) + " · first " + fmtD(s.due[0].expectedLambing) : "None in the next 45 days"),
      births: tile("lambing", "Born last 30 days", s.births.length, s.births.length ? m + " male · " + (s.births.length - m) + " female" : "No new lambs"),
      tally: tile("breeding", "Lambing " + new Date().getFullYear(), t.born, t.ewes ? t.alive + " alive · " + t.m + " M · " + t.f + " F · " + t.ewes + (t.ewes === 1 ? " ewe" : " ewes") : "No ewes lambed yet"),
      sold: tile("lambroster", "Sold this year", s.sold.length, s.sold.length ? "$" + Math.round(s.soldTotal).toLocaleString() + " total" : "None sold yet"),
      unsold: tile("lambroster", "Unsold lambs", s.unsold.length, s.unsold.length ? um + " male · " + (s.unsold.length - um) + " female" : "All sold"),
      open: tile("roster", "Ewes open", s.open.length, s.open.length ? esc(names(s.open, function (e) { return e.name || e.rEar || e.lEar; })) : "Every ewe has a breeding"),
      recentwins: list("Recent wins", s.recentwins.slice(0, 5), "No results in the last 30 days."),
      bestwins: list("Best wins", s.bestwins, "No Grand, Reserve or Top 5 Overall yet. Tap Overall next to a placing to mark one.")
    };
  }
  function herdHTML(withHead) {
    var C = herdCards(), items = tcOrder("herd").filter(function (k) { return tcOn("herd", k); }).map(function (k) { return C[k]; });
    var h = withHead ? '<div class="gt-sec">Herd</div>' : "";
    var b = items.length ? layout(items) : ""; if (withHead) return b ? h + b : ""; return h + (b || '<div class="gt-empty">' + (items.length ? "Nothing to show yet." : "All Herd snapshots are turned off in Herd Settings.") + "</div>");
  }
  // ---------- new Show Lambs snapshots ----------
  function slExtraCards(y, d) {
    var n = N(), lambs = n.barnSheep(d), now = t0(), out = {};
    var link = function (go, title, rows, empty) {
      var h = '<div class="gt-h">' + title + "</div>";
      if (!rows.length) return { html: h + '<div class="gt-empty">' + empty + "</div>" };
      rows.forEach(function (r) { h += '<div class="gt-li" data-sgo="' + go + '"><div class="t"><b>' + esc(r[0]) + "</b><small>" + esc(r[1]) + '</small></div><div class="r">' + esc(r[2] || "") + "</div></div>"; });
      return { html: h };
    };
    // off pace: still gaining slower than needed to make target by the target date
    var off = [];
    lambs.forEach(function (s) {
      var w = n.wts(d, s.id), lw = w[w.length - 1], pw = w[w.length - 2], tw = num(s.targetWeight), td = dnum(s.targetDate);
      if (!lw || tw == null || td == null) return;
      var days = Math.round((td - lw.t) / DAY), togo = tw - lw.w; if (days <= 0 || togo <= 0) return;
      var need = togo / days, rec = pw && lw.t > pw.t ? (lw.w - pw.w) / ((lw.t - pw.t) / DAY) : null;
      if (rec == null || rec < need) off.push([n.sheepName(s), "Needs " + need.toFixed(2) + " lb/day · gaining " + (rec == null ? "—" : rec.toFixed(2)), togo.toFixed(1) + " lb to go"]);
    });
    out.offpace = link("weights", "Off pace for target weight", off, "Every lamb with a target is on pace.");
    // next 3 shows
    var sh = (d.shows || []).filter(function (x) { var t = dnum(x.date); return t != null && t >= now; }).sort(function (a, b) { return dnum(a.date) - dnum(b.date); }).slice(0, 3);
    out.shows3 = link("calendar", "Upcoming shows", sh.map(function (x) { var dd = Math.round((dnum(x.date) - now) / DAY); return [x.name || "Show", fmtD(x.date) + (x.city ? " · " + x.city : ""), dd === 0 ? "today" : dd + (dd === 1 ? " day" : " days")]; }), "Nothing on the calendar.");
    // this week's gain (Sun–Sat) against the weight before the week
    var dt = new Date(now); var ws = now - dt.getDay() * DAY, gains = [], lost = [];
    lambs.forEach(function (s) {
      var w = n.wts(d, s.id), inW = w.filter(function (p) { return p.t >= ws - DAY / 2; }), before = w.filter(function (p) { return p.t < ws - DAY / 2; });
      if (inW.length && before.length) { var g = inW[inW.length - 1].w - before[before.length - 1].w; gains.push([s, g, inW[inW.length - 1].w]); }
      var lw = w[w.length - 1], pw = w[w.length - 2];
      if (lw && pw && lw.w < pw.w && now - lw.t <= 14 * DAY) lost.push([n.sheepName(s), "Down " + (pw.w - lw.w).toFixed(1) + " lb since " + fmtD(pw.date), lw.w + " lb"]);
    });
    gains.sort(function (a, b) { return b[1] - a[1]; });
    out.gainers = link("weights", "Top gainers this week", gains.filter(function (g) { return g[1] > 0; }).slice(0, 3).map(function (g) { return [n.sheepName(g[0]), "+" + g[1].toFixed(1) + " lb this week", g[2] + " lb"]; }), "No gains logged this week yet.");
    out.lost = link("weights", "Lost weight", lost, "No lamb lost weight at its last weigh-in (last 14 days).");
    return out;
  }
  // body of the bottom-bar Today (and Show Lambs Today): every part, in the order picked
  var bodyMode = "all";
  window.gscTodayBody = function (C, ctx) {
    var X = slExtraCards(ctx.y, ctx.d), W = weeklyHTML();
    var map = { next: C.next ? { html: C.next } : null, due: { tile: true, html: C.due }, adg: { tile: true, html: C.adg }, recent: { html: C.recent }, weekly: W ? { html: W } : null };
    Object.keys(X).forEach(function (k) { map[k] = X[k]; });
    var items = tcOrder("sl").filter(function (k) { return tcOn("sl", k); }).map(function (k) { return map[k]; });
    // v166: a section with nothing in it stays off the screen
    var b = items.length ? layout(items) : "", h = b ? (bodyMode === "all" ? '<div class="gt-sec" style="border-top:0;margin-top:4px;padding-top:0">Show Lambs</div>' : "") + b : "";
    if (!b && bodyMode !== "all") h = '<div class="gt-empty">' + (items.length ? "Nothing to show yet." : "All Show Lambs snapshots are turned off in Show Lambs Settings.") + "</div>";
    if (bodyMode === "all") h += herdHTML(true) + farmsHTML(false); if (!h) h = '<div class="gt-empty">Nothing to show yet. Add lambs or a show and it will show up here.</div>';
    return h;
  };
  function weeklyHTML() {
    if (!N()) return "";
    var n = N(), y = n.curYear(), d = n.yearData(y), now = new Date(); now.setHours(12, 0, 0, 0);
    var ws = new Date(now.getTime() - now.getDay() * DAY), we = new Date(ws.getTime() + 6 * DAY), iso = function (x) { return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); };
    var a = iso(ws), b = iso(we), lambs = n.barnSheep(d), weighed = 0, gains = [], flags = 0;
    lambs.forEach(function (s) {
      var w = n.wts(d, s.id), inW = w.filter(function (p) { return p.date >= a && p.date <= b; }), before = w.filter(function (p) { return p.date < a; });
      if (inW.length) { weighed++; var last = inW[inW.length - 1], prev = before[before.length - 1]; if (prev) { var g = last.w - prev.w; gains.push(g); if (g < 0) flags++; } }
      else if (!(window.gscWeighOff && window.gscWeighOff(y, s.id))) { var l = w[w.length - 1]; if (!l || (now.getTime() - l.t) / DAY >= 10) flags++; }
    });
    if (!lambs.length) return "";
    var avg = gains.length ? gains.reduce(function (p, c) { return p + c; }, 0) / gains.length : null;
    return '<div class="gt-card" data-sgo="weekly"><div style="display:flex;justify-content:space-between;align-items:center"><span class="k">Weekly Report · ' + fmtD(a) + "–" + fmtD(b) + '</span><span style="font-size:12.5px;font-weight:700;color:' + GOLDD + '">Open ›</span></div>' +
      '<div class="gt-tiles" style="margin-top:8px"><div><div class="s" style="font-size:12px;color:' + SOFT + '">Lambs weighed</div><div style="font-weight:700;font-size:20px">' + weighed + " of " + lambs.length + '</div></div><div><div class="s" style="font-size:12px;color:' + SOFT + '">Avg gain · Needs attention</div><div style="font-weight:700;font-size:20px">' + (avg == null ? "—" : (avg >= 0 ? "+" : "") + avg.toFixed(1) + " lb") + " · " + flags + "</div></div></div></div>";
  }
  function farmsHTML(full) {
    var list = lsGet("sheepwrld:otherfarms") || [], cur = "";
    try { cur = JSON.parse(localStorage.getItem("pcl:gx:ofcur") || '""'); } catch (e) {}
    var h = full ? '<div class="gt-ttl">Farms</div>' : '<div class="gt-sec">Other Farms</div>';
    if (!list.length && !full) return "";
    if (!list.length) return h + '<div class="gt-empty">No farms yet.</div>' + (full ? '<button type="button" class="gt-farm" data-fadd="1"><b>+ Add Farm</b></button>' : "");
    list.forEach(function (f) {
      var dd = lsGet("sheepwrld:of:" + f.id) || {}, n = (dd.roster || dd.lambs || []).length;
      h += '<button type="button" class="gt-farm" data-farm="' + esc(f.id) + '">' + (dd.logo ? '<img alt="" src="' + esc(dd.logo) + '">' : "") + "<b>" + esc(f.name || "Unnamed farm") + "</b>" + (f.id === cur && full ? '<span style="color:' + GOLDD + ';font-weight:700;font-size:13px">Open</span>' : '<span style="color:' + GOLDD + ';font-size:18px">›</span>') + "</button>";
    });
    if (full) h += '<button type="button" class="gt-farm" data-fadd="1" style="justify-content:center"><b style="flex:0 1 auto;color:' + GOLDD + '">+ Add Farm</b></button>';
    return h;
  }
  // extra sections on the bottom-bar Today (navbar.js calls these)

  // ---------- part panels ----------
  function setPT(p) {
    var de = document.documentElement, box = document.getElementById("gsc-pt");
    if (!p) { de.classList.remove("gsc-pt"); de.classList.remove("gsc-ptf"); if (box) box.remove(); return; }
    var host = p.te.parentNode;
    if (p.r === "otherfarms") { if (host.id !== "gsc-ofhost") host.id = "gsc-ofhost"; de.classList.add("gsc-ptf"); de.classList.remove("gsc-pt"); }
    else { de.classList.add("gsc-pt"); de.classList.remove("gsc-ptf"); }
    if (!box) { box = mk("div", "gsc-pt"); box.addEventListener("click", ptClick); }
    if (box.parentNode !== host) host.insertBefore(box, p.te.nextSibling);
    var h = "";
    if (p.id === "__farms") h = farmsHTML(true);
    else if (p.r === "herd") { var now = new Date(), n = N(); h = '<div class="gt-day">' + n.DOW[now.getDay()] + ", " + n.MON[now.getMonth()] + " " + now.getDate() + '</div><div class="gt-ttl">Herd Summary</div>' + herdHTML(false); }
    else h = slPanel();
    if (box.__h !== h) { box.innerHTML = h; box.__h = h; }
  }
  function slPanel() {
    // the bottom-bar Today's Show Lambs part, built by navbar.js, plus the Weekly Report card
    var n = N(); if (!n) return "";
    bodyMode = "sl";
    var tmp = document.getElementById("gsc-today"), had = !!tmp, h = "";
    try {
      // build into a scratch box so the real Today is untouched
      var scratch = mk("div"); scratch.id = "gsc-today"; scratch.style.display = "none";
      if (had) tmp.id = "gsc-today-keep";
      var body = document.querySelector(".gx-body"); body.parentNode.insertBefore(scratch, body);
      window.gscRenderToday && window.gscRenderToday();
      h = scratch.innerHTML; scratch.remove();
    } finally { if (had) tmp.id = "gsc-today"; bodyMode = "all"; }
    return h.replace('<div class="gt-ttl">Today</div>', '<div class="gt-ttl">Show Lambs Summary</div>');
  }
  function ptClick(e) {
    var t = e.target.closest("[data-go],[data-act],[data-hgo],[data-sgo],[data-farm],[data-fadd]"); if (!t) return;
    var r = root(), te = tabsEl();
    if (t.hasAttribute("data-farm")) { pickFarm(t.getAttribute("data-farm")); return; }
    if (t.hasAttribute("data-fadd")) { var ab = [].slice.call(document.querySelectorAll(".gx-hdr button, header button")).filter(function (b) { return /Add Farm/.test(b.textContent); })[0]; if (ab) ab.click(); return; }
    if (t.hasAttribute("data-sgo")) { goItem(r, te, t.getAttribute("data-sgo")); return; }
    if (t.hasAttribute("data-hgo")) { goItem(r, te, t.getAttribute("data-hgo")); return; }
    // Show Lambs tiles: same targets as the bottom-bar Today
    virt[r] = null; setPT(null);
    var box = document.getElementById("gsc-today");
    if (N() && N().todayClick) {
      // todayClick reads its lists from #gsc-today; rebuild them there first
      window.gscRenderToday && window.gscRenderToday();
      var k = t.getAttribute("data-go"), a = t.getAttribute("data-act");
      var fake = box && (k ? box.querySelector('[data-go="' + k + '"]') : box.querySelector('[data-act="' + a + '"]'));
      if (fake) N().todayClick({ target: fake });
    }
  }
  function pickFarm(id) {
    var sel = document.querySelector('select[aria-label="Farm"]');
    virt.otherfarms = null; draw();
    if (sel && sel.value !== id) {
      var set = Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, "value").set;
      set.call(sel, id); sel.dispatchEvent(new Event("change", { bubbles: true }));
    }
    setTimeout(function () { var te = tabsEl(), last = lastGet("otherfarms", "lambs") || "roster"; var b = te && te.querySelector(':scope > button[data-tab="' + last + '"]'); if (b) b.click(); draw(); }, 80);
  }
  // bottom-bar Today: Herd / Farms parts are tappable too
  document.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest("#gsc-today [data-hgo],#gsc-today [data-sgo],#gsc-today [data-farm]"); if (!t) return;
    e.stopPropagation();
    var go = t.getAttribute("data-hgo"), sg = t.getAttribute("data-sgo"), fm = t.getAttribute("data-farm");
    window.gscShowToday && window.gscShowToday(false);
    var r = go ? "herd" : sg ? "showbarn" : "otherfarms";
    N() && N().goRoot(r);
    setTimeout(function () { if (fm) pickFarm(fm); else goItem(r, tabsEl(), go || sg); }, 90);
  }, true);

  // ---------- Today snapshot switches card (in each part's Settings) ----------
  function drawTcSet() {
    var r = root(), te = tabsEl(), body = document.querySelector(".gx-body"), box = document.getElementById("gsc-tcset");
    var cur = te ? activeTab(te) : null, part = r === "showbarn" && cur === "years" ? "sl" : r === "herd" && cur === "hsettings" ? "herd" : null;
    if (!part || isSM() || inBarToday() || virt[r]) { if (box) box.remove(); return; }
    if (!box) {
      box = mk("div", "gsc-tcset");
      box.addEventListener("click", function (e) { if (e.target.closest("button[data-tcmv]")) { e.preventDefault(); tcMv = !tcMv; box.classList.toggle("mvon", tcMv); box.__h = ""; drawTcSet(); return; } var b = e.target.closest("button[data-mv]"); if (!b) return; e.preventDefault(); tcMove(b.getAttribute("data-p"), b.getAttribute("data-k"), +b.getAttribute("data-mv")); box.__h = ""; drawTcSet(); });
      box.addEventListener("change", function (e) { var i = e.target; if (!i || !i.hasAttribute("data-tc")) return; var p = i.getAttribute("data-p"), k = i.getAttribute("data-tc"), c = lsGet(TC_K) || {}; c[p] = c[p] || {}; if (i.checked) delete c[p][k]; else c[p][k] = false; lsSet(TC_K, c); box.__h = ""; drawTcSet(); });
      // v153: every section folds open/closed; remembered on this phone
      box.addEventListener("toggle", function (e) { var d = e.target; if (!d || !d.hasAttribute || !d.hasAttribute("data-fold")) return; var o = tcFold(), k = d.getAttribute("data-fold"); if (o[k] === d.open) return; o[k] = d.open; try { localStorage.setItem(TCF_K, JSON.stringify(o)); } catch (x) {} }, true); // v156: no redraw here (a redraw fires toggle again and looped)
    }
    // sits right after the Weigh-in Reminders card (which keeps its spot right under the tabs)
    var ws = document.getElementById("gsc-weighset"), prev = ws && ws.parentNode === te.parentNode ? ws : te;
    if (box.parentNode !== te.parentNode || box.previousSibling !== prev) te.parentNode.insertBefore(box, prev.nextSibling);
    // v153: both Show Lambs and Herd snapshots show in either Settings; this part's list comes first
    var parts = part === "sl" ? ["sl", "herd"] : ["herd", "sl"], fo = tcFold();
    var sec = function (p) {
      var lab = {}; TC[p].forEach(function (x) { lab[x[0]] = x[1]; });
      var ord = tcOrder(p), on = ord.filter(function (k) { return tcOn(p, k); }).length, key = "p:" + p, open = fo[key] != null ? fo[key] : p === part;
      return '<details class="tcs" data-fold="' + key + '"' + (open ? " open" : "") + '><summary><span>' + (p === "sl" ? "Show Lambs" : "Herd") + ' Today</span><em>' + on + " of " + ord.length + " on</em></summary>" +
        ord.map(function (k, i) { return '<div class="tcr"><label><input type="checkbox" data-p="' + p + '" data-tc="' + k + '"' + (tcOn(p, k) ? " checked" : "") + "><span>" + esc(lab[k]) + '</span></label><button type="button" data-p="' + p + '" data-k="' + k + '" data-mv="-1"' + (i === 0 ? " disabled" : "") + ' aria-label="Move up">↑</button><button type="button" data-p="' + p + '" data-k="' + k + '" data-mv="1"' + (i === ord.length - 1 ? " disabled" : "") + ' aria-label="Move down">↓</button></div>'; }).join("") + "</details>";
    };
    var all = fo.card == null ? true : fo.card;
    var h = '<details class="tcc" data-fold="card"' + (all ? " open" : "") + '><summary><h3>Today Snapshots</h3></summary><p>Check what shows on Today (the Today button at the bottom and each part\'s Today). Tap a section to open or close it. Tap Reorder to change the order.</p><div class="tc-rb"><button type="button" data-tcmv="1">' + (tcMv ? "Done" : "Reorder") + "</button></div>" + parts.map(sec).join("") + "</details>";
    if (box.__h !== h) { box.innerHTML = h; box.__h = h; }
  }
  var tcMv = false; // v164: arrows show only after Reorder is tapped
  var TCF_K = "gx:tcfold";
  function tcFold() { try { return JSON.parse(localStorage.getItem(TCF_K) || "{}") || {}; } catch (e) { return {}; } }

  // ---------- "Overall" switch next to every Placing box ----------
  function labelText(inp) {
    var el = inp;
    for (var n = 0; n < 3; n++) { var p = el.parentElement; if (!p) break; var c = p.firstElementChild; if (c && c !== el && !c.contains(inp) && !/^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(c.tagName)) { var t = (c.textContent || "").trim(); if (t && t.length < 30) return t; } el = p; }
    return "";
  }
  function setVal(inp, v) { var s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set; s.call(inp, v); inp.dispatchEvent(new Event("input", { bubbles: true })); }
  function drawOverall() {
    [].forEach.call(document.querySelectorAll(".gx-body input[type=text], .gx-body input:not([type]), .gx-v90-pop input:not([type]), .gx-v90-pop input[type=text]"), function (inp) {
      if (!/^placing$/i.test(labelText(inp))) return;
      var b = inp.__gscOvr;
      if (!b) {
        b = mk("button"); b.type = "button"; b.className = "gsc-ovr"; b.textContent = "Overall"; inp.__gscOvr = b;
        b.addEventListener("click", function (e) {
          e.preventDefault(); e.stopPropagation();
          var v = inp.value || "", on = /\boverall\b/i.test(v);
          setVal(inp, on ? v.replace(/\s*\boverall\b/ig, "").trim() : (v.trim() + " Overall").trim());
          drawOverall();
        });
      }
      if (b.previousSibling !== inp) inp.parentNode.insertBefore(b, inp.nextSibling);
      var on = /\boverall\b/i.test(inp.value || "");
      if (b.classList.contains("on") !== on) b.classList.toggle("on", on);
    });
  }
  document.addEventListener("input", function (e) { if (e.target && e.target.__gscOvr) drawOverall(); }, true);

  // ---------- keep in step ----------
  var pend = false;
  function tick() { pend = false; try { draw(); drawTcSet(); drawOverall(); } catch (e) { if (window.console) console.warn("groups", e); } }
  function schedule() { if (pend) return; pend = true; requestAnimationFrame(tick); }
  // a real tab tapped anywhere (search result, Today tile, tour) closes the part panel
  document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest(".gx-tabs > button[data-tab], .gx-rootbar button[data-root], #gsc-nav button"); if (b) { virt[root()] = null; if (b.closest("#gsc-nav")) { virt = {}; setTimeout(schedule, 250); setTimeout(schedule, 600); } openMenu = false; schedule(); } }, true);
  function start() {
    tick();
    new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++) { var t = ms[i].target; if (t && t.closest && (t.closest("#gsc-gp") || t.closest("#gsc-pt") || t.closest("#gsc-tcset") || t.closest("#gsc-gpm"))) continue; schedule(); return; }
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["style"] });
    // leaving the bottom-bar Today only flips a class on <html>; redraw when it does
    new MutationObserver(schedule).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    window.addEventListener("storage", schedule);
  }
  window.gscGroups = { groupsFor: groupsFor, draw: schedule, rankOf: rankOf, herdSnaps: herdSnaps };
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
})();
