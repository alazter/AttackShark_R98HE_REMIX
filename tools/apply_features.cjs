// Feature layer, applied after sanitize.cjs and apply_ui.cjs (idempotent).
//   - index bundle: bridge window.__sx, key-label hook, login restore that waits for the service
//   - main.js: new tray icon
//   - dist: sx-features.js/.css, tray icon; company images replaced by the new icon
// Usage: node apply_features.cjs <path-to-build\app\resources\app>
"use strict";
const fs = require("fs"), path = require("path");
const app = process.argv[2];
if (!app) { console.error("usage: node apply_features.cjs <resources\\app dir>"); process.exit(2); }
const here = __dirname, assets = path.join(here, "ui", "assets");
const rd = (p) => fs.readFileSync(p, "utf8"), wr = (p, s) => fs.writeFileSync(p, s, "utf8");

function patchOnce(file, label, marker, from, to) {
  const p = path.join(app, file); const s = rd(p);
  if (s.includes(marker)) { console.log(`skip ${label} (already applied)`); return; }
  const n = s.split(from).length - 1;
  if (n !== 1) throw new Error(`${label}: expected 1 match in ${file}, found ${n}`);
  wr(p, s.replace(from, () => to)); console.log(`OK   ${label}`);
}

const INDEX = "dist/js/index.ddfd561c.js";

// window size: 75 % of the screen height at any resolution (1080p / 1440p / 2160p); the vendor capped it at the 1595x830 design size,
// which looked tiny on big screens without Windows scaling. The page zoom already follows the window height.
patchOnce("dist-electron/main.js", "window scales up on big screens", "k=o>1?Math.min(o,2.6):o,a=new n.BrowserWindow",
  "k=o>1?1:o,a=new n.BrowserWindow", "k=o>1?Math.min(o,2.6):o,a=new n.BrowserWindow");

// Portuguese: the light strip is called "Barra de luz" (the vendor text says "Luz lateral")
patchOnce("dist/js/35f23b4a.js", "pt: Barra de luz", '灯带:"Barra de luz"', '灯带:"Luz lateral"', '灯带:"Barra de luz"');

// 1) key labels: let the feature script rename remapped keys after the vendor renderer draws them.
patchOnce(INDEX, "key label hook", "__sxKeyLabel?.(",
  "updateKeyboard=(e,t)=>{Object.keys(e?.status?.default?.id??{}).forEach(i=>{t(i)})}",
  "updateKeyboard=(e,t)=>{Object.keys(e?.status?.default?.id??{}).forEach(i=>{t(i),window.__sxKeyLabel?.(e,i)})}");

// 1b) light keyboard drawing (sx-kb.js): each drawing is parsed once, and only the version of a key that is shown stays in the page.
patchOnce(INDEX, "keyboard drawing parsed once", "__sxKb?.clone(",
  "cloneNode:()=>{let s=Kf.get(i);", "cloneNode:()=>{const q=window.__sxKb?.clone(a,t);if(q)return q;let s=Kf.get(i);");
patchOnce(INDEX, "keyboard states kept out of the page", "__sxKb?.setup(",
  'if(this.root=t(),i.type==="svg"){', 'if(this.root=t(),window.__sxKb?.setup(this,i));else if(i.type==="svg"){');
patchOnce(INDEX, "keyboard state shown on refresh", "__sxKb?.sync(",
  "window.__sxKeyLabel?.(e,i)", "window.__sxKb?.sync(e,i),window.__sxKeyLabel?.(e,i)");
patchOnce(INDEX, "key size measured once", "__sxKb?.box(",
  "const y=e.ui.status?.default?.id[h]?.getBBox();", "const y=window.__sxKb?.box(e.ui,h)??e.ui.status?.default?.id[h]?.getBBox();");
patchOnce(INDEX, "knob size from its attributes", 'K=+f?.getAttribute("width")',
  "K=f?.getBBox()?.width,b=f?.getBBox()?.height", 'K=+f?.getAttribute("width")||f?.getBBox()?.width,b=+f?.getAttribute("height")||f?.getBBox()?.height');

// 1c) start-up: sx-main.js may have started the vendor's service already; the page then only waits for it (and notices sooner that it is up).
patchOnce(INDEX, "service started by the main process", 'invoke("sx-service")',
  "try{t||await this.killPortsForElectron();", 'try{const sxs=!t&&await window.require("electron").ipcRenderer.invoke("sx-service").catch(()=>!1);t||sxs||await this.killPortsForElectron();');
patchOnce(INDEX, "service not opened twice", ":l=sxs||await Qi.openExeWithShell(s)",
  ":l=await Qi.openExeWithShell(s),!l)return 1;", ":l=sxs||await Qi.openExeWithShell(s),!l)return 1;");
