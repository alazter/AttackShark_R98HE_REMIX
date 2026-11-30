// Harden the Electron binary with fuses. Usage: node fuses.cjs "<path to app exe>"
"use strict";
const { flipFuses, FuseVersion, FuseV1Options, getCurrentFuseWire } = require("@electron/fuses");
(async () => {
  const exe = process.argv[2];
  await flipFuses(exe, {
    version: FuseVersion.V1,
    // The exe can no longer be abused as a generic Node.js interpreter (ELECTRON_RUN_AS_NODE).
    [FuseV1Options.RunAsNode]: false,
    // NODE_OPTIONS and --inspect/--inspect-brk cannot inject code into the app.
    [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,
    [FuseV1Options.EnableNodeCliInspectArguments]: false,
    // Cookies (cloud login session) are encrypted at rest with DPAPI.
    [FuseV1Options.EnableCookieEncryption]: true,
    // Left as default on purpose: the app ships unpacked (no ASAR) and loads module scripts from file://.
    [FuseV1Options.OnlyLoadAppFromAsar]: false,
    [FuseV1Options.EnableEmbeddedAsarIntegrityValidation]: false,
    [FuseV1Options.GrantFileProtocolExtraPrivileges]: true,
  });
  const wire = await getCurrentFuseWire(exe);
  for (const [k, v] of Object.entries(wire)) if (k !== "version") console.log(`${FuseV1Options[k] ?? k}: ${v === "1" || v === 49 ? "on" : v === "0" || v === 48 ? "off" : v}`);
})().catch((e) => { console.error(e); process.exit(1); });
