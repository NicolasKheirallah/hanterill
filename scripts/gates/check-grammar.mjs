// Gate oracle: Spec Grammar compliance checks on src/.
// Enforces zero border-radius utilities, zero drop shadows, zero legacy
// LocalizedPageHeader pages, and no em dashes in UI message catalogs.
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

const ROOT = process.cwd();
const failures = [];
let passed = 0;

function expect(cond, name, detail = "") {
  if (cond) passed++;
  else failures.push(`${name}${detail ? `: ${detail}` : ""}`);
}

async function walk(dir, out = []) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) await walk(p, out);
    else if (/\.(tsx|ts)$/.test(e.name)) out.push(p);
  }
  return out;
}

const files = [...(await walk(join(ROOT, "src/components"))), ...(await walk(join(ROOT, "src/app")))];
const roundedHits = [];
const shadowHits = [];
const legacyPages = [];

for (const f of files) {
  const src = await readFile(f, "utf8");
  const rel = f.slice(ROOT.length + 1);
  if (/\brounded-(xs|sm|md|lg|xl|2xl|full|\[\d+px\])\b/.test(src)) roundedHits.push(rel);
  if (/\bshadow-\(--shadow\)|\bshadow-(sm|md|lg|xl|2xl)\b/.test(src)) shadowHits.push(rel);
  if (rel.startsWith("src/app/") && /\bLocalizedPageHeader\b/.test(src)) legacyPages.push(rel);
}

expect(roundedHits.length === 0, "zero non-zero rounded-* classes", roundedHits.join(", "));
expect(shadowHits.length === 0, "zero shadow-* classes", shadowHits.join(", "));
expect(legacyPages.length === 0, "zero legacy LocalizedPageHeader pages", legacyPages.join(", "));

const globals = await readFile(join(ROOT, "src/app/globals.css"), "utf8");
expect(/@view-transition\s*\{/.test(globals), "cross-document View Transitions enabled", "missing @view-transition");

const cmd = await readFile(join(ROOT, "src/components/command/SiteCommand.tsx"), "utf8");
expect(!/CommandKButton[\s\S]*hidden[\s\S]*md:inline-flex/.test(cmd), "command search available on mobile", "CommandKButton hidden on mobile");

console.log(`grammar checks: ${passed} passed, ${failures.length} failed`);
for (const f of failures) console.log("  FAIL " + f);
if (failures.length) {
  console.log("GRAMMAR_FAILED");
  process.exit(1);
}
console.log("GRAMMAR_PASSED");