patchOnce(INDEX, "service checked more often", "if(_)await Ze(150);else break",
  "if(_)await Ze(500);else break", "if(_)await Ze(150);else break");

// 2) login: the vendor gave up reading the saved session ~10 s after start, before the local
//    service was ready. Wait up to ~3 min, stop if the user signs in meanwhile, and honour
//    the "keep me signed in" choice.
patchOnce(INDEX, "login restore waits for the service", 'const r=180,a=async()=>{if(e||g.currentUser)return;',
  "t=null,i=0;const r=10,a=async()=>{if(e)return;",
  "t=null,i=0;const r=180,a=async()=>{if(e||g.currentUser)return;");
patchOnce(INDEX, "keep-me-signed-in choice", 'localStorage.getItem("sx-keep-login")==="0"',
  "if(He&&n[0]?.company!==Wa.currentCompany){g.currentUser=void 0;return}g.currentUser=n[0]",
  'if(localStorage.getItem("sx-keep-login")==="0"){await ar.deleteSessionUser(),await ar.deleteUserSessionPath();return}if(He&&n[0]?.company!==Wa.currentCompany){g.currentUser=void 0;return}g.currentUser=n[0]');

// 6) performance: the vendor's redraw hook (ga) re-renders every SVG component 60x/s until the
//    mouse has moved once (mouseIdleDuration starts at 0 and never passes 3), and 60x/s while the
//    mouse moves. With ~200k SVG nodes that pins a core at 100% and makes page changes feel slow.
//    Default callers now tick once every ~30 s; the explicit animation callers (ga(true)) keep 60.
patchOnce(INDEX, "redraw hook rate", "o.current&&(e?s(60):s(.03))",
  "o.current&&(e?s(60):d?s(1):g.isMouseMoving?s(60):g.mouseIdleDuration>3?s(1):s(60))",
  "o.current&&(e?s(60):s(.03))");

// 6b) ...but the vendor relies on that tick to notice that a device command finished (the "please wait"
//     overlay is a memo over a non-observable flag). sx-features.js asks for a single extra tick
//     (window.__sxK, a counter every redraw loop follows) whenever the loading state changes or the user clicks.
patchOnce(INDEX, "redraw hook kick", "window.__sxK||0",
  "m-a.current>=l&&o.current&&(i(h=>(h+1)%1e5),a.current=m)",
  "(m-a.current>=l||!e&&(window.__sxK||0)>(a.k||0)&&(a.k=window.__sxK,1))&&o.current&&(i(h=>(h+1)%1e5),a.current=m)");

// 7) performance: sub-tab buttons (d0f18359) re-measure their label on every render with
//    getBoundingClientRect, forcing a synchronous layout of a ~34k element page per button.
patchOnce("dist/js/d0f18359.js", "sub-tab width cache", "__sxW(",
  'i.root.style.width=f.getRect(t.id.text_cn).w+"px"',
  'i.root.style.width=(window.__sxW?window.__sxW(a.text+"|"+h.languageCode+"|"+(p?1:0)+(a.isCurrent?1:0),()=>f.getRect(t.id.text_cn).w):f.getRect(t.id.text_cn).w)+"px"');

// 8) switches (magnetic settings): writing a whole profile only sends what differs from the LAST WHOLE write, a memory the vendor does not refresh
//    when one key is edited or another keyboard profile becomes active. The keyboard then kept the old switch values while the app showed the new
//    ones. The memory is cleared at those moments (as the vendor does after a factory reset), so the next whole write sends everything.
patchOnce(INDEX, "switch memory: other keyboard profile", "___获取所有按键信息=async t=>{this.dev.上一笔的磁轴数据=void 0;",
  "___获取所有按键信息=async t=>{", "___获取所有按键信息=async t=>{this.dev.上一笔的磁轴数据=void 0;");
patchOnce(INDEX, "switch memory: whole profile", "(this.dev.上一笔的磁轴数据=void 0,await this.dev.setMultiMagnetismInfo(n)),this.___存储按键信息(ae(s)",
  "this.支持磁轴设置标志&&await this.dev.setMultiMagnetismInfo(n),this.___存储按键信息(ae(s)",
  "this.支持磁轴设置标志&&(this.dev.上一笔的磁轴数据=void 0,await this.dev.setMultiMagnetismInfo(n)),this.___存储按键信息(ae(s)");
