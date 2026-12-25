/* Sanitized build: keyboard skin. The keyboard drawing made by the user (SVG files, black and white
 * versions) is shown exactly as drawn: chassis, light bar, key caps, brand plate and knob roller. Its text
 * is removed; the app's own keyboard stays on top, invisible except for the key names, badges and states,
 * and every key of the app is moved and scaled onto the matching key of the drawing. So clicking,
 * selecting, the new key names and the preview of lit keys keep working.
 *
 * Light on purpose: the artwork is rendered ONCE per look into a bitmap and only that image is placed
 * in the page. Only the outermost keyboard drawings are touched. */
(() => {
  "use strict";
  const doc = document, NS = "http://www.w3.org/2000/svg";
  const sysTheme = () => (doc.documentElement.getAttribute("data-sx-theme") === "dark" ? "dark" : "light");
  const pref = () => { try { return localStorage.getItem("sx-keyboard-look") || "auto"; } catch { return "auto"; } };
  // which artwork: the user's choice, or the one that goes with the app theme ("auto")
  const theme = () => { const p = pref(); return p === "dark" || p === "light" ? p : sysTheme(); };
  const f = (n) => +n.toFixed(3);
  const num = (el, a) => { const v = parseFloat(el.getAttribute(a)); return Number.isFinite(v) ? v : 0; }; // a missing "y" means 0

  /* The 98 keys of the drawing, in the order they appear in the file (row by row, left to right),
   * and the names the app gives them. */
  const letters = (s) => [...s].map((c) => "Key" + c);
  const CODES = [
    "Escape", ...Array.from({ length: 12 }, (_, i) => "F" + (i + 1)), "Delete", "Insert",
    "Backquote", ...Array.from({ length: 9 }, (_, i) => "Digit" + (i + 1)), "Digit0", "Minus", "Equal", "Backspace", "Home", "NumLock", "NumpadDivide", "NumpadMultiply", "NumpadSubtract",
    "Tab", ...letters("QWERTYUIOP"), "BracketLeft", "BracketRight", "Backslash", "PageUp", "Numpad7", "Numpad8", "Numpad9", "NumpadAdd",
    "CapsLock", ...letters("ASDFGHJKL"), "Semicolon", "Quote", "Enter", "PageDown", "Numpad4", "Numpad5", "Numpad6",
    "ShiftLeft", ...letters("ZXCVBNM"), "Comma", "Period", "Slash", "ShiftRight", "ArrowUp", "Numpad1", "Numpad2", "Numpad3", "NumpadEnter",
    "ControlLeft", "MetaLeft", "AltLeft", "Space", "Fn", "ControlRight", "ArrowLeft", "ArrowDown", "ArrowRight", "Numpad0", "NumpadDecimal",
  ];
  const KNOB = ["AudioVolumeUp", "AudioVolumeMute", "AudioVolumeDown"];

  /* the app's own key rectangles (position and size of each key in its drawing) */
  function geometry(svg) {
    if (svg.__sxGeo) return svg.__sxGeo; // read once from the drawing itself (sx-kb.js)
    const group = svg.querySelector('g[id="Property 1=default"]'); if (!group) return null;
    const keys = {};
    for (const g of group.querySelectorAll(':scope > g[id^="#"]')) {
      const r = g.querySelector("rect[width]"); if (!r) continue;
      const k = { x: num(r, "x"), y: num(r, "y"), w: num(r, "width"), h: num(r, "height") };
      if (k.w > 4 && k.h > 4) keys[g.id.slice(1)] = k;
    }
    return Object.keys(keys).length > 40 ? keys : null;
  }

  /* where every key of the drawing lies, in the app drawing's units */
  function layout(vendor, art) {
    const esc = vendor.Escape, sub = vendor.NumpadSubtract;
    if (!esc || !sub) return null;
    const first = art.keys[CODES.indexOf("Escape")], last = art.keys[CODES.indexOf("NumpadSubtract")];
    const s = (sub.x + sub.w - esc.x) / (last[0] + last[2] - first[0]);
    if (!(s > 0.3 && s < 3)) return null;
    const ox = esc.x - first[0] * s, oy = esc.y - first[1] * s, target = {};
    CODES.forEach((c, i) => { const k = art.keys[i]; target[c] = { x: ox + k[0] * s, y: oy + k[1] * s, w: k[2] * s, h: k[3] * s }; });
    const r = art.roller; const roller = { x: ox + r[0] * s, y: oy + r[1] * s, w: r[2] * s, h: r[3] * s };
    for (const c of KNOB) target[c] = roller;
    return { s, ox, oy, target };
  }

  /* move and scale the app's keys (all their states) and click areas onto the drawing's keys */
  const placed = new WeakSet(), lays = new WeakMap(); // lays: keyboard drawing -> its layout
  // a version of a key that just entered the page (sx-kb.js) goes straight to its place
  window.__sxSkinPlace = (g) => {
    let root = g; while (root.ownerSVGElement) root = root.ownerSVGElement;
    const l = lays.get(root); if (l) place(null, l.lay, l.vendor, [g]);
  };
  function place(root, lay, vendor, only) {
    for (const g of only || root.querySelectorAll('g[id^="#"]')) {
      if (placed.has(g)) continue;
      const code = g.id.slice(1), t = lay.target[code], v = vendor[code]; if (!t || !v) continue;
      placed.add(g);
      const cx = v.x + v.w / 2, cy = v.y + v.h / 2;
      if (KNOB.includes(code)) { // the three knob zones share one rectangle: stretch it onto the roller
        g.setAttribute("transform", `translate(${f(t.x + t.w / 2)} ${f(t.y + t.h / 2)}) scale(${f(t.w / v.w)} ${f(t.h / v.h)}) translate(${f(-cx)} ${f(-cy)})`);
      } else { // keep the key's proportions (labels are not stretched); centre on the cap, which sits a little above the key's middle
        // wide keys (space bar, Enter, Shift...) are drawn wider in the app than on the drawing: fit the width too,
        // otherwise the selection frame, the badge and the values stick out of the cap
        const k = t.h / v.h, kx = t.w / v.w, sx = Math.abs(kx / k - 1) > 0.02 ? kx : k;
        g.setAttribute("transform", `translate(${f(t.x + t.w / 2)} ${f(t.y + t.h / 2 - 2 * lay.s)}) scale(${f(sx)} ${f(k)}) translate(${f(-cx)} ${f(-cy)})`);
      }
    }
  }
  /* the transparent layer that receives the mouse: one rectangle per key, class = key name.
   * Only the layer that belongs to this keyboard (inside the same box); the three knob zones are cut from
   * one rectangle, so they are moved together as one piece. */
  const CODE_SET = new Set([...CODES, ...KNOB]);
  const hitLay = new WeakMap();
  function placeHits(box, lay) {
    const knob = new Map(); // svg -> its knob rectangles
    for (const r of box.querySelectorAll("rect[class]")) {
      const cls = r.getAttribute("class"); if (!CODE_SET.has(cls) || hitLay.get(r) === lay) continue;
      const x = num(r, "x"), y = num(r, "y"), w = num(r, "width"), h = num(r, "height"); if (!w || !h) continue;
      if (KNOB.includes(cls)) { const list = knob.get(r.ownerSVGElement) || []; list.push(r); knob.set(r.ownerSVGElement, list); continue; }
      const t = lay.target[cls]; if (!t) continue;
      hitLay.set(r, lay);
      r.setAttribute("transform", `translate(${f(t.x + t.w / 2)} ${f(t.y + t.h / 2)}) scale(${f(t.w / w)} ${f(t.h / h)}) translate(${f(-(x + w / 2))} ${f(-(y + h / 2))})`);
    }
    for (const list of knob.values()) {
      const x0 = Math.min(...list.map((r) => num(r, "x"))), y0 = Math.min(...list.map((r) => num(r, "y")));
      const w0 = Math.max(...list.map((r) => num(r, "x") + num(r, "width"))) - x0, h0 = Math.max(...list.map((r) => num(r, "y") + num(r, "height"))) - y0, t = lay.target.AudioVolumeMute;
      if (!w0 || !h0) continue;
      for (const r of list) {
        hitLay.set(r, lay);
        r.setAttribute("transform", `translate(${f(t.x + t.w / 2)} ${f(t.y + t.h / 2)}) scale(${f(t.w / w0)} ${f(t.h / h0)}) translate(${f(-(x0 + w0 / 2))} ${f(-(y0 + h0 / 2))})`);
      }
    }
  }

  /* one bitmap per look and size, shared by every keyboard drawing */
  const bitmaps = new Map(); // key -> Promise<{url}>
  function bitmap(key, art, scale) {
    let hit = bitmaps.get(key); if (hit) return hit;
    hit = (async () => {
      const img = new Image(); img.decoding = "async";
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(art);
      await img.decode();
      const canvas = doc.createElement("canvas");
      canvas.width = Math.round(1072 * scale); canvas.height = Math.round(388 * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise((r) => canvas.toBlob(r, "image/png"));
      return { url: URL.createObjectURL(blob) };
    })();
    bitmaps.set(key, hit);
    hit.catch(() => bitmaps.delete(key));
    return hit;
  }

  // Some pages clip what sticks out above the keyboard (the light bar of the drawing): make room for it
  function roomAbove(svg) {
    let top = 0;
    for (let a = svg.parentElement; a && a !== doc.body; a = a.parentElement) {
      if (getComputedStyle(a).overflowY !== "visible") { top = a.getBoundingClientRect().top; break; }
    }
    return svg.getBoundingClientRect().top - top;
  }
  const pending = new WeakSet();
  async function apply(svg, data) {
    const name = theme(), old = svg.querySelector(":scope > g[data-sx-skin]");
    if (old && old.getAttribute("data-sx-skin") === name) return;
    if (pending.has(svg) || !data[name]) return;
    const vendor = geometry(svg); if (!vendor) return;
    const lay = layout(vendor, data); if (!lay) return;
    pending.add(svg);
    try {
      let zoom = 1; try { zoom = window.require("electron").webFrame.getZoomFactor(); } catch {}
      // sharp enough for the real size on screen, no bigger: a smaller bitmap is cheaper to draw on every repaint
      const scale = Math.min(2.5, Math.max(1, lay.s * (window.devicePixelRatio || 1) * zoom * 1.25));
      const { url } = await bitmap(`${name}|${f(scale)}`, data[name], scale);
      if (!svg.isConnected || theme() !== name) return;
      svg.querySelector(":scope > g[data-sx-skin]")?.remove();
      const g = doc.createElementNS(NS, "g"); g.setAttribute("data-sx-skin", name); g.style.pointerEvents = "none";
      const image = doc.createElementNS(NS, "image");
      for (const [a, v] of Object.entries({ href: url, x: f(lay.ox), y: f(lay.oy), width: f(1072 * lay.s), height: f(388 * lay.s), preserveAspectRatio: "none" })) image.setAttribute(a, v);
      g.appendChild(image); svg.insertBefore(g, svg.firstChild);
      svg.classList.add("sx-skinned"); svg.style.overflow = "visible"; svg.parentElement?.classList.add("sx-kbwrap");
      // where the drawing's LED bar lies (the side-light preview paints on it), in the app drawing's units
      svg.dataset.sxBar = JSON.stringify({ x: lay.ox + 17 * lay.s, y: lay.oy + 16 * lay.s, w: 1026 * lay.s, h: 18 * lay.s });
      const wrap = svg.parentElement;
      if (wrap && !wrap.dataset.sxRoom) { // once per keyboard: the drawing's top edge is about 40 units above the first row
        const pxu = svg.getBoundingClientRect().width / (parseFloat(svg.getAttribute("width")) || 954), need = (vendor.Escape.y - (lay.oy + 6 * lay.s)) * pxu + 3, room = roomAbove(svg);
        wrap.dataset.sxRoom = "1"; if (need > room + 1) wrap.style.marginTop = Math.ceil(need - room) + "px";
      }
      // the drawing's frame reaches ~20 px below the keys: on the lighting pages that is where the section titles start
      if (wrap && !wrap.dataset.sxBelow) {
        wrap.dataset.sxBelow = "1"; const title = window.__sx?.dt?.()?.灯效;
        if (title && [...doc.querySelectorAll("#app div")].some((n) => !n.children.length && n.textContent.trim() === title)) wrap.style.marginBottom = "12px";
      }
      lays.set(svg, { lay, vendor });
      const box = svg.parentElement?.parentElement || doc;
      const run = () => { if (!svg.isConnected) return; place(svg, lay, geometry(svg) || vendor); placeHits(box, lay); };
      run(); setTimeout(run, 700); setTimeout(run, 2000); // keys the app adds a moment later
    } catch (e) { console.warn("sx skin", e); }
    finally { pending.delete(svg); }
  }

  const LOOK_TXT = {
    pt: ["Teclado: automático", "Teclado: preto", "Teclado: branco"], en: ["Keyboard: auto", "Keyboard: black", "Keyboard: white"],
    es: ["Teclado: automático", "Teclado: negro", "Teclado: blanco"], cn: ["键盘：自动", "键盘：黑色", "键盘：白色"],
  };
  const lookText = () => { const l = LOOK_TXT[(localStorage.getItem("currentLanguage") || "en")] || LOOK_TXT.en; return l[{ auto: 0, dark: 1, light: 2 }[pref()] ?? 0]; };
  // one keyboard icon per choice: black keyboard, white keyboard, and half black / half white for "automatic"
  const KEYS = '<g fill="KEY"><rect x="5" y="9" width="3" height="3" rx=".6"/><rect x="9.5" y="9" width="3" height="3" rx=".6"/><rect x="14" y="9" width="3" height="3" rx=".6"/><rect x="18.5" y="9" width="3" height="3" rx=".6"/><rect x="7" y="14" width="14" height="2.6" rx=".8"/><rect x="5" y="4.4" width="3" height="3" rx=".6"/><rect x="9.5" y="4.4" width="3" height="3" rx=".6"/><rect x="14" y="4.4" width="3" height="3" rx=".6"/><rect x="18.5" y="4.4" width="3" height="3" rx=".6"/></g>';
  const kbIcon = (kind) => {
    const body = (fill, key) => '<rect x="1" y="1" width="30" height="20" rx="3.5" fill="' + fill + '" stroke="#8b93a0" stroke-width="1.4"/>' + KEYS.replace("KEY", key);
    const inner = kind === "dark" ? body("#15171c", "#d9dde5") : kind === "light" ? body("#ffffff", "#4a5260")
      : '<defs><clipPath id="sxl"><path d="M0 22V0h32z"/></clipPath><clipPath id="sxd"><path d="M32 0v22H0z"/></clipPath></defs><g clip-path="url(#sxd)">' + body("#15171c", "#d9dde5") + '</g><g clip-path="url(#sxl)">' + body("#ffffff", "#4a5260") + "</g>";
    return '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="22" viewBox="0 0 32 22" style="display:block;margin:0 auto">' + inner + "</svg>";
  };
  const refreshLook = (b) => { const k = { auto: "auto", dark: "dark", light: "light" }[pref()] || "auto"; b.innerHTML = kbIcon(k); b.title = b.ariaLabel = lookText(); };
  const cycleLook = () => {
    try { localStorage.setItem("sx-keyboard-look", { auto: "dark", dark: "light", light: "auto" }[pref()] || "auto"); } catch {}
    doc.querySelectorAll(".sx-kb-look").forEach(refreshLook); scan();
  };
  function injectLookButton() {
    const base = doc.querySelector(".sx-open-profiles");
    let fl = doc.querySelector(".sx-kb-look.sx-kb-float");
    if (base) { // keyboard settings page: under "Meus perfis"
      if (fl) fl.remove();
      if (base.parentElement.querySelector(".sx-kb-look")) return;
      const b = doc.createElement("button"); b.type = "button"; b.className = "sx-kb-look"; refreshLook(b); b.addEventListener("click", cycleLook); base.after(b); return;
    }
    // other pages that draw the keyboard (lighting...): a small floating button beside the drawing's top-right corner
    const svg = [...doc.querySelectorAll("#app svg.sx-skinned")].filter((v) => v.getBoundingClientRect().width > 500).sort((x, y) => y.getBoundingClientRect().width - x.getBoundingClientRect().width)[0];
    if (!svg) { if (fl) fl.style.display = "none"; return; }
    if (!fl) { fl = doc.createElement("button"); fl.type = "button"; fl.className = "sx-kb-look sx-kb-float"; refreshLook(fl); fl.addEventListener("click", cycleLook); doc.body.appendChild(fl); }
    const r = svg.getBoundingClientRect(); let x = Math.min(r.right + 18, innerWidth - 150), y = r.top + 6;
    // light editor: that place belongs to the "write to device" buttons, so ours go under them
    for (const p of doc.querySelectorAll('#app div[style*="flex-direction: column; gap: 25px; position: relative"]')) {
      const q = p.getBoundingClientRect(), last = p.lastElementChild; if (!q.width || !last || q.left < r.right || q.left > x + 150) continue;
      x = q.left; y = last.getBoundingClientRect().bottom + 25; break;
    }
    fl.style.display = ""; fl.style.left = Math.round(x) + "px"; fl.style.top = Math.round(y) + "px";
  }

  /* ---- no flash of the app's own keyboard when a page changes ----
   * A new keyboard drawing is hidden the moment it is inserted (before the browser paints) and shown
   * again as soon as the skin is on it. A short fallback timer shows it anyway if the skin cannot be made. */
  const pendingSince = new WeakMap(), watching = new WeakSet();
  function candidate(n) {
    if (n.tagName !== "svg" || n.parentElement?.closest("svg")) return false;
    return Number(n.getAttribute("width")) >= 500;
  }
  function settle(svg) {
    if (!svg.isConnected) { watching.delete(svg); return; } // taken out before it was ready: picked up again by hide() if it comes back
    const data = window.__sxSkinArt, name = theme();
    const done = svg.querySelector(":scope > g[data-sx-skin]")?.getAttribute("data-sx-skin") === name;
    if (done) { svg.classList.remove("sx-pending"); return; }
    if (performance.now() - pendingSince.get(svg) > 1500) { svg.classList.remove("sx-pending"); return; } // give up: show the app's own drawing
    if (data && svg.querySelector('g[id="#Escape"]') && svg.querySelector("text")) apply(svg, data).then(() => requestAnimationFrame(() => settle(svg)));
    else requestAnimationFrame(() => settle(svg));
  }
  function hide(svg) {
    const back = svg.classList.contains("sx-pending") && !watching.has(svg);
    if (!back && (svg.classList.contains("sx-skinned") || pendingSince.has(svg))) return;
    pendingSince.set(svg, performance.now()); watching.add(svg); svg.classList.add("sx-pending"); svg.parentElement?.classList.add("sx-kbwrap");
    requestAnimationFrame(() => settle(svg));
  }
  function watch() {
    const root = doc.getElementById("app") || doc.body;
    new MutationObserver((list) => {
      for (const m of list) for (const n of m.addedNodes) {
        if (n.nodeType !== 1) continue;
        if (candidate(n)) hide(n);
        else if (n.tagName !== "tspan" && n.tagName !== "text" && n.firstElementChild) for (const s of n.querySelectorAll?.("svg[width]") || []) if (candidate(s)) hide(s);
      }
    }).observe(root, { childList: true, subtree: true });
  }

  /* only the outermost keyboard drawings; cheap checks first, the heavy ones only for candidates */
  function scan() {
    const data = window.__sxSkinArt; if (!data || doc.hidden) return;
    const name = theme();
    if (doc.documentElement.getAttribute("data-sx-kb-look") !== name) doc.documentElement.setAttribute("data-sx-kb-look", name);
    try { injectLookButton(); } catch {}
    for (const svg of doc.querySelectorAll("#app svg:not(svg svg)")) {
      const mine = svg.firstElementChild;
      if (mine && mine.getAttribute("data-sx-skin") === name) continue; // already skinned for this look
      const w = parseFloat(svg.getAttribute("width"));
      if (Number.isFinite(w) && w < 500) continue;                     // icons and small drawings
      if (!svg.querySelector('g[id="#Escape"]') || !svg.querySelector("text")) continue;
      if (svg.getBoundingClientRect().width < 500) continue;
      apply(svg, data);
    }
  }
  window.__sxLookLayout = () => { if (window.__sxSkinArt) injectLookButton(); };
  function start() { doc.documentElement.setAttribute("data-sx-kb-look", theme()); watch(); setInterval(scan, 900); }
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", start); else start();
})();
