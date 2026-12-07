// Sanitization patcher for Attack Shark Driver v4 3.2.20 (R98 HE).
// Usage: node sanitize.cjs <path-to-build\app\resources\app>
// Every replacement must match exactly once in the ORIGINAL text, or the script aborts
// without writing anything.
"use strict";
const fs = require("fs");
const path = require("path");

const root = process.argv[2];
if (!root) { console.error("usage: node sanitize.cjs <resources\\app dir>"); process.exit(2); }
const js = (f) => path.join(root, "dist", "js", f);

// ---------------------------------------------------------------------------
// Replacement snippets
// ---------------------------------------------------------------------------

// Windows "kill whatever owns port N" (netstat + PowerShell -ExecutionPolicy Bypass +
// taskkill on ANY PID) -> kill only the vendor helper that is known to own that port,
// by image name, via execFile (no shell, no PowerShell, never touches foreign processes).
const KILL_ON_PORT_WIN =
  'i=async s=>{const M={3814:"iot_manager_rs.exe",6015:"iot_manager_rs.exe",3834:"keyboard_monitor_service.exe",' +
  '3838:"common_hid_rs.exe",3839:"rhythm_service.exe",3840:"screen_capture_service.exe",3850:"system_info_hid_rs.exe"}[s];' +
  'if(!M)return!0;try{const{execFile:o}=window.require("child_process"),l=window.require("path"),' +
  'd=l.join(process.env.SystemRoot||"C:\\\\Windows","System32","taskkill.exe");' +
  'return await new Promise(m=>o(d,["/IM",M,"/T","/F"],{windowsHide:!0},_=>m(!0)))}catch{return!1}}';

// Windows "is something listening on port N" (spawned `netstat -ano` every few seconds)
// -> native TCP connect probe to 127.0.0.1, no child process.
const IS_RUNNING_WIN =
  'n=async s=>{try{const N=window.require("net");return await new Promise(l=>{const c=N.createConnection({host:"127.0.0.1",port:s}),' +
  'd=v=>{try{c.destroy()}catch{}l(v)};c.setTimeout(800,()=>d(!1));c.once("connect",()=>d(!0));c.once("error",()=>d(!1))})}catch{return!1}}';

// getExeVersion via `powershell -ExecutionPolicy Bypass (Get-Item).VersionInfo` -> read the
// ProductVersion string straight out of the PE's VS_VERSIONINFO resource.
const GET_EXE_VERSION =
  'getExeVersion=async t=>{try{const{Buffer:B}=window.require("buffer");' +
  'if(Zt.platform=="mac"){const{execFile:i}=window.require("child_process");' +
  'return await new Promise(r=>i(t,["--version"],{windowsHide:!0},(a,n)=>r(a?void 0:String(n).trim()||void 0)))}' +
  'const b=window.require("fs").readFileSync(t),k=B.from("ProductVersion\\0","utf16le");let p=b.lastIndexOf(k);' +
  'if(p<0)return;p+=k.length;while(p<b.length-1&&b[p]===0&&b[p+1]===0)p+=2;let e=p;' +
  'while(e<b.length-1&&!(b[e]===0&&b[e+1]===0))e+=2;const v=b.slice(p,e).toString("utf16le").trim();return v||void 0}catch{return}};';