patchOnce("dist/js/a1f7c446.js", "switch memory: one key", "setMagnetismInfoSimple=async(t,e)=>{this.上一笔的磁轴数据=void 0;",
  "setMagnetismInfoSimple=async(t,e)=>{", "setMagnetismInfoSimple=async(t,e)=>{this.上一笔的磁轴数据=void 0;");

// 3) bridge for the feature script (appended before the module's export list).
{
  const p = path.join(app, INDEX); const s = rd(p);
  if (s.includes("window.__sx={}")) console.log("skip bridge (already applied)");
  else {
    const at = s.lastIndexOf("export{"); if (at < 0) throw new Error("bridge: export list not found");
    const names = ["g", "se", "Mi", "dt", "Tf", "C1", "js", "ji", "Ve", "ec", "ar", "Te", "pt", "mn", "Ea"];
    const code = "window.__sx={};" + names.map((n) => `try{window.__sx.${n}=${n}}catch{}`).join("") + ";";
    wr(p, s.slice(0, at) + code + s.slice(at)); console.log("OK   bridge window.__sx");
  }
}
patchOnce(INDEX, "bridge: service connection", "window.__sx.at=at", "try{window.__sx.Ea=Ea}catch{};", "try{window.__sx.Ea=Ea}catch{};try{window.__sx.at=at}catch{};");

// 3b) the side-navigation / panel-menu buttons rebuilt their text (remove + create <tspan>s) on EVERY redraw: ~0.8 s of
//     work after a click. Rebuild only when the text or the language changed.
patchOnce("dist/js/533bcde8.js", "nav button text cache", "__sxK!==(",
  'const i=u.parentNode;if(i){for(;i.firstChild;)i.removeChild(i.firstChild);',
  'const i=u.parentNode;if(i&&i.__sxK!==(i.__sxK=n.text+"|"+g.languageCode+"|"+o)){for(;i.firstChild;)i.removeChild(i.firstChild);');

// 4) tray icon: multi-size .ico with the white fin on transparent background.
patchOnce("dist-electron/main.js", "tray icon", "sx-tray.ico",
  't=p.join(__dirname,"..","company","company_"+e,"APP.png");let o=n.nativeImage.createFromPath(t);o=o.resize({width:18,height:18}),u=new n.Tray(o)',
  't=p.join(__dirname,"..","dist","sx-tray.ico");let o=n.nativeImage.createFromPath(t);u=new n.Tray(o)');

// 5) microphone key: offer it in the "Functions" list and implement it (vendor: "not supported").
patchOnce(INDEX, "microphone key in function list", '"静音","麦克风开关"', // (the Discord patch below inserts items after it, so this marker stays valid)
  '$ie=["fn","上一曲","下一曲","停止","播放暂停","静音","音量加"', '$ie=["fn","上一曲","下一曲","停止","播放暂停","静音","麦克风开关","音量加"');
patchOnce(INDEX, "microphone key action", "window.__sxMicToggle?.()",
  'e.changeMicrophone=()=>{De.next({type:"error",message:["不支持麦克风操作"],options:{autoClose:5e3}})}',
  "e.changeMicrophone=()=>{window.__sxMicToggle?.()}");

// 7b) Discord mute functions on the keyboard's function list. The firmware already has three "open program" codes
//     ([6,128,0,1..3]) that the vendor UI never offers; the first two become "Discord microphone" and "Discord audio".
//     The keyboard reports them like the microphone key and sx-features.js mutes Discord's audio sessions.
patchOnce(INDEX, "Discord function codes", "Discord麦克风:[6,128,0,1]",
  "程序打开1:[6,128,0,1],程序打开2:[6,128,0,2],", "Discord麦克风:[6,128,0,1],Discord音频:[6,128,0,2],");
patchOnce(INDEX, "Discord functions in the function list", '"麦克风开关","Discord麦克风","Discord音频"',
  '"静音","麦克风开关","音量加"', '"静音","麦克风开关","Discord麦克风","Discord音频","音量加"');
