import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Shot } from "@/components/ui/Shot";
import { LandingFx } from "@/components/redesign/fx";
import { FeatureNext } from "@/components/redesign/Page";
import { batteryDemo } from "@/lib/demo-data";
import { ecus } from "@/lib/ecus";
import { CapBar, Gauge, PackMap, type LevelRow } from "./battery-client";
import { ChassisPackMap } from "./ChassisPackMap";
import "@/components/redesign/base.css";
import "@/components/redesign/page.css";
import "./battery-page.css";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const i = (n: number) => ({ ["--i" as string]: n });

/**
 * Pack layouts the catalogue knows (cell-group counts from lib/vehicles.ts),
 * with the same status words the vehicles page uses.
 */
const LAYOUTS = [
  { n: 108, tone: "ok", st: "supported" },
  { n: 96, tone: "ok", st: "supported" },
  { n: 96, tone: "warn", st: "testing" },
  { n: 120, tone: "warn", st: "testing" },
  { n: 107, tone: "warn", st: "testing" },
  { n: 110, tone: "progress", st: "progress" },
] as const;

const SHOTS = [
  ["battery-health", "batteryHealth", "batteryHealthDetail"],
  ["battery-health-2", "batteryHealthModules", "batteryHealthModulesDetail"],
  ["cell-map", "cellMap", "cellMapDetail"],
] as const;

/**
 * Battery health, ported 1:1 from design/redesign/battery-health.html. It is
 * the template for every feature page: hero, the instrument, what it reads,
 * the deep views, screens from the app, then the next feature.
 */
