/* Sanitized build features (main process): on-screen notice (OSD) shown over other windows.
 * Loaded by main.js. The window never takes focus and ignores the mouse. */
"use strict";
const path = require("path");

module.exports = (electron) => {
  const { app, ipcMain, BrowserWindow, screen } = electron;

  /* ---------------- faster start
   * Every process of the app costs time to create and memory to keep. The page is local and there is only one, so the network, audio and
   * camera-list services run inside the main process and no spare page process is kept waiting. */
  app.commandLine.appendSwitch("enable-features", "NetworkServiceInProcess2,RunVideoCaptureServiceInBrowserProcess");
  app.commandLine.appendSwitch("disable-features", "AudioServiceOutOfProcess,SpareRendererForSitePerProcess");

  /* The vendor's keyboard service needs several seconds before it answers (it asks every HID device of the computer for its name). The page
   * used to start it only after it had loaded itself; starting it here lets both happen at the same time. The page asks once with
   * "sx-service" whether it is already on its way; in every other case (first run, new version, service left over) it does what it always did. */
  let service = null, asked = false, told = false, starting = null, tries = 0;
  const serviceFrom = path.join(__dirname, "..", "iot_manager"), serviceTo = path.join(app.getPath("userData"), "iot_manager");
  const stampFile = path.join(app.getPath("userData"), "sx-service.json");
  const programs = () => require("fs").readdirSync(serviceFrom).filter((f) => /\.(exe|dll)$/i.test(f)).sort();
  // size and date of every file on both sides: unchanged since the last full comparison = still the same files
  const stamp = () => JSON.stringify(programs().map((f) => [serviceFrom, serviceTo].map((d) => { const t = require("fs").statSync(path.join(d, f)); return [f, t.size, t.mtimeMs]; })));
  // On a busy computer the service sometimes gives up because its own helper is not up yet: it is started again, three times at most. If
  // another copy is already running it ends every time, and the page then does what it always did.
  function launch() {
    const child = require("child_process").spawn(path.join(serviceTo, "iot_manager_rs.exe"), [], { cwd: serviceTo, detached: true, stdio: "ignore", windowsHide: true });
    child.once("error", () => { service = null; }); child.once("exit", (code) => { service = null; if (code && ++tries < 3 && process.uptime() < 30 && (!asked || told)) launch(); });
    child.unref(); service = child;
  }
  async function compareAndLaunch() { // first start of a version: the copy in the user folder must hold exactly these files
    const fsp = require("fs").promises, names = programs();
    if (!names.includes("iot_manager_rs.exe")) return;
    for (const f of names) {
      const [a, b] = await Promise.all([fsp.readFile(path.join(serviceFrom, f)), fsp.readFile(path.join(serviceTo, f))]);
      if (!a.equals(b)) return;
    }
    await fsp.writeFile(stampFile, stamp());
    if (!asked) launch();
  }
  if (process.platform === "win32" && app.requestSingleInstanceLock()) {
    let known = false; try { known = require("fs").readFileSync(stampFile, "utf8") === stamp(); } catch { /* not compared yet */ }
    try { if (known) launch(); else starting = new Promise((r) => setImmediate(r)).then(compareAndLaunch).catch(() => {}); } catch { service = null; }
  }
  ipcMain.handle("sx-service", async () => {
    if (asked) return false; // only the first start-up: a reconnect or a page reload restarts the service as before
    await Promise.race([starting, new Promise((r) => setTimeout(r, 4000))]); asked = true;
    return (told = !!(service && service.pid && service.exitCode === null));
  });
  // The page asks for a memory clean-up when it is idle (sx-memory.js). The browser's own "low memory" collection
  // (what the developer tools run) frees far more than the script-level gc(): it also drops the internal caches.
  let lastClean = 0;
  ipcMain.on("sx-gc", async (event) => {
    const wc = event.sender; if (Date.now() - lastClean < 6000) return; lastClean = Date.now();
    try {
      if (wc.isDestroyed()) return;
      const attached = wc.debugger.isAttached(); if (!attached) wc.debugger.attach("1.3");
      await wc.debugger.sendCommand("HeapProfiler.collectGarbage");
      if (!attached) wc.debugger.detach();
    } catch { try { if (!wc.isDestroyed()) wc.debugger.detach(); } catch {} }
  });
  const SIZE = { width: 360, height: 96 };
  let win = null, ready = null, hideTimer = 0, makingNotice = false;

  function ensureWindow() {
    if (win && !win.isDestroyed()) return ready;
    makingNotice = true;
    win = new BrowserWindow({
      ...SIZE, show: false, frame: false, transparent: true, resizable: false, movable: false, focusable: false,
      skipTaskbar: true, alwaysOnTop: true, hasShadow: false, fullscreenable: false,
      webPreferences: { nodeIntegration: false, contextIsolation: true, backgroundThrottling: false },
    });
    makingNotice = false;
    win.setIgnoreMouseEvents(true);
    win.setAlwaysOnTop(true, "screen-saver");
    ready = win.loadFile(path.join(__dirname, "..", "dist", "sx-osd.html"));
    return ready;
  }

  function place(position) {
    const area = screen.getDisplayNearestPoint(screen.getCursorScreenPoint()).workArea;
    const m = 24;
    const [v, h] = String(position || "bottom-center").split("-");
    const x = h === "left" ? area.x + m : h === "right" ? area.x + area.width - SIZE.width - m : area.x + Math.round((area.width - SIZE.width) / 2);
    const y = v === "top" ? area.y + m : area.y + area.height - SIZE.height - m;
    win.setBounds({ x, y, ...SIZE });
  }

  ipcMain.on("sx-osd", async (_event, data) => {
    try {
      await ensureWindow();
      const d = {
        title: String(data?.title || ""), subtitle: String(data?.subtitle || ""), icon: String(data?.icon || "info"),
        theme: data?.theme === "light" ? "light" : "dark", duration: Math.min(10000, Math.max(800, Number(data?.duration) || 3000)),
      };
      place(data?.position);
      await win.webContents.executeJavaScript(`window.render(${JSON.stringify(d)})`);
      win.showInactive();
      clearTimeout(hideTimer);
      hideTimer = setTimeout(() => { if (win && !win.isDestroyed()) win.hide(); }, d.duration + 250);
    } catch (e) { console.error("sx-osd", e); }
  });

  /* ---------------- tray profile menu and global hotkeys (data sent by the renderer) */
  const { Menu, globalShortcut } = electron;
  let tray = null, base = [], profiles = null, page = null, registered = [], registeredKey = "";
  const toPage = (channel, value) => { if (page && !page.isDestroyed()) page.send(channel, value); };
  function showMainWindow() {
    const w = page && !page.isDestroyed() && BrowserWindow.fromWebContents(page);
    if (w) { w.show(); w.focus(); }
  }
  function buildTray() {
    if (!tray || tray.isDestroyed()) return;
    const extra = [];
    if (profiles?.items?.length) {
      extra.push({ label: profiles.menu, enabled: false });
      for (const item of profiles.items) {
        extra.push({ label: item.label, type: "radio", checked: !!item.checked, accelerator: item.accelerator || undefined,
          registerAccelerator: false, click: () => toPage("sx-switch-profile", item.target) });
      }
      extra.push({ label: profiles.next, click: () => toPage("sx-switch-profile", "next") });
      extra.push({ type: "separator" });
      if (profiles.saved?.length) {
        const entry = (item) => ({ label: item.label, type: "checkbox", checked: !!item.checked,
          accelerator: item.accelerator || undefined, registerAccelerator: false, click: () => toPage("sx-switch-profile", item.target) });
        if (profiles.saved.length <= 10) { // the saved profiles are listed right in the menu, under the keyboard's own
          extra.push({ label: profiles.savedMenu, enabled: false }, ...profiles.saved.map(entry), { type: "separator" });
        } else extra.push({ label: profiles.savedMenu, submenu: profiles.saved.map(entry) }); // a long list would not fit
      }
      extra.push({ label: profiles.config, click: () => { showMainWindow(); toPage("sx-open-profile-settings"); } });
      extra.push({ type: "separator" });
    }
    tray.setContextMenu(Menu.buildFromTemplate([...extra, ...base]));
  }
  function registerHotkeys(list) {
    const key = JSON.stringify(list);
    if (key === registeredKey) return;
    registeredKey = key;
    for (const a of registered) globalShortcut.unregister(a);
    registered = [];
    const failed = [];
    for (const { accelerator, target } of list) {
      let ok = false;
      try { ok = globalShortcut.register(String(accelerator), () => toPage("sx-switch-profile", target)); } catch { ok = false; }
      if (ok) registered.push(String(accelerator)); else failed.push(accelerator);
    }
    toPage("sx-hotkeys-failed", failed);
  }
  ipcMain.on("sx-profiles", (event, data) => {
    page = event.sender; profiles = data && Array.isArray(data.items) ? data : null;
    registerHotkeys(Array.isArray(data?.hotkeys) ? data.hotkeys : []);
    buildTray();
  });
  app.on("will-quit", () => { for (const a of registered) globalShortcut.unregister(a); });

  // the hidden OSD window must not keep the app alive after the main window is closed
  app.on("browser-window-created", (_e, w) => {
    w.once("closed", () => {
      setImmediate(() => {
        const others = BrowserWindow.getAllWindows().filter((x) => x !== win && !x.isDestroyed());
        if (!others.length && win && !win.isDestroyed()) win.destroy();
      });
    });
  });

  /* ---------------- taskbar button: the bare fin, white on a dark taskbar and black on a light one.
   * A window id of its own makes Windows use this icon instead of the one it cached for the .exe
   * (which, after installing over the vendor's app, is still the vendor's). */
  const { nativeTheme } = electron;
  function taskbarIcon(w) {
    if (process.platform !== "win32" || w.isDestroyed()) return;
    const file = nativeTheme.shouldUseDarkColorsForSystemIntegratedUI ? "sx-tray.ico" : "sx-taskbar-light.ico";
    const icon = path.join(__dirname, "..", "dist", file);
    w.setIcon(icon);
    w.setAppDetails({ appId: "AttackSharkDriverV4.Sanitized", appIconPath: icon, appIconIndex: 0,
      relaunchCommand: `"${process.execPath}"`, relaunchDisplayName: "Attack Shark Driver v4" });
  }
  app.on("browser-window-created", (_e, w) => taskbarIcon(w));
  nativeTheme.on("updated", () => BrowserWindow.getAllWindows().forEach(taskbarIcon));

  /* ---------------- the window opens on the monitor it was last shown on (centred, same size as always).
   * If that monitor is not connected, it opens on the main one and the remembered monitor is kept. */
  let mainSeen = false, screensChanged = 0;
  app.on("browser-window-created", (_e, w) => {
    if (makingNotice || mainSeen) return; // only the first window that is not the on-screen notice: the app itself
    mainSeen = true;
    const fsw = require("fs"), store = path.join(app.getPath("userData"), "sx-window.json");
    const key = (d) => [d.bounds.x, d.bounds.y, d.bounds.width, d.bounds.height].join();
    let saved = null; try { saved = JSON.parse(fsw.readFileSync(store, "utf8")); } catch { /* first run */ }
    const all = screen.getAllDisplays(), last = saved && (all.find((d) => key(d) === saved.key) || all.find((d) => d.id === saved.id));
    if (last && last.id !== screen.getPrimaryDisplay().id) {
      const a = last.workArea, [mw, mh] = w.getMinimumSize(), b = w.getBounds();
      const width = Math.min(b.width, a.width), height = Math.min(b.height, a.height);
      if (mw > a.width || mh > a.height) w.setMinimumSize(Math.min(mw, a.width), Math.min(mh, a.height));
      const to = { x: a.x + Math.round((a.width - width) / 2), y: a.y + Math.round((a.height - height) / 2), width, height };
      w.setBounds(to); w.setBounds(to); // the second call corrects the size when the monitors have different scaling
    }
    const mark = () => { screensChanged = Date.now(); };
    screen.on("display-added", mark); screen.on("display-removed", mark); screen.on("display-metrics-changed", mark);
    let timer = 0;
    const remember = () => {
      if (w.isDestroyed() || w.isMinimized() || !w.isVisible() || Date.now() - screensChanged < 5000) return; // Windows moved it, not the user
      const d = screen.getDisplayMatching(w.getBounds()), next = { id: d.id, key: key(d) };
      if (saved && saved.key === next.key && saved.id === next.id) return;
      saved = next; try { fsw.writeFileSync(store, JSON.stringify(next)); } catch { /* ignore */ }
    };
    const later = () => { clearTimeout(timer); timer = setTimeout(remember, 600); };
    w.on("move", later); w.on("maximize", later);
  });

  require("./sx-update.js")(electron);

  /* Silent start: when Windows starts the app at login (it is registered with --sx-autostart) and the option is on, the window is not
   * shown: the app stays in the tray. The setting lives in a small file in the user data folder (the page reads/writes it over IPC). */
  const fs = require("fs"), silentFile = path.join(app.getPath("userData"), "sx-silent.json");
  const readSilent = () => { try { return JSON.parse(fs.readFileSync(silentFile, "utf8")).enabled === true; } catch { return false; } };
  ipcMain.on("sx-silent-get", (event) => { event.returnValue = readSilent(); });
  ipcMain.on("sx-silent-set", (_e, on) => { try { fs.writeFileSync(silentFile, JSON.stringify({ enabled: !!on })); } catch { /* ignore */ } });
  const AUTOSTART = ["--sx-autostart"];
  // an autostart entry made before this option existed has no flag: add it, so the option can tell a login start from a normal one
  app.whenReady().then(() => { try {
    if (process.platform === "win32" && !app.getLoginItemSettings({ args: AUTOSTART }).openAtLogin && app.getLoginItemSettings().openAtLogin)
      app.setLoginItemSettings({ openAtLogin: true, openAsHidden: true, path: process.execPath, args: AUTOSTART });
  } catch { /* ignore */ } });
  const silent = () => process.argv.includes("--sx-autostart") && readSilent();

  // main.js hands over the tray and its own menu items; profile entries are placed above them
  return { silent, tray(t, template) { tray = t; base = template; buildTray(); } };
};