patchOnce(INDEX, "Discord key events", "window.__sxDiscord?.(",
  'Ni([...t],[128,0,0])&&(i="麦克风"),', 'Ni([...t],[128,0,0])&&(i="麦克风"),t[0]===128&&t[1]===0&&(t[2]===1||t[2]===2)&&window.__sxDiscord?.(t[2]),');
{
  const dir = path.join(app, "dist/js");
  // icon ids
  const ids = path.join(dir, "99f0bd92.js"); let s = rd(ids);
  if (!s.includes("Discord麦克风:{}")) { s = s.split("麦克风开关:{},").join("麦克风开关:{},Discord麦克风:{},Discord音频:{},"); wr(ids, s); console.log("OK   Discord icon ids"); }
  // icons: copy of the microphone / speaker icon, shrunk, with a small "D" mark in the corner
  for (const f of ["b7bb4068.js", "e302df3c.js", "291be69c.js"]) {
    const p = path.join(dir, f); let t = rd(p);
    if (t.includes('id="Discord麦克风"')) continue;
    const grab = (id) => { const i = t.indexOf(`id="${id}"`); if (i < 0) throw new Error(`icon ${id} missing in ${f}`);
      const a = t.lastIndexOf("<svg", i), b = t.indexOf("</svg>", a) + 6; return t.slice(a, b); };
    const make = (src, id) => {
      const color = (src.match(/fill="(#[0-9A-Fa-f]{6})"/) || [])[1] || "#989898";
      const head = src.slice(0, src.indexOf(">") + 1).replace(/id="[^"]*"/, `id="${id}"`);
      const body = src.slice(src.indexOf(">") + 1, src.lastIndexOf("</svg>"));
      return `${head}\n<g transform="translate(-1 -1) scale(0.84)">${body}</g>\n<path d="M21.5 21.5H25a3.5 3.5 0 0 1 0 7H21.5Z" stroke="${color}" stroke-width="1.7" stroke-linejoin="round" fill="none"/>\n</svg>`;
    };
    const add = make(grab("麦克风开关"), "Discord麦克风") + "\n\n" + make(grab("静音"), "Discord音频") + "\n";
    const end = t.lastIndexOf("</svg>");
    wr(p, t.slice(0, end) + add + t.slice(end)); console.log(`OK   Discord icons in ${f}`);
  }
  // names in every language
  let n = 0;
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith(".js") || f.startsWith("index.")) continue;
    const p = path.join(dir, f); let t = rd(p);
    if (t.includes("Discord麦克风:")) continue;
    const m = t.match(/麦克风开关:"([^"]*)"/);
    if (m && f !== "99f0bd92.js") {
      const pt = f === "35f23b4a.js";
      t = t.replace(m[0], () => `${m[0]},Discord麦克风:"${pt ? "Discord: microfone" : "Discord microphone"}",Discord音频:"${pt ? "Discord: áudio" : "Discord audio"}"`);
      wr(p, t); n++;
    }
  }
  console.log(`OK   Discord names in ${n} language files`);
}
patchOnce(INDEX, "Discord names (vendor dictionary)", 'Discord麦克风:{cn:',
  'en:"Mic Switch",kr:"마이크 스위치",de:"Mikrofonschalter",fr:"Interrupteur micro"},',
  'en:"Mic Switch",kr:"마이크 스위치",de:"Mikrofonschalter",fr:"Interrupteur micro"},Discord麦克风:{cn:"Discord 麦克风",tw:"Discord 麥克風",jp:"Discordマイク",en:"Discord microphone",kr:"Discord 마이크",de:"Discord-Mikrofon",fr:"Micro Discord"},Discord音频:{cn:"Discord 音频",tw:"Discord 音訊",jp:"Discordオーディオ",en:"Discord audio",kr:"Discord 오디오",de:"Discord-Audio",fr:"Audio Discord"},');

// 7c) "Switch keyboard profile" on the function list (works on the knob click or any key). It uses the third unused firmware
//     "open program" code ([6,128,0,3]), reported to the PC as [128,0,3] like the two Discord ones. sx-profiles.js handles it:
//     one press = next onboard profile, two quick presses = only show the current profile; both show the on-screen notice.
const PROFKEY = "切换键盘档案";
patchOnce(INDEX, "profile key code", `${PROFKEY}:[6,128,0,3]`, "程序打开3:[6,128,0,3],", `${PROFKEY}:[6,128,0,3],`);
patchOnce(INDEX, "profile key in the function list", `"Discord音频","${PROFKEY}","音量加"`,
  '"Discord麦克风","Discord音频","音量加"', `"Discord麦克风","Discord音频","${PROFKEY}","音量加"`);
patchOnce(INDEX, "profile key event", "window.__sxProfileKey?.(",
  "(t[2]===1||t[2]===2)&&window.__sxDiscord?.(t[2]),", "(t[2]===1||t[2]===2)&&window.__sxDiscord?.(t[2]),t[0]===128&&t[1]===0&&t[2]===3&&window.__sxProfileKey?.(),");
