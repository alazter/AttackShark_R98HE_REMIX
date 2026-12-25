/* Sanitized build UI extras (Attack Shark Driver v4 3.2.20):
 *  1. Light/dark theme switch in the top bar (choice saved in localStorage "sx-theme").
 *     Dark mode recolours only NEUTRAL colours (white/grey/black) of inline styles, stylesheet
 *     rules and small SVG icons. Saturated colours (accents, warnings, RGB/LED colours) are never
 *     touched, and the on-screen keyboard (where LED colours are painted) is excluded entirely.
 *  2. Country flags in the language selector.
 *  3. The floating AI bubble is hidden (CSS) and an "AI Assistant" entry is added to the "More" page.
 * Runs in the renderer; it does not call Node, the network or the device.
 */
(() => {
  "use strict";
  const doc = document, root = doc.documentElement;
  const LS_THEME = "sx-theme";
  const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  let theme = lsGet(LS_THEME) === "dark" ? "dark" : "light";
  root.setAttribute("data-sx-theme", theme);

  /* ------------------------------------------------------------------ colours */
  const NAMED = { white: [255, 255, 255], black: [0, 0, 0] };
  function parseColor(s) {
    if (!s) return null; s = String(s).trim().toLowerCase(); let m;
    if ((m = s.match(/^#([0-9a-f]{3,8})$/))) {
      let h = m[1]; if (h.length <= 4) h = [...h].map((c) => c + c).join("");
      if (h.length !== 6 && h.length !== 8) return null;
      return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1];
    }
    if ((m = s.match(/^rgba?\(([^)]+)\)$/))) {
      const p = m[1].split(/[\s,/]+/).filter(Boolean); if (p.length < 3) return null;
      const a = p[3] === undefined ? 1 : p[3].endsWith("%") ? parseFloat(p[3]) / 100 : +p[3];
      return [+p[0], +p[1], +p[2], a];
    }
    if (NAMED[s]) return [...NAMED[s], 1];
    return null;
  }
  const fmt = ([r, g, b, a]) => (a >= 1 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${+a.toFixed(3)})`);
  const isNeutral = (c) => Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]) <= 26;
  const lightness = (c) => (Math.max(c[0], c[1], c[2]) + Math.min(c[0], c[1], c[2])) / 510;
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  const gray = (L, a) => { const v = L * 255; return [clamp(v), clamp(v + 1), clamp(v + 4), a]; }; // slightly cool dark greys

  // Dark palette (cool slate). Both the vendor's light surfaces AND its own olive/grey dark
  // surfaces are mapped onto it, so the whole window shares one set of tones.
  const PAL = {
    page: [14, 16, 21], card: [22, 26, 34], soft: [30, 35, 46], strong: [40, 47, 61], panel: [27, 32, 42], panelHi: [37, 44, 57],
    text: [230, 233, 240], muted: [146, 156, 175], line: [39, 45, 58],
  };
  const tone = (rgb, a) => [rgb[0], rgb[1], rgb[2], a];
  function mapBg(c) {
    if (!isNeutral(c)) return null; const L = lightness(c);
    if (L < 0.06) return null;                               // true black stays black
    if (L < 0.20) return tone(PAL.panel, c[3]);              // vendor dark panels (#2b2b2b..#333)
    if (L < 0.29) return tone(PAL.panel, c[3]);              // #3e3e34 / #3e3e3e / #464646
    if (L < 0.50) return tone(PAL.panelHi, c[3]);            // #5e5e5e / #606060
    if (L > 0.985) return tone(PAL.card, c[3]);              // white cards
    if (L >= 0.955) return tone(PAL.page, c[3]);             // page background
    if (L >= 0.85) return tone(PAL.soft, c[3]);              // light greys (buttons, chips)
    return tone(PAL.strong, c[3]);                           // mid greys
  }
  function mapText(c) { if (!isNeutral(c)) return null; const L = lightness(c); if (L >= 0.55) return null; return tone(L < 0.32 ? PAL.text : PAL.muted, c[3]); }
  function mapBorder(c) { if (!isNeutral(c)) return null; const L = lightness(c); if (L < 0.6) return null; return tone(PAL.line, c[3]); }

  const KIND = {
    "background-color": "bg",
    color: "text", "caret-color": "text", "-webkit-text-fill-color": "text", fill: "text", stroke: "text",
    "border-top-color": "border", "border-right-color": "border", "border-bottom-color": "border", "border-left-color": "border", "outline-color": "border",
  };
  // "Lighten" mode: used only inside the sidebar and the welcome screen while the LIGHT theme is
  // active (those areas are dark in the vendor design; the black logo needs a light surface).
  const lgray = (L, a) => { const v = L * 255; return [clamp(v), clamp(v), clamp(v + 2), a]; };
  function lightBg(c) { if (!isNeutral(c)) return null; const L = lightness(c); if (L >= 0.5) return null; return lgray(Math.min(1, Math.max(0.93, 0.955 + (L - 0.23))), c[3]); }
  function lightText(c) { if (!isNeutral(c)) return null; const L = lightness(c); if (L <= 0.6) return null; return lgray(0.16 + (1 - L) * 0.3, c[3]); }
  function lightBorder(c) { if (!isNeutral(c)) return null; const L = lightness(c); return L > 0.6 ? lgray(0.72, c[3]) : L < 0.4 ? lgray(0.86, c[3]) : null; }
  const MAPPERS = { dark: { bg: mapBg, text: mapText, border: mapBorder }, light: { bg: lightBg, text: lightText, border: lightBorder } };
  const mapValue = (kind, value, mode = "dark") => { const c = parseColor(value); if (!c) return null; const n = MAPPERS[mode][kind](c); return n ? fmt(n) : null; };
  const modeFor = (el) => (theme === "dark" ? "dark" : el.closest("[data-sx-light]") ? "light" : null);

  /* --------------------------------------------- exclusions (LED colours etc.) */
  // The on-screen keyboard: an ancestor that contains an "Esc" key and a much wider "Space" key.
  let kbAt = 0;
  function markKeyboards() {
    const t = Date.now(); if (t - kbAt < 1500) return; kbAt = t;
    const it = doc.evaluate("//*[normalize-space(text())='Esc']", doc.body, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
    for (let i = 0; i < it.snapshotLength; i++) {
      const esc = it.snapshotItem(i); if (esc.closest("[data-sx-kb]")) continue;
      const ew = esc.getBoundingClientRect().width || 1;
      let a = esc.parentElement;
      for (let d = 0; a && d < 10; d++, a = a.parentElement) {
        const sp = doc.evaluate(".//*[normalize-space(text())='Space']", a, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue;
        if (sp) { if (sp.getBoundingClientRect().width > ew * 3) a.setAttribute("data-sx-kb", ""); break; }
      }
    }
  }
  const KB_SVG = new WeakMap();
  function inKeyboardSvg(el) {
    if (!(el instanceof SVGElement)) return false;
    let root = el; while (root.ownerSVGElement) root = root.ownerSVGElement;
    if (root.__sxGeo) return true; // built by sx-kb.js
    const hit = KB_SVG.get(root), now = Date.now();
    if (hit && (hit.yes || now - hit.at < 3000)) return hit.yes;
    const yes = !!root.querySelector('g[id="#Escape"]'); KB_SVG.set(root, { yes, at: now });
    return yes;
  }
  const PICKER = /picker|saturation|hue-|swatch|colorful|color-palette/i;
  // every element under "from" (itself included) except the keyboard drawings, which are never recoloured
  function* elements(from) {
    if (from.nodeType !== 1 || inKeyboardSvg(from)) return;
    yield from;
    const w = doc.createTreeWalker(from, NodeFilter.SHOW_ELEMENT, { acceptNode: (n) => (n.tagName === "svg" && !n.ownerSVGElement && inKeyboardSvg(n) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
    const list = []; for (let n = w.nextNode(); n; n = w.nextNode()) list.push(n); // taken before any change
    yield* list;
  }
  function excluded(el) {
    if (inKeyboardSvg(el)) return true; // any keyboard drawing (all its states and tabs, hidden or not): cached per drawing
    // keyboard (LED colours), our switch, and the AI panel (own pastel background artwork)
    if (el.closest("[data-sx-kb], #sx-theme-switch, .Ai_Body, #floatAi, #sx-knob, .sx-keep, #sx-dialog, .sx-open-profiles, .sx-kb-look, #sx-light-badge, [data-sx-skin]")) return true;
    if (el.id && el.id.startsWith("__text__")) return true;   // vendor keyboard texts keep their colours
    const tag = el.tagName;
    if (tag === "IMG" || tag === "CANVAS" || tag === "VIDEO") return true;
    for (let a = el, d = 0; a && d < 6; d++, a = a.parentElement) {
      const cls = a.getAttribute && (a.getAttribute("class") || "");
      if (cls && PICKER.test(cls)) return true;
    }
    const st = el.getAttribute && el.getAttribute("style");
    return !!(st && /gradient/i.test(st));
  }
  // Colour actually painted behind an element (ancestors, overlapping layers and SVG shapes).
  const SHAPES = /^(rect|path|circle|ellipse|polygon)$/;
  function behind(el) {
    const r = el.getBoundingClientRect(); if (!r.width || !r.height) return null;
    const x = r.left + Math.min(r.width / 2, 16), y = r.top + r.height / 2;
    if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) return null;
    for (const n of doc.elementsFromPoint(x, y)) {
      if (n === el || n.id === "sx-theme-switch") continue;
      const cs = getComputedStyle(n); let c = null;
      if (n instanceof SVGElement && SHAPES.test(n.tagName)) {
        c = parseColor(cs.fill);
        const g = !c && /url\(/.test(cs.fill) && cs.fill.match(/#([^")\s]+)/);
        if (g) { const stop = doc.getElementById(g[1]) && doc.getElementById(g[1]).querySelector("stop"); if (stop) c = parseColor(getComputedStyle(stop).stopColor || stop.getAttribute("stop-color")); }
      }
      if (!c || c[3] <= 0.05) c = parseColor(cs.backgroundColor);
      if (c && c[3] > 0.05) return c;
    }
    return null;
  }
  const isLightAccent = (c) => !!c && !isNeutral(c) && lightness(c) > 0.5;
  function shapeFill(s) {
    const f = getComputedStyle(s).fill; let c = parseColor(f);
    const g = !c && /url\(/.test(f) && f.match(/#([^")\s]+)/);
    if (g) { const gr = doc.getElementById(g[1]); const stop = gr && gr.querySelector("stop"); if (stop) c = parseColor(getComputedStyle(stop).stopColor || stop.getAttribute("stop-color")); }
    return c && c[3] > 0.05 ? c : null;
  }
  // For SVG text: the shape painted underneath it inside the same SVG (these often have
  // pointer-events:none, so elementsFromPoint cannot see them).
  function svgBackdrop(el) {
    if (!(el instanceof SVGElement)) return null;
    let svg = el.ownerSVGElement; while (svg && svg.ownerSVGElement) svg = svg.ownerSVGElement;
    if (!svg) return null;
    const r = el.getBoundingClientRect(); if (!r.width) return null;
    const x = r.left + Math.min(r.width / 2, 16), y = r.top + r.height / 2;
    let found = null;
    for (const s of svg.querySelectorAll("rect,path,circle,ellipse,polygon")) {
      if (!(s.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)) break; // only shapes drawn before the text
      const b = s.getBoundingClientRect();
      if (x < b.left || x > b.right || y < b.top || y > b.bottom) continue;
      const c = shapeFill(s); if (c) found = c;
    }
    return found;
  }
  // Keep dark text on light saturated surfaces (e.g. the teal buttons / selected items).
  const onLightAccent = (el) => isLightAccent(svgBackdrop(el) || behind(el));

  /* contrast pass: light (inherited) text that ends up on a light accent surface -> dark text */
  const CFIX = "data-sx-c"; const CORIG = new WeakMap(); const CFIXED = new Set();
  const DARK_TEXT = "rgb(31, 33, 37)";
  function textLeaves() {
    // text of the HTML interface only: the keyboard drawings (tens of thousands of nodes) are never recoloured here,
    // and walking them made thousands of wrapper objects on every pass
    const out = new Set(), w = doc.createTreeWalker(doc.body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.nodeType === 1 ? (n.tagName === "svg" || n.tagName === "SCRIPT" || n.tagName === "STYLE" ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP)
        : n.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
    });
    for (let t = w.nextNode(); t; t = w.nextNode()) if (t.parentElement) out.add(t.parentElement);
    return out;
  }
  function contrastPass() {
    if (theme !== "dark") return;
    for (const el of CFIXED) {
      if (!el.isConnected) { CFIXED.delete(el); continue; }
      if (!onLightAccent(el)) { el.style.setProperty("color", CORIG.get(el) || ""); if (!CORIG.get(el)) el.style.removeProperty("color"); el.removeAttribute(CFIX); CFIXED.delete(el); }
    }
    for (const el of textLeaves()) {
      if (CFIXED.has(el) || el instanceof SVGElement || excluded(el)) continue;
      const r = el.getBoundingClientRect();
      if (!r.width || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) continue;
      const c = parseColor(getComputedStyle(el).color);
      if (!c || !isNeutral(c) || lightness(c) < 0.7) continue;
      if (!onLightAccent(el)) continue;
      CORIG.set(el, el.style.getPropertyValue("color")); el.style.setProperty("color", DARK_TEXT);
      el.setAttribute(CFIX, ""); CFIXED.add(el);
    }
  }
  function contrastRestore() {
    for (const el of CFIXED) { const o = CORIG.get(el); if (o) el.style.setProperty("color", o); else el.style.removeProperty("color"); el.removeAttribute(CFIX); }
    CFIXED.clear();
  }
  let lastContrast = 0, contrastTimer = 0;
  function scheduleContrast(delay = 0) {
    clearTimeout(contrastTimer);
    const wait = Math.max(delay, 1500 - (Date.now() - lastContrast));
    contrastTimer = setTimeout(() => { lastContrast = Date.now(); contrastPass(); }, wait);
  }

  /* -------------------------------------------------- inline styles + SVG attrs */
  const ORIG = new WeakMap();   // el -> { key: originalValue }   key = "s:<prop>" | "a:<attr>"
  const APPLIED = new WeakMap(); // el -> { key: valueWeSet }
  const TOUCHED = "data-sx-t";
  const STYLE_PROPS = Object.keys(KIND);

  function svgIconContext(el) {
    if (!(el instanceof SVGElement)) return null;
    if (el.tagName === "text" || el.tagName === "tspan") return "text";
    const svg = el.ownerSVGElement || (el.tagName === "svg" ? el : null);
    if (!svg) return null;
    const r = svg.getBoundingClientRect();
    return r.width <= 64 && r.height <= 64 ? "icon" : null;
  }

  function processEl(el) {
    if (!el.isConnected) return;
    const mode = modeFor(el); if (!mode || excluded(el)) return;
    const orig = ORIG.get(el) || {}, applied = APPLIED.get(el) || {};
    let changed = false;
    const st = el.style;
    if (st) for (const prop of STYLE_PROPS) {
      if (prop === "color" && el.hasAttribute(CFIX)) continue; // owned by the contrast pass
      const key = "s:" + prop, cur = st.getPropertyValue(prop);
      if (applied[key] !== undefined && cur === applied[key]) continue; // ours, unchanged
      if (applied[key] !== undefined) { delete applied[key]; delete orig[key]; } // app changed it
      if (!cur) continue;
      const kind = KIND[prop];
      if ((prop === "fill" || prop === "stroke") && !svgIconContext(el)) continue;
      const nv = mapValue(kind, cur, mode); if (!nv) continue;
      if (mode === "dark" && kind === "text" && onLightAccent(el)) continue; // expensive check only when we would recolour
      orig[key] = cur; orig[key + "!"] = st.getPropertyPriority(prop);
      st.setProperty(prop, nv, st.getPropertyPriority(prop));
      applied[key] = st.getPropertyValue(prop); changed = true;
    }
    if (el instanceof SVGElement && svgIconContext(el)) for (const attr of ["fill", "stroke"]) {
      const key = "a:" + attr, cur = el.getAttribute(attr);
      if (applied[key] !== undefined && cur === applied[key]) continue;
      if (applied[key] !== undefined) { delete applied[key]; delete orig[key]; }
      if (!cur) continue;
      const nv = mapValue("text", cur, mode); if (!nv) continue;
      if (mode === "dark" && (el.tagName === "text" || el.tagName === "tspan") && onLightAccent(el)) continue;
      orig[key] = cur; el.setAttribute(attr, nv); applied[key] = nv; changed = true;
    }
    // large light boxes drawn as SVG rectangles ("no key selected" and the like) are backgrounds
    if (mode === "dark" && el instanceof SVGElement && el.tagName === "rect" && !svgIconContext(el)) {
      const cur = el.getAttribute("fill");
      if (applied["a:fill"] === undefined || cur !== applied["a:fill"]) {
        delete applied["a:fill"]; delete orig["a:fill"];
        const c = parseColor(cur);
        if (c && c[3] >= 0.9 && isNeutral(c) && lightness(c) > 0.8 && +(el.getAttribute("fill-opacity") ?? 1) >= 0.9) {
          const box = el.getBoundingClientRect();
          if (box.width >= 80 && box.height >= 24) {
            const nv = fmt(tone(PAL.soft, 1));
            orig["a:fill"] = cur; el.setAttribute("fill", nv); applied["a:fill"] = nv; changed = true;
          }
        }
      }
    }
    if (changed) { ORIG.set(el, orig); APPLIED.set(el, applied); el.setAttribute(TOUCHED, ""); }
  }

  function restoreAll(scope = doc) {
    for (const el of scope.querySelectorAll("[" + TOUCHED + "]")) {
      const orig = ORIG.get(el), applied = APPLIED.get(el) || {};
      if (orig) for (const key of Object.keys(orig)) {
        if (key.endsWith("!")) continue;
        if (key.startsWith("s:")) {
          const prop = key.slice(2);
          if (el.style.getPropertyValue(prop) === applied[key]) el.style.setProperty(prop, orig[key], orig[key + "!"] || "");
        } else {
          const attr = key.slice(2);
          if (el.getAttribute(attr) === applied[key]) el.setAttribute(attr, orig[key]);
        }
      }
      ORIG.delete(el); APPLIED.delete(el); el.removeAttribute(TOUCHED);
    }
  }

  /* ------------------------------------------------------------ stylesheet rules */
  const RULE_LOG = []; const SEEN_RULES = new WeakSet();
  const COLOR_TOKEN = /#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|\bwhite\b|\bblack\b/g;
  function varKind(name) {
    if (/toastify/.test(name)) return null;
    if (/text|key-text|font-color/.test(name) || name === "--不重要字") return "text";
    if (/background|bg|button-confirm-background/.test(name)) return "bg";
    if (/border|scrollbar|cell-border|按下/.test(name)) return "border";
    return null;
  }
  function processRules(list) {
    for (const rule of list) {
      if (rule.cssRules && !rule.style) { processRules(rule.cssRules); continue; }
      if (!rule.style || SEEN_RULES.has(rule)) continue;
      SEEN_RULES.add(rule);
      const s = rule.style;
      for (let i = 0; i < s.length; i++) {
        const prop = s[i]; const kind = prop.startsWith("--") ? varKind(prop) : KIND[prop];
        if (!kind) continue;
        const val = s.getPropertyValue(prop); if (!val || /gradient/.test(val)) continue;
        const nv = val.replace(COLOR_TOKEN, (tok) => mapValue(kind, tok) || tok);
        if (nv !== val) RULE_LOG.push([s, prop, val, s.getPropertyPriority(prop), nv]);
      }
    }
  }
  function scanSheets() {
    for (const sh of doc.styleSheets) {
      try {
        if (sh.ownerNode && sh.ownerNode.id === "sx-flags") continue;
        if (sh.href && /(sanitized-ui|sx-features)\.css/.test(sh.href)) continue; // our own sheets already have explicit dark rules
        if (sh.href && /AiFloat/.test(sh.href)) continue;          // AI panel keeps its original light design
        processRules(sh.cssRules);
      } catch {}
    }
  }
  let rulesDone = 0; // rules of RULE_LOG already written in their dark form
  function applyRules(dark) { for (const [s, prop, val, pri, nv] of RULE_LOG) s.setProperty(prop, dark ? nv : val, pri); rulesDone = dark ? RULE_LOG.length : 0; }
  function applyNewRules() { for (; rulesDone < RULE_LOG.length; rulesDone++) { const [s, prop, , pri, nv] = RULE_LOG[rulesDone]; s.setProperty(prop, nv, pri); } }

  /* -------------------------------------------------------------- theme switch */
  const SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="#f5a623" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="4.2" fill="#f5a623"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></svg>';
  const MOON = '<svg viewBox="0 0 24 24"><path fill="#c9d4ff" d="M20.5 14.6A8.6 8.6 0 0 1 9.4 3.5a8.6 8.6 0 1 0 11.1 11.1z"/></svg>';
  const TIP = { pt: "Alternar tema claro/escuro", en: "Toggle light/dark theme", cn: "切换浅色/深色主题", tw: "切換淺色/深色主題", es: "Cambiar tema claro/oscuro" };
  const lang = () => lsGet("currentLanguage") || "en";

  function buildSwitch() {
    if (doc.getElementById("sx-theme-switch")) return;
    const b = doc.createElement("button");
    b.id = "sx-theme-switch"; b.type = "button";
    b.innerHTML = '<span class="sx-knob"></span>';
    const sync = () => {
      b.querySelector(".sx-knob").innerHTML = theme === "dark" ? MOON : SUN;
      b.setAttribute("aria-pressed", String(theme === "dark"));
      b.title = TIP[lang()] || TIP.en; b.setAttribute("aria-label", b.title);
    };
    b.addEventListener("click", () => { setTheme(theme === "dark" ? "light" : "dark"); sync(); });
    sync(); doc.body.appendChild(b);
  }

  function setTheme(t) {
    theme = t; lsSet(LS_THEME, t); root.setAttribute("data-sx-theme", t);
    scanSheets(); applyRules(t === "dark");
    contrastRestore(); restoreAll(); // back to vendor colours, then apply the new mode
    if (t === "dark") { markKeyboards(); for (const el of elements(doc.body)) processEl(el); scheduleContrast(350); }
    else { markLightScopes(); for (const s of doc.querySelectorAll("[data-sx-light]")) { processEl(s); for (const el of s.querySelectorAll("*")) processEl(el); } }
  }

  /* Light theme: the sidebar and the welcome screen (dark in the vendor design) become light so
     the black logo is visible. Located through the logo images they contain. */
  function markLightScopes() {
    const fresh = [];
    for (const s of doc.querySelectorAll('[data-sx-light="welcome"]')) // welcome screen gone -> undo
      if (!s.querySelector('img[src$="default_logo.png"]')) { restoreAll(s); s.removeAttribute("data-sx-light"); }
    const find = (sel, kind, ok) => {
      for (const img of doc.querySelectorAll(sel)) {
        if (img.closest("[data-sx-light]")) continue;
        for (let a = img.parentElement, d = 0; a && a !== doc.body && d < 12; d++, a = a.parentElement) {
          const r = a.getBoundingClientRect();
          if (ok(r, a)) { a.setAttribute("data-sx-light", kind); fresh.push(a); break; }
        }
      }
    };
    find('img[src$="topnav_logo.png"]', "side", (r) => r.left <= 2 && r.height >= innerHeight * 0.85 && r.width < innerWidth * 0.4);
    // the whole welcome screen = the top-level child of #app that holds the logo
    find('img[src$="default_logo.png"]', "welcome", (r, a) => !!a.parentElement && a.parentElement.id === "app");
    return fresh;
  }

  /* ------------------------------------------------------------------- flags */
  const star = (cx, cy, R, rot = -90) => { const p = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? R * 0.4 : R, a = ((rot + i * 36) * Math.PI) / 180; p.push((cx + r * Math.cos(a)).toFixed(2) + "," + (cy + r * Math.sin(a)).toFixed(2)); } return p.join(" "); };
  const stripesH = (cols) => cols.map((c, i) => `<rect y="${(20 / cols.length) * i}" width="30" height="${20 / cols.length + 0.05}" fill="${c}"/>`).join("");
  const stripesV = (cols) => cols.map((c, i) => `<rect x="${(30 / cols.length) * i}" width="${30 / cols.length + 0.05}" height="20" fill="${c}"/>`).join("");
  const us = () => { let s = ""; for (let i = 0; i < 13; i++) s += `<rect y="${(i * 20) / 13}" width="30" height="${20 / 13 + 0.05}" fill="${i % 2 ? "#fff" : "#b22234"}"/>`; s += '<rect width="12" height="10.77" fill="#3c3b6e"/>'; for (let y = 0; y < 4; y++) for (let x = 0; x < 5; x++) s += `<circle cx="${1.3 + x * 2.35}" cy="${1.4 + y * 2.6}" r=".45" fill="#fff"/>`; return s; };
  const FLAGS = {
    auto: '<rect width="30" height="20" fill="#e8eef6"/><g fill="none" stroke="#4d6280" stroke-width="1.3"><circle cx="15" cy="10" r="6.5"/><ellipse cx="15" cy="10" rx="2.8" ry="6.5"/><path d="M8.5 10h13M9.6 6.6h10.8M9.6 13.4h10.8"/></g>',
    cn: `<rect width="30" height="20" fill="#de2910"/><polygon points="${star(5, 5, 3)}" fill="#ffde00"/><polygon points="${star(10, 2, 1, -60)}" fill="#ffde00"/><polygon points="${star(12, 4, 1, -80)}" fill="#ffde00"/><polygon points="${star(12, 7, 1, -100)}" fill="#ffde00"/><polygon points="${star(10, 9, 1, -120)}" fill="#ffde00"/>`,
    tw: '<rect width="30" height="20" fill="#5a6a86"/><text x="15" y="15" text-anchor="middle" font-size="13" font-family="Microsoft JhengHei,Microsoft YaHei,sans-serif" fill="#fff">繁</text>',
    en: us(),
    kr: '<rect width="30" height="20" fill="#fff"/><circle cx="15" cy="10" r="5" fill="#0047a0"/><path d="M10 10a5 5 0 0 1 10 0a2.5 2.5 0 0 1-5 0a2.5 2.5 0 0 0-5 0z" fill="#cd2e3a"/><g fill="#000"><rect x="4.2" y="2.6" width="4.4" height=".9" transform="rotate(-33 6.4 3)"/><rect x="4.7" y="4" width="4.4" height=".9" transform="rotate(-33 6.9 4.4)"/><rect x="21.4" y="15" width="4.4" height=".9" transform="rotate(-33 23.6 15.4)"/><rect x="20.9" y="16.4" width="4.4" height=".9" transform="rotate(-33 23.1 16.8)"/><rect x="21.4" y="2.9" width="4.4" height=".9" transform="rotate(33 23.6 3.3)"/><rect x="20.9" y="4.3" width="4.4" height=".9" transform="rotate(33 23.1 4.7)"/><rect x="4.2" y="15.2" width="4.4" height=".9" transform="rotate(33 6.4 15.6)"/><rect x="4.7" y="16.6" width="4.4" height=".9" transform="rotate(33 6.9 17)"/></g>',
    ru: stripesH(["#fff", "#0039a6", "#d52b1e"]),
    jp: '<rect width="30" height="20" fill="#fff"/><circle cx="15" cy="10" r="6" fill="#bc002d"/>',
    vn: `<rect width="30" height="20" fill="#da251d"/><polygon points="${star(15, 10.5, 6)}" fill="#ff0"/>`,
    ua: stripesH(["#0057b7", "#ffd700"]),
    fa: stripesH(["#239f40", "#fff", "#da0000"]),
    ar: '<rect width="30" height="20" fill="#006c35"/><g fill="#fff"><rect x="7" y="6" width="16" height="1.3" rx=".6"/><rect x="9" y="8.6" width="12" height="1.3" rx=".6"/><rect x="7" y="13.2" width="16" height=".9" rx=".45"/></g>',
    pt: '<rect width="30" height="20" fill="#009c3b"/><polygon points="15,2.4 27.6,10 15,17.6 2.4,10" fill="#ffdf00"/><circle cx="15" cy="10" r="4.4" fill="#002776"/><path d="M10.8 9.1q4.3-1.5 8.4 1.5" stroke="#fff" stroke-width=".9" fill="none"/>',
    fr: stripesV(["#0055a4", "#fff", "#ef4135"]),
    de: stripesH(["#000", "#dd0000", "#ffce00"]),
    es: '<rect width="30" height="20" fill="#aa151b"/><rect y="5" width="30" height="10" fill="#f1bf00"/>',
    nl: stripesH(["#ae1c28", "#fff", "#21468b"]),
    tr: `<rect width="30" height="20" fill="#e30a17"/><circle cx="11" cy="10" r="5" fill="#fff"/><circle cx="12.3" cy="10" r="4" fill="#e30a17"/><polygon points="${star(18, 10, 2.4, 0)}" fill="#fff"/>`,
    pl: stripesH(["#fff", "#dc143c"]),
    it: stripesV(["#009246", "#fff", "#ce2b37"]),
    bm: (() => { let s = ""; for (let i = 0; i < 14; i++) s += `<rect y="${(i * 20) / 14}" width="30" height="${20 / 14 + 0.05}" fill="${i % 2 ? "#fff" : "#cc0001"}"/>`; return s + '<rect width="15" height="11.43" fill="#010066"/><circle cx="6" cy="5.7" r="3.4" fill="#fc0"/><circle cx="7" cy="5.7" r="2.8" fill="#010066"/>' + `<polygon points="${star(11, 5.7, 2.2)}" fill="#fc0"/>`; })(),
  };
  const LANG_NAMES = { "中文简体": "cn", "中文繁體": "tw", English: "en", "한국어": "kr", "Русский": "ru", "日本語": "jp", "Tiếng Việt": "vn", "Українська": "ua", "فارسی": "fa", "العربية": "ar", "Português": "pt", "Français": "fr", Deutsch: "de", "Español": "es", Nederlands: "nl", Turkish: "tr", Polski: "pl", Italiano: "it", Malay: "bm" };
  function injectFlagCss() {
    if (doc.getElementById("sx-flags")) return;
    const st = doc.createElement("style"); st.id = "sx-flags";
    st.textContent = Object.entries(FLAGS).map(([k, body]) => {
      const url = "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 20" preserveAspectRatio="xMidYMid slice">${body}</svg>`);
      return `[data-sx-flag="${k}"]::before,[data-sx-flag-label="${k}"]::before{background-image:url("${url}")}`;
    }).join("\n");
    doc.head.appendChild(st);
  }
  function markFlags() {
    const cnLeaf = doc.evaluate("//*[normalize-space(text())='中文简体']", doc.body, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue;
    if (cnLeaf) {
      // climb to the list container (the element holding one child per language)
      let list = cnLeaf.parentElement;
      for (let d = 0; d < 6 && list && list.children.length < 6; d++) list = list.parentElement;
      if (list && list.children.length >= 6) [...list.children].forEach((item, i) => {
        const tw = doc.createTreeWalker(item, NodeFilter.SHOW_TEXT, { acceptNode: (t) => (t.nodeValue.trim() ? 1 : 2) });
        const tn = tw.nextNode(); if (!tn) return;
        const leaf = tn.parentElement;
        const code = LANG_NAMES[tn.nodeValue.trim()] || (i === 0 ? "auto" : null);
        if (code && leaf.getAttribute("data-sx-flag") !== code) leaf.setAttribute("data-sx-flag", code);
      });
    }
    const globe = doc.querySelector('[id="mingcute:earth-2-line"]');
    const label = globe && globe.closest("div");
    if (label) {
      const cur = lang(); const code = FLAGS[cur] ? cur : "auto";
      if (label.getAttribute("data-sx-flag-label") !== code) label.setAttribute("data-sx-flag-label", code);
      placeSwitch(label);
    }
  }
  // Theme switch sits just left of the language selector (follows window size / zoom changes).
  function placeSwitch(label) {
    const sw = doc.getElementById("sx-theme-switch"); if (!sw || !label) return;
    const r = label.getBoundingClientRect(); if (!r.width) return;
    const left = Math.max(4, Math.round(r.left - 52 - 14)), top = Math.round(r.top + (r.height - 26) / 2);
    if (sw.style.left !== left + "px") sw.style.left = left + "px";
    if (sw.style.top !== top + "px") sw.style.top = top + "px";
  }

  /* ---------------------------------------------- AI assistant in the More page */
  const START_TITLES = ["خيارات التشغيل", "Pilihan Lancaran", "启动选项", "Startoptionen", "Startup Options", "Opciones de inicio", "گزینه های راه اندازی", "Démarrage de l'ordinateur", "Opzioni di avvio", "起動オプション", "시작 옵션", "Startopties", "Opcje uruchamiania", "Opções de inicialização", "Параметры запуска", "Başlatma Seçenekleri", "啟動選項", "Параметри запуску", "Tùy chọn khởi động"];
  const AI_LABEL = { ar: "مساعد الذكاء الاصطناعي", bm: "Pembantu AI", cn: "AI 助手", de: "KI-Assistent", en: "AI Assistant", es: "Asistente de IA", fa: "دستیار هوش مصنوعی", fr: "Assistant IA", it: "Assistente IA", jp: "AIアシスタント", kr: "AI 어시스턴트", nl: "AI-assistent", pl: "Asystent AI", pt: "Assistente de IA", ru: "AI-помощник", tr: "AI Asistanı", tw: "AI 助手", ua: "AI-помічник", vn: "Trợ lý AI" };
  const OPEN = { ar: "فتح", bm: "Buka", cn: "打开", de: "Öffnen", en: "Open", es: "Abrir", fa: "باز کردن", fr: "Ouvrir", it: "Apri", jp: "開く", kr: "열기", nl: "Openen", pl: "Otwórz", pt: "Abrir", ru: "Открыть", tr: "Aç", tw: "打開", ua: "Відкрити", vn: "Mở" };
  function openAi() { const f = doc.getElementById("floatAi"); const t = f && f.lastElementChild; if (t) t.click(); }
  // Whole-document XPath lookups are slow on pages with big drawings, so they only run for a few
  // passes after the page changed (or slowly while we know we are on the page that needs them).
  const pageNow = () => { try { return window.__sx && window.__sx.g ? window.__sx.g._currentHomePageIndex : undefined; } catch { return undefined; } };
  let aiLastPage, aiTries = 0, aiPage, aiAt = 0;
  function aiDue() {
    const p = pageNow(), now = Date.now();
    if (p === undefined) { if (now - aiAt < 3000) return false; aiAt = now; return true; }
    if (p !== aiLastPage) { aiLastPage = p; aiTries = 8; }
    if (p === aiPage) { if (now - aiAt < 3000) return false; aiAt = now; return true; }
    if (aiPage !== undefined) return false; // the row only lives on the page where its header was found: no lookups on the other pages
    if (p < 7) return false; // "More" is one of the last pages of the side menu (index 9 here); keyboard, Fn, macro and lighting never need the whole-page lookup
    if (aiTries > 0) { aiTries--; return true; }
    return false;
  }
  function injectAiRow() {
    // one traversal for every language (it used to be one whole-document lookup per language)
    const header = doc.evaluate("//*[" + START_TITLES.map((t) => `normalize-space(text())=${JSON.stringify(t)}`).join(" or ") + "]", doc.body, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue;
    if (!header) return;
    aiPage = pageNow();
    let card = header.parentElement;
    while (card && card.getBoundingClientRect().height < 300) card = card.parentElement;
    if (!card) return;
    const body = card.lastElementChild; if (!body || body.querySelector(".sx-ai-row")) return;
    const prev = body.lastElementChild;
    const l = lang(), row = doc.createElement("div");
    row.className = "sx-ai-row";
    if (prev) { const pr = prev.getBoundingClientRect(); if (pr.width > 100) { row.style.width = Math.round(pr.width) + "px"; row.style.boxSizing = "border-box"; row.style.margin = "0 auto"; } }
    const span = doc.createElement("span"); span.textContent = AI_LABEL[l] || AI_LABEL.en;
    const btn = doc.createElement("button"); btn.type = "button"; btn.textContent = OPEN[l] || OPEN.en; btn.addEventListener("click", openAi);
    row.append(span, btn); body.appendChild(row);
  }

  /* ------------------------------------------------------------------ wiring */
  // Work is split by cost:
  //  - attribute changes (very frequent while the keyboard streams data): recolour only that element;
  //  - added subtrees: recolour the subtree;
  //  - structural lookups (flags, AI row, keyboard detection, contrast pass): throttled to <= 2/s and
  //    only after the DOM structure changed, a click, a resize or a theme change.
  let attrPending = new Set(), addPending = new Set(), scheduled = false, fullScan = false;
  let structuralDirty = true, lastStructural = 0, structuralTimer = 0;
  function structuralPass() {
    structuralTimer = 0; lastStructural = Date.now(); structuralDirty = false;
    markFlags(); if (aiDue()) injectAiRow();
    if (theme === "dark") { markKeyboards(); scheduleContrast(); }
  }
  function scheduleStructural() {
    if (structuralTimer) return;
    structuralTimer = setTimeout(structuralPass, Math.max(0, 500 - (Date.now() - lastStructural)));
  }
  function flush() {
    // while the keyboard is being read the vendor redraws everything for every command: recolour once it is done
    if (window.__sx?.g?._isInitializingDevice) { scheduled = true; setTimeout(() => requestAnimationFrame(flush), 1000); return; }
    scheduled = false; lastFlush = performance.now();
    if (theme === "dark") {
      if (fullScan) { fullScan = false; markKeyboards(); scanSheets(); applyRules(true); for (const el of elements(doc.body)) processEl(el); }
      else {
        for (const el of addPending) if (el.isConnected) for (const d of elements(el)) processEl(d);
        for (const el of attrPending) if (!addPending.has(el)) processEl(el);
      }
    } else {
      fullScan = false;
      if (addPending.size) for (const s of markLightScopes()) { processEl(s); for (const el of s.querySelectorAll("*")) processEl(el); }
      if (doc.querySelector("[data-sx-light]")) {
        for (const el of addPending) if (el.isConnected && el.closest("[data-sx-light]")) for (const d of elements(el)) processEl(d); // only those areas change in the light theme
        for (const el of attrPending) if (!addPending.has(el)) processEl(el);
      }
    }
    if (structuralDirty) scheduleStructural();
    attrPending = new Set(); addPending = new Set();
  }
  let lastFlush = 0;
  const schedule = () => {
    if (scheduled) return; scheduled = true;
    const wait = Math.max(0, 250 - (performance.now() - lastFlush));
    if (wait < 30) requestAnimationFrame(flush); else setTimeout(() => requestAnimationFrame(flush), wait);
  };
  function start() {
    injectFlagCss(); buildSwitch();
    new MutationObserver((muts) => {
      const now = []; // dark theme: new content is recoloured right here, before the browser paints it
      for (const m of muts) {
        if (m.target.ownerSVGElement && inKeyboardSvg(m.target)) continue; // a key changed its look: nothing to do here
        if (m.type === "childList") {
          for (const n of m.addedNodes) if (n.nodeType === 1 && !inKeyboardSvg(n)) { addPending.add(n); now.push(n); structuralDirty = true; }
          for (const n of m.removedNodes) if (n.nodeType === 1) { structuralDirty = true; break; }
        } else if (m.target.nodeType === 1 && m.oldValue !== m.target.getAttribute(m.attributeName) && !inKeyboardSvg(m.target)) attrPending.add(m.target); // the vendor rewrites identical values on every render: ignore those
      }
      if (theme === "dark" && now.length && !window.__sx?.g?._isInitializingDevice) {
        let budget = 6000; // a huge insertion is left to the scheduled pass
        for (const n of now) { if (!n.isConnected) continue; if (budget <= 0) { processEl(n); continue; } for (const d of elements(n)) { if (--budget < 0) break; processEl(d); } }
      }
      schedule();
    }).observe(doc.body, { subtree: true, childList: true, attributes: true, attributeOldValue: true, attributeFilter: ["style", "fill", "stroke"] });
    const sheetChanged = () => {
      fullScan = true; structuralDirty = true;
      if (theme === "dark") { try { scanSheets(); applyNewRules(); } catch {} } // a page's stylesheet is darkened as soon as it arrives
      schedule();
    };
    new MutationObserver((muts) => {
      // the app also adds a preload link for every script it loads: only style sheets matter
      for (const m of muts) for (const n of m.addedNodes) {
        if (n.nodeName === "STYLE") sheetChanged();
        else if (n.nodeName === "LINK" && /stylesheet/i.test(n.rel)) { sheetChanged(); n.addEventListener("load", sheetChanged, { once: true }); }
      }
    }).observe(doc.head, { childList: true });
    // selection highlights animate (~0.3 s) after clicks: re-check text contrast once they settle
    doc.addEventListener("click", () => { if (theme === "dark") scheduleContrast(400); }, true);
    // Resizable window: the zoom chosen at start-up is kept, so text never changes size while resizing.
    let zt = 0;
    addEventListener("resize", () => {
      clearTimeout(zt);
      zt = setTimeout(() => { structuralDirty = true; schedule(); }, 120);
    });
    fullScan = true; schedule();
  }
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", start); else start();
})();