// ---------------------------------------------------------------------------
// Patch table: [file, description, exact original, replacement]
// ---------------------------------------------------------------------------
const patches = [
  // 1. Remote self-update: downloads a ZIP from api2.rongyuan.tech and overwrites
  //    dist/, dist-electron/, package.json ... and writes a downloaded iot_driver.exe,
  //    with no signature check. Firmware update (downloadAllDevUpgradeFile) is untouched.
  ["index.ddfd561c.js", "disable unauthenticated app/iot_driver self-update",
   "e.upgradeSoftware=async(_,h,y,k)=>{if(!He)return!1;",
   "e.upgradeSoftware=async(_,h,y,k)=>{return!1;if(!He)return!1;"],

  // 2. LeiGod accelerator promo (third-party installer download, unrelated to the keyboard).
  ["index.ddfd561c.js", "remove LeiGod installer URL",
   'VN="https://update.leigod.com/soft/leigod/channel/LeiGodSetup_ry.exe"',
   'VN=""'],
  ["index.ddfd561c.js", "LeiGod promo modal renders nothing",
   "UN=({onClose:e})=>{const{getString:t}=Za()",
   "UN=()=>null,_sanitizedUN=({onClose:e})=>{const{getString:t}=Za()"],
  ["index.ddfd561c.js", "LeiGod promo banner renders nothing",
   "const $N=e=>{const{getString:t}=Za(),i=kr()",
   "const $N=()=>null,_sanitized$N=e=>{const{getString:t}=Za(),i=kr()"],

  // 3. Shell-outs flagged by sandboxes (netstat loop, PowerShell -ExecutionPolicy Bypass).
  ["index.ddfd561c.js", "native port-owner kill (no netstat/PowerShell)",
   null /* filled below: whole Windows implementation of killProcessOnPort */, KILL_ON_PORT_WIN],
  ["index.ddfd561c.js", "native port probe (no netstat loop)",
   null /* filled below */, IS_RUNNING_WIN],
  ["index.ddfd561c.js", "native PE version read (no PowerShell)",
   null /* filled below */, GET_EXE_VERSION],
  // 4. Disk usage for the keyboard screen: systeminformation.fsSize() runs
  //    `powershell Get-WmiObject Win32_logicaldisk`. Requires Electron >= 31 (Node fs.statfs).
  ["index.ddfd561c.js", "disk usage via fs.statfs (no PowerShell, no systeminformation)",
   'await require("systeminformation").fsSize()',
   'await(async()=>{const F=require("fs"),r=[],q=async d=>{try{const t=await F.promises.statfs(d);r.push({size:t.blocks*t.bsize,available:t.bavail*t.bsize})}catch{}};' +
   'if(process.platform==="win32"){for(let c=67;c<=90;c++)await q(String.fromCharCode(c)+":\\\\")}else await q("/");return r})()'],
  // 5. Electron 45 compatibility: the iot_manager connect loop gave up after 8 quick
  //    retries. On Chromium 108 each refused localhost connect took ~2.5 s (window ~12 s);
  //    on current Chromium it fails in ~0.5 s, so the loop expired before iot_manager_rs
  //    was listening. Keep >= 8 tries and keep retrying every 0.5 s for up to 30 s.
  //    (The inner `if(m>=8)` checks could never be true inside `m<8`; dropping them keeps
  //    the original fall-through behaviour.)
  ["index.ddfd561c.js", "iot_manager connect window 30s (Electron 45 timing)",
   'for(let m=0;m<8;m++){let _=!1;const[h,y]=await Li(this.checkClient());if(y){if(y!==this.ERROR_RECORDS.CLIENT_ALREADY_CONNECTED){if(m>=8)return this.connectionStatus="disconnected",1;_=!0}}else if(!h){if(m>=8)return this.connectionStatus="disconnected",1;_=!0}if(_)await Ze(500);else break}',
   'for(let m=0,W=Date.now();m<8||Date.now()-W<3e4;m++){let _=!1;const[h,y]=await Li(this.checkClient());if(y){if(y!==this.ERROR_RECORDS.CLIENT_ALREADY_CONNECTED)_=!0}else if(!h)_=!0;if(_)await Ze(500);else break}'],
  ["a1f7c446.js", "OLED clock: system Date instead of PowerShell",
   `i.spawnSync("powershell.exe",["get-date -format 'yyyy,MM,dd,HH,mm,ss'"],{encoding:"utf8"}).stdout`,
   '""'],
  ["ed45e9cc.js", "OLED clock: system Date instead of PowerShell",
   `i.spawnSync("powershell.exe",["get-date -format 'yyyy,MM,dd,HH,mm,ss'"],{encoding:"utf8"}).stdout`,
   '""'],
  // 6. Hardware monitoring removed (the R98 HE has no screen): build.ps1 drops
  //    system_info_hid_rs.exe and the LibreHardwareMonitor DLLs. The helper copy in
  //    %APPDATA%\...\iot_manager still has them from older installs, and the startup check
  //    "every user-side exe/dll exists in the app" would then fail on every launch and
  //    recopy everything. Delete those leftovers instead and don't count them.
  ["index.ddfd561c.js", "startup check ignores/removes the dropped hardware-monitor files",
   'for(const _ of s){const h=a.relative(t,_);if(!m(h))continue;',
   'for(const _ of s){const h=a.relative(t,_);if(/^(system_info_hid_rs\\.exe|(Managed)?LibreHardwareMonitor(Lib|Wrapper)?\\.dll|Newtonsoft\\.Json\\.dll|BlackSharp\\.Core\\.dll|DiskInfoToolkit\\.dll|RAMSPDToolkit-NDD\\.dll|HidSharp\\.dll|System\\.(Memory|Buffers|Numerics\\.Vectors|Runtime\\.CompilerServices\\.Unsafe)\\.dll)$/i.test(h)){try{r.unlinkSync(_)}catch{}continue}if(!m(h))continue;'],
];

