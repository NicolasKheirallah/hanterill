// Prebuild: everything the static export needs but cannot generate itself.
//  1. Responsive screenshot sets (AVIF + WebP) under public/assets/gen/,
//     because `images: { unoptimized: true }` means next/image ships sources
//     untouched on a static export.
//  2. public/assets/og.png, a 1200x630 brand card for social embeds.
//  3. src/lib/generated/docs-index.json, the command-palette search corpus
//     (docs body text is only on disk at build time).
//  4. src/lib/docs-registry.generated.ts, the static import map the docs
//     bundler needs, generated from the files on disk.
//
// Run via `npm run prebuild`; `npm run build` and `npm run dev` trigger it
// automatically.

import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, dirname } from "node:path";
import sharp from "sharp";
import { extractDoc } from "./docs-text.mjs";
import { readDocsRegistry } from "./docs-registry.mjs";

const ROOT = process.cwd();
const ASSETS = join(ROOT, "public", "assets");
const GEN = join(ASSETS, "gen");
const WIDTHS = [480, 640, 1024, 1600, 2400];

/** Spec Grammar dark canvas tokens, synced with design.md and globals.css. */
const OG = {
  bg: "#171717",
  studio: "#242424",
  ink: "#ffffff",
  muted: "#a6a6a6",
  hair: "rgba(255,255,255,0.18)",
  live: "#e8a93a",
};

const ROUTE_OG_CARDS = [
  { slug: "battery-health", figure: "108", unit: "cell groups", title: "Battery health", sub: "Per-cell voltage, state of health and capacity cross-checks" },
  { slug: "network", figure: "49", unit: "ECUs", title: "CMA Network Explorer", sub: "Interactive bus topology, 24 documented modules, 622 pins" },
  { slug: "inspect", figure: "10", unit: "min", title: "Pre-purchase inspection", sub: "Used Volvo and Polestar EV battery, sleep draw and fault check" },
  { slug: "adapters", figure: "DoIP", unit: "13400", title: "Cable and adapter setup", sub: "ENET cable, USB-C Ethernet and link-local setup for macOS, Windows, Linux" },
  { slug: "sandbox", figure: "36/49", unit: "ECUs", title: "Diagnostic workbench", sub: "Interactive Spec Grammar sample session in the browser" },
  { slug: "dtc", figure: "UDS", unit: "0x19", title: "Fault code explorer", sub: "Common Volvo and Polestar DTCs by module, severity and freeze-frame" },
  { slug: "compare", figure: "0", unit: "cloud", title: "Compare diagnostics", sub: "Hanterill DoIP ENET versus generic OBD-II dongles and OEM VIDA" },
  { slug: "roadmap", figure: "4", unit: "platforms", title: "Platform roadmap", sub: "Verified support across CMA, SPA, SEA1 and SPA2" },
];

// ---------------------------------------------------------------- images ----

async function pngFiles(dir, base = "") {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    if (e.name === "gen" || e.name === "og" || e.name === "og.png") continue;
    const p = join(dir, e.name);
    const r = base ? `${base}/${e.name}` : e.name;
    if (e.isDirectory()) out.push(...(await pngFiles(p, r)));
    else if (/\.(png|jpe?g)$/i.test(e.name)) out.push([p, r]);
  }
  return out;
}

async function isFresh(srcPath, outPath) {
  if (!existsSync(outPath)) return false;
  try {
    const [s, o] = await Promise.all([stat(srcPath), stat(outPath)]);
    return o.mtimeMs >= s.mtimeMs && o.size > 0;
  } catch {
    return false;
  }
}

