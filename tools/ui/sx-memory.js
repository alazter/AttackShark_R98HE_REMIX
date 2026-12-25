/* Sanitized build: keeps the page's memory low. The app redraws its keyboard constantly and leaves a lot of
 * short-lived objects behind that the browser only frees under memory pressure; a collection while the user
 * is idle (or the window is hidden) returns that memory. */
(() => {
  "use strict";
  let lastInput = Date.now();
  const mark = () => { lastInput = Date.now(); };
  for (const ev of ["pointerdown", "keydown", "wheel"]) /* mouse movement alone does not count as activity */ addEventListener(ev, mark, { passive: true, capture: true });
  // a full collection stops the page for a moment and costs processor time, so it only runs when enough has piled up since the last one
  const used = () => { try { return window.require("process").memoryUsage().heapUsed / 1048576; } catch { return 0; } };
  let floor = 0; // memory in use right after the last collection
  const collect = () => {
    try { window.require("electron").ipcRenderer.send("sx-gc"); } catch {}
    setTimeout(() => { floor = used(); }, 1500);
  };
  const due = (grown) => { const u = used(); return !u || u - floor > grown; };
  setInterval(() => { if ((document.hidden || Date.now() - lastInput > 2500) && due(document.hidden ? 15 : 30)) collect(); }, 8000);
  document.addEventListener("visibilitychange", () => { if (document.hidden) setTimeout(() => { if (document.hidden && due(5)) collect(); }, 2500); });
  setTimeout(collect, 12000); // after the start-up burst
})();