// Locate the three Windows helper implementations by their exact boundaries.
function sliceBetween(text, start, end, label) {
  const a = text.indexOf(start);
  if (a < 0 || text.indexOf(start, a + 1) >= 0) throw new Error(`${label}: start marker not unique`);
  const b = text.indexOf(end, a);
  if (b < 0) throw new Error(`${label}: end marker not found`);
  return text.slice(a, b);
}

const cache = new Map();
const read = (f) => { if (!cache.has(f)) cache.set(f, fs.readFileSync(js(f), "utf8")); return cache.get(f); };

if (!process.argv.includes("--only")) {
  const t = read("index.ddfd561c.js");
  patches[4][2] = sliceBetween(t, 'i=async s=>{const{exec:o}=window.require("child_process")', ",r=async s=>{const{exec:o}", "killProcessOnPort(win)");
  patches[5][2] = sliceBetween(t, 'n=async s=>{try{const{exec:o}=window.require("child_process")', "})(Qi||(Qi={}));", "isProcessRunning(win)");
  patches[6][2] = sliceBetween(t, "getExeVersion=async t=>{", "copyIotManagerToUserDirectory=async", "getExeVersion");
  for (const k of [4, 5, 6]) {
    const s = patches[k][2];
    if (k !== 6 && !/netstat/.test(s)) throw new Error(`${patches[k][1]}: located block has no netstat — wrong block`);
    if (k === 6 && !/ExecutionPolicy Bypass/.test(s)) throw new Error("getExeVersion: located block has no PowerShell — wrong block");
  }
}

// Apply in memory, verify, then write. `--only <text>` applies just the patches whose
// description contains <text> (used to add a new patch to an already-sanitized tree).
const onlyIdx = process.argv.indexOf("--only");
const only = onlyIdx > 0 ? process.argv[onlyIdx + 1] : null;
const out = new Map();
for (const [file, desc, from, to] of patches) {
  if (only && !desc.includes(only)) continue;
  const t = out.get(file) ?? read(file);
  const n = t.split(from).length - 1;
  if (n !== 1) throw new Error(`[${file}] ${desc}: expected 1 match, found ${n}`);
  out.set(file, t.replace(from, () => to));
  console.log(`OK  ${file}  ${desc}  (-${from.length} +${to.length} chars)`);
}
for (const [file, text] of out) fs.writeFileSync(js(file), text, "utf8");
console.log(`wrote ${out.size} files`);
