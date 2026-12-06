/* Start-up gate: the main screen stays invisible until the new interface is fully in place, so the vendor's original layout is never
 * seen. Loaded first (before the page builds anything). The loading screen is not covered (it has no sidebar); the main screen is
 * covered from the moment its sidebar exists until the skin, the sidebar marking and the side column are done, or 5 s as a safety net. */
(() => {
  const doc = document, root = doc.documentElement;
  let dark = false; try { dark = localStorage.getItem("sx-theme") === "dark"; } catch { /* default light */ }
  const st = doc.createElement("style");
  st.textContent = "html[data-sx-cover]{background:" + (dark ? "#0e1015" : "#f4f5f7") + "}"
    + 'html[data-sx-cover] #app:has(img[src$="topnav_logo.png"]){opacity:0 !important}';
  (doc.head || root).appendChild(st);
  root.setAttribute("data-sx-cover", "");
  let since = 0, done = false;
  const finish = () => { if (done) return; done = true; window.__sxReadyMs = Math.round(performance.now()); root.removeAttribute("data-sx-cover"); st.remove(); };
  function ready(app) {
    if (!app.querySelector("[data-sx-side]")) return false;
    for (const v of app.querySelectorAll("svg[width]")) {
      if (v.parentElement && v.parentElement.closest("svg")) continue;
      if (Number(v.getAttribute("width")) < 500) continue;
      if (!v.classList.contains("sx-skinned") || v.classList.contains("sx-pending")) return false;
    }
    if (app.querySelector(".sx-open-profiles") && (!app.querySelector("[data-sx-profsel]") || !doc.querySelector(".sx-kb-look"))) return false;
    return true;
  }
  function step() {
    if (done) return;
    const app = doc.getElementById("app");
    if (app && app.querySelector('img[src$="topnav_logo.png"]')) {
      if (!since) { since = performance.now(); window.__sxSinceMs = Math.round(since); }
      if (ready(app) || performance.now() - since > 5000) { requestAnimationFrame(() => requestAnimationFrame(finish)); return; }
    }
    if (performance.now() > 180000) { finish(); return; } // never stay covered if the app never reaches the main screen
    setTimeout(step, 50);
  }
  step();
})();