patchOnce(INDEX, "profile key name (vendor dictionary)", `${PROFKEY}:{cn:`,
  'fr:"Audio Discord"},', `fr:"Audio Discord"},${PROFKEY}:{cn:"切换键盘配置",tw:"切換鍵盤設定檔",jp:"キーボードのプロファイル切替",en:"Switch keyboard profile",kr:"키보드 프로필 전환",de:"Tastaturprofil wechseln",fr:"Changer de profil du clavier"},`);
{
  const dir = path.join(app, "dist/js");
  const ids = path.join(dir, "99f0bd92.js"); let s = rd(ids);
  if (!s.includes(`${PROFKEY}:{}`)) { s = s.split("Discord音频:{},").join(`Discord音频:{},${PROFKEY}:{},`); wr(ids, s); console.log("OK   profile key icon id"); }
  // icon: a copy of the vendor "Profile+" text icon that reads "Profile"
  for (const f of ["b7bb4068.js", "e302df3c.js", "291be69c.js"]) {
    const p = path.join(dir, f); let t = rd(p);
    if (t.includes(`id="${PROFKEY}"`)) continue;
    const i = t.indexOf('id="Profile加"'); if (i < 0) throw new Error(`icon Profile加 missing in ${f}`);
    const a = t.lastIndexOf("<svg", i), b = t.indexOf("</svg>", a) + 6;
    const svg = t.slice(a, b).replace('id="Profile加"', `id="${PROFKEY}"`).replace(/id="Property 1=[^"]*"/, "").replace(/__id__(\d+)/g, "__id__$1k").replace(">Profile+<", ">Profile<");
    const end = t.lastIndexOf("</svg>");
    wr(p, t.slice(0, end) + svg + "\n\n" + t.slice(end)); console.log(`OK   profile key icon in ${f}`);
  }
  let n = 0;
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith(".js") || f.startsWith("index.") || f === "99f0bd92.js") continue;
    const p = path.join(dir, f); let t = rd(p);
    if (t.includes(`${PROFKEY}:"`)) continue;
    const m = t.match(/Discord音频:"[^"]*"/);
    if (m) { t = t.replace(m[0], () => `${m[0]},${PROFKEY}:"${f === "35f23b4a.js" ? "Trocar perfil do teclado" : "Switch keyboard profile"}"`); wr(p, t); n++; }
  }
  console.log(`OK   profile key names in ${n} language files`);
}

// 6) on-screen notice window (main process).
patchOnce("dist-electron/main.js", "on-screen notice, tray menu and hotkeys", 'require("./sx-main.js")(n)',
  'j.initialize();', 'j.initialize();globalThis.sxMain=require("./sx-main.js")(n);');
patchOnce("dist-electron/main.js", "tray menu (language)", "globalThis.sxMain.tray(u,o)",
  "u.setContextMenu(n.Menu.buildFromTemplate(o))", "globalThis.sxMain.tray(u,o)");
patchOnce("dist-electron/main.js", "tray menu (initial)", "globalThis.sxMain.tray(u,i)",
  "u.setContextMenu(n.Menu.buildFromTemplate(i))", "globalThis.sxMain.tray(u,i)");

// 7) files.
const copy = (src, dst) => { fs.copyFileSync(src, path.join(app, dst)); console.log(`copy ${dst}`); };
copy(path.join(here, "ui", "sx-features.js"), "dist/sx-features.js");
copy(path.join(here, "ui", "sx-features.css"), "dist/sx-features.css");
copy(path.join(here, "ui", "sx-library.js"), "dist/sx-library.js");
copy(path.join(here, "ui", "sx-light.js"), "dist/sx-light.js");
copy(path.join(here, "ui", "sx-skin.js"), "dist/sx-skin.js");
copy(path.join(here, "ui", "sx-sidelight.js"), "dist/sx-sidelight.js");
copy(path.join(here, "ui", "sx-memory.js"), "dist/sx-memory.js");
{ // keyboard skin: the user's SVG files without their text, and the geometry of the 98 keys and the knob roller
  const data = {};
  for (const [name, file] of [["dark", "skin-dark.svg"], ["light", "skin-light.svg"]]) {
    const svg = fs.readFileSync(path.join(assets, file), "utf8");
    data[name] = svg.replace(/<text\b[\s\S]*?<\/text>/g, "").replace(/<!--[\s\S]*?-->/g, "").replace(/\s*\n\s*/g, " ").trim();
    if (name === "dark") {
      const re = /<g transform="translate\(([\d.]+),([\d.]+)\)"><rect width="([\d.]+)" height="([\d.]+)" rx="5" class="skirt"/g;
      data.keys = []; let m; while ((m = re.exec(svg))) data.keys.push([+m[1], +m[2], +m[3], +m[4]]);
      if (data.keys.length !== 98) throw new Error("skin art: expected 98 keys, found " + data.keys.length);
      const r = svg.match(/<g transform="translate\(([\d.]+), ?([\d.]+)\)">\s*<rect x="-2" y="-2" width="32" height="46"[\s\S]*?<rect width="34" height="42"/);
      if (!r) throw new Error("skin art: roller not found");
      data.roller = [+r[1], +r[2], 34, 42];
    }
  }
  fs.writeFileSync(path.join(app, "dist", "sx-skin-data.js"), "window.__sxSkinArt=" + JSON.stringify(data) + ";");
  console.log("OK   dist/sx-skin-data.js");
}
copy(path.join(here, "ui", "sx-profiles.js"), "dist/sx-profiles.js");
copy(path.join(assets, "sx-tray.ico"), "dist/sx-tray.ico");
copy(path.join(here, "app_icon.ico"), "dist/sx-app.ico");
copy(path.join(assets, "sx-taskbar-light.ico"), "dist/sx-taskbar-light.ico");
copy(path.join(here, "ui", "sx-osd.html"), "dist/sx-osd.html");
patchOnce("dist-electron/main.js", "silent start: do not show the window", "sxMain.silent",
  'a&&a.show()}),a.webContents.on("crashed"', 'a&&!(globalThis.sxMain&&globalThis.sxMain.silent&&globalThis.sxMain.silent())&&a.show()}),a.webContents.on("crashed"');
