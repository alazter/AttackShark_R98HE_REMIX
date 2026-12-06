/* Sanitized build: keeps the page's memory low. The app redraws its keyboard constantly and leaves a lot of
 * short-lived objects behind that the browser only frees under memory pressure; a collection while the user
 * is idle (or the window is hidden) returns that memory. */
(() => {
  "use strict";
  let lastInput = Date.now();
  const mark = () => { lastInput = Date.now(); };
  for (const ev of ["pointerdown", "keydown", "wheel"]) /* mouse movement alone does not count as activity */ addEventListener(ev, mark, { passive: true, capture: true });
  const collect = () => { try { window.require("electron").ipcRenderer.send("sx-gc"); } catch {} };
  setInterval(() => { if (document.hidden || Date.now() - lastInput > 2500) collect(); }, 8000);
  document.addEventListener("visibilitychange", () => { if (document.hidden) setTimeout(collect, 2500); });
  setTimeout(collect, 12000); // after the start-up burst
})();
