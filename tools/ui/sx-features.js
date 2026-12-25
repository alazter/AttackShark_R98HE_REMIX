/* Sanitized build features (renderer). Uses window.__sx, a small bridge appended to the app bundle
 * by apply_features.cjs (store, translations and helper functions of the vendor app).
 *  1. Remapped keys show the NEW function name on the on-screen keyboard.
 *  2. "Keep me signed in" switch on the Profile page.
 *  3. Marks the sidebar so it can be styled (bigger logo and labels).
 */
// Width cache for the vendor sub-tab buttons: they measure their text with getBoundingClientRect on
// every render, forcing a full layout of the page each time. The width only depends on the text.
window.__sxW = (() => { const m = new Map(); return (k, measure) => { let w = m.get(k); if (w === undefined) { w = measure(); if (w > 0 && document.fonts && document.fonts.status === "loaded") m.set(k, w); } return w; }; })();
(() => {
  "use strict";
  const doc = document;
  const S = () => window.__sx || {};
  const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch {} };

  /* The vendor redraw tick is very slow when idle (see apply_features.cjs 6/6b) but the app needs one redraw after
   * the loading state changes or the user clicks (overlays, pages). Each is a single extra tick, never a storm:
   * a redraw costs ~0.5 s, so ticking while a device command is running would only slow that command down. */
  {
    let t1 = 0; const kick = (ms) => { clearTimeout(t1); t1 = setTimeout(() => { window.__sxK = (window.__sxK || 0) + 1; }, ms); };
    for (const ev of ["click", "keydown"]) addEventListener(ev, () => kick(350), true);
    let wrapped = false, st = "";
    /* What the app's own screens wait for (their effects only look at these when something is redrawn): connection, device list, the state of
     * the device commands, sleep, signed-in user. Reading them is cheap; a redraw happens only when one of them changed. Without this the
     * welcome screen stayed up to 33 s after the keyboard was ready unless the mouse moved over the window. */
    const signature = (g) => {
      const d = g.getCurrentDevice(), e = d?.灯效编辑, k = d?.按键修改动作;
      return [g._isInitializingDevice, g.isWaitingServerResponse, g.isDeviceConnected, g.初始化设备列表?.length, g.getCurrentDeviceIdAddr(), g.currentUser?.id, g.languageCode,
        d?.isOnline, d?.isSleep, d?.deviceType?.isBoot, d?.读取设备状态事件, d?.恢复默认状态事件, d?.按键层切换事件, d?.fn层切换事件, k ? k.type : "", d?.KB改键设置?.当前按键层,
        e?.写入自定义层, e?.读取自定义层, e?.写入动态灯效, S().at?.connectionStatus].join();
    };
    const watch = () => {
      setTimeout(watch, doc.querySelector("[data-sx-side]") ? 400 : 100); // quicker while the app is starting
      const g = S().g; if (!g) return;
      if (!wrapped) {
        for (let o = g; o && !wrapped; o = Object.getPrototypeOf(o)) {
          const d = Object.getOwnPropertyDescriptor(o, "isLoading");
          if (d && d.set && d.configurable) { Object.defineProperty(o, "isLoading", { ...d, set(v) { const was = !!this._isLoading; d.set.call(this, v); if (was !== !!v) { kick(150); setTimeout(() => { window.__sxK = (window.__sxK || 0) + 1; }, 1500); } } }); wrapped = true; }
        }
      }
      let now; try { now = signature(g); } catch { return; }
      if (now !== st) { st = now; kick(wrapped && doc.querySelector("[data-sx-side]") ? 150 : 20); }
    };
    watch();
  }
  const lang = () => lsGet("currentLanguage") || "en";

  /* ------------------------------------------------ 1. remapped key labels */
  const SHORT = { Delete: "Del", Insert: "Ins", Backspace: "Bksp", PageUp: "PgUp", PageDown: "PgDn", PrintScreen: "PrtSc", ScrollLock: "ScrLk", CapsLock: "Caps", Escape: "Esc", ContextMenu: "Menu" };
  // functions of the keyboard itself that the vendor shows by their internal code
  const OWN = {
    pt: { Powersave: "Economia", LEDMODELOOP: "Trocar efeito", LEDBIRINC: "Luz +", LEDBIRDEC: "Luz −" },
    es: { Powersave: "Ahorro", LEDMODELOOP: "Cambiar efecto", LEDBIRINC: "Luz +", LEDBIRDEC: "Luz −" },
    cn: { Powersave: "省电", LEDMODELOOP: "切换灯效", LEDBIRINC: "亮度 +", LEDBIRDEC: "亮度 −" },
    en: { Powersave: "Power save", LEDMODELOOP: "Next effect", LEDBIRINC: "Light +", LEDBIRDEC: "Light −" },
  };
  const own = (n) => (OWN[lang()] || OWN.en)[String(n).replace(/^KEYCODE_/, "")] || n;
  function keyName(hid) {
    const s = S(); if (!hid) return "";
    const code = s.se.hidCodeMapHtmlCode(hid); if (!code) return "";
    const n = String(s.Mi(code) || code).replace(/\s+/g, " ").trim();
    return SHORT[n] || own(n);
  }
  function labelFor(c) {
    const s = S(), t = () => (s.dt ? s.dt() : {});
    switch (c.type) {
      case "combo": return [c.skey, c.key, c.key2].filter(Boolean).map(keyName).filter(Boolean).join("+");
      case "ConfigFunction": { const k = s.Tf ? s.Tf(c.key) : c.key; return t()[k] || own(k || ""); }
      case "ConfigMouse": { const k = s.C1 ? s.C1[c.key] : c.key; return t()[k] || String(k || ""); }
      case "ConfigMacro": return t()["宏"] || "Macro";
      default: return ""; // advanced keys (SnapKey, DKS, MT...) and disabled keys keep the original name
    }
  }
  function currentConfig(code) {
    const s = S(), g = s.g; if (!g) return null;
    const dev = g.getCurrentDevice(); if (!dev || !dev.KB改键设置) return null;
    const fn = g.isFnLayer;
    const list = fn ? dev.KB改键设置.所有Fn改键信息 : dev.KB改键设置.所有改键信息;
    const profile = fn ? g.板载_fn层 : g.板载;
    const entry = list && list.find((x) => x.profile === profile && x.sonProfile === g.getCurrentSonProfile() && x.isFn === fn);
    if (!entry || !entry.configs) return null;
    const hid = s.se.htmlCodeMapHIDCode(code), index = g.getKeyIndex(code);
    return entry.configs.find((c) => c.original === hid && c.index === index && ["combo", "ConfigFunction", "ConfigMouse", "ConfigMacro"].includes(c.type)) || null;
  }
  const ORIGINAL = new WeakMap(); // <text> -> {html, anchor, size, box}
  const labelled = new WeakSet(); // key groups that carry a label of ours: only those need the original text back
  function restoreText(tx) {
    const o = ORIGINAL.get(tx); if (!o) return;
    tx.innerHTML = o.html;
    if (o.anchor === null) tx.removeAttribute("text-anchor"); else tx.setAttribute("text-anchor", o.anchor);
    tx.style.fontSize = o.size;
    ORIGINAL.delete(tx);
  }
  /* Key labels are collected while the vendor redraws the keyboard and applied in one batch right after (still before painting):
   * all measurements first, then all changes, then the text-length fit. Measuring after every single change forced a full layout per key
   * (several seconds on the Fn page), and the page looked stuck while it was being built. */
  const SKIN_FONT = 9.4; // key legends on our drawing (sx-features.css)
  const pendingLabels = new Map(); let flushQueued = false;
  function setLabel(group, label) {
    pendingLabels.set(group, label);
    if (!flushQueued) { flushQueued = true; queueMicrotask(flushLabels); }
  }
  function flushLabels() {
    flushQueued = false; const items = [...pendingLabels]; pendingLabels.clear();
    const work = [];
    for (const [group, label] of items) { // pass 1: reads only
      if (!group.isConnected) { labelled.add(group); continue; }
      const tx = group.querySelector("text"); if (!tx) continue;
      let o = ORIGINAL.get(tx);
      if (!label) { work.push({ tx }); continue; }
      if (o && tx.dataset.sxLabel === label) continue;
      let made = null;
      if (!o) {
        const tspans = tx.querySelectorAll("tspan");
        let box = null; try { box = tx.getBBox(); } catch {}
        const ys = [...tspans].map((t) => parseFloat(t.getAttribute("y"))).filter((v) => !Number.isNaN(v));
        if (!box || !box.width) continue; // hidden group: label it when it becomes visible
        let keyWidth = 0; try { keyWidth = group.getBBox().width; } catch {}
        made = { html: tx.innerHTML, anchor: tx.getAttribute("text-anchor"), size: tx.style.fontSize,
                 cx: box.x + box.width / 2, y: ys.length ? ys.reduce((a, b) => a + b, 0) / ys.length : box.y + box.height * 0.75,
                 max: Math.max(14, keyWidth - 8) };
      }
      work.push({ tx, label, made, o });
    }
    const fit = [];
    for (const w of work) { // pass 2: writes only
      if (!w.label) { restoreText(w.tx); continue; }
      let o = w.o; if (w.made) { o = w.made; ORIGINAL.set(w.tx, o); }
      const span = doc.createElementNS("http://www.w3.org/2000/svg", "tspan");
      span.setAttribute("x", o.cx); span.setAttribute("y", o.y); span.textContent = w.label;
      w.tx.replaceChildren(span);
      w.tx.setAttribute("text-anchor", "middle"); w.tx.dataset.sxLabel = w.label; w.tx.style.fontSize = o.size;
      fit.push({ tx: w.tx, o });
    }
    const sizes = []; // pass 3: reads only (text length against the key width)
    for (const f of fit) {
      let len = 0; try { len = f.tx.getComputedTextLength(); } catch {}
      const now = parseFloat(getComputedStyle(f.tx).fontSize); if (now > SKIN_FONT) len *= SKIN_FONT / now; // measured before the drawing's own style reached it
      if (len <= f.o.max) { sizes.push(""); continue; }
      const base = Math.min(now, SKIN_FONT), one = (base * f.o.max) / len, label = f.tx.dataset.sxLabel;
      if (one < 9) { // too small on one line: words go on two or three lines
        const parts = label.replace(/([/+])(?=\S)/g, "$1\n").split(/\s+/).filter(Boolean), tries = [];
        for (let limit = Math.max(...parts.map((p) => p.length)); limit < label.length; limit++) {
          const lines = []; for (const p of parts) { const last = lines[lines.length - 1]; if (last && (last + " " + p).length <= limit) lines[lines.length - 1] += " " + p; else lines.push(p); }
          if (lines.length > 1 && lines.length < 4) tries.push({ lines, size: Math.min(9, (one * label.length) / Math.max(...lines.map((l) => l.length)) * 0.95) });
        }
        const best = tries.sort((a, b) => b.size - a.size)[0];
        if (best && best.size > one) { f.lines = best.lines; sizes.push(Math.max(5, best.size).toFixed(1) + "px"); continue; }
      }
      sizes.push(Math.max(5, one).toFixed(1) + "px");
    }
    fit.forEach((f, k) => { // pass 4: writes
      if (sizes[k]) f.tx.style.fontSize = sizes[k];
      if (!f.lines) return;
      const step = parseFloat(sizes[k]) * 1.15, top = f.o.y - ((f.lines.length - 1) * step) / 2;
      f.tx.replaceChildren(...f.lines.map((line, i) => { const t = doc.createElementNS("http://www.w3.org/2000/svg", "tspan"); t.setAttribute("x", f.o.cx); t.setAttribute("y", top + i * step); t.textContent = line; return t; }));
    });
  }
  // Called by the vendor keyboard renderer for every key after it has chosen the visible state group.
  window.__sxKeyLabel = (ui, code) => {
    try {
      if (!S().g || !ui || !ui.status) return;
      if (S().g._isInitializingDevice) return; // the vendor redraws the whole keyboard for every command while the device loads: stay out of the way
      trackKnob(ui, code);
      paintKey(ui, code);
      const c = currentConfig(code), label = c ? labelFor(c) : "";
      for (const state of Object.values(ui.status)) {
        const group = state && state.id && state.id[code];
        if (!group || !group.querySelector) continue;
        if (group.style.display === "none") continue; // put right when it is shown
        if (!label && !labelled.has(group)) continue;
        if (label) labelled.add(group); else labelled.delete(group);
        setLabel(group, label);
      }
    } catch (e) { console.warn("sx key label", e); }
  };

  /* ------------------------------------------------ RGB-style preview on the key mapping keyboard */
  // Customised keys glow (hue follows the horizontal position, like the keyboard's wave), the
  // others stay unlit. Only the key mapping keyboard (the one with a "changed" state) is styled;
  // the colours themselves live in sx-features.css.
  const MODE = { default: "off", changed: "lit", forbidden: "dis", systemKey: "sys", hover: "hover", current: "sel", current_hover: "sel" };
  function paintKey(ui, code) {
    if (!ui.status.changed) return;
    for (const [name, state] of Object.entries(ui.status)) {
      const group = state && state.id && state.id[code];
      if (!group || !group.setAttribute || group.style.display === "none") continue;
      const mode = MODE[name] || "off";
      if (group.getAttribute("data-sx-rgb") !== mode) group.setAttribute("data-sx-rgb", mode);
      if (!group.style.getPropertyValue("--sx-h")) {
        let hue = 190;
        // Position read from the drawing's own attributes: no layout work (this runs for every key
        // while the device loads, so it must stay cheap).
        const rect = group.querySelector("rect[x][width]"), svg = group.ownerSVGElement;
        const total = svg && (svg.viewBox?.baseVal?.width || parseFloat(svg.getAttribute("width")));
        if (rect && total > 0) {
          const centre = parseFloat(rect.getAttribute("x")) + parseFloat(rect.getAttribute("width")) / 2;
          hue = Math.round(285 - 285 * Math.min(1, Math.max(0, centre / total)));
        }
        group.style.setProperty("--sx-h", String(hue));
      }
    }
  }

  /* ------------------------------------------------ knob: named controls next to the 3 zones */
  const KNOB_TXT = {
    pt: { title: "Botão Giratório - Knob", hint: "Escolha uma ação e depois a nova função abaixo", rows: ["Girar para cima", "Clique", "Girar para baixo"], def: ["Volume +", "Mudo", "Volume −"], cancel: "Cancelar" },
    es: { title: "Rueda - Knob", hint: "Elige una acción y luego la nueva función abajo", rows: ["Girar arriba", "Clic", "Girar abajo"], def: ["Volumen +", "Silencio", "Volumen −"], cancel: "Cancelar" },
    cn: { title: "旋钮", hint: "先选择动作，再在下方选择新功能", rows: ["向上旋转", "按下", "向下旋转"], def: ["音量加", "静音", "音量减"], cancel: "取消" },
    en: { title: "Knob", hint: "Pick an action, then choose its new function below", rows: ["Turn up", "Click", "Turn down"], def: ["Volume +", "Mute", "Volume −"], cancel: "Cancel" },
  };
  const ARROWS = ['<path d="M12 19V6M6 11l6-6 6 6"/>', '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.4" fill="currentColor"/>', '<path d="M12 5v13M6 13l6 6 6-6"/>'];
  let arrangedAt = 0; // when the side column was last arranged: measuring right after it would force the layout a second time
  const knobUis = new Map(); // key code -> Set of vendor keyboard UI objects that draw it
  let knobCard = null, knobTimer = 0;
  function knobCodes() {
    const list = S().g?.getCurrentDevice()?.deviceType?.other?.knobKeyCodes || [];
    const pick = (re) => list.find((c) => re.test(c));
    const codes = [pick(/VolumeUp$/), pick(/VolumeMute$/), pick(/VolumeDown$/)];
    return codes.every(Boolean) ? codes : null;
  }
  function trackKnob(ui, code) {
    if (!/Volume(Up|Down|Mute)$/.test(code) || !(knobCodes() || []).includes(code)) return;
    if (!knobUis.has(code)) knobUis.set(code, new Set());
    knobUis.get(code).add(ui);
    if (!knobTimer) { knobTimer = setInterval(() => { if (!doc.hidden && performance.now() - arrangedAt > 150) requestAnimationFrame(updateKnob); }, 350); window.addEventListener("resize", () => setTimeout(updateKnob, 160)); }
  }
  function zone(code) { // the visible SVG group of one knob action on the key-mapping keyboard
    for (const ui of knobUis.get(code) || []) {
      if (!ui.root || !ui.root.isConnected) { knobUis.get(code).delete(ui); continue; }
      for (const state of Object.values(ui.status)) {
        const el = state.id[code]; if (!el || el.style.display === "none") continue;
        const r = el.getBoundingClientRect();
        if (r.width > 0) return { el, r };
      }
    }
    return null;
  }
  // The vendor binds each key to a transparent hit rectangle (class = key code) and selects it
  // on "mousedown" with the primary button held. Send exactly that to the rectangle.
  function hitRect(code) {
    for (const ui of knobUis.get(code) || []) {
      const rect = ui.root?.isConnected && ui.root.querySelector("rect." + code);
      if (rect && rect.getBoundingClientRect().width > 0) return rect;
    }
    return null;
  }
  function fire(code, type, buttons) {
    hitRect(code)?.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, buttons, view: window }));
  }
  function selectZone(code) { fire(code, "mousedown", 1); fire(code, "mouseup", 0); }
  // The panel sits between the keyboard and the side column. When the window is too narrow for both,
  // the keyboard drawing is scaled down just enough (only on the tab that shows the panel).
  const PANEL = 172, GAP = 12;
  const scaled = new Set();
  function fitKeyboard(zones) {
    const column = zones && doc.querySelector(".sx-open-profiles")?.parentElement;
    const box = column ? zones[1].el.ownerSVGElement?.parentElement?.parentElement : null; // drawing and its frame
    for (const el of scaled) if (el !== box) { el.style.transform = ""; el.style.transformOrigin = ""; scaled.delete(el); }
    if (!box || !box.offsetWidth) return;
    // offsetWidth and the left edge do not change with the scale (origin on the left)
    // the skin's frame sticks out about 20 px to the right of the drawing
    const extra = zones[1].el.ownerSVGElement?.parentElement?.classList.contains("sx-skinned") ? 34 : 0;
    const room = column.getBoundingClientRect().left - box.getBoundingClientRect().left - PANEL - 2 * GAP - extra;
    const scale = Math.min(1, Math.max(0.7, room / box.offsetWidth));
    const value = scale < 0.995 ? `scale(${scale.toFixed(3)})` : "";
    if (box.style.transform !== value) { box.style.transformOrigin = "left center"; box.style.transform = value; scaled.add(box); }
  }
  /* separate card under the knob card: export / import of the whole setup, with a "?" that says what it does */
  const BK_TXT = {
    pt: { title: "Backup das configurações", exp: "Exportar", imp: "Importar", help: "Exportar salva em um arquivo todas as configurações do software: perfis salvos, configuração atual do teclado, macros, tema e idioma. Importar lê esse arquivo e adiciona o conteúdo sem apagar o que já existe. Use para configurar outro computador ou fazer backup." },
    es: { title: "Copia de la configuración", exp: "Exportar", imp: "Importar", help: "Exportar guarda en un archivo toda la configuración del software: perfiles guardados, configuración actual del teclado, macros, tema e idioma. Importar lee ese archivo y añade el contenido sin borrar lo existente." },
    cn: { title: "配置备份", exp: "导出", imp: "导入", help: "导出会把软件的全部配置（已保存的配置、键盘当前设置、宏、主题和语言）保存到文件；导入会读取该文件并添加内容，不会删除现有内容。" },
    en: { title: "Setup backup", exp: "Export", imp: "Import", help: "Export saves all the software settings to a file: saved profiles, the keyboard's current setup, macros, theme and language. Import reads that file and adds its content without removing anything. Use it to set up another computer or as a backup." },
  };
  let backupCard = null;
  function backupUi(show, anchor) {
    if (!show) { if (backupCard) backupCard.style.display = "none"; return; }
    const T = BK_TXT[lang()] || BK_TXT.en;
    if (!backupCard || backupCard.dataset.lang !== lang()) {
      backupCard?.remove();
      backupCard = doc.createElement("div"); backupCard.id = "sx-backup"; backupCard.dataset.lang = lang();
      const head = doc.createElement("div"); head.className = "sx-bk-head";
      const title = doc.createElement("span"); title.textContent = T.title;
      const help = doc.createElement("button"); help.type = "button"; help.className = "sx-bk-help"; help.textContent = "?"; help.title = T.help; help.setAttribute("aria-label", T.help);
      const tip = doc.createElement("div"); tip.className = "sx-bk-tip"; tip.textContent = T.help; tip.style.display = "none";
      help.addEventListener("click", () => { tip.style.display = tip.style.display === "none" ? "" : "none"; });
      head.append(title, help);
      const row = doc.createElement("div"); row.className = "sx-bk-row";
      [[T.exp, "export"], [T.imp, "import"]].forEach(([label, fn]) => {
        const b = doc.createElement("button"); b.type = "button"; b.textContent = label;
        b.addEventListener("click", () => window.__sxQuickBackup?.[fn]());
        row.appendChild(b);
      });
      backupCard.append(head, row, tip); doc.body.appendChild(backupCard);
    }
    backupCard.style.display = ""; backupCard.style.left = anchor.left + "px"; backupCard.style.top = anchor.top + "px";
  }

  /* the key colour legend ("modified key" / "disabled key") goes under the backup card while the knob card is shown */
  let legendBox = null, legendHome = null;
  function legendRows() {
    const rows = [];
    for (const t of doc.querySelectorAll('div[id="#title"]')) {
      let n = t; for (let i = 0; i < 4 && n; i++) n = n.parentElement; // the row: swatch + text
      if (!n || n.querySelectorAll('div[id="#title"]').length !== 1) continue; // a legend row holds only its own title
      // any language: the row holds the legend swatch (yellow = disabled key, teal = modified key)
      const sw = [...n.querySelectorAll("div")].some((d) => { const c = getComputedStyle(d).backgroundColor; return (c === "rgb(250, 255, 0)" || c === "rgb(240, 160, 0)" || c === "rgb(88, 186, 168)") && d.getBoundingClientRect().width < 24; });
      if (!sw) continue;
      if (!rows.includes(n)) rows.push(n);
    }
    return rows;
  }
  function legendUi(anchor) { // anchor = { left, top } or null (put everything back)
    if (!anchor) {
      if (legendBox && legendHome) { for (const [row, parent, next] of legendHome) { if (row.isConnected || true) { if (parent.isConnected) parent.insertBefore(row, next && next.parentElement === parent ? next : null); } } legendHome = null; }
      if (legendBox) legendBox.style.display = "none";
      return;
    }
    if (!legendBox || !legendBox.isConnected) { legendBox = doc.createElement("div"); legendBox.id = "sx-legend"; doc.body.appendChild(legendBox); }
    if (!legendHome) {
      const rows = legendRows(); if (rows.length < 2) return;
      legendHome = rows.map((r) => [r, r.parentElement, r.nextSibling]);
      for (const r of rows) legendBox.appendChild(r);
    }
    legendBox.style.display = ""; legendBox.style.left = anchor.left + "px"; legendBox.style.top = anchor.top + "px";
  }

  /* a line with an arrowhead from the selected knob action (in the card) to its place on the keyboard */
  let arrowSvg = null;
  function arrowUi(from, to) { // DOMRects or null
    if (!from || !to) { if (arrowSvg) arrowSvg.style.display = "none"; return; }
    if (!arrowSvg || !arrowSvg.isConnected) {
      arrowSvg = doc.createElementNS("http://www.w3.org/2000/svg", "svg"); arrowSvg.id = "sx-knob-arrow";
      arrowSvg.innerHTML = '<path class="l"/><path class="h"/>'; doc.body.appendChild(arrowSvg);
    }
    // elbow connector: out of the card's left edge, a vertical run, then straight into the key (rounded corners)
    const x1 = from.left, y1 = from.top + from.height / 2, x2 = to.right + 3, y2 = to.top + to.height / 2, L = 9, W = 5.5;
    const bx = x2 + L; // line stops at the arrowhead base (head points left)
    let xm = x1 - 16; if (xm < bx + 14) xm = (x1 + bx) / 2;
    const dy = y2 - y1, r = Math.min(7, Math.abs(dy) / 2, Math.abs(x1 - xm), Math.abs(xm - bx)), sg = dy >= 0 ? 1 : -1;
    const d = Math.abs(dy) < 2 ? `M${x1} ${y1}H${bx}`
      : `M${x1} ${y1}H${xm + r}Q${xm} ${y1} ${xm} ${y1 + sg * r}V${y2 - sg * r}Q${xm} ${y2} ${xm - r} ${y2}H${bx}`;
    arrowSvg.querySelector(".l").setAttribute("d", d);
    arrowSvg.querySelector(".h").setAttribute("d", `M${x2} ${y2}L${bx} ${y2 - W}L${bx} ${y2 + W}Z`);
    arrowSvg.style.display = "";
  }

  // Changing page: hide the knob/backup/legend overlays at once (the vendor keeps the old keyboard drawing for a moment) and
  // keep them hidden while the new page settles, then the normal check shows them again only where they belong.
  // The page area is covered (plain background) during the change and revealed only when the new page, with its knob card,
  // skinned keyboard and side column, is complete, so nothing appears piece by piece.
  let pageCover = null;
  document.addEventListener("click", (e) => {
    let side = e.target && e.target.closest && e.target.closest("[data-sx-side]");
    if (!side && e.target && e.target.closest && e.target.closest("#app") && !e.target.closest("#sx-knob,#sx-backup,#sx-legend")) { // a page tab (the tab bar sits just under the keyboard drawing)
      const big = [...doc.querySelectorAll("svg[width]")].find((v) => Number(v.getAttribute("width")) >= 500 && !v.parentElement.closest("svg"));
      const t = e.target.getBoundingClientRect(), b = big && big.getBoundingClientRect();
      if (b && t.top >= b.bottom - 4 && t.top <= b.bottom + 90 && !e.target.closest("button,input,select")) side = doc.querySelector("[data-sx-side]");
    }
    if (!side || pageCover) return;
    let dark = false; try { dark = localStorage.getItem("sx-theme") === "dark"; } catch { /* light */ }
    const cv = pageCover = doc.createElement("div"), t0 = Date.now(); let lastSig = "", stable = 0;
    cv.style.cssText = "position:fixed;top:0;bottom:0;right:0;z-index:100;background:" + (dark ? "#0e1015" : "#f4f5f7") + ";left:" + Math.round(side.getBoundingClientRect().right) + "px";
    doc.body.appendChild(cv);
    // the page has stopped changing: nothing was added to or removed from it for a moment (it used to wait a fixed 1.2 s on every page)
    let lastChange = performance.now(), changed = false; const seenMo = new MutationObserver(() => { lastChange = performance.now(); changed = true; });
    seenMo.observe(doc.getElementById("app") || doc.body, { childList: true, subtree: true });
    if (knobCard) knobCard.style.display = "none"; backupUi(false); legendUi(null); arrowUi(null);
    const poll = () => {
      const el = Date.now() - t0, g = S().g;
      if (performance.now() - arrangedAt < 120) { setTimeout(poll, 60); return; } // the layout was just changed: measure a little later
      let ok = el > 1200 || (changed && el > 250 && performance.now() - lastChange > 140);
      if (ok && el < 2500 && [...doc.querySelectorAll("svg[width]")].some((v) => Number(v.getAttribute("width")) >= 500 && !v.parentElement.closest("svg") && v.classList.contains("sx-pending"))) ok = false; // skin still being drawn
      if (ok) { // the right-hand column (profile selector, read/reset/calibrate, My profiles, look button) must have stopped moving
        const parts = [...doc.querySelectorAll("[data-sx-profsel],.sx-open-profiles,.sx-kb-look,.sx-selhelp,#sx-knob,#sx-backup,[data-sx-factory],.sx-open-profiles ~ *,#app div[style*=\"margin: 5px\"][style*=\"cursor: pointer\"]")].map((n) => { const r = n.getBoundingClientRect(); return Math.round(r.left) + "," + Math.round(r.top) + "," + Math.round(r.width); }).join("|");
        if (doc.querySelector(".sx-open-profiles") && (!doc.querySelector(".sx-kb-look") || (!(S().g && S().g.isFnLayer) && (!doc.querySelector("[data-sx-profsel]") || !doc.querySelector(".sx-selhelp"))))) ok = false; // the Fn page has no profile selector
        else if (parts !== lastSig) { lastSig = parts; stable = 0; ok = false; } else ok = ++stable >= 3;
      }
      if (ok || el > 6000) { window.__sxCover = { ms: el, ok, sig: lastSig }; cv.style.transition = "opacity .2s ease"; cv.style.pointerEvents = "none"; cv.style.opacity = "0"; pageCover = null; seenMo.disconnect(); updateKnob(); setTimeout(() => cv.remove(), 260); } else setTimeout(poll, 60);
    };
    setTimeout(poll, 60);
  }, true);
  function updateKnob() {
    const g = S().g, codes = knobCodes();
    // only on the "custom keys" tab (index 0): the knob has nothing to set on the other tabs
    const zones = codes && g && !g.isFnLayer && !g.current键盘设置页SubpageIndex ? codes.map(zone) : null;
    let visible = !!zones && zones.every(Boolean);
    if (visible) { // hidden while a dialog covers the keyboard
      const r = zones[1].r, top = doc.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      // the vendor dims the page (a fixed layer of z-index 1) while a key is being configured: the card stays, above it.
      // Only a real dialog (a fixed layer above that) hides it.
      let cover = top && top.closest("svg") ? null : top;
      while (cover && cover !== doc.body && getComputedStyle(cover).position !== "fixed") cover = cover.parentElement;
      const dialog = !!cover && cover !== doc.body && (parseInt(getComputedStyle(cover).zIndex, 10) || 0) > 2;
      visible = !!top && !!zones[1].el.ownerSVGElement && !dialog;
    }
    if (!visible) { if (knobCard) knobCard.style.display = "none"; backupUi(false); legendUi(null); arrowUi(null); if (!zones || !zones.every(Boolean)) fitKeyboard(null); return; }
    fitKeyboard(zones);
    const T = KNOB_TXT[lang()] || KNOB_TXT.en;
    if (!knobCard || knobCard.dataset.lang !== lang()) {
      knobCard?.remove();
      knobCard = doc.createElement("div"); knobCard.id = "sx-knob"; knobCard.dataset.lang = lang(); knobCard.title = T.hint;
      const head = doc.createElement("div"); head.className = "sx-knob-title"; head.textContent = T.title; knobCard.appendChild(head);
      T.rows.forEach((name, i) => {
        const b = doc.createElement("button"); b.type = "button";
        b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' + ARROWS[i] + "</svg><span></span><em></em>";
        b.querySelector("span").textContent = name;
        b.addEventListener("click", () => { const c = knobCodes(); if (c) { selectZone(c[i]); setTimeout(updateKnob, 80); setTimeout(() => { window.__sxK = (window.__sxK || 0) + 1; }, 200); } });
        b.addEventListener("mouseenter", () => { const c = knobCodes(); if (c) fire(c[i], "mouseenter", 0); });
        b.addEventListener("mouseleave", () => { const c = knobCodes(); if (c) fire(c[i], "mouseleave", 0); });
        knobCard.appendChild(b);
      });
      const cancel = doc.createElement("button"); cancel.type = "button"; cancel.className = "sx-knob-cancel"; cancel.textContent = T.cancel;
      cancel.addEventListener("click", () => {
        const g1 = S().g; if (!g1) return;
        try { g1.reset_键盘_选中状态?.(); g1.当前选中按键_单键 = null; if (g1.当前选中按键_多键) g1.当前选中按键_多键.length = 0; g1.改键_显示高亮 = false; } catch (e) { console.warn("sx knob cancel", e); }
        setTimeout(updateKnob, 60); setTimeout(() => { window.__sxK = (window.__sxK || 0) + 1; }, 120);
      });
      knobCard.appendChild(cancel);
      doc.body.appendChild(knobCard);
    }
    knobCard.style.display = "";
    const now = codes.map(zone); // measured again: the drawing may just have been scaled
    if (now.every(Boolean)) {
      const root = now[1].el.ownerSVGElement.parentElement, frame = root.getBoundingClientRect(), top = Math.min(...now.map((z) => z.r.top));
      knobCard.style.left = Math.round(frame.right + GAP + (root.classList.contains("sx-skinned") ? 34 : 0)) + "px"; knobCard.style.top = Math.round(top - 8) + "px";
    }
    const anySel = codes.some((c) => g.keyboardState?.keys?.[c]?.isSelected);
    { // arrow from the selected action to the knob on the keyboard
      const idx = codes.findIndex((c) => g.keyboardState?.keys?.[c]?.isSelected), btns = [...knobCard.querySelectorAll(":scope > button:not(.sx-knob-cancel)")];
      const z = idx >= 0 ? codes.map(zone)[idx] : null;
      arrowUi(z && btns[idx] ? btns[idx].getBoundingClientRect() : null, z ? z.r : null);
    }
    const cb = knobCard.querySelector(".sx-knob-cancel"); if (cb) cb.style.display = anySel ? "" : "none";
    { // while the Click is being configured: what 1 click and 2 clicks do (the same for every profile)
      const want = !!g.keyboardState?.keys?.[codes[1]]?.isSelected && !!window.__sxKnobClick;
      let box = knobCard.querySelector(".sx-knob-click");
      if (want && (!box || box.dataset.lang !== lang())) { box?.remove(); const inner = window.__sxKnobClick(); if (inner) { box = doc.createElement("div"); box.className = "sx-knob-click"; box.dataset.lang = lang(); box.appendChild(inner); knobCard.insertBefore(box, cb); } else box = null; }
      if (box) box.style.display = want ? "" : "none";
      if (!want && box) box.remove(); // rebuilt next time, so it shows the current values
    }
    { // the backup card sits right under the knob card (hidden while a knob action is being configured: the Cancel button takes that place)
      const kr = knobCard.getBoundingClientRect();
      backupUi(!anySel && kr.width > 0, { left: Math.round(kr.left), top: Math.round(kr.bottom + 8) });
      if (!anySel && backupCard && backupCard.style.display !== "none") { const br = backupCard.getBoundingClientRect(); legendUi({ left: Math.round(br.left + 4), top: Math.round(br.bottom + 8) }); } else legendUi(null);
    }
    [...knobCard.querySelectorAll(":scope > button:not(.sx-knob-cancel)")].forEach((b, i) => {
      const c = currentConfig(codes[i]), label = (c && labelFor(c)) || T.def[i];
      const em = b.querySelector("em"); if (em.textContent !== label) em.textContent = label;
      b.classList.toggle("changed", !!c);
      b.classList.toggle("selected", !!g.keyboardState?.keys?.[codes[i]]?.isSelected);
      b.title = T.rows[i] + ": " + label;
    });
  }

  /* ------------------------------------------------ key being configured stays lit
   * While a key is being configured the vendor dims the whole page with a fixed layer. A hole is cut in that layer
   * over the key (or keys) being configured, so they show undimmed on the keyboard. */
  let dimLayer = null;
  function spotlight() {
    const g = S().g; if (!g) return;
    if (!g.改键_显示高亮) { if (dimLayer) { dimLayer.style.clipPath = ""; dimLayer = null; } return; }
    if (!dimLayer || !dimLayer.isConnected) {
      dimLayer = [...doc.querySelectorAll("div")].find((d) => {
        const st = d.getAttribute("style") || ""; if (!/position:\s*fixed/.test(st) || !/inset:\s*0/.test(st)) return false;
        const cs = getComputedStyle(d); return cs.zIndex === "1" && /rgba\(0, 0, 0, 0?\.[1-9]/.test(cs.backgroundColor);
      }) || null;
    }
    if (!dimLayer) return;
    const codes = [...new Set([g.当前选中按键_单键, ...(g.当前选中按键_多键 || [])].filter(Boolean))];
    const holes = [];
    for (const c of codes) {
      for (const r of doc.querySelectorAll("rect." + c)) {
        const b = r.getBoundingClientRect(); if (b.width < 4 || b.height < 4) continue;
        holes.push(`M${(b.left - 4).toFixed(1)} ${(b.top - 4).toFixed(1)}h${(b.width + 8).toFixed(1)}v${(b.height + 8).toFixed(1)}h${-(b.width + 8).toFixed(1)}z`); break;
      }
    }
    const value = holes.length ? `path(evenodd, "M0 0H${innerWidth}V${innerHeight}H0z ${holes.join(" ")}")` : "";
    if (dimLayer.style.clipPath !== value) dimLayer.style.clipPath = value;
  }
  setInterval(spotlight, 250);

  /* ------------------------------------------------ 2. keep me signed in */
  const TXT = {
    pt: ["Manter conectado", "Continua logado depois de fechar o app ou reiniciar o computador", "Desligado: a sessão é encerrada na próxima abertura"],
    es: ["Mantener la sesión iniciada", "Sigue conectado tras cerrar la app o reiniciar el equipo", "Desactivado: la sesión se cierra en el próximo inicio"],
    cn: ["保持登录", "关闭软件或重启电脑后保持登录", "关闭后：下次启动时退出登录"],
    en: ["Keep me signed in", "Stay signed in after closing the app or restarting the computer", "Off: you are signed out the next time the app opens"],
  };
  function keepRow() {
    const [title, onText, offText] = TXT[lang()] || TXT.en;
    const row = doc.createElement("label"); row.className = "sx-keep";
    const box = doc.createElement("input"); box.type = "checkbox"; box.checked = lsGet("sx-keep-login") !== "0";
    const knob = doc.createElement("span"); knob.className = "sx-toggle";
    const text = doc.createElement("span"); text.className = "sx-keep-text";
    const b = doc.createElement("b"); b.textContent = title; const small = doc.createElement("small");
    small.textContent = box.checked ? onText : offText; text.append(b, small);
    box.addEventListener("change", () => { lsSet("sx-keep-login", box.checked ? "1" : "0"); small.textContent = box.checked ? onText : offText; });
    row.append(box, knob, text); return row;
  }
  const findText = (value) => value && doc.evaluate(`//*[normalize-space(text())=${JSON.stringify(value)}]`, doc.body, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue;
  // same idea as the AI row: look only for a few passes after the page changed
  const pageNow = () => { try { return S().g ? S().g._currentHomePageIndex : undefined; } catch { return undefined; } };
  let keepLast, keepTries = 0, keepPage, keepAt = 0;
  function keepDue() {
    const p = pageNow(), now = Date.now();
    if (p === undefined) { if (now - keepAt < 3000) return false; keepAt = now; return true; }
    if (p !== keepLast) { keepLast = p; keepTries = 8; }
    if (p === keepPage) { if (now - keepAt < 3000) return false; keepAt = now; return true; }
    if (keepTries > 0) { keepTries--; return true; }
    return false;
  }
  function injectKeepRow() {
    const s = S(); if (!s.dt) return;
    const d = s.dt();
    // logged-out page: below the description; logged-in page: above the "sign out" button
    const anchor = findText(d["登录后即可下载发布作品"] || "Log in to download and publish your works") || findText(d["退出登录"]);
    if (!anchor) return;
    keepPage = pageNow();
    let host = anchor.parentElement;
    for (let i = 0; i < 4 && host && host.getBoundingClientRect().width < 320; i++) host = host.parentElement;
    if (!host || host.querySelector(":scope .sx-keep")) return;
    host.appendChild(keepRow());
  }

  /* ------------------------------------------------ silent start option ("More" page, under the start-up options)
   * A switch in the vendor's own row style: when on, the app that Windows starts at login stays in the tray (no window).
   * The setting is kept by the main process (sx-main.js). */
  const SILENT_TXT = {
    pt: ["Iniciar em modo silencioso (somente na bandeja)", "Ao iniciar com o Windows, o programa abre direto na bandeja do sistema, sem mostrar a janela."],
    es: ["Iniciar en modo silencioso (solo en la bandeja)", "Al iniciar con Windows, el programa se abre directamente en la bandeja del sistema, sin mostrar la ventana."],
    cn: ["静默启动（仅托盘）", "随 Windows 启动时直接在系统托盘运行，不显示窗口。"],
    en: ["Silent start (tray only)", "When started with Windows, the app opens straight into the system tray without showing its window."],
  };
  function silentRow() {
    const T = SILENT_TXT[lang()] || SILENT_TXT.en;
    const row = doc.createElement("div"); row.className = "sx-silent"; row.dataset.lang = lang(); row.title = T[1];
    const text = doc.createElement("div"); text.className = "sx-silent-text"; text.textContent = T[0];
    const wrap = doc.createElement("label"); wrap.className = "sx-silent-wrap";
    const box = doc.createElement("input"); box.type = "checkbox"; box.setAttribute("aria-label", T[0]);
    try { box.checked = !!window.require("electron").ipcRenderer.sendSync("sx-silent-get"); } catch { box.checked = false; }
    const sw = doc.createElement("span"); sw.className = "sx-silent-switch";
    box.addEventListener("change", () => { try { window.require("electron").ipcRenderer.send("sx-silent-set", box.checked); } catch { /* ignore */ } });
    wrap.append(box, sw); row.append(text, wrap); return row;
  }
  let silentAt = 0;
  function injectSilentRow() {
    const now = performance.now(); if (now - silentAt < 250) return; silentAt = now; // the page search below is not free
    const d = S().dt && S().dt(); const word = d && d["开机启动"]; if (!word) return;
    const exist = doc.querySelector(".sx-silent");
    if (exist && exist.isConnected && exist.dataset.lang === lang()) return;
    const leaf = findText(word); if (!leaf) { exist?.remove(); return; }
    let row = leaf; for (let i = 0; i < 5 && row; i++) row = row.parentElement; // title -> ... -> the option row (flex, bottom border)
    const list = row && row.parentElement; if (!row || !list || !row.getAttribute("style")?.includes("border-bottom")) return;
    exist?.remove();
    const mine = silentRow(); (list.children[1] || row).after(mine); // after "minimise to tray on close"
  }

  /* ------------------------------------------------ microphone key */
  const MIC = {
    pt: ["Microfone desativado", "Microfone ativado", "Mutar / ativar microfone", "Não foi possível controlar o microfone"],
    es: ["Micrófono silenciado", "Micrófono activado", "Silenciar / activar micrófono", "No se pudo controlar el micrófono"],
    cn: ["麦克风已静音", "麦克风已开启", "麦克风开关", "无法控制麦克风"],
    en: ["Microphone muted", "Microphone on", "Mute / unmute microphone", "Could not control the microphone"],
  };
  function osd(data) {
    try {
      window.require("electron").ipcRenderer.send("sx-osd", { theme: doc.documentElement.getAttribute("data-sx-theme") || "dark", ...data });
    } catch (e) { console.warn("sx osd", e); }
  }
  let micBusy = false;
  // Called when the keyboard reports the "microphone" key (the vendor app only showed "not supported").
  window.__sxMicToggle = () => {
    if (Date.now() - (window.__sxProfileKeyAt || 0) < 5000) return; // echo of the "Switch keyboard profile" press, not the microphone key
    if (micBusy) return; micBusy = true;
    const T = MIC[lang()] || MIC.en;
    try {
      const path = window.require("path"), { execFile } = window.require("child_process");
      const root = window.require("@electron/remote").app.getAppPath();
      execFile(path.join(root, "sx", "sx-mic.exe"), ["toggle"], { windowsHide: true, timeout: 5000 }, (error, stdout) => {
        micBusy = false;
        const state = String(stdout || "").trim();
        if (error || (state !== "muted" && state !== "unmuted")) { osd({ title: T[3], icon: "info" }); return; }
        const muted = state === "muted";
        osd({ title: muted ? T[0] : T[1], icon: muted ? "mic-off" : "mic" });
      });
    } catch (e) { micBusy = false; console.warn("sx mic", e); }
  };

  /* ------------------------------------------------ Discord mute keys (function list: "Discord microphone" / "Discord audio") */
  const DISC = {
    pt: { mic: "Discord: microfone alternado (Ctrl+Shift+Alt+F13)", aud: "Discord: áudio alternado (Ctrl+Shift+Alt+F14)", none: "Discord não está aberto", fail: "Não foi possível controlar o Discord" },
    es: { mic: "Discord: micrófono alternado (Ctrl+Shift+Alt+F13)", aud: "Discord: audio alternado (Ctrl+Shift+Alt+F14)", none: "Discord no está abierto", fail: "No se pudo controlar Discord" },
    en: { mic: "Discord microphone toggled (Ctrl+Shift+Alt+F13)", aud: "Discord audio toggled (Ctrl+Shift+Alt+F14)", none: "Discord is not running", fail: "Could not control Discord" },
  };
  const discBusy = {};
  // n = 1: what Discord hears from the microphone; n = 2: what Discord plays. Only Discord's own audio sessions change.
  window.__sxDiscord = (n) => {
    const what = n === 1 ? "mic" : "audio"; if (discBusy[what]) return; discBusy[what] = true;
    const T = DISC[lang()] || DISC.en;
    try {
      const path = window.require("path"), { execFile } = window.require("child_process");
      const root = window.require("@electron/remote").app.getAppPath();
      execFile(path.join(root, "sx", "sx-discord.exe"), [what, "key"], { windowsHide: true, timeout: 5000 }, (error, stdout) => {
        discBusy[what] = false;
        const state = String(stdout || "").trim();
        if (error && error.code === 3) { osd({ title: T.none, icon: "info" }); return; }
        if (error || state !== "sent") { osd({ title: T.fail, icon: "info" }); return; }
        osd({ title: n === 1 ? T.mic : T.aud, icon: n === 1 ? "mic" : "info" });
      });
    } catch (e) { discBusy[what] = false; console.warn("sx discord", e); }
  };

  /* ------------------------------------------------ 3. sidebar marker */
  function markSidebar() {
    const img = doc.querySelector('img[src$="topnav_logo.png"]'); if (!img || img.closest("[data-sx-side]")) return;
    for (let a = img.parentElement, d = 0; a && a !== doc.body && d < 12; d++, a = a.parentElement) {
      const r = a.getBoundingClientRect();
      if (r.left <= 2 && r.height >= innerHeight * 0.85 && r.width < innerWidth * 0.4) { a.setAttribute("data-sx-side", ""); break; }
    }
  }

  /* ------------------------------------------------ 3b. side column: two columns when there is room
   * The buttons on the right of the keyboard are taller than the drawing (more so on the switch tab, which adds
   * three legend lines) and push the tab panel down. On every tab but "custom keys" (whose gap holds the knob panel)
   * the second group of buttons moves into the empty gap beside the first: the drawing and the buttons keep their
   * size and the panel below gets the height that was wasted. Without room for both, nothing changes. */
  function layoutTop() {
    const g0 = S().g, mapping = !!g0 && (g0.isFnLayer || !g0.current键盘设置页SubpageIndex);
    const kt = mapping ? "custom" : (g0.current键盘设置页SubpageIndex === 1 ? "switch" : "other"); if (doc.documentElement.getAttribute("data-sx-keytab") !== kt) doc.documentElement.setAttribute("data-sx-keytab", kt);
    const col = doc.querySelector(".sx-open-profiles")?.parentElement?.parentElement; if (!col || !col.parentElement) return;
    const top = col.parentElement, kb = top.children[1], g = S().g;
    // the switch-type number on the keys and its legend line belong to the other tabs, not to key mapping
    for (const row of col.querySelectorAll("div")) {
      if (row.children.length !== 2 || row.textContent.length > 40 || row.getBoundingClientRect().height > 40 || !/switch|interruptor|开关|轴体|開關/i.test(row.textContent)) continue;
      if (mapping) { if (row.style.display !== "none") { row.dataset.sxD = row.style.display; row.style.display = "none"; } }
      else if (row.style.display === "none" && row.dataset.sxD !== undefined) { row.style.display = row.dataset.sxD; delete row.dataset.sxD; }
    }
    if (top.parentElement?.parentElement && !top.parentElement.parentElement.hasAttribute("data-sx-fixcont")) top.parentElement.parentElement.setAttribute("data-sx-fixcont", "");
    if (top.parentElement && !top.parentElement.hasAttribute("data-sx-fixtop")) top.parentElement.setAttribute("data-sx-fixtop", ""); // the keyboard preview keeps its height; the tab panel below gets what is left
    const custom = !!g && !g.isFnLayer && !g.current键盘设置页SubpageIndex;
    // Nothing that decides the arrangement changed since the last run: skip the measure/zoom/measure cycle (each one forces a full layout of the heavy keyboard page)
    const svg0 = kb && kb.querySelector("svg"), fp = [kb ? kb.offsetWidth : 0, kb ? kb.offsetHeight : 0, top.clientWidth, custom ? 1 : 0, mapping ? 1 : 0, col.children.length, col.textContent.length, svg0 ? svg0.getAttribute("width") + "x" + svg0.getAttribute("height") : "", innerWidth, innerHeight].join("|");
    if (col.dataset.sxFp === fp) return;
    // the key-mapping tab has a taller side column (knob panel): shrink it to the preview height so the top section
    // (and with it the tab panel below) has the same height on every tab
    if (kb && kb.offsetHeight) {
      if (col.style.zoom) col.style.zoom = "";
      const nat = col.offsetHeight, zz = custom && nat > kb.offsetHeight ? Math.floor(kb.offsetHeight / nat * 1000) / 1000 : 0;
      if (zz) col.style.zoom = String(zz);
    }
    // one keyboard-preview size on every tab: the vendor scales the drawing differently per tab, so the scale is fixed
    // here to whatever fits the preview box (the box itself has the same size on all tabs)
    const sv = kb && kb.querySelector("svg"), sw = sv && sv.parentElement;
    if (sv && sw && kb.contains(sw) && sw !== kb) {
      const nw = Number(sv.getAttribute("width")) || 0, nh = Number(sv.getAttribute("height")) || 0;
      if (nw && nh && kb.clientWidth && kb.clientHeight) {
        const s = Math.min(kb.clientWidth / nw, kb.clientHeight / nh).toFixed(3);
        if (sw.style.getPropertyValue("--sx-s") !== s) sw.style.setProperty("--sx-s", s);
        if (!sw.hasAttribute("data-sx-kbsvg")) sw.setAttribute("data-sx-kbsvg", "");
      }
    }
    if (!col.dataset.sxW || (col.getAttribute("data-sx-cols") !== "2" && !col.style.minWidth)) { const z0 = col.style.zoom, m0 = col.style.minWidth; col.style.zoom = ""; col.style.minWidth = ""; col.dataset.sxW = String(col.offsetWidth || 182); col.style.zoom = z0; col.style.minWidth = m0; }
    const w = Number(col.dataset.sxW) || 182;
    const room = !!kb && top.clientWidth >= kb.offsetWidth + 2 * w + 60, want = !custom && room;
    // the side column keeps the same width on every tab, so the keyboard preview sits at the same place and size everywhere
    const mw = room ? Math.round((2 * w - 8) / (Number(col.style.zoom) || 1)) + "px" : ""; if (col.style.minWidth !== mw) col.style.minWidth = mw;
    // key-mapping tab: the knob card sits in the left part of the column, so the buttons move to its right part
    const pl = custom && room ? Math.round((w - 8) / (Number(col.style.zoom) || 1)) + "px" : "";
    if (col.style.paddingLeft !== pl) { col.style.paddingLeft = pl; col.style.boxSizing = pl ? "border-box" : ""; }
    // the profile selector sits in the right-hand group (same left edge as the buttons), like on the key-mapping tab
    const pr = want ? Math.round((w - 4) / (Number(col.style.zoom) || 1)) + "px" : ""; if (col.style.getPropertyValue("--sx-pr") !== pr) { if (pr) col.style.setProperty("--sx-pr", pr); else col.style.removeProperty("--sx-pr"); }
    if (want !== (col.getAttribute("data-sx-cols") === "2")) {
      if (want) col.setAttribute("data-sx-cols", "2"); else col.removeAttribute("data-sx-cols");
      if (want) top.parentElement?.setAttribute("data-sx-topwrap", ""); else top.parentElement?.removeAttribute("data-sx-topwrap");
    }    col.dataset.sxFp = fp;
  }
  // "selection method" / "saving method" rows move into the empty lower-right area of the travel panel (frees height, so the tab bar stops covering the keyboard)
  function moveOpts() {
    for (const w of doc.querySelectorAll('#app div[style*="gap: 16px"][style*="flex-wrap: wrap"]')) {
      if (w.children.length !== 4 || !/gap: 10px/.test(w.children[0].getAttribute("style") || "") || !/gap: 0px/.test(w.children[1].getAttribute("style") || "")) continue;
      const content = w.parentElement?.nextElementSibling, pane = content && content.children.length === 2 ? content.children[1] : null;
      if (!pane) continue;
      const sel = w.children[0], sav = w.children[1];
      sel.setAttribute("data-sx-opt", "sel"); sav.setAttribute("data-sx-opt", "sav");
      const outer = w.parentElement; outer.setAttribute("data-sx-opt", "misc");
      pane.appendChild(outer); pane.appendChild(sel); pane.appendChild(sav);
    }
  }
  // the dead-zone button: tagged so it can be given a proper size (its caption used to be squeezed onto two lines)
  // square key-like buttons whose caption is a whole phrase (toggle-switch modes) get the wider size; real keys stay as they are
  function tagWideButtons() {
    for (const b of doc.querySelectorAll('#app div[style*="clamp(2.5rem, 4vw, 3.5rem)"][style*="padding: 11px 18px"]:not([data-sx-w])')) {
      const t = b.textContent.trim(); b.setAttribute("data-sx-w", "1");
      if (t.length > 9 && !b.querySelector("svg")) b.setAttribute("data-sx-wide", "");
    }
  }
  function tagDeadZone() {
    tagWideButtons();
    for (const t of doc.querySelectorAll('#app div[style*="padding: 6px 24px"][style*="border-radius: 6px"]')) {
      if (!t.hasAttribute("data-sx-dz") && /zona morta|dead ?zone|死区|zona muerta|zone morte|totzone/i.test(t.textContent)) t.setAttribute("data-sx-dz", "");
    }
  }
  window.addEventListener("resize", () => setTimeout(() => { try { layoutTop(); } catch {} }, 120));

  /* ------------------------------------------------ 3c. factory reset in the sidebar, GitHub link by the language selector */
  const REPO_URL = "https://github.com/alazter/AttackShark_R98HE_REMIX";
  const GH_TIP = { pt: "Projeto no GitHub", es: "Proyecto en GitHub", cn: "GitHub 项目", en: "Project on GitHub" };
  const GH_PATH = "M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.37-3.87-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.58.23 2.75.11 3.04.74.81 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z";
  const UP_TIP = { pt: "Verificar atualizações", es: "Buscar actualizaciones", cn: "检查更新", en: "Check for updates" };
  function githubButton() {
    if (doc.getElementById("sx-github")) return;
    const sel = [...doc.querySelectorAll("#app svg")].find((s) => s.style && s.style.cursor === "pointer" && s.closest("div[style*='cursor: pointer']") && s.getBoundingClientRect().top < 60 && s.getBoundingClientRect().left > 200 && s.getBoundingClientRect().width > 90);
    const host = sel && sel.closest("div[style*='cursor: pointer']"); if (!host || !host.parentElement) return;
    const b = doc.createElement("button"); b.id = "sx-github"; b.type = "button"; b.title = GH_TIP[lang()] || GH_TIP.en; b.setAttribute("aria-label", b.title);
    b.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="' + GH_PATH + '"/></svg>';
    b.addEventListener("click", () => { try { window.require("electron").shell.openExternal(REPO_URL); } catch { window.open(REPO_URL, "_blank"); } });
    host.after(b);
    const u = doc.createElement("button"); u.id = "sx-update"; u.type = "button"; u.title = UP_TIP[lang()] || UP_TIP.en; u.setAttribute("aria-label", u.title);
    u.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 0 1-15.5 6.2L3 16"/><path d="M3 12A9 9 0 0 1 18.5 5.8L21 8"/><path d="M21 3v5h-5"/><path d="M3 21v-5h5"/></svg>';
    u.addEventListener("click", () => {
      if (u.classList.contains("busy")) return; u.classList.add("busy");
      try { const ipc = window.require("electron").ipcRenderer; ipc.once("sx-update-done", () => u.classList.remove("busy")); ipc.send("sx-update-check"); setTimeout(() => u.classList.remove("busy"), 40000); } catch { u.classList.remove("busy"); }
    });
    b.after(u);
  }
  // "restore factory settings" lives in the left sidebar, under the menu
  function moveFactory() {
    const word = (S().dt && S().dt()["恢复出厂设置"]); if (!word) return;
    const side = doc.querySelector("[data-sx-side]"); if (!side) return;
    const spacer = [...side.children].find((c) => c.style && c.style.flex.startsWith("1 1") && c.children.length === 0) || [...side.children].find((c) => c.style && c.style.flex.startsWith("1 1"));
    if (!spacer) return;
    const leaf = doc.evaluate("//*[normalize-space(text())=" + JSON.stringify(word) + "]", doc.body, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue;
    const btn = leaf && leaf.closest("div[style*='cursor: pointer']");
    if (!btn || side.contains(btn)) return;
    spacer.querySelectorAll("[data-sx-factory]").forEach((o) => o.remove()); // a stale copy from a page that no longer exists
    btn.setAttribute("data-sx-factory", ""); btn.parentElement?.setAttribute("data-sx-fbar", "");
    spacer.style.justifyContent = "flex-end"; spacer.appendChild(btn);
  }

  let timer = 0;
  // the onboard profile selector (first child of the side column that holds "My profiles") goes above everything else in the column
  function tagProfileSelector() {
    const col = doc.querySelector(".sx-open-profiles")?.parentElement, p = col?.parentElement; if (!col || !p) return;
    let sel = [...p.children].find((c) => c.hasAttribute("data-sx-profsel"));
    if (!sel) {
      // the dropdown with the current onboard profile ("Perfil 1" / "Profile 1"): the child whose whole text is "<word> <digit>"
      sel = [...col.children].find((c) => /^\S+\s?\d$/.test((c.innerText || "").trim()) && !c.querySelector("button"));
      if (!sel) return;
      sel.setAttribute("data-sx-profsel", ""); sel.style.alignSelf = "flex-start"; sel.style.marginTop = "1rem";
    }
    if (p.firstElementChild !== sel) p.insertBefore(sel, p.firstElementChild);
  }
  // every "?" of the side column ends up in one vertical line: the vendor ones are nudged to the leftmost one and the profile selector's follows
  function alignHelps() {
    const mine = doc.querySelector(".sx-selhelp"), box = doc.querySelector("[data-sx-profsel]"), op = doc.querySelector(".sx-open-profiles"); if (!mine || !box || !op) return;
    const colLeft = op.getBoundingClientRect().left;
    const hs = [...doc.querySelectorAll('#app div[style*="margin: 5px"][style*="cursor: pointer"]')].filter((d) => { const r = d.getBoundingClientRect(); return d.querySelector(":scope > svg") && r.left > colLeft && r.left < colLeft + 220 && r.top < 420 && r.width > 0; });
    if (!hs.length) return;
    const base = hs.map((d) => d.getBoundingClientRect().left - (parseFloat(d.dataset.sxNudge) || 0));
    const target = Math.min(...base);
    hs.forEach((d, i) => { const dx = Math.round(target - base[i]); if ((parseFloat(d.dataset.sxNudge) || 0) !== dx) { d.dataset.sxNudge = dx; d.style.transform = dx ? "translateX(" + dx + "px)" : ""; } });
    const hr = hs[0].getBoundingClientRect(), mr = mine.getBoundingClientRect(), dx2 = hr.left + hr.width / 2 - (mr.left + mr.width / 2); // measured: follow the vendor icons' centre
    if (Math.abs(dx2) >= 0.5) mine.style.setProperty("left", Math.round((parseFloat(mine.style.left) || mine.offsetLeft) + dx2) + "px", "important");
  }
  function tick() { timer = 0; if (S().g && S().g._isInitializingDevice) { timer = setTimeout(tick, 1500); return; } try { markSidebar(); tagProfileSelector(); alignHelps(); moveFactory(); githubButton(); layoutTop(); moveOpts(); tagDeadZone(); if (keepDue()) injectKeepRow(); injectSilentRow(); } catch (e) { console.warn("sx features", e); } }
  // everything that places the side column, in dependency order; run twice because the zoom of layoutTop depends on the column the other steps build
  // two-column tabs: "Read device configuration" (+ its "?") is shown in the right-hand group, under the profile selector.
  // The vendor row stays where React put it (hidden, out of the flow); a copy is shown and forwards its clicks to the original,
  // so no framework-owned node is ever moved.
  function moveLer() {
    const op = doc.querySelector(".sx-open-profiles"), rg = op && op.parentElement, col = rg && rg.parentElement; if (!col) return;
    let clone = rg.querySelector(":scope > .sx-ler-clone");
    const kb = () => rg.querySelector(":scope > .sx-kb-look");
    if (col.getAttribute("data-sx-cols") !== "2") { if (op.nextElementSibling !== kb() && rg.contains(op) && op === rg.firstElementChild) rg.insertBefore(op, kb()); if (clone) clone.remove(); col.querySelectorAll("[data-sx-lerorig]").forEach((o) => o.removeAttribute("data-sx-lerorig")); return; }
    let orig = col.querySelector("[data-sx-lerorig]");
    if (!orig) { const left = [...col.children].find((c) => c !== rg && !c.hasAttribute("data-sx-profsel") && c.children.length > 3); orig = left && left.firstElementChild; if (!orig || !orig.querySelector("div")) return; orig.setAttribute("data-sx-lerorig", ""); }
    const html = orig.innerHTML;
    if (!clone) {
      clone = doc.createElement("div"); clone.className = "sx-ler-clone " + (orig.className || ""); clone.style.cssText = orig.style.cssText;
      clone.addEventListener("click", (e) => {
        const path = []; for (let n = e.target; n && n !== clone; n = n.parentElement) path.unshift([...n.parentElement.children].indexOf(n));
        let t = orig; for (const i of path) t = t && t.children[i]; (t || orig).click();
      });
      rg.insertBefore(clone, kb());
    }
    if (clone.dataset.h !== html) { clone.innerHTML = html; clone.dataset.h = html; }
    if (clone.nextElementSibling !== kb()) rg.insertBefore(clone, kb());
    if (rg.firstElementChild !== op) rg.insertBefore(op, rg.firstElementChild); // "My profiles" takes the top place
  }
  // button on the magnetic-switch settings page: every key back to the factory values at once
  const RESET_TXT = {
    pt: ["Restaurar switches ao padrão", "Clique de novo para confirmar", "Restaurando…", "Switches restaurados ao padrão de fábrica", "Não foi possível restaurar"],
    en: ["Reset switches to default", "Click again to confirm", "Resetting…", "Switches reset to factory defaults", "Could not reset"],
    es: ["Restablecer switches", "Haz clic de nuevo para confirmar", "Restableciendo…", "Switches restablecidos a fábrica", "No se pudo restablecer"],
    cn: ["恢复磁轴默认设置", "再次点击以确认", "正在恢复…", "磁轴已恢复出厂设置", "无法恢复"],
  };
  function switchReset() {
    let b = doc.querySelector(".sx-swreset");
    const panel = doc.documentElement.getAttribute("data-sx-keytab") === "switch" ? [...doc.querySelectorAll('#app div[style*="flex: 1 1 400px"][style*="flex-direction: column"]')].find((p) => p.children.length >= 3 && p.getBoundingClientRect().left > 700) : null;
    if (!panel) { if (b) b.remove(); return; }
    const tx = RESET_TXT[lang()] || RESET_TXT.en;
    if (!b) {
      b = doc.createElement("button"); b.type = "button"; b.className = "sx-swreset"; b.textContent = tx[0];
      let armed = 0, busy = false;
      b.addEventListener("click", async () => {
        if (busy) return;
        if (!armed) { b.textContent = tx[1]; b.classList.add("armed"); armed = setTimeout(() => { armed = 0; b.textContent = tx[0]; b.classList.remove("armed"); }, 3500); return; }
        clearTimeout(armed); armed = 0; busy = true; b.classList.remove("armed"); b.textContent = tx[2]; b.disabled = true;
        try {
          await window.__sxLib.resetSwitches(); b.textContent = tx[3];
          // the key preview still shows the old values: have the app read the configuration back from the keyboard
          setTimeout(() => { const o = doc.querySelector("[data-sx-lerorig]"); if (!o) return; let t = o; while (t.firstElementChild) t = t.firstElementChild; t.click(); }, 500);
        } catch (e) { console.warn("sx reset", e); b.textContent = tx[4]; }
        b.disabled = false; busy = false; setTimeout(() => { b.textContent = tx[0]; }, 3500);
      });
    }
    if (b.parentElement !== panel || panel.lastElementChild !== b) panel.appendChild(b);
  }
  function arrange() {
    const pl = window.__sxProfLayout; if (pl) pl.inject();
    if (window.__sxLookLayout) window.__sxLookLayout();
    tagProfileSelector(); if (pl) pl.enhance();
    layoutTop(); moveLer(); alignHelps(); try { switchReset(); } catch {}
  }
  function start() {
    // The layout fixes run right here, in the observer callback, so a new tab is already arranged when the
    // browser paints it (running them 400 ms later showed the vendor layout first and then a visible jump).
    let mo, busy = false, rafQ = 0;
    const quick = () => {
      if (busy) return; busy = true;
      try { moveFactory(); githubButton(); moveOpts(); tagDeadZone(); injectSilentRow(); arrange(); arrange(); try { updateKnob(); } catch {} arrange(); arrangedAt = performance.now(); } catch (e) { console.warn("sx features", e); }
      finally { try { mo.takeRecords(); } catch {} busy = false; }
    };
    mo = new MutationObserver((muts) => {
      if (busy) return;
      if (!muts.some((m) => [...m.addedNodes].some((n) => n.nodeType === 1 && !(n instanceof SVGElement) && !/(^|\s)sx-/.test(typeof n.className === "string" ? n.className : "")))) return; // SVG-only insertions (keyboard/cell drawings) never affect these layout fixes
      // once per frame, right before it is painted (all the vendor changes of that frame are in): one layout instead of one per change
      if (!(S().g && S().g._isInitializingDevice) && !rafQ) rafQ = requestAnimationFrame(() => { rafQ = 0; if (!(S().g && S().g._isInitializingDevice)) quick(); });
      if (!timer) timer = setTimeout(tick, 400);
    });
    mo.observe(doc.body, { subtree: true, childList: true });
    timer = setTimeout(tick, 800);
  }
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", start); else start();
})();