patchOnce("dist-electron/main.js", "autostart registered with a flag (set)", 'args:["--sx-autostart"]',
  'n.app.setLoginItemSettings({openAtLogin:t,openAsHidden:!0,path:s.execPath})', 'n.app.setLoginItemSettings({openAtLogin:t,openAsHidden:!0,path:s.execPath,args:["--sx-autostart"]})');
patchOnce("dist-electron/main.js", "autostart registered with a flag (get)", 'getLoginItemSettings({args:["--sx-autostart"]})',
  'n.app.getLoginItemSettings().openAtLogin)', '(n.app.getLoginItemSettings({args:["--sx-autostart"]}).openAtLogin||n.app.getLoginItemSettings().openAtLogin))');
copy(path.join(here, "ui", "sx-main.js"), "dist-electron/sx-main.js");
copy(path.join(here, "ui", "sx-update.js"), "dist-electron/sx-update.js");
// version of this remix build (compared with the release tag by the auto-update)
wr(path.join(app, "sx-version.json"), JSON.stringify({ version: rd(path.join(here, "remix-version.txt")).trim() }) + "\n");

// 8) compile the microphone helper from source with the C# compiler that ships with Windows.
{
  const csc = path.join(process.env.WINDIR || "C:\\Windows", "Microsoft.NET", "Framework64", "v4.0.30319", "csc.exe");
  fs.mkdirSync(path.join(app, "sx"), { recursive: true });
  require("child_process").execFileSync(csc, ["/nologo", "/optimize+", "/target:winexe", "/platform:anycpu",
    `/out:${path.join(app, "sx", "sx-mic.exe")}`, path.join(here, "sx-mic", "sx-mic.cs")], { stdio: "inherit" });
  console.log("OK   compiled sx/sx-mic.exe");
  require("child_process").execFileSync(csc, ["/nologo", "/optimize+", "/target:winexe", "/platform:anycpu",
    `/out:${path.join(app, "sx", "sx-discord.exe")}`, path.join(here, "sx-mic", "sx-discord.cs")], { stdio: "inherit" });
  console.log("OK   compiled sx/sx-discord.exe");
  require("child_process").execFileSync(csc, ["/nologo", "/optimize+", "/target:winexe", "/platform:anycpu",
    `/out:${path.join(app, "sx", "sx-procs.exe")}`, path.join(here, "sx-mic", "sx-procs.cs")], { stdio: "inherit" });
  console.log("OK   compiled sx/sx-procs.exe");
  require("child_process").execFileSync(csc, ["/nologo", "/optimize+", "/target:winexe", "/platform:anycpu",
    `/out:${path.join(app, "sx", "sx-audio.exe")}`, path.join(here, "sx-mic", "sx-audio.cs")], { stdio: "inherit" });
  console.log("OK   compiled sx/sx-audio.exe");
}
copy(path.join(assets, "sx-tray-256.png"), "company/company_AttackShark/APP.png");
copy(path.join(assets, "app-icon-256.png"), "company/company_AttackShark/icon.png");

// start-up gate: the original interface is never shown while the new one is being applied
copy(path.join(here, "ui", "sx-gate.js"), "dist/sx-gate.js");
copy(path.join(here, "ui", "sx-kb.js"), "dist/sx-kb.js");
patchOnce("dist/index.electron.html", "load sx-gate first", "sx-gate.js",
  '<link rel="stylesheet" href="./sanitized-ui.css" />',
  '<script src="./sx-gate.js"></script>\n        <link rel="stylesheet" href="./sanitized-ui.css" />');
