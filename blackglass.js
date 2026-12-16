// blackglass.js — v164 the black glass look. LOOKS ONLY: it never reads or writes records.
//
// How it works: every color the app draws with (white cards, dark text, silver outlines) is turned
// into its black glass match as the screen is drawn, so old screens and new ones both come out right.
// Barn rules (Ian, Dec 2026): glass ONLY on the bottom bar, top bar, menus and the space behind pop-ups.
// Anything read or typed in sits on a SOLID panel. Words are white or light silver (#D0D5DC) at 7:1 or better.
// Buttons 44 px or taller, no words under 12 px.
//   * React screens: window.gscSkinWrap sits on createElement (bundle.js) and re-colors the style object.
//   * Plain-HTML screens (navbar.js, groups.js, expage.js ...): blackglass.css, plus the cssText hook below.
// PDFs, Excel files and printing don't come through here, so they are unchanged.
// To go back to the old look: remove blackglass.js and blackglass.css from index.html.
(function () {
  "use strict";
  var INK = "#111111", memo = {};
  function parse(c) {
    c = String(c).trim().toLowerCase();
    var m = /^#([0-9a-f]{3})$/.exec(c);
    if (m) return [parseInt(m[1][0] + m[1][0], 16), parseInt(m[1][1] + m[1][1], 16), parseInt(m[1][2] + m[1][2], 16), 1];
    m = /^#([0-9a-f]{6})$/.exec(c);
    if (m) return [parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4, 6), 16), 1];
    m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,\/]+([\d.]+))?/.exec(c);
    if (m) return [+m[1], +m[2], +m[3], m[4] == null ? 1 : +m[4]];
    if (c === "white") return [255, 255, 255, 1]; if (c === "black") return [0, 0, 0, 1];
    return null;
  }
  function lum(c) { return (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255; }
  function sat(c) { return Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]); }
  function hue(c) {
    var r = c[0], g = c[1], b = c[2], mx = Math.max(r, g, b), d = mx - Math.min(r, g, b); if (!d) return 0;
    var h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; return h < 0 ? h + 360 : h;
  }
  function lift(c, to) { var i = 0, k = c.slice(0, 3); while (lum(k) < to && i++ < 24) k = k.map(function (v) { return v + (255 - v) * 0.1; }); return "rgb(" + k.map(Math.round).join(", ") + ")"; }
  function rl(c) { var f = c.slice(0, 3).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; }
  function ratio(a, b) { var x = rl(a), y = rl(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  // Petry: "gold" here means Petry's silver accent (cool grays like #7A8089 and #C9CDD3)
  function isGold(c) { var h = hue(c), s = sat(c), l = lum(c); return s >= 8 && s <= 24 && h >= 205 && h <= 228 && l >= 0.28 && l < 0.86; }
  function text(v) {
    var k = "t" + v; if (memo[k] !== undefined) return memo[k];
    var c = parse(v), o = v;
    if (c && c[3] > 0.3) {
      var l = lum(c), s = sat(c), h = hue(c);
      if (isGold(c)) o = "#D0D5DC";
      else if (s <= 36 || (l < 0.2 && s < 60)) o = l < 0.24 ? "#F5F6F8" : l < 0.86 ? "#DADDE2" : v;
      else if (s > 160) o = l < 0.74 ? lift(c, 0.74) : v; // chart line colors keep their own color
      else if (isGold(c)) o = l < 0.76 ? "#D0D5DC" : v;
      else if (h < 34 || h > 335) o = l < 0.76 ? "#FFBBB0" : v;
      else if (h > 80 && h < 170) o = l < 0.76 ? "#A5EBB6" : v;
      else o = l < 0.7 ? lift(c, 0.78) : v;
    }
    return (memo[k] = o);
  }
  function tint(c, a) { var h = hue(c); return h < 25 || h > 335 ? "#3D1F1C" : h < 70 ? "#33363B" : h < 170 ? "#1B3322" : "#1B2B40"; }
  function line(v) {
    var c = parse(v); if (!c || c[3] < 0.3) return v;
    var h = hue(c), s = sat(c);
    if (s > 160) return "rgba(255,255,255,.26)";
    if (s > 30 && (h < 25 || h > 335)) return "rgba(255,150,138,.5)";
    if (s > 30 && h > 80 && h < 170) return "rgba(120,220,150,.45)";
    return lum(c) > 0.86 ? "rgba(255,255,255,.14)" : "rgba(255,255,255,.26)";
  }
  var COL = /#[0-9a-f]{6}\b|#[0-9a-f]{3}\b|rgba?\([^)]*\)/gi;
  function lines(v) { return String(v).replace(COL, line); }
  // what kind of surface is this background?
  function surface(v, tag, st) {
    v = String(v);
    var cs = v.match(COL);
    if (/gradient\(/i.test(v)) {
      if (!cs) return null;
      var a = parse(cs[0]); if (/transparent/.test(v) || !a) return { kind: "rule", bg: v.replace(COL, "rgba(255,255,255,.22)") };
      return isGold(a) || (lum(a) > 0.86 && sat(a) < 12 && cs.length > 1) ? { kind: "gold" } : { kind: "accent", bg: v };
    }
    var c = cs && parse(cs[0]) || parse(v); if (!c || c[3] < 0.5) return null;
    var l = lum(c), s = sat(c), btn = tag === "button" || tag === "label" || tag === "a", fld = tag === "input" || tag === "select" || tag === "textarea";
    if (l > 0.8) {
      if (s > 18 && !(isGold(c) && l > 0.93)) return { kind: "tint", bg: tint(c, isGold(c) ? 0.2 : 0.17) };
      if (fld) return { kind: "field" }; if (btn) return { kind: "chip" };
      if (st.position === "fixed" || st.position === "absolute" || (st.maxWidth && st.border && tag === "div")) return { kind: "sheet" };
      if (st.border && l > 0.97) return { kind: "card" };
      return { kind: "well" };
    }
    if (l < 0.2 && c[3] < 0.95) return st.position === "fixed" ? { kind: "veil" } : null;
    if (l < 0.2 && s < 70) return fld || btn ? { kind: "ink" } : st.position === "fixed" ? { kind: "sheet" } : { kind: "page" };
    if (isGold(c)) return { kind: "gold" };
    if (!st.color) return { kind: "accent", bg: l < 0.35 ? lift(c, 0.42) : v };
    var t = parse(st.color), k = c.slice(0, 3), i = 0; // words on a colored button: darken the button until they read 7:1
    if (t && lum(t) > 0.6) while (ratio(t, k) < 7 && i++ < 30) k = k.map(function (x) { return x * 0.93; });
    return { kind: "accent", bg: "rgb(" + k.map(Math.round).join(", ") + ")" };
  }
  function bebas(f) { return /Playfair|Cormorant|Georgia/i.test(f); }
  function skin(tag, st) {
    var o = {}, k, v, bg = st.background !== undefined ? st.background : st.backgroundColor, sf = bg == null || bg === "" ? null : surface(bg, tag, st), kind = sf && sf.kind;
    var solid = kind === "gold" || kind === "accent";
    for (k in st) {
      v = st[k];
      if (v == null || v === "") { o[k] = v; continue; }
      if (k === "background" || k === "backgroundColor") { if (!sf) o[k] = v; else if (sf.bg) o[k] = sf.bg; }
      else if (k === "color") o[k] = kind === "gold" ? INK : kind === "accent" ? v : text(v);
      else if (/^border(Top|Right|Bottom|Left)?(Color)?$/.test(k) && typeof v === "string") o[k] = solid ? v : lines(v);
      else if (k === "boxShadow") { if (kind !== "gold" && kind !== "card" && kind !== "sheet") o[k] = v; }
      else if (k === "fontFamily") { if (!bebas(v)) o[k] = v; }
      else if (k === "fill" || k === "stroke") o[k] = text(v);
      else if (k === "fontSize" && parseFloat(v) < 12 && /^[\d.]+(px)?$/.test(v)) o[k] = 12;
      else if (k === "opacity" && +v > 0.2 && +v < 0.6) o[k] = 0.6;
      else o[k] = v;
    }
    return { st: o, kind: kind, h: st.fontFamily && bebas(st.fontFamily) && !st.padding };
  }
  function svgColor(v, key) { var c = parse(v); if (!c) return v; var l = lum(c); return l > 0.86 && sat(c) < 24 && key === "stroke" ? "rgba(255,255,255,.16)" : sat(c) > 100 ? (l < 0.45 ? lift(c, 0.45) : v) : text(v); }
  var SVG = /^(svg|line|path|text|tspan|rect|circle|polyline|polygon|g)$/;
  function props(tag, p) {
    if (!p || typeof tag !== "string") return p;
    var n = p, r;
    if (p.style && typeof p.style === "object") {
      r = skin(tag, p.style); n = Object.assign({}, p, { style: r.st });
      if (r.kind) n["data-gk"] = r.kind; if (r.h) n["data-gh"] = "1";
    }
    if (SVG.test(tag) && (p.stroke || p.fill)) {
      if (n === p) n = Object.assign({}, p);
      if (typeof p.stroke === "string") n.stroke = svgColor(p.stroke, "stroke");
      if (typeof p.fill === "string" && !/lucide/.test(p.className || "")) n.fill = svgColor(p.fill, "fill");
    }
    return n;
  }
  window.gscSkinWrap = function (make) {
    return function (type, p) {
      if (typeof type !== "string" || !p) return make.apply(this, arguments);
      var a = [].slice.call(arguments); try { a[1] = props(type, p); } catch (e) { a[1] = p; }
      return make.apply(this, a);
    };
  };
  // pop-ups built by hand set their look with style.cssText
  var d = Object.getOwnPropertyDescriptor(CSSStyleDeclaration.prototype, "cssText");
  if (d && d.set) Object.defineProperty(CSSStyleDeclaration.prototype, "cssText", {
    configurable: true, enumerable: d.enumerable, get: d.get,
    set: function (v) { try { v = cssText(v); } catch (e) {} d.set.call(this, v); }
  });
  function cssText(v) {
    if (!v || !/#|rgb/.test(v)) return v;
    var st = {}, out = "";
    String(v).split(/;(?![^(]*\))/).forEach(function (x) { var i = x.indexOf(":"); if (i > 0) st[x.slice(0, i).trim().replace(/-([a-z])/g, function (_, c) { return c.toUpperCase(); })] = x.slice(i + 1).trim(); });
    var r = skin(/cursor/.test(v) || /999px/.test(v) ? "button" : "div", st), G = {
      gold: "linear-gradient(180deg,#F4F5F7,#A0A6AE)", chip: "#303034", ink: "#34373C", card: "#19191B", well: "#232326", field: "#2A2A2E", page: "#000", sheet: "#1C1C1F", veil: "rgba(0,0,0,.62)" };
    if (r.kind && G[r.kind]) r.st.background = G[r.kind];
    if (parseFloat(r.st.fontSize) < 12) r.st.fontSize = "12px";
    for (var k in r.st) out += k.replace(/[A-Z]/g, function (c) { return "-" + c.toLowerCase(); }) + ":" + r.st[k] + ";";
    return out;
  }
  window.gscSkin = { text: text, line: lines, surface: surface, skin: skin, cssText: cssText };
})();
