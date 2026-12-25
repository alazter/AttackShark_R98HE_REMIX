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
  // while the keyboard is being read (a few seconds) the cover shows the app's own waiting sign instead of an empty window
  const WAIT = { pt: "Inicializando dispositivo, aguarde...", en: "Initializing device, please wait...", es: "Inicializando el dispositivo, espere...", cn: "正在初始化设备，请稍候..." };
  let note = null;
  function waiting() {
    if (note || !doc.body) return;
    let l = "en"; try { l = localStorage.getItem("currentLanguage") || "en"; } catch { /* english */ }
    note = doc.createElement("div"); note.setAttribute("data-sx-gate", "");
    note.style.cssText = "position:fixed;inset:0;z-index:2147483000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;-webkit-app-region:drag;background:" + (dark ? "#0e1015" : "#f4f5f7") + ";font:500 15px 'Segoe UI',sans-serif;color:" + (dark ? "#e8ebf1" : "#2b303a");
    note.innerHTML = '<div style="width:40px;height:40px;border-radius:50%;box-sizing:border-box;border:4px solid ' + (dark ? "#2a2f3a" : "#d5d9e0") + ';border-top-color:#84efd5"></div><div></div>';
    note.lastChild.textContent = WAIT[l] || WAIT.en;
    note.firstChild.animate([{ transform: "rotate(0deg)" }, { transform: "rotate(360deg)" }], { duration: 900, iterations: Infinity });
    doc.body.appendChild(note);
  }
  let since = 0, done = false;
  const finish = () => { if (done) return; done = true; if (note) note.remove(); window.__sxReadyMs = Math.round(performance.now()); root.removeAttribute("data-sx-cover"); st.remove(); };
  function ready(app) {
    if (!app.querySelector("[data-sx-side]")) return false;
    for (const v of app.querySelectorAll("svg[width]")) {
      if (v.parentElement && v.parentElement.closest("svg")) continue;
      if (Number(v.getAttribute("width")) < 500) continue;
      if (!v.classList.contains("sx-skinned") || v.classList.contains("sx-pending")) return false;
    }
    if (app.querySelector(".sx-open-profiles") && (!app.querySelector("[data-sx-profsel]") || !doc.querySelector(".sx-kb-look"))) return false;
    // our own pieces beside and under the keyboard are placed by timers: they must be there and have stopped moving
    if (app.querySelector(".sx-open-profiles") && !(doc.getElementById("sx-knob") || {}).offsetWidth) return false;
    const now = [...doc.querySelectorAll("#sx-knob,#sx-backup,#sx-legend,.sx-open-profiles,[data-sx-profsel],#sx-gametab,#bottom-wrapper-container")].map((n) => { const r = n.getBoundingClientRect(); return Math.round(r.left) + "," + Math.round(r.top); }).join();
    if (now !== last) { last = now; still = 0; return false; }
    return ++still > 4;
  }
  let last = "", still = 0;
  function step() {
    if (done) return;
    const app = doc.getElementById("app");
    if (app && app.querySelector('img[src$="topnav_logo.png"]')) {
      if (!since) { since = performance.now(); window.__sxSinceMs = Math.round(since); }
      const g = (window.__sx || {}).g;
      if (g && g._isInitializingDevice && performance.now() - window.__sxSinceMs < 25000) { since = performance.now(); waiting(); } // the 5 s start when it has been read
      else if (ready(app) || performance.now() - since > 5000) { requestAnimationFrame(() => requestAnimationFrame(finish)); return; }
    }
    if (performance.now() > 180000) { finish(); return; } // never stay covered if the app never reaches the main screen
    setTimeout(step, 50);
  }
  step();
})();