export async function BatteryPage() {
  const t = await getTranslations("batteryPage");
  const tHub = await getTranslations("features.hub");
  const tShots = await getTranslations("shots");
  const tScreens = await getTranslations("landing.screens");
  const becm = ecus.find((e) => e.code === "BECM");
  const d = batteryDemo;

  const rows: LevelRow[] = [
    { min: 0, k: t("rows.soc"), v: `${d.soc} %` },
    { min: 0, k: t("rows.condition"), v: t("good") },
    { min: 1, k: t("rows.packVoltage"), v: `${d.packVoltage.toFixed(1)} V` },
    { min: 1, k: t("rows.packCurrent"), v: `${d.packCurrent < 0 ? "−" : ""}${Math.abs(d.packCurrent).toFixed(1)} A` },
    { min: 1, k: t("rows.cellDelta"), v: `${d.cellDelta} mV` },
    { min: 1, k: t("rows.capacity"), v: t("rows.capacityValue", { now: d.capacityEstimated, ref: d.capacityNominal }) },
    { min: 1, k: t("rows.temp"), v: t("rows.tempValue", { min: d.tempMin.toFixed(1), max: d.tempMax.toFixed(1) }) },
    { min: 2, k: t("rows.module"), v: `BECM · ${becm?.address ?? "–"}`, mono: true },
    { min: 2, k: t("rows.transport"), v: "DoIP" },
    { min: 2, k: t("rows.protocol"), v: "UDS" },
    { min: 2, k: t("rows.service"), v: t("rows.serviceValue") },
  ];
  const prov = t.raw("prov") as { k: string; t: string; d: string }[];
  const reads = t.raw("reads") as { t: string; to: "top" | "map" | "temp" | "capacity" | "checks" }[];
  const anchor = { top: "#bh-top", map: "#pack", temp: "#pack", capacity: "#capacity", checks: "#capacity" } as const;
  const checks = t.raw("checks") as { a: string; b: string; p: string }[];
  const layouts = t.raw("layouts") as { who: string; how: string }[];

  return (
    <div className="hx pg bh">
      <LandingFx />

      {/* 1. Hero, and 2. the instrument */}
      <section className="hero" id="bh-top">
        <div className="wrap">
          <nav className="pg-crumb" aria-label={t("crumbLabel")}>
            <Link href="/features">{t("crumbFeatures")}</Link>
            <span aria-hidden>/</span>
            <span aria-current="page">{tHub("battery.title")}</span>
          </nav>
          <div className="pg-hero-top">
            <h1 className="pg-h1">{t("title")}</h1>
            <p className="lede">{t("lede")}</p>
          </div>
          <p className="pg-tagline"><span>{t("sampleNote")}</span></p>

          <div className="bh-inst">
            <Gauge
              rows={rows}
              note={t.rich("engNote", { docs: (c) => <Link href="/docs/ecu-reference">{c}</Link> })}
            />
            <div className="bh-prov">
              <h2>{t("provTitle")}</h2>
              <ol>
                {prov.map((p) => (
                  <li key={p.k}>
                    <span className="k">{p.k}</span>
                    <span className="t">{p.t}</span>
                    {p.d ? <span className="d">{p.d}</span> : null}
                  </li>
                ))}
              </ol>
              <p className="sample">{t("provNote")}</p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. What it reads, each linked to where the page shows it */}
      <section id="reads">
        <div className="wrap">
          <div className="sec-head rv">
            <h2 className="sec">{t("readsTitle")}</h2>
            <p className="lede">{t("readsLead")}</p>
          </div>
          <ol className="pg-list rv" style={i(1)}>
            {reads.map((r) => (
              <li key={r.t}><span>{r.t}</span><a href={anchor[r.to]}>{t(`readsTo.${r.to}`)}</a></li>
            ))}
          </ol>
        </div>
      </section>

      {/* 4. Every cell group (full-bleed studio band + physical 27-module chassis) */}
      <section id="pack" className="band-studio">
        <div className="wrap">
          <div className="sec-head rv">
            <h2 className="sec">{t("mapTitle")}</h2>
            <p className="lede">{t("mapLead")}</p>
          </div>
          <div style={{ marginBottom: 48 }}>
            <ChassisPackMap />
          </div>
          <PackMap />
        </div>
      </section>

      {/* 5. Capacity and the cross-checks */}
      <section id="capacity">
        <div className="wrap">
          <div className="sec-head rv">
            <h2 className="sec">{t("capTitle")}</h2>
            <p className="lede">{t("capLead")}</p>
          </div>
          <div className="bh-cap rv" style={i(1)}>
            <div>
              <h3>{t("capH")}</h3>
              <p className="label" style={{ marginTop: 8, maxWidth: "52ch" }}>{t("capP")}</p>
              <CapBar />
            </div>
            <div>
              <h3>{t("checksH")}</h3>
              <ul className="bh-checks">
                {checks.map((c) => (
                  <li key={c.a}>
                    <span className="a">{c.a}</span>
                    <span className="eq">≈<b>{t("shouldMatch")}</b></span>
                    <span className="b">{c.b}</span>
                    <p>{c.p}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Pack layouts the catalogue knows */}
      <section id="layouts">
        <div className="wrap">
          <div className="sec-head rv">
            <h2 className="sec">{t("layoutsTitle")}</h2>
            <p className="lede">{t("layoutsLead")}</p>
          </div>
          <div className="bh-topos rv" style={i(1)}>
            {LAYOUTS.map((l, k) => (
              <div className="bh-topo" key={k}>
                <p className="n">{l.n}<small>{t("cellGroups")}</small></p>
                <p className="who">{layouts[k].who}</p>
                <p className="how">{layouts[k].how}</p>
                <div className="bh-dots" aria-hidden>
                  {Array.from({ length: l.n }, (_, j) => <i key={j} style={{ ["--k" as string]: j }} />)}
                </div>
                <p className="st">
                  <i style={l.tone === "progress" ? { border: "1.5px solid var(--warn)", boxSizing: "border-box" } : { background: `var(--${l.tone})` }} />
                  {t(`status.${l.st}`)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Screens from the app */}
      <section id="screens">
        <div className="wrap">
          <div className="sec-head rv">
            <h2 className="sec">{t("shotsTitle")}</h2>
            <p className="lede">{t("shotsLead")}</p>
          </div>
          <div className="pg-shots n3 rv" style={i(1)}>
            {SHOTS.map(([file, title, detail]) => (
              <figure key={file}>
                <a href={`${BASE}/assets/${file}.png`} target="_blank" rel="noopener" aria-label={t("shotsOpen", { title: tShots(title) })}>
                  <Shot root={`/assets/${file}.png`} alt={tScreens("alt", { title: tShots(title) })} width={3456} height={2088} sizes="(min-width: 900px) 360px, 90vw" />
                </a>
                <figcaption><p className="t">{tShots(title)}</p><p className="d">{tShots(detail)}</p></figcaption>
              </figure>
            ))}
          </div>
          <p className="small muted pg-shots-note" data-capture-note>{tScreens("captured")}</p>
        </div>
      </section>

      {/* 8. Next: the next feature, the docs, and every feature */}
      <FeatureNext current="battery" docsLabel={t("docsLink")} />
    </div>
  );
}