async function buildImages() {
  const files = await pngFiles(ASSETS);
  await mkdir(GEN, { recursive: true });
  let count = 0;
  let skipped = 0;
  const CONCURRENCY = 4;
  let idx = 0;
  async function worker() {
    while (idx < files.length) {
      const [file, r] = files[idx++];
      const { width } = await sharp(file).metadata();
      const key = r.replace(/\.[^.]+$/, "");
      const dir = join(GEN, key);
      for (const w of WIDTHS.filter((x) => x <= width)) {
        const planned = [
          ["avif", { quality: 46 }, join(dir, `${key}-${w}w.avif`)],
          ["webp", { quality: 72 }, join(dir, `${key}-${w}w.webp`)],
        ];
        const stale = [];
        for (const item of planned) {
          if (await isFresh(file, item[2])) skipped += 1;
          else stale.push(item);
        }
        if (!stale.length) continue;
        const base = sharp(file).resize({ width: w, withoutEnlargement: true });
        for (const [ext, opts, out] of stale) {
          await mkdir(dirname(out), { recursive: true });
          await base.clone()[ext](opts).toFile(out);
          count += 1;
        }
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, files.length) }, worker));
  console.log(`prebuild: images -> ${count} built, ${skipped} cached in assets/gen (${files.length} sources)`);
}

// ------------------------------------------------------------------- og -----

