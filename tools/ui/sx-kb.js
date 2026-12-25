/* Sanitized build: light keyboard drawing.
 * The vendor's key page stacks three complete keyboards (key names, travel, rapid trigger), each with 5 to 8 versions of every
 * key (normal, hover, selected, changed...): about 27,000 SVG elements in the page to show 101 keys. It also parsed the 2.7 MB of
 * drawings again on every page change and looked every key up one by one.
 * Here each drawing is parsed once, and only the version of a key that is being shown stays in the page. The others are the same
 * elements, kept in memory with everything the app wrote on them, and go back to their place the moment the app shows them.
 * Called from three small hooks in the app bundle (see apply_features.cjs, "light keyboard drawing"). */
(() => {
  "use strict";
  const doc = document;
  // only the drawings of this keyboard whose pages refresh the keys through the app's updateKeyboard (the calibration page does not)
  const NAMES = /_98_SG9097_F_(KeyMappings|RT_On|RT_Off|LightSettings)$/;
  // the light editor reads and copies the colours of the "default" keys straight from the page: those always stay in it
  const KEEP_DEFAULT = /_LightSettings$/;
  const templates = new Map(); // name -> { str, node, geo, boxes, keep }

  function template(str, name) {
    let t = templates.get(name); if (t && t.str === str) return t;
    const host = doc.createElement("div"); host.innerHTML = str;
    const node = host.firstElementChild; if (!node || node.tagName !== "svg") return null;
    node.remove();
    if (/_RT_O/.test(name)) for (const n of node.querySelectorAll('svg[id]:not([id="default"]) [id^="Knob"]')) n.remove(); // the app takes the knob out of these two layers
    for (const n of node.querySelectorAll("text, path")) { n.style.pointerEvents = "none"; if (n.childElementCount > 1) n.setAttribute("data-sx-2", ""); } // data-sx-2: two-line legend; // the app did this on every new copy
    const geo = {}, group = node.querySelector('g[id="Property 1=default"]'); // position of each key: used by the skin and the light preview
    const num = (el, a) => { const v = parseFloat(el.getAttribute(a)); return Number.isFinite(v) ? v : 0; };
    for (const g of group ? group.querySelectorAll(':scope > g[id^="#"]') : []) {
      const r = g.querySelector("rect[width]"); if (!r) continue;
      const k = { x: num(r, "x"), y: num(r, "y"), w: num(r, "width"), h: num(r, "height") };
      if (k.w > 4 && k.h > 4) geo[g.id.slice(1)] = k;
    }
    t = { str, node, geo, boxes: new Map(), keep: KEEP_DEFAULT.test(name) };
    templates.set(name, t); return t;
  }

  let serial = 0;
  // a new copy of the drawing, with its internal references (clips, masks, filters) renamed so that copies never share them
  function clone(str, name) {
    if (!NAMES.test(name)) return null;
    try {
      const t = template(str, name); if (!t) return null;
      const root = t.node.cloneNode(true), ids = new Map(), run = ++serial;
      for (const n of root.querySelectorAll('[clip-path^="url(#__id__"],[mask^="url(#__id__"],[filter^="url(#__id__"],[fill^="url(#__id__"],[stroke^="url(#__id__"]')) {
        for (const a of ["clip-path", "mask", "filter", "fill", "stroke"]) {
          const v = n.getAttribute(a), m = v && /^url\(#(__id__\d+)\)$/.exec(v); if (!m) continue;
          let id = ids.get(m[1]); if (!id) ids.set(m[1], (id = `__sxdef__${run}_${ids.size}`));
          n.setAttribute(a, `url(#${id})`);
        }
      }
      for (const n of root.querySelectorAll('[id^="__id__"]')) { const id = ids.get(n.id); if (id) n.id = id; }
      root.__sxTpl = t; root.__sxGeo = t.geo;
      return root;
    } catch (e) { console.warn("sx keyboard", e); return null; }
  }

  // builds the app's own table (state -> key -> element) in one pass and takes the versions that are not shown out of the page
  function setup(ui, info) {
    const root = ui.root, t = root && root.__sxTpl; if (!t || info.type !== "svg") return false;
    const status = {}, states = new Map();
    for (const s of root.querySelectorAll("svg[id]")) if (!states.has(s.id)) states.set(s.id, s);
    for (const [name, codes] of Object.entries(info.id)) {
      const svg = states.get(name), out = (status[name] = { root: svg || null, id: {}, ext: {} }); if (!svg) continue;
      const found = new Map();
      for (const g of svg.querySelectorAll('[id^="#"]')) if (!found.has(g.id)) found.set(g.id, g);
      for (const code of Object.keys(codes)) {
        const g = found.get("#" + code); if (!g) continue;
        out.id[code] = g;
        if (name === "default" && t.keep) continue;
        g.__sxHome = g.parentNode;
        if (name !== "default") { g.style.display = "none"; g.remove(); }
      }
    }
    ui.status = status;
    return true;
  }

  // after the app refreshed one key: the version it shows goes into the page, the ones it hid leave it
  function sync(ui, code) {
    if (!ui || !ui.status) return;
    for (const name in ui.status) {
      const g = ui.status[name].id[code], home = g && g.__sxHome; if (!home) continue;
      if (g.style.display === "none") { if (g.parentNode) g.remove(); }
      else if (!g.parentNode) { home.appendChild(g); if (window.__sxSkinPlace) window.__sxSkinPlace(g); }
    }
  }

  // size of a key, measured once per drawing (measuring makes the browser lay the whole page out)
  function box(ui, code) {
    const t = ui && ui.root && ui.root.__sxTpl; if (!t) return undefined;
    let b = t.boxes.get(code); if (b) return b;
    const g = ui.status.default && ui.status.default.id[code]; if (!g) return undefined;
    const r = g.getBBox(); b = { x: r.x, y: r.y, width: r.width, height: r.height };
    if (b.width > 0 && doc.fonts && doc.fonts.status === "loaded") t.boxes.set(code, b);
    return b;
  }

  window.__sxKb = { clone, setup, sync, box };
})();
