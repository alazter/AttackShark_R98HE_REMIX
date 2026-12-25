/* Sanitized build: animated preview of the selected light effect on the keyboard drawing of the
 * lighting page. It is a simulation on screen only (nothing extra is sent to the keyboard): effect,
 * colour, brightness, speed and direction follow the current settings. Pressing keys while the app
 * is focused triggers the reactive effects; otherwise random presses demonstrate them. */
(() => {
  "use strict";
  const doc = document;
  const TAU = Math.PI * 2;
  const S = () => window.__sx || {};
  const frac = (v) => v - Math.floor(v);
  const bump = (d, w) => Math.exp(-(d * d) / (w * w));
  const noise = (n) => frac(Math.sin(n * 127.1 + 311.7) * 43758.5453);

  let view = null; // { svg, canvas, badge, keys, ku, w, h, box }
  let customLoaded = null, customAsked = 0; // layer of the custom effect that was read for the preview
  let presses = [], lastReal = 0, lastDemo = 0, raf = 0, lastFrame = 0;

  const REACTIVE = ["LightRipple", "LightPressAction", "LightPressActionOff", "LightLaser"];
  const age = (p, t) => t - p.t;

  /* All effects share the look of "Wave": saturated rainbow colours that travel across the whole board,
   * smooth (eased) brightness and a soft base light, so nothing ever looks flat or switched off. */
  const clamp01 = (x) => Math.min(1, Math.max(0, x));
  const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
  const wave = (p) => 0.5 + 0.5 * Math.sin(p * TAU);                // 0..1, smooth
  const glow = (v, floor) => floor + (1 - floor) * clamp01(v);       // base light under the effect
  const flow = (k, T) => k.nx * 300 + T * 30;                        // rainbow that drifts over the keys
  const lit = (v, floor, k, T, hue) => [glow(v, floor), v > 0.15 && hue !== undefined ? hue : flow(k, T)];

  /* The keyboard's own "Follow the music" effects (their layouts are drawn by the firmware, fed by the PC's audio service). */
  const MUSIC_TYPES = ["LightMusicFollow", "LightMusicFollow2", "LightMusicFollow3"];
  /* The two sliders have 26 steps (0..25); step 8 is the default. Their tables are built from three anchors: the low end, the default
   * (below it in a straight line) and the high end (above it in a geometric curve for gains, straight for the rest).
   * Choices stored on the older scales (0..4, 0..8, 0..15) are converted once, keeping the old default on the new default. */
  const STEPS = 25, DEF = 8;
  const curve = (lo, mid, hi, geo) => {
    const ramp = (a, b, n, g) => Array.from({ length: n }, (_, i) => +(g ? a * Math.pow(b / a, i / (n - 1)) : a + (b - a) * (i / (n - 1))).toFixed(3));
    return [...ramp(lo, mid, DEF + 1, false), ...ramp(mid, hi, STEPS - DEF + 1, !!geo).slice(1)];
  };
  (function migrateScale() {
    try {
      const sc = localStorage.getItem("sx-scale"); if (sc === "25") return;
      const old = { "": [4, 2], "8": [8, 4], "15": [15, 7] }[sc === null ? "" : sc]; if (!old) return; // [highest step, default step] of the stored scale
      const conv = (i) => (i <= old[1] ? Math.round(i * DEF / old[1]) : DEF + Math.round((i - old[1]) * (STEPS - DEF) / (old[0] - old[1])));
      for (const p of ["sx-live-"]) for (const k of ["gain", "fall"]) {
        const n = parseInt(localStorage.getItem(p + k), 10);
        if (n >= 0 && n <= old[0]) localStorage.setItem(p + k, String(conv(n)));
      }
      localStorage.setItem("sx-scale", "25");
    } catch { /* storage unavailable: defaults are used */ }
  })();
  /* The keyboard's own "Follow the music" effect is fed by the vendor's audio service on this PC (gRPC-web on 127.0.0.1:3839).
   * Its analysis gain and release can be set through that service's own Configure call (the same one the vendor app uses); nothing is
   * written to the keyboard by us. The default step equals the service's built-in defaults (gain 3, release 0.85), so untouched = stock behaviour.
   * The service forgets the setting when it restarts, so a stored choice is re-applied while the app is open. */
  // within the vendor app's own limits (gain 1..20, release 0.5..0.99; 1.0 would mean "never falls"); step DEF = the service defaults (3 / 0.85)
  const LGAIN = curve(1, 3, 20, true), LREL = curve(0.5, 0.85, 0.99, false);
  const lset = (k) => { try { const n = parseInt(localStorage.getItem("sx-live-" + k), 10); if (n >= 0 && n <= STEPS) return n; } catch { /* none */ } return null; };
  const live = { busy: false, next: 0, t: 0 };
  const CF = { 2: "num_bands", 3: "fft_size", 4: "gain", 5: "tilt_factor", 6: "contrast_factor", 7: "release_factor", 8: "min_db", 9: "max_db", 10: "attack_frames" };
  async function grpc(method, msg) {
    const frame = new Uint8Array(5 + msg.length); new DataView(frame.buffer).setUint32(1, msg.length); frame.set(msg, 5);
    const r = await fetch("http://127.0.0.1:3839/rhythm_analysis.RhythmAnalysisService/" + method, { method: "POST", headers: { "content-type": "application/grpc-web+proto", "x-grpc-web": "1" }, body: frame });
    const b = new Uint8Array(await r.arrayBuffer()), dv = new DataView(b.buffer); let p = 0, data = null, status = null;
    while (p + 5 <= b.length) { const len = dv.getUint32(p + 1), m = b.subarray(p + 5, p + 5 + len); if (b[p] & 0x80) status = /grpc-status:\s*(\d+)/.exec(new TextDecoder().decode(m))?.[1]; else data = m; p += 5 + len; }
    return status === "0" ? data || new Uint8Array(0) : null;
  }
  function cfgParse(m) {
    const o = {}, dv = new DataView(m.buffer, m.byteOffset, m.length); let i = 0;
    const vi = () => { let v = 0, s = 0, c; do { c = m[i++]; v += (c & 127) * 2 ** s; s += 7; } while (c & 128); return v; };
    while (i < m.length) { const t = m[i++], f = t >> 3, w = t & 7;
      if (w === 0) o[CF[f] || f] = vi(); else if (w === 5) { o[CF[f] || f] = dv.getFloat32(i, true); i += 4; }
      else if (w === 2) { const l = vi(); if (f === 1) o.audio_device_id = new TextDecoder().decode(m.subarray(i, i + l)); i += l; } else break; }
    return o;
  }
  function cfgEncode(c) {
    const out = [], vi = (v) => { while (v > 127) { out.push((v % 128) | 128); v = Math.floor(v / 128); } out.push(v); };
    if (c.audio_device_id) { const s = new TextEncoder().encode(c.audio_device_id); out.push(10); vi(s.length); out.push(...s); }
    for (const f of [2, 3, 10]) if (c[CF[f]] !== undefined) { out.push(f << 3); vi(c[CF[f]]); }
    for (const f of [4, 5, 6, 7, 8, 9]) if (c[CF[f]] !== undefined) { const b = new Uint8Array(4); new DataView(b.buffer).setFloat32(0, c[CF[f]], true); out.push((f << 3) | 5, ...b); }
    return new Uint8Array(out);
  }
  /* Sound source of the music effect. The service listens to Windows' default output unless it is told another one. sx-audio.exe watches the level of the
   * chosen output (and of a second one, used while the first is silent) and says which to follow. Nothing runs until the user picks something here,
   * and only while the music effect is on. "*" = Windows' default output, "" = none. */
  const SRC = { first: "sx-live-src1", second: "sx-live-src2" };
  const srcGet = (k) => { try { return localStorage.getItem(SRC[k]); } catch { return null; } };
  let srcProc = null, srcKey = "", srcUse = "", srcList = null;
  const helperPath = () => window.require("path").join(window.require("@electron/remote").app.getAppPath(), "sx", "sx-audio.exe");
  function srcStop() { const p = srcProc; srcProc = null; srcKey = ""; if (p) { try { p.stdin.end(); p.kill(); } catch { /* gone */ } } }
  function srcSync() {
    let on = false; try { on = MUSIC_TYPES.includes(S().g.getCurrentDevice().light.lightType); } catch { /* no keyboard yet */ }
    const a = srcGet("first"), b = srcGet("second") || "", touched = !!a || !!b, key = (a || "*") + "\n" + b;
    if (!on || !touched) { srcStop(); srcUse = ""; return; }
    if (srcProc && srcKey === key) return;
    srcStop();
    try {
      const ch = window.require("child_process").spawn(helperPath(), ["watch", a || "*", b], { windowsHide: true, stdio: ["pipe", "pipe", "ignore"] });
      srcProc = ch; srcKey = key; let buf = ""; ch.stdout.setEncoding("utf8");
      ch.stdout.on("data", (s) => { if (srcProc !== ch) return; buf += s; const l = buf.split("\n"); buf = l.pop(); for (const x of l) if (x.startsWith("USE\t")) { srcUse = x.slice(4).replace(/\r$/, ""); srcApply(3); } });
      const gone = () => { if (srcProc === ch) { srcProc = null; srcKey = ""; } }; // started again by the next round
      ch.on("exit", gone); ch.on("error", gone);
    } catch (e) { console.warn("sx sound source", e); }
  }
  function srcApply(tries) { if (live.busy && tries) setTimeout(() => srcApply(tries - 1), 300); else liveSync(true); }
  window.addEventListener("beforeunload", srcStop);
  async function liveSync(force) {
    const g = lset("gain"), f = lset("fall");
    if (live.busy || (g === null && f === null && !srcUse) || (!force && Date.now() < live.next)) return;
    live.busy = true;
    try {
      const cur = await grpc("GetConfiguration", new Uint8Array(0)); if (!cur) return;
      const c = cfgParse(cur), wg = LGAIN[g ?? DEF], wr = LREL[f ?? DEF];
      const src = srcUse && c.audio_device_id !== srcUse;
      if (!src && Math.abs(c.gain - wg) < 1e-3 && Math.abs(c.release_factor - wr) < 1e-3) return;
      if (src) c.audio_device_id = srcUse;
      c.gain = wg; c.release_factor = wr; // every other field is sent back exactly as the service reported it
      await grpc("Configure", cfgEncode(c));
    } catch { live.next = Date.now() + 60000; /* the audio service is not running: try again later */ } finally { live.busy = false; }
  }
  /* each effect: (key, time scaled by speed, option, now) => [intensity 0..1, hue] */
  const EFFECTS = {
    LightAlwaysOn: (k, T) => [0.92 + 0.08 * wave(T * 0.25 + k.nx), k.nx * 300],
    LightBreath: (k, T) => [0.1 + 0.9 * smooth(wave(T * 0.32)), flow(k, T * 0.4)],
    LightNeon: (k, T) => [0.86 + 0.14 * wave(T * 0.4 + k.ny), T * 45 + k.nx * 140],
    LightWave: (k, T, o) => { const p = (o >= 2 ? k.ny : k.nx) * 1.1 - T * 0.55 * (o === 1 || o === 3 ? -1 : 1); return [0.3 + 0.7 * Math.max(0, Math.sin(p * TAU)), p * 360]; },
    LightLineWave: (k, T, o) => { const p = (k.nx + k.ny * 0.5) * 1.3 - T * 0.5 * (o ? -1 : 1); return [0.28 + 0.72 * smooth(wave(p)), p * 360]; },
    LightSineWave: (k, T) => lit(bump(k.ny - (0.5 + 0.38 * Math.sin(k.nx * 7 - T * 2.6)), 0.24), 0.22, k, T),
    LightConverage: (k, T) => { const level = 0.5 + 0.45 * Math.sin(T * 1.8 + k.nx * 8); return lit(smooth((level - (1 - k.ny)) / 0.16 + 0.5), 0.16, k, T); },
    LightKaleidoscope: (k, T, o) => { const p = k.r * 2.4 - T * 0.5 * (o ? -1 : 1); return [0.3 + 0.7 * smooth(wave(p)), p * 360]; },
    LightCircleWave: (k, T, o) => { const p = k.a - T * 0.4 * (o ? -1 : 1); return [0.22 + 0.78 * smooth(wave(p * 2)), p * 360]; },
    LightDazzing: (k, T) => [0.3 + 0.7 * smooth(wave(T * 0.8 + (k.col + k.row) * 0.5)), (k.col + k.row) * 38 + T * 50],
    LightRaindrop: (k, T) => {
      const c = T * (0.18 + noise(k.i) * 0.3) + noise(k.i + 99), on = noise(Math.floor(c) * 13 + k.i) > 0.5;
      const star = on ? smooth(Math.sin(frac(c) * Math.PI)) : 0;
      return [glow(star, 0.14), star > 0.15 ? noise(Math.floor(c) + k.i) * 360 : flow(k, T)];
    },
    LightRainDown: (k, T) => {
      const c = T * (0.35 + noise(k.col) * 0.3) + noise(k.col + 7), d = (frac(c) * 1.7 - 0.2) - k.ny; // drop falls, tail above it
      const v = d >= -0.04 && d < 0.55 ? Math.pow(1 - Math.max(0, d) / 0.55, 1.6) : 0;
      return lit(v, 0.12, k, T, noise(Math.floor(c) + k.col) * 360);
    },
    LightMeteor: (k, T) => {
      let best = 0, hue = flow(k, T);
      for (let m = 0; m < 4; m++) {
        const c = T * 0.34 + m * 0.27, lane = Math.floor(noise(Math.floor(c) * 5 + m) * view.rows), d = (frac(c) * 1.8 - 0.2) - k.nx;
        const near = k.row === lane ? 1 : Math.abs(k.row - lane) === 1 ? 0.25 : 0;
        if (near && d >= -0.03 && d < 0.5) { const v = near * Math.pow(1 - Math.max(0, d) / 0.5, 1.5); if (v > best) { best = v; hue = m * 90 + Math.floor(c) * 50; } }
      }
      return lit(best, 0.12, k, T, hue);
    },
    LightSnake: (k, T, o) => {
      const n = view.keys.length, at = o ? n - 1 - k.path : k.path, d = (frac(T * 0.12) * n - at + n) % n, tail = 22;
      return lit(d < tail ? Math.pow(1 - d / tail, 1.4) : 0, 0.14, k, T, at * 5 + T * 20);
    },
    LightRipple: (k, T, o, now) => {
      let best = 0, hue = flow(k, T);
      for (const p of presses) {
        const a = age(p, now), d = Math.hypot(k.x - p.x, k.y - p.y), v = bump(d - a * view.speed * 7, 0.95) * Math.pow(Math.max(0, 1 - a * view.speed / 2.6), 1.2);
        if (v > best) { best = v; hue = p.hue + d * 16; }
      }
      return lit(best, 0.14, k, T, hue);
    },
    LightLaser: (k, T, o, now) => {
      let best = 0, hue = flow(k, T);
      for (const p of presses) {
        const a = age(p, now), fade = Math.pow(Math.max(0, 1 - a * view.speed / 1.9), 1.2), edge = bump(Math.abs(k.x - p.x) - a * view.speed * 12, 1.3);
        const v = (k.row === p.row ? 1 : Math.abs(k.row - p.row) === 1 ? 0.3 : 0) * edge * fade;
        if (v > best) { best = v; hue = p.hue + Math.abs(k.x - p.x) * 8; }
      }
      return lit(best, 0.14, k, T, hue);
    },
    LightPressAction: (k, T, o, now) => {
      let best = 0, hue = flow(k, T);
      for (const p of presses) {
        const d = Math.hypot(k.x - p.x, k.y - p.y), v = Math.exp(-(d * d) / 0.7) * Math.pow(Math.max(0, 1 - age(p, now) * view.speed / 1.5), 1.3);
        if (v > best) { best = v; hue = p.hue; }
      }
      return lit(best, 0.14, k, T, hue);
    },
    LightPressActionOff: (k, T, o, now) => {
      let dip = 0;
      for (const p of presses) { const d = Math.hypot(k.x - p.x, k.y - p.y); dip = Math.max(dip, Math.exp(-(d * d) / 0.7) * Math.pow(Math.max(0, 1 - age(p, now) * view.speed / 1.5), 1.3)); }
      return [0.92 * (1 - 0.9 * dip) + 0.08 * wave(T * 0.3 + k.nx), flow(k, T)];
    },
    LightMusicFollow2: (k, T) => {
      const level = 0.22 + 0.78 * Math.abs(Math.sin(T * 2.6 + k.col * 1.7) * Math.sin(T * 1.7 + k.col * 0.6));
      return [glow(smooth((level - (1 - k.ny)) / 0.12 + 0.5), 0.08), 120 - (1 - k.ny) * 120];
    },
    LightScreenColor: (k, T) => [0.82 + 0.18 * wave(T * 0.3 + k.nx), T * 20 + k.nx * 90],
    LightUserPicture: () => [0.05, 210], // until the layer has been read from the keyboard: almost dark, never a made-up colour
    LightOff: () => [0, 0],
  };

  function lightState() {
    let d; try { d = S().g.getCurrentDevice(); } catch { return null; }
    const type = d?.light?.lightType, v = type && d.light.data?.[type];
    if (!v) return null;
    const ratio = (value, max) => (max > 0 ? Math.min(1, Math.max(0, value / max)) : 1);
    let picture = null;
    if (type === "LightUserPicture") {
      const edit = d.灯效编辑, all = edit?.灯效rgb_frames?.[0]?.allKey, layer = v.option_value || 0;
      if (all?.length && (customLoaded === null || customLoaded === layer)) picture = new Map(all.map((k) => [k.key, k.rgb]));
      // The colours of the custom layer live in the keyboard: ask the app to read the chosen layer (a read only, the
      // same as "Read from custom layer" on the edit tab) when nothing is loaded yet or another layer was chosen.
      // A drawing painted on the edit tab and not yet saved is never replaced: it is shown as it is.
      else if (edit && !/^(start|ing)_/.test(String(edit.读取自定义层)) && Date.now() - customAsked > 4000) {
        customAsked = Date.now(); customLoaded = layer;
        edit.读取自定义层_index = layer; edit.读取自定义层 = "start_开始调用";
      }
    }
    return { type, bright: ratio(v.亮度_value, v.亮度_max), speed: 0.35 + 1.65 * (v.速度_max > 0 ? ratio(v.速度_value, v.速度_max) : 0.4),
      rgb: v.color_value, dazzle: v.color_type === "炫彩" || !v.has_color, option: v.option_value || 0, picture };
  }
  const hex = (n) => `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;

  /* ------------------------------------------------ geometry of the drawing */
  function measure(svg) {
    const base = svg.getBoundingClientRect();
    const nodes = [...svg.querySelectorAll('g[id^="#"]')].filter((g) => g.parentElement.id === "Property 1=default");
    const raw = [];
    // The app draws each key in ONE of several state groups and hides it in the others (a key in the "forbidden" or
    // "system" state, for instance, has no box in the default group). The click layer has a rectangle for every key,
    // always in place, so the keys are measured from it (cap area: the skirt without its rim).
    const names = new Set(nodes.map((g) => g.id.slice(1))), seen = new Set(), area = svg.parentElement?.parentElement || doc;
    for (const r of area.querySelectorAll("rect[class]")) {
      const code = r.getAttribute("class"); if (!names.has(code) || seen.has(code)) continue;
      const b = r.getBoundingClientRect(); if (!b.width || !b.height) continue;
      const u = b.height / 46; seen.add(code);
      raw.push({ code, px: b.x - base.x + 4 * u, py: b.y - base.y + 3 * u, pw: b.width - 8 * u, ph: b.height - 10 * u });
    }
    if (raw.length < 20) { // no click layer: the keys the app shows in the default state
      raw.length = 0;
      for (const g of nodes) { const r = (g.querySelector("rect") || g).getBoundingClientRect(); if (r.width) raw.push({ code: g.id.slice(1), px: r.x - base.x, py: r.y - base.y, pw: r.width, ph: r.height }); }
    }
    if (raw.length < 20) return null;
    const ku = Math.min(...raw.map((k) => k.ph));
    const xs = raw.map((k) => k.px + k.pw / 2), ys = raw.map((k) => k.py + k.ph / 2);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const rowsY = [];
    for (const y of [...ys].sort((a, b) => a - b)) if (!rowsY.length || y - rowsY[rowsY.length - 1] > ku * 0.7) rowsY.push(y);
    const keys = raw.map((k, i) => {
      const cx = xs[i], cy = ys[i], nx = (cx - x0) / (x1 - x0 || 1), ny = (cy - y0) / (y1 - y0 || 1);
      let row = 0; for (let r = 0; r < rowsY.length; r++) if (cy >= rowsY[r] - ku * 0.7) row = r;
      return { ...k, i, x: cx / ku, y: cy / ku, nx, ny, row, col: Math.round(cx / ku), r: Math.hypot(nx - 0.5, (ny - 0.5) * 0.45), a: Math.atan2((ny - 0.5) * 0.45, nx - 0.5) / TAU };
    });
    [...keys].sort((a, b) => a.row - b.row || (a.row % 2 ? b.nx - a.nx : a.nx - b.nx)).forEach((k, n) => { k.path = n; });
    return { keys, ku, rows: rowsY.length, w: base.width, h: base.height };
  }

  function press(key, now) {
    presses.push({ i: key.i, x: key.x, y: key.y, row: key.row, t: now, hue: noise(now * 10 + key.i) * 360 });
    if (presses.length > 12) presses.shift();
  }

  function frame(ms) {
    if (!view) { raf = 0; return; }
    raf = requestAnimationFrame(frame);
    if (ms - lastFrame < 32) return; // ~30 frames per second is plenty
    lastFrame = ms;
    const light = lightState(); if (!light) return;
    const now = ms / 1000, { canvas, keys } = view, ctx = canvas.getContext("2d");
    view.speed = light.speed;
    presses = presses.filter((p) => now - p.t < 6);
    if (REACTIVE.includes(light.type) && now - lastReal > 2.5 && now - lastDemo > 0.5 / light.speed) { lastDemo = now; press(keys[Math.floor(Math.random() * keys.length)], now); }
    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, view.w, view.h);
    const effect = EFFECTS[light.type] || EFFECTS.LightAlwaysOn;
    const T = now * light.speed, custom = hex(light.rgb || 0);
    for (const k of keys) {
      let [v, hue] = effect(k, T, light.option, now);
      let color = light.dazzle ? null : custom;
      if (light.picture) { const rgb = light.picture.get(k.code); v = rgb ? 1 : 0; color = hex(rgb || 0); }
      v = Math.min(1, Math.max(0, v)) * (0.15 + 0.85 * light.bright) * (light.bright > 0 ? 1 : 0);
      if (v < 0.02) continue;
      const paint = (alpha) => (color ? `rgba(${color}, ${alpha})` : `hsla(${((hue % 360) + 360) % 360}, 100%, 55%, ${alpha})`);
      const radius = Math.max(3, view.ku * 0.14);
      ctx.beginPath(); ctx.roundRect(k.px + 1.5, k.py + 1.5, k.pw - 3, k.ph - 3, radius);
      ctx.fillStyle = paint(0.6 * v); ctx.fill();
      ctx.lineWidth = 6; ctx.strokeStyle = paint(0.35 * v); ctx.stroke();
      ctx.lineWidth = 2; ctx.strokeStyle = paint(v); ctx.stroke();
    }
  }

  /* ------------------------------------------------ attach to the lighting page only */
  function detach() {
    if (!view) return;
    view.host.classList.remove("sx-live"); view.canvas.remove(); view.badge.remove(); view = null; presses = [];
    if (raf) cancelAnimationFrame(raf); raf = 0;
  }
  const seenAt = new WeakMap();
  function target() {
    const title = S().dt?.()?.灯效; if (!title) return null;
    if (S().g?.current灯光设置页SubpageIndex) return null; // main lighting tab only: the side light has effects of its own
    let found = false;
    for (const n of doc.querySelectorAll("#app div, #app span")) if (!n.children.length && n.textContent.trim() === title && n.getClientRects().length) { found = true; break; }
    if (!found) return null;
    for (const svg of doc.querySelectorAll("#app svg")) {
      if (svg.getBoundingClientRect().width <= 300 || !svg.querySelector('g[id="#Escape"]')) continue;
      if (window.__sxSkinArt && !svg.classList.contains("sx-skinned")) { const t = (seenAt.get(svg) || (seenAt.set(svg, performance.now()), performance.now())); if (performance.now() - t < 3000) return null; } // the skin is on its way
      return svg;
    }
    return null;
  }
  function check() {
    const svg = target();
    if (!svg) { detach(); return; }
    const r = svg.getBoundingClientRect(), box = [r.width, r.height, svg.offsetLeft, svg.offsetTop].join();
    if (view && view.svg === svg && view.box === box && view.canvas.isConnected) return;
    detach();
    const g = measure(svg), host = svg.parentElement; if (!g || !host) return;
    if (getComputedStyle(host).position === "static") host.style.position = "relative";
    const h = host.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    const canvas = Object.assign(doc.createElement("canvas"), { id: "sx-light", width: Math.round(r.width * dpr), height: Math.round(r.height * dpr) });
    Object.assign(canvas.style, { left: `${r.x - h.x}px`, top: `${r.y - h.y}px`, width: `${r.width}px`, height: `${r.height}px` });
    const badge = Object.assign(doc.createElement("div"), { id: "sx-light-badge", textContent: (localStorage.getItem("currentLanguage") === "pt") ? "Prévia do efeito (simulação)" : "Effect preview (simulation)" });
    Object.assign(badge.style, { left: `${r.x - h.x - 150}px`, top: `${r.y - h.y + r.height - 40}px` });
    badge.hidden = r.x < 370;
    host.append(canvas, badge); host.classList.add("sx-live");
    view = { ...g, host, svg, canvas, badge, box, speed: 1 };
    raf = requestAnimationFrame(frame);
  }

  /* The Sensibilidade/Queda sliders belong to the keyboard's own "Follow the music" effects: shown while one of them is chosen. */
  function musicTick() {
    const light = view && lightState();
    if (light && MUSIC_TYPES.includes(light.type)) { musicOpts(); sourceOpts(); } else { if (opts) opts.hidden = true; if (srcBox) srcBox.hidden = true; }
  }
  /* "Sound source": two lists under the effect buttons */
  let srcBox = null;
  function srcRead() { // names of the outputs, read when the lists come into view
    try {
      window.require("child_process").execFile(helperPath(), ["list"], { windowsHide: true, timeout: 5000, encoding: "utf8" }, (err, out) => {
        if (err) return;
        const l = String(out).split(/\r?\n/), names = [...new Set(l.filter((x) => x.startsWith("L\t")).map((x) => x.slice(2)))].sort((a, b) => a.localeCompare(b));
        srcList = { def: (l.find((x) => x.startsWith("D\t")) || "").slice(2), names }; srcFill();
      });
    } catch (e) { console.warn("sx sound source", e); }
  }
  function srcFill() {
    if (!srcBox) return;
    const pt = localStorage.getItem("currentLanguage") === "pt", short = (n) => n.replace(/ \(VB-Audio [^)]*\)$/, "");
    const L = pt ? { first: "Fonte do som", second: "Se ficar sem som", def: "Padrão do Windows", none: "Não trocar", any: "Procurar em todas", off: " (desconectada)" } : { first: "Sound source", second: "When it is silent", def: "Windows default", none: "Do not switch", any: "Search all outputs", off: " (not connected)" };
    srcBox.querySelector(".tip").textContent = pt
      ? "A luz segue a \"Fonte do som\". Se ela ficar 3 segundos em silêncio, passa para a escolhida aqui, se estiver tocando. Quando a primeira voltar a tocar, a luz volta para ela.\n\nProcurar em todas: testa as saídas, começando pela padrão do Windows, até achar uma com som. Pode acabar seguindo uma chamada do Discord.\n\nNão trocar: fica sempre na primeira."
      : "The light follows the \"Sound source\". After 3 seconds of silence it moves to the one chosen here, if that one is playing. When the first plays again, the light goes back to it.\n\nSearch all outputs: tries every output, Windows' default one first, until one has sound. It may end up following a Discord call.\n\nDo not switch: always stays with the first.";
    for (const s of srcBox.querySelectorAll("select")) {
      const k = s.dataset.key, cur = srcGet(k) ?? (k === "first" ? "*" : ""), other = k === "second" ? srcGet("first") || "*" : null;
      const items = [["*", L.def + (srcList?.def ? ": " + short(srcList.def) : "")], ...(srcList?.names || []).map((n) => [n, short(n)])].filter(([v]) => v !== other);
      if (k === "second") items.unshift(["", L.none], ["**", L.any]);
      if (!items.some(([v]) => v === cur)) items.push([cur, short(cur) + (srcList ? L.off : "")]);
      const sig = JSON.stringify([items, cur]); s.parentElement.querySelector("span").textContent = L[k];
      if (s.dataset.sig !== sig && doc.activeElement !== s) { s.dataset.sig = sig; s.replaceChildren(...items.map(([v, t]) => new Option(t, v))); s.value = cur; }
    }
  }
  function sourceOpts() {
    const grid = [...doc.querySelectorAll('#app div[style*="repeat(auto-fill, 110px)"]')].find((e) => e.getClientRects().length && e.lastElementChild);
    if (!grid) { if (srcBox) srcBox.hidden = true; return; }
    if (!srcBox || !srcBox.isConnected) {
      srcBox = Object.assign(doc.createElement("div"), { id: "sx-music-src", hidden: true });
      for (const k of ["first", "second"]) {
        const l = doc.createElement("label"), s = doc.createElement("select"); s.dataset.key = k; l.append(doc.createElement("span"), s); srcBox.append(l);
        s.addEventListener("change", () => {
          try {
            localStorage.setItem(SRC[k], s.value);
            // a chosen output falls back to the default one unless told otherwise; the same output twice makes no sense
            if (k === "first") { if (srcGet("second") === null && s.value !== "*") localStorage.setItem(SRC.second, "*"); else if (srcGet("second") === s.value) localStorage.setItem(SRC.second, ""); }
          } catch { /* ignore */ }
          s.blur(); srcFill(); srcSync();
        });
      }
      const help = Object.assign(doc.createElement("button"), { type: "button", className: "q", textContent: "?" }), tip = Object.assign(doc.createElement("div"), { className: "tip", hidden: true });
      help.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); tip.hidden = !tip.hidden; });
      doc.addEventListener("click", () => { tip.hidden = true; });
      srcBox.append(help, tip); doc.body.appendChild(srcBox);
    }
    if (srcBox.hidden) srcRead();
    srcBox.hidden = false; srcFill();
    const r = grid.getBoundingClientRect(), b = grid.firstElementChild.getBoundingClientRect(), e = grid.lastElementChild.getBoundingClientRect();
    srcBox.style.left = Math.round(b.left) + "px"; srcBox.style.maxWidth = Math.round(r.right - b.left) + "px";
    srcBox.style.top = Math.round(Math.min(e.bottom + 14, innerHeight - srcBox.offsetHeight - 24)) + "px";
  }
  /* sensitivity and fall of the keyboard's music effect: in the right-hand settings column, under the effect's own settings, drawn like the app's own sliders;
   * it always stays inside the card (compact: the end labels go away when the window is too short) */
  let opts = null;
  function musicOpts() {
    const sel = [...doc.querySelectorAll("#app select")].find((e) => e.getClientRects().length && e.getBoundingClientRect().left > 900);
    if (!sel) { if (opts) opts.hidden = true; return; }
    let col = sel.parentElement; for (let i = 0; i < 5 && col.parentElement && col.getBoundingClientRect().width < 330; i++) col = col.parentElement;
    const pt = localStorage.getItem("currentLanguage") === "pt";
    if (!opts || !opts.isConnected) {
      opts = Object.assign(doc.createElement("div"), { id: "sx-music-opts" });
      const grp = (key, title, lo, hi) => { const g = doc.createElement("div"); g.className = "g"; g.innerHTML = '<div class="t"><span class="tt"></span> <b class="v"></b></div><input type="range" min="0" max="' + STEPS + '" step="1"><div class="e"><span><i>0</i> <b class="lo"></b></span><span><b class="hi"></b> <i>' + STEPS + '</i></span></div>'; const inp = g.querySelector("input"); inp.addEventListener("input", () => {
        g.querySelector(".v").textContent = inp.value; // the current value is always shown next to the title
        // goes to the audio service that feeds the keyboard
        try { localStorage.setItem("sx-live-" + key, inp.value); } catch { /* ignore */ }
        clearTimeout(live.t); live.t = setTimeout(() => liveSync(true), 120);
      }); g.dataset.key = key; return g; };
      const note = Object.assign(doc.createElement("div"), { className: "n" });
      opts.append(grp("gain"), grp("fall"), note); doc.body.appendChild(opts);
    }
    const L = pt ? { gain: ["Sensibilidade", "Baixa", "Alta"], fall: ["Queda", "Rápida", "Lenta"] } : { gain: ["Sensitivity", "Low", "High"], fall: ["Fall", "Fast", "Slow"] };
    for (const g of opts.querySelectorAll(".g")) { const l = L[g.dataset.key]; g.querySelector(".tt").textContent = l[0]; g.querySelector(".lo").textContent = l[1]; g.querySelector(".hi").textContent = l[2]; const inp = g.querySelector("input"); if (doc.activeElement !== inp) inp.value = lset(g.dataset.key) ?? DEF; g.querySelector(".v").textContent = inp.value; }
    opts.querySelector(".n").textContent = pt ? "Vale para o teclado de verdade · padrão = " + DEF : "Applies to the real keyboard · default = " + DEF;
    const r = col.getBoundingClientRect(), sr = sel.getBoundingClientRect();
    const floor = Math.min(r.bottom, innerHeight) - 8; // lowest point the block may reach
    opts.hidden = false; opts.classList.remove("tight"); opts.style.left = Math.round(r.left + 24) + "px"; opts.style.width = Math.round(r.width - 48) + "px"; opts.style.top = Math.round(sr.bottom + 2) + "px";
    if (sr.bottom + 2 + opts.offsetHeight > floor) { opts.classList.add("tight"); opts.style.top = Math.round(Math.max(sr.bottom + 2 - 0, Math.min(sr.bottom + 2, floor - opts.offsetHeight))) + "px"; }
  }
  function start() {
    window.addEventListener("keydown", (e) => {
      const key = view?.keys.find((k) => k.code === e.code);
      if (key && !e.repeat) { lastReal = performance.now() / 1000; press(key, lastReal); }
    }, true);
    setInterval(() => { try { check(); musicTick(); } catch (e) { console.warn("sx light", e); } }, 600);
    const round = () => { srcSync(); liveSync(); }; setTimeout(round, 4000); setInterval(round, 10000); // keeps a stored choice if the audio service was restarted
  }
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", start); else start();
})();
