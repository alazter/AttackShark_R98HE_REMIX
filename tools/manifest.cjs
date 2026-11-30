// Compare the original extracted app tree with the sanitized build tree.
// Usage: node manifest.cjs <original app dir> <sanitized app dir> <output .md>
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const [orig, san, out] = process.argv.slice(2);
const walk = (d, base = d, acc = new Map()) => {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p, base, acc);
    else acc.set(path.relative(base, p).split(path.sep).join("/"), p);
  }
  return acc;
};
const sha = (p) => crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
const A = walk(orig), B = walk(san);
const removed = [], added = [], changed = [];
for (const [k, p] of A) if (!B.has(k)) removed.push([k, sha(p)]);
for (const [k, p] of B) {
  if (!A.has(k)) added.push([k, sha(p)]);
  else { const a = sha(A.get(k)), b = sha(p); if (a !== b) changed.push([k, a, b]); }
}
const lines = ["# Sanitization file manifest", "",
  `Original files: ${A.size} · Sanitized files: ${B.size} · Unchanged: ${A.size - removed.length - changed.length}`, "",
  "## Changed", "", "| File | Original SHA-256 | Sanitized SHA-256 |", "|---|---|---|",
  ...changed.map(([k, a, b]) => `| \`${k}\` | \`${a}\` | \`${b}\` |`), "",
  "## Removed", "", "| File | Original SHA-256 |", "|---|---|",
  ...removed.map(([k, a]) => `| \`${k}\` | \`${a}\` |`), "",
  "## Added", "", "| File | SHA-256 |", "|---|---|",
  ...added.map(([k, a]) => `| \`${k}\` | \`${a}\` |`), ""];
fs.writeFileSync(out, lines.join("\n"), "utf8");
console.log(`changed=${changed.length} removed=${removed.length} added=${added.length}`);
for (const [k] of changed) console.log("  ~ " + k);
for (const [k] of removed) console.log("  - " + k);
for (const [k] of added) console.log("  + " + k);