function escXml(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

async function buildOg() {
  const scriptPath = join(ROOT, "scripts", "prebuild.mjs");
  const mainOg = join(ASSETS, "og.png");
  const ogDir = join(ASSETS, "og");
  await mkdir(ogDir, { recursive: true });

  const targets = [mainOg, ...ROUTE_OG_CARDS.map((c) => join(ogDir, `${c.slug}.png`))];
  const freshChecks = await Promise.all(targets.map((t) => isFresh(scriptPath, t)));
  if (freshChecks.every(Boolean)) {
    console.log(`prebuild: assets/og.png + ${ROUTE_OG_CARDS.length} route OG cards cached`);
    return;
  }

  const svg = `<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
  <rect width="1200" height="630" fill="${OG.bg}"/>
  <line x1="80" y1="88" x2="1120" y2="88" stroke="${OG.ink}" stroke-width="1"/>
  <rect x="80" y="120" width="10" height="10" fill="${OG.live}"/>
  <text x="104" y="130" font-family="'Instrument Sans', 'Helvetica Neue', Arial, sans-serif" font-size="20" font-weight="500" fill="${OG.muted}">DoIP · UDS · Local only</text>
  <text x="80" y="270" font-family="'Instrument Sans', 'Helvetica Neue', Arial, sans-serif" font-size="112" font-weight="400" letter-spacing="-4" fill="${OG.ink}">Hanterill</text>
  <text x="80" y="336" font-family="'Instrument Sans', 'Helvetica Neue', Arial, sans-serif" font-size="34" font-weight="400" fill="${OG.muted}">Vehicle diagnostics for Volvo and Polestar</text>
  <line x1="80" y1="420" x2="1120" y2="420" stroke="${OG.hair}" stroke-width="1"/>
  <text x="80" y="486" font-family="'Instrument Sans', 'Helvetica Neue', Arial, sans-serif" font-size="48" font-weight="400" fill="${OG.ink}">108</text>
  <text x="80" y="518" font-family="'Instrument Sans', 'Helvetica Neue', Arial, sans-serif" font-size="18" fill="${OG.muted}">cell groups</text>
  <text x="320" y="486" font-family="'Instrument Sans', 'Helvetica Neue', Arial, sans-serif" font-size="48" font-weight="400" fill="${OG.ink}">49</text>
  <text x="320" y="518" font-family="'Instrument Sans', 'Helvetica Neue', Arial, sans-serif" font-size="18" fill="${OG.muted}">ECUs catalogued</text>
  <text x="600" y="486" font-family="'Instrument Sans', 'Helvetica Neue', Arial, sans-serif" font-size="48" font-weight="400" fill="${OG.ink}">0</text>
  <text x="600" y="518" font-family="'Instrument Sans', 'Helvetica Neue', Arial, sans-serif" font-size="18" fill="${OG.muted}">cloud calls</text>
  <text x="1120" y="566" text-anchor="end" font-family="'IBM Plex Mono', monospace" font-size="20" fill="${OG.muted}">hanterill.com</text>
</svg>`;
  await sharp(Buffer.from(svg)).png().toFile(mainOg);

  await Promise.all(
    ROUTE_OG_CARDS.map((card) => {
      const rSvg = `<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
  <rect width="1200" height="630" fill="${OG.bg}"/>
  <line x1="80" y1="88" x2="1120" y2="88" stroke="${OG.ink}" stroke-width="1"/>
  <text x="80" y="132" font-family="'Instrument Sans', 'Helvetica Neue', Arial, sans-serif" font-size="24" font-weight="400" fill="${OG.muted}">Hanterill</text>
  <text x="1120" y="132" text-anchor="end" font-family="'IBM Plex Mono', monospace" font-size="20" fill="${OG.muted}">hanterill.com/${escXml(card.slug)}</text>
  <text x="80" y="300" font-family="'Instrument Sans', 'Helvetica Neue', Arial, sans-serif" font-size="76" font-weight="400" letter-spacing="-3" fill="${OG.ink}">${escXml(card.title)}</text>
  <text x="80" y="362" font-family="'Instrument Sans', 'Helvetica Neue', Arial, sans-serif" font-size="28" font-weight="400" fill="${OG.muted}">${escXml(card.sub)}</text>
  <line x1="80" y1="436" x2="1120" y2="436" stroke="${OG.hair}" stroke-width="1"/>
  <rect x="80" y="484" width="10" height="10" fill="${OG.live}"/>
  <text x="104" y="495" font-family="'Instrument Sans', 'Helvetica Neue', Arial, sans-serif" font-size="20" fill="${OG.muted}">Spec Grammar · Local · Free for private use</text>
  <text x="1120" y="534" text-anchor="end" font-family="'Instrument Sans', 'Helvetica Neue', Arial, sans-serif" font-size="96" font-weight="400" letter-spacing="-4" fill="${OG.ink}">${escXml(card.figure)}</text>
  <text x="1120" y="568" text-anchor="end" font-family="'IBM Plex Mono', monospace" font-size="20" fill="${OG.muted}">${escXml(card.unit)}</text>
</svg>`;
      return sharp(Buffer.from(rSvg)).png().toFile(join(ogDir, `${card.slug}.png`));
    }),
  );
  console.log(`prebuild: assets/og.png + ${ROUTE_OG_CARDS.length} route OG cards (1200x630)`);
}

// ----------------------------------------------------------- command index --

/**
 * The static import map the docs bundler resolves at build time. Generated
 * from the files on disk: en lists every doc, sv lists the translated subset,
 * both in docs.json order. Committed, so lint/typecheck work on a fresh
 * checkout before the first prebuild has run.
 */
async function buildDocsRegistry({ metas }) {
  const entry = (slug, dir = "") =>
    `    "${slug}": () => import("@/content/docs/${dir}${slug}.mdx"),`;
  const en = metas.map((d) => entry(d.slug)).join("\n");
  const sv = metas
    .filter((d) => d.titleSv)
    .map((d) => entry(d.slug, "sv/"))
    .join("\n");
  const out = `// GENERATED by scripts/prebuild.mjs — do not edit by hand.
// Regenerate with \`npm run prebuild\`. The maps list exactly what is on disk:
// en holds every doc, sv holds the translated subset (a translation exists
// when src/content/docs/sv/<slug>.mdx exists), both in docs.json order.
import type { ComponentType } from "react";

type MDXModule = { default: ComponentType };

export type DocLoaderMap = Record<string, Record<string, () => Promise<MDXModule>>>;

export const docLoaders: DocLoaderMap = {
  en: {
${en}
  },
  sv: {
${sv}
  },
};
`;
  await writeFile(join(ROOT, "src/lib/docs-registry.generated.ts"), out);
  console.log(
    `prebuild: docs-registry.generated.ts (${metas.length} en, ${metas.filter((d) => d.titleSv).length} sv loaders)`,
  );
}

async function buildCommandIndex({ metas }) {
  const dir = join(ROOT, "src/content/docs");
  const entries = [];
  for (const d of metas) {
    let raw = "";
    try {
      raw = await readFile(join(dir, `${d.slug}.mdx`), "utf8");
    } catch {
      /* body stays empty; the entry is still findable by title */
    }
    entries.push({ ...d, ...extractDoc(raw) });
    // The Swedish translation, when one exists: same fields under *Sv so the
    // palette can index titles, summaries, headings and body text in the
    // reader's language instead of only the English corpus.
    if (!d.titleSv) continue;
    let svRaw = "";
    try {
      svRaw = await readFile(join(dir, "sv", `${d.slug}.mdx`), "utf8");
    } catch {
      /* translated title/summary still apply; no Swedish body to index */
    }
    const sv = extractDoc(svRaw);
    entries.at(-1).headingsSv = sv.headings;
    entries.at(-1).textSv = sv.text;
  }
  const outDir = join(ROOT, "src/lib/generated");
  await mkdir(outDir, { recursive: true });
  // English-only index for /en/ Cmd+K (halves client payload vs combined EN+SV).
  const enEntries = entries.map(({ titleSv: _ts, summarySv: _ss, headingsSv: _hs, textSv: _tx, ...en }) => en);
  await Promise.all([
    writeFile(join(outDir, "docs-index.json"), JSON.stringify({ generated: "prebuild", entries })),
    writeFile(join(outDir, "docs-index.en.json"), JSON.stringify({ generated: "prebuild", entries: enEntries })),
  ]);
  const chars = entries.reduce((n, e) => n + e.text.length + (e.textSv?.length ?? 0), 0);
  const svDocs = entries.filter((e) => e.textSv !== undefined).length;
  console.log(
    `prebuild: docs-index.json + docs-index.en.json (${entries.length} docs, ${svDocs} with Swedish text, ${entries.reduce((n, e) => n + e.headings.length, 0)} headings, ${chars} searchable chars)`,
  );
}

// ---------------------------------------------------------------- routes ----

// The sitemap lists every page the app router can emit, and the filesystem is
// the truth about that. Walk src/app/[locale] and record each directory that
// holds a page.tsx, so a page is in the sitemap the moment it exists instead
// of being typed into a parallel list and only caught by a gate. Route groups
// and dynamic segments are skipped; the docs' [...slug] pages are added by
// sitemap.ts from the docs registry.
async function buildRoutes() {
  const LOCALE_DIR = join(ROOT, "src/app", "[locale]");
  const routes = [];
  if (existsSync(join(LOCALE_DIR, "page.tsx"))) routes.push("");
  async function walk(dir, prefix) {
    for (const e of await readdir(dir, { withFileTypes: true })) {
      if (!e.isDirectory()) continue;
      if (e.name.startsWith("_") || e.name.startsWith(".") || /^[([]/.test(e.name)) continue;
      const child = join(dir, e.name);
      const path = `${prefix}/${e.name}`;
      if (existsSync(join(child, "page.tsx"))) routes.push(path);
      await walk(child, path);
    }
  }
  await walk(LOCALE_DIR, "");
  routes.sort((a, b) => a.length - b.length || a.localeCompare(b));
  const outDir = join(ROOT, "src/lib/generated");
  await mkdir(outDir, { recursive: true });
  await writeFile(join(outDir, "routes.json"), JSON.stringify({ generated: "prebuild", routes }, null, 2) + "\n");
  console.log(`prebuild: routes.json (${routes.length} pages)`);
}

if (!existsSync(join(ASSETS, "overview.png"))) {
  console.error("prebuild: public/assets missing, run from the repo root");
  process.exit(1);
}
await buildImages();
await buildOg();
const registry = await readDocsRegistry();
await buildDocsRegistry(registry);
await buildCommandIndex(registry);
await buildRoutes();
