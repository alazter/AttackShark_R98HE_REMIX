/* Sanitized build: animated preview of the side light on the keyboard drawing. On the "Side light" tab
 * the LED bar at the top of the keyboard plays the selected side-light effect (colour, brightness and
 * speed follow the settings). It is a simulation on screen only; nothing is sent to the keyboard. */
(() => {
  "use strict";
  const doc = document;
  const TAU = Math.PI * 2;
  const S = () => window.__sx || {};
  const frac = (v) => v - Math.floor(v);
  const clamp01 = (x) => Math.min(1, Math.max(0, x));
  const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
  const wave = (p) => 0.5 + 0.5 * Math.sin(p * TAU);
  const PAD = 16; // room around the bar for the glow (CSS px)

  let view = null, raf = 0, last = 0;

  /* each effect: (t = position along the bar 0..1, T = time scaled by speed, option) => [intensity 0..1, hue] */
  const EFFECTS = {
    LightWave: (t, T) => { const p = t * 1.1 - T * 0.55; return [0.3 + 0.7 * Math.max(0, Math.sin(p * TAU)), p * 360]; },
    LightSnake: (t, T) => {
      const ping = Math.abs(frac(T * 0.16) * 2 - 1), head = ping, dir = frac(T * 0.16) < 0.5 ? 1 : -1; // goes there and back
      const d = (head - t) * dir, tail = 0.38;
      return [0.12 + 0.88 * (d >= -0.015 && d < tail ? Math.pow(1 - Math.max(0, d) / tail, 1.4) : 0), t * 240 + T * 30];
    },
    LightOff: () => [0, 0],
    LightAlwaysOn: (t, T) => [0.92 + 0.08 * wave(T * 0.25 + t), t * 300],
    LightBreath: (t, T) => [0.1 + 0.9 * smooth(wave(T * 0.32)), t * 300 + T * 20],
    LightNeon: (t, T) => [0.9 + 0.1 * wave(T * 0.4 + t), T * 45 + t * 60],
  };

  function state() {
    let d; try { d = S().g.getCurrentDevice(); } catch { return null; }
    const sl = d?.sideLight, type = sl?.lightType, v = type && sl.data?.[type];
    if (!v) return null;
    const ratio = (value, max) => (max > 0 ? clamp01(value / max) : 1);
    return { type, bright: ratio(v.亮度_value, v.亮度_max), speed: 0.35 + 1.65 * (v.速度_max > 0 ? ratio(v.速度_value, v.速度_max) : 0.4),
      rgb: v.color_value || 0, dazzle: v.color_type === "炫彩" || !v.has_color };
  }
  const rgbOf = (n) => [(n >> 16) & 255, (n >> 8) & 255, n & 255];

  function frame(ms) {
    if (!view) { raf = 0; return; }
    raf = requestAnimationFrame(frame);
    if (ms - last < 33) return; last = ms;
    const st = state(); if (!st) return;
    const { canvas, w, h } = view, ctx = canvas.getContext("2d"), dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w + 2 * PAD, h + 2 * PAD);
    const effect = EFFECTS[st.type] || EFFECTS.LightAlwaysOn, T = (ms / 1000) * st.speed, gain = (st.bright > 0 || st.type === "LightOff" ? 0.2 + 0.8 * st.bright : 0);
    const [cr, cg, cb] = rgbOf(st.rgb), N = 96;
    // colour along the bar as a gradient
    const grad = ctx.createLinearGradient(PAD, 0, PAD + w, 0);
    let mean = 0, meanColor = "255,255,255";
    for (let i = 0; i <= N; i++) {
      const t = i / N, [v, hue] = effect(t, T), a = clamp01(v) * gain; mean += a;
      const col = st.dazzle ? `hsla(${((hue % 360) + 360) % 360}, 100%, 55%, ${a.toFixed(3)})` : `rgba(${cr}, ${cg}, ${cb}, ${a.toFixed(3)})`;
      grad.addColorStop(t, col);
      if (i === Math.round(N / 2)) meanColor = st.dazzle ? `hsl(${((hue % 360) + 360) % 360}, 100%, 55%)` : `rgb(${cr}, ${cg}, ${cb})`;
    }
    mean /= N + 1;
    if (mean < 0.01) return; // off: the silver bar of the drawing stays as it is
    const r = Math.min(h / 2, 4);
    ctx.save();
    ctx.shadowColor = meanColor; ctx.shadowBlur = 14 * Math.min(1, mean * 1.4); // soft glow around the bar
    ctx.fillStyle = grad; ctx.beginPath(); ctx.roundRect(PAD, PAD, w, h, r); ctx.fill();
    ctx.restore();
    ctx.fillStyle = grad; ctx.beginPath(); ctx.roundRect(PAD, PAD, w, h, r); ctx.fill(); // second pass: stronger colour inside
  }

  function detach() {
    if (!view) return;
    view.canvas.remove(); view = null;
    if (raf) cancelAnimationFrame(raf); raf = 0;
  }

  function target() {
    if (S().g?.current灯光设置页SubpageIndex !== 2) return null; // the "Side light" tab
    for (const svg of doc.querySelectorAll("#app svg.sx-skinned")) if (svg.dataset.sxBar && svg.getBoundingClientRect().width > 500) return svg;
    return null;
  }

  function check() {
    const svg = target();
    if (!svg) { detach(); return; }
    const bar = JSON.parse(svg.dataset.sxBar), host = svg.parentElement; if (!host) return;
    const r = svg.getBoundingClientRect(), pxu = r.width / (parseFloat(svg.getAttribute("width")) || 954);
    const w = bar.w * pxu, h = bar.h * pxu, hr = host.getBoundingClientRect();
    const left = r.left - hr.left + bar.x * pxu - PAD, top = r.top - hr.top + bar.y * pxu - PAD;
    const box = [Math.round(left), Math.round(top), Math.round(w), Math.round(h)].join();
    if (view && view.svg === svg && view.box === box && view.canvas.isConnected) return;
    detach();
    if (getComputedStyle(host).position === "static") host.style.position = "relative";
    const dpr = window.devicePixelRatio || 1;
    const canvas = Object.assign(doc.createElement("canvas"), { id: "sx-side-led", width: Math.round((w + 2 * PAD) * dpr), height: Math.round((h + 2 * PAD) * dpr) });
    Object.assign(canvas.style, { left: left + "px", top: top + "px", width: w + 2 * PAD + "px", height: h + 2 * PAD + "px" });
    host.append(canvas);
    view = { svg, canvas, box, w, h };
    raf = requestAnimationFrame(frame);
  }

  function start() { setInterval(() => { try { check(); } catch (e) { console.warn("sx side light", e); } }, 600); }
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", start); else start();
})();
