/* v95: Settings > "Check for Updates" — shows the app version and loads the newest one on tap */
(function () {
  var PFX = "petry-app-v";
  function verOf(name) { var m = new RegExp(PFX + "(\\d+)").exec(name || ""); return m ? +m[1] : 0; }
  function current() {
    if (!window.caches) return Promise.resolve(0);
    return caches.keys().then(function (ks) { var v = 0; ks.forEach(function (k) { v = Math.max(v, verOf(k)); }); return v; }).catch(function () { return 0; });
  }
  function latest() {
    return fetch("./sw.js?t=" + Date.now(), { cache: "no-store" }).then(function (r) { return r.text(); }).then(function (t) { return verOf(t); });
  }
  function hardReload() {
    var jobs = [];
    if (window.caches) jobs.push(caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { return caches.delete(k); })); }));
    if (navigator.serviceWorker) jobs.push(navigator.serviceWorker.getRegistrations().then(function (rs) { return Promise.all(rs.map(function (r) { return r.unregister(); })); }));
    Promise.all(jobs).catch(function () {}).then(function () { location.replace(location.pathname + "?u=" + Date.now()); });
  }
  function build() {
    var c = document.createElement("div");
    c.id = "gsc-upd";
    c.style.cssText = "background:#fff;border:1px solid #D3D6DA;border-radius:16px;padding:14px 16px;margin:0 0 14px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;";
    c.innerHTML = '<div style="min-width:0"><div style="font-weight:700;color:#111;font-size:15px">App Version</div>' +
      '<div id="gsc-upd-msg" style="font-size:12px;color:#6B7079;margin-top:2px">Checking…</div></div>' +
      '<button type="button" id="gsc-upd-btn" style="font:600 14px -apple-system,BlinkMacSystemFont,\'Segoe UI\',Roboto,sans-serif;color:#111;background:linear-gradient(180deg,#F4F5F7,#AEB3BA);border:0;border-radius:999px;padding:10px 18px;white-space:nowrap;cursor:pointer">Check for Updates</button>';
    var msg = c.querySelector("#gsc-upd-msg"), btn = c.querySelector("#gsc-upd-btn");
    current().then(function (v) { msg.textContent = v ? "You’re on v" + v : "Version unknown"; });
    btn.addEventListener("click", function () {
      btn.disabled = true; msg.textContent = "Checking for a new version…";
      Promise.all([current(), latest()]).then(function (r) {
        var cur = r[0], neu = r[1];
        if (neu && neu > cur) { msg.textContent = "Updating to v" + neu + "…"; hardReload(); return; }
        msg.textContent = "You’re on the newest version" + (neu ? " (v" + neu + ")" : "") + ". A change can take 1–2 minutes to go live; check again shortly.";
        btn.disabled = false;
      }).catch(function () { msg.textContent = "Couldn’t check — no internet?"; btn.disabled = false; });
    });
    return c;
  }
  function place() {
    var have = document.getElementById("gsc-upd");
    var nb = document.querySelector('#gsc-nav button[data-k="settings"]');
    if (!nb || !nb.classList.contains("on")) { if (have) have.remove(); return; }
    if (have && have.isConnected) return;
    var tabs = document.querySelector(".gx-body .gx-tabs"), body = document.querySelector(".gx-body");
    if (tabs && tabs.parentNode) tabs.parentNode.insertBefore(build(), tabs.nextSibling); else if (body) body.insertBefore(build(), body.firstChild);
  }
  var t = null;
  new MutationObserver(function () { if (t) return; t = setTimeout(function () { t = null; place(); }, 120); })
    .observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["style", "class"] });
})();