patchOnce("dist/index.electron.html", "load sx-kb", "sx-kb.js",
  '<script src="./sx-gate.js"></script>', '<script src="./sx-gate.js"></script>\n        <script src="./sx-kb.js"></script>');
patchOnce("dist/index.electron.html", "load sx-features", "sx-features.js",
  '<script src="./sanitized-ui.js"></script>',
  '<script src="./sanitized-ui.js"></script>\n        <link rel="stylesheet" href="./sx-features.css" />\n        <script src="./sx-features.js"></script>');

patchOnce("dist/index.electron.html", "load sx-profiles", "sx-profiles.js",
  '<script src="./sx-features.js"></script>',
  '<script src="./sx-features.js"></script>\n        <script src="./sx-profiles.js"></script>');
patchOnce("dist/index.electron.html", "load sx-library", "sx-library.js",
  '<script src="./sx-profiles.js"></script>',
  '<script src="./sx-library.js"></script>\n        <script src="./sx-profiles.js"></script>');
patchOnce("dist/index.electron.html", "load sx-light", "sx-light.js",
  '<script src="./sx-library.js"></script>',
  '<script src="./sx-light.js"></script>\n        <script src="./sx-library.js"></script>');
patchOnce("dist/index.electron.html", "load sx-skin", "sx-skin.js",
  '<script src="./sx-light.js"></script>',
  '<script src="./sx-skin-data.js"></script>\n        <script src="./sx-skin.js"></script>\n        <script src="./sx-light.js"></script>');

// 9) memory: the app rewrote the text of every label on every refresh (a new text node each time, thousands per
//    second); now identical text is left alone.
patchOnce(INDEX, "no rewrite of identical text", 'typeof t=="string"&&i.textContent===t',
  'setText=(e,t)=>{if(e instanceof SVGTextElement){const i=e.querySelector("tspan");i&&(i.textContent=t)}else(e instanceof SVGTSpanElement||e instanceof HTMLDivElement||e instanceof Text)&&(e.textContent=t)};',
  'setText=(e,t)=>{if(e instanceof SVGTextElement){const i=e.querySelector("tspan");i&&(typeof t=="string"&&i.textContent===t||(i.textContent=t))}else(e instanceof SVGTSpanElement||e instanceof HTMLDivElement||e instanceof Text)&&(typeof t=="string"&&e.textContent===t||(e.textContent=t))};');
patchOnce(INDEX, "no rewrite of identical text (arrays)", 'const v=a<t.length?(t[a]??""):"";r.textContent!=v',
  'setText_arr=(e,t)=>{e.querySelectorAll("tspan").forEach((r,a)=>{a<t.length?r.textContent=t[a]??"":r.textContent=""})};',
  'setText_arr=(e,t)=>{e.querySelectorAll("tspan").forEach((r,a)=>{const v=a<t.length?(t[a]??""):"";r.textContent!=v&&(r.textContent=v)})};');
patchOnce("dist/index.electron.html", "load sx-memory", "sx-memory.js",
  '<script src="./sx-light.js"></script>',
  '<script src="./sx-memory.js"></script>\n        <script src="./sx-light.js"></script>');
patchOnce("dist/index.electron.html", "load sx-sidelight", "sx-sidelight.js",
  '<script src="./sx-light.js"></script>',
  '<script src="./sx-sidelight.js"></script>\n        <script src="./sx-light.js"></script>');

// 11) "Ice Shark White" switch for the R98 HE: a copy of the Outemu entry (same travel settings, same value
//     written to the keyboard), shown first and in white. Internally the old "高特" entry becomes Ice Shark, so keys
//     already saved or read from the keyboard as the default switch are Ice Shark; "欧泰" is the Outemu entry in
//     the 7th place. Both are sent to the keyboard as the same switch code.
patchOnce(INDEX, "R98 HE switch list (Ice Shark + Outemu)", 'specialSwitchDisplayName:{高特:"冰鲨白"',
  'displayName:"R98HE",type:"keyboard",company:"AttackShark",layer:2,fnSysLayer:{win:1,mac:1},magnetism:!0,lightLayout:sa,sideLightLayout:Q,other:{isSwitchReplaceable:!0,supportedSwitchTypes:["高特","磁玉","磁玉pro","磁玉gaming","天王","万磁王"],',
  'displayName:"R98HE",type:"keyboard",company:"AttackShark",layer:2,fnSysLayer:{win:1,mac:1},magnetism:!0,lightLayout:sa,sideLightLayout:Q,other:{isSwitchReplaceable:!0,supportedSwitchTypes:["高特","磁玉","磁玉pro","磁玉gaming","天王","万磁王","欧泰"],specialSwitchDisplayName:{高特:"冰鲨白",欧泰:"欧泰"},');
