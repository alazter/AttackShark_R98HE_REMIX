/* Auto-update (main process). Looks at the GitHub releases of the project, and when a newer one exists asks once,
 * downloads the installer, checks its SHA-256, installs it silently over the current install and starts the app again.
 *
 * Release format (what the maintainer publishes):
 *   - tag "v<driver version>-r<N>", e.g. v3.2.20-r2 (greater than the number in tools/remix-version.txt that the running build carries)
 *   - an installer asset "*setup*.exe"
 *   - its SHA-256: either an asset named "<installer>.sha256" or a line "SHA-256: <64 hex>" in the release notes.
 *     Without a checksum the update is NOT installed (the download comes from the network, so it must be verified).
 * Safety: only HTTPS, only the release assets of this repository, the installer is never run before the hash matches.
 * User data (profiles, library, settings) lives in %APPDATA%, outside the install folder, so it is kept untouched.
 */
"use strict";
const path = require("path"), fs = require("fs"), os = require("os"), https = require("https"), crypto = require("crypto");
const { spawn } = require("child_process");

const REPO = "alazter/AttackShark_R98HE_REMIX";
const ASSET_PREFIX = `https://github.com/${REPO}/releases/download/`;
const HOURS = 6;

module.exports = (electron) => {
  const { app, dialog, BrowserWindow, shell } = electron;
  let busy = false, offered = null;

  const current = () => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, "..", "sx-version.json"), "utf8")).version; } catch { return null; } };
  // "3.2.20-r2" = driver 3.2.20, remix revision 2; a plain "3.2.20" counts as revision 0
  const parse = (v) => { const m = /^v?(\d+)\.(\d+)\.(\d+)(?:-r(\d+))?/.exec(String(v || "").trim()); return m ? [+m[1], +m[2], +m[3], +(m[4] || 0)] : null; };
  const newer = (a, b) => { for (let i = 0; i < 4; i++) if (a[i] !== b[i]) return a[i] > b[i]; return false; };
  const pt = () => /^pt/i.test(app.getLocale());

  // GET with redirects (GitHub serves assets from another host); every hop must be https.
  function get(url, { json = false, file = null, depth = 0 } = {}) {
    return new Promise((resolve, reject) => {
      if (depth > 6 || !/^https:\/\//.test(url)) return reject(new Error("bad url"));
      const req = https.get(url, { headers: { "User-Agent": "AttackSharkDriverRemix-Updater", Accept: json ? "application/vnd.github+json" : "*/*" }, timeout: 30000 }, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          res.resume(); return resolve(get(new URL(res.headers.location, url).toString(), { json, file, depth: depth + 1 }));
        }
        if (res.statusCode !== 200) { res.resume(); return reject(new Error("http " + res.statusCode)); }
        if (file) {
          const out = fs.createWriteStream(file), hash = crypto.createHash("sha256");
          res.on("data", (c) => hash.update(c)); res.pipe(out);
          out.on("finish", () => resolve(hash.digest("hex"))); out.on("error", reject); res.on("error", reject);
        } else {
          const parts = []; res.on("data", (c) => parts.push(c));
          res.on("end", () => { const t = Buffer.concat(parts).toString("utf8"); try { resolve(json ? JSON.parse(t) : t); } catch (e) { reject(e); } });
        }
      });
      req.on("timeout", () => req.destroy(new Error("timeout"))); req.on("error", reject);
    });
  }

  async function latest() {
    const mine = parse(current()); if (!mine) return null;
    const rel = await get(`https://api.github.com/repos/${REPO}/releases/latest`, { json: true });
    const theirs = parse(rel.tag_name); if (!theirs || !newer(theirs, mine) || rel.draft || rel.prerelease) return null;
    const assets = Array.isArray(rel.assets) ? rel.assets : [];
    const exe = assets.find((a) => /setup.*\.exe$/i.test(a.name) && String(a.browser_download_url).startsWith(ASSET_PREFIX));
    if (!exe) return null;
    let sum = null;
    const sumAsset = assets.find((a) => a.name.toLowerCase() === exe.name.toLowerCase() + ".sha256" && String(a.browser_download_url).startsWith(ASSET_PREFIX));
    try {
      if (sumAsset) sum = (/[0-9a-f]{64}/i.exec(await get(sumAsset.browser_download_url)) || [])[0];
    } catch { /* fall back to the notes */ }
    if (!sum) { // a combined list ("SHA256SUMS.txt": "<hash>  <file name>" per line), as the project publishes it
      const all = assets.find((a) => /sha-?256.*\.txt$|sums/i.test(a.name) && String(a.browser_download_url).startsWith(ASSET_PREFIX));
      try { if (all) { const line = (await get(all.browser_download_url)).split("\n").find((l) => l.toLowerCase().includes(exe.name.toLowerCase())); sum = (/[0-9a-f]{64}/i.exec(line || "") || [])[0]; } } catch { /* fall back to the notes */ }
    }
    if (!sum) sum = (/sha-?256[^0-9a-f]{0,20}([0-9a-f]{64})/i.exec(rel.body || "") || [])[1];
    if (!sum) return null;
    return { version: String(rel.tag_name).replace(/^v/, ""), url: exe.browser_download_url, name: exe.name, sha256: sum.toLowerCase(), page: rel.html_url };
  }

  async function install(u) {
    const dir = path.join(os.tmpdir(), "sx-update"); fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, path.basename(u.name));
    const got = await get(u.url, { file });
    if (got !== u.sha256) { try { fs.unlinkSync(file); } catch { /* ignore */ } throw new Error("checksum mismatch"); }
    // wait for this process to leave (the installer cannot replace files in use), install silently, start the app again
    const exe = process.execPath;
    const cmd = `ping -n 4 127.0.0.1 >nul & "${file}" /S & start "" "${exe}"`;
    spawn("cmd.exe", ["/d", "/s", "/c", `"${cmd}"`], { detached: true, stdio: "ignore", windowsHide: true, windowsVerbatimArguments: true }).unref();
    app.exit(0);
  }

  async function check(manual) {
    if (busy) return; busy = true;
    try {
      const u = await latest();
      if (!u) { if (manual) await dialog.showMessageBox({ type: "info", message: pt() ? "Você já está na versão mais recente." : "You are already on the latest version." }); return; }
      if (!manual && offered === u.version) return; offered = u.version;
      const parent = BrowserWindow.getAllWindows().find((w) => !w.isDestroyed() && w.isVisible());
      const r = await dialog.showMessageBox(parent || undefined, {
        type: "info", buttons: pt() ? ["Atualizar agora", "Depois", "Ver novidades"] : ["Update now", "Later", "What's new"], defaultId: 0, cancelId: 1,
        title: "Attack Shark Driver v4", message: pt() ? `Nova versão ${u.version} disponível` : `New version ${u.version} available`,
        detail: pt() ? "O software será fechado, atualizado e reaberto. Suas configurações e perfis são mantidos." : "The app will close, update and reopen. Your settings and profiles are kept.",
      });
      if (r.response === 2) { shell.openExternal(u.page); return; }
      if (r.response !== 0) return;
      await install(u);
    } catch (e) {
      if (manual) dialog.showMessageBox({ type: "error", message: pt() ? "Não foi possível atualizar." : "The update failed.", detail: String(e && e.message || e) });
    } finally { busy = false; }
  }

  app.whenReady().then(() => {
    setTimeout(() => check(false), 45000);
    setInterval(() => check(false), HOURS * 3600 * 1000).unref();
  });
  electron.ipcMain.on("sx-update-check", async (event) => { try { await check(true); } finally { try { event.sender.send("sx-update-done"); } catch { /* window gone */ } } });
  return { check };
};