// Factory reset: the sidebar button asks first, and every reset (also the one made with the keyboard's own keys) tells the profile library,
// so the automatic save does not copy the emptied keyboard into the saved profile.
patchOnce(INDEX, "factory reset asks first", "__sxResetAsk",
  'g.toastOptions);return}g.恢复出厂设置()},onMouseEnter',
  'g.toastOptions);return}window.__sxResetAsk?window.__sxResetAsk(()=>g.恢复出厂设置()):g.恢复出厂设置()},onMouseEnter');
patchOnce(INDEX, "factory reset keeps the saved profiles", "__sxLib?.onReset",
  '恢复出厂设置(){this.getCurrentDevice().恢复默认状态事件==="none_调用结束"&&',
  '恢复出厂设置(){window.__sxLib?.onReset?.();this.getCurrentDevice().恢复默认状态事件==="none_调用结束"&&');
patchOnce(INDEX, "switch colours (Ice Shark white, Outemu yellow)", "欧泰:16771625",
  "_轴体颜色字典={高特:16771625,", "_轴体颜色字典={高特:16777215,欧泰:16771625,");

// Music light: the page asked Windows for the list of audio devices every 5 s (0.36 s of work each time) to notice a change of output.
// The system announces that change: ask then, and once a minute as a safety net. The check also stopped only when another music light started,
// and the service that listens to the sound kept running after the effect was changed: both stop now.
patchOnce(INDEX, "music light: audio device check on change", "__sxMusicOn=!0",
  'n===ia.MUSIC&&(clearInterval(L1),await at.controlFeature(yo.MUSIC_RHYTHM,!0),t=await i(),L1=setInterval(async()=>{const s=await i();s&&s!==t&&(await at.controlFeature(yo.MUSIC_RHYTHM,!1),await at.controlFeature(yo.MUSIC_RHYTHM,!0),t=s)},1e3*5))',
  '(clearInterval(L1),window.__sxAudioChk=null,n===ia.OTHER&&window.__sxMusicOn&&!String(window.__sx?.g?.getCurrentDevice?.()?.sideLight?.lightType).includes("Music")&&(window.__sxMusicOn=!1,await at.controlFeature(yo.MUSIC_RHYTHM,!1)),n===ia.MUSIC)&&(window.__sxMusicOn=!0,await at.controlFeature(yo.MUSIC_RHYTHM,!0),t=await i(),window.__sxAudioChk=async()=>{const s=await i();s&&s!==t&&(t=s,await at.controlFeature(yo.MUSIC_RHYTHM,!1),await at.controlFeature(yo.MUSIC_RHYTHM,!0))},L1=setInterval(()=>window.__sxAudioChk&&window.__sxAudioChk(),6e4),window.__sxAudioEv||(window.__sxAudioEv=1,navigator.mediaDevices.addEventListener("devicechange",()=>{clearTimeout(window.__sxAudioT),window.__sxAudioT=setTimeout(()=>window.__sxAudioChk&&window.__sxAudioChk(),500)})))');
patchOnce("dist/js/a1f7c446.js", "Outemu is written to the keyboard as the Outemu switch code", '_编码轴体=t=>K[t==="欧泰"',
  "_编码轴体=t=>K[t];", '_编码轴体=t=>K[t==="欧泰"?"高特":t];');
{ // names in every language file
  const dir = path.join(app, "dist/js"); let n = 0;
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith(".js") || f.startsWith("index.")) continue;
    const p = path.join(dir, f), s = rd(p);
    if (!s.includes("磁玉pro:") || s.includes("冰鲨白:")) continue;
    const m = s.match(/([,{])高特:"([^"]*)"/); if (!m || s.split(m[0]).length !== 2) continue;
    const ice = m[2] === "高特" ? "冰鲨白" : /^Outemu$/.test(m[2]) && f === "35f23b4a.js" ? "Ice Shark Branco" : "Ice Shark White";
    const out = /^[A-Za-z]/.test(m[2]) || m[2] === "高特" ? (m[2] === "高特" ? "欧泰" : "Outemu") : "Outemu";
    wr(p, s.replace(m[0], () => `${m[1]}冰鲨白:"${ice}",欧泰:"${out}",高特:"${m[2]}"`)); n++;
  }
  console.log(`OK   Ice Shark / Outemu names in ${n} language files`);
}
