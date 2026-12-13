import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Shot } from "@/components/ui/Shot";
import { assetFormat, assetsForPlatform, getLatestRelease } from "@/lib/github";
import { SessionHero } from "./SessionHero";
import { SessionBatteryTag } from "./SessionStatusTag";
import { ProofSection, type ProofCard } from "./ProofSection";
import { ChassisPackMap } from "@/components/battery/ChassisPackMap";
import { VinChecker } from "@/components/vehicles/VinChecker";
import { LandingFx } from "@/components/redesign/fx";
import {
  CellMap,
  DownloadList,
  FaqList,
  HoldConfirm,
  Screens,
  VehicleList,
  type DownloadRow,
  type ScreenItem,
  type VehicleRow,
} from "./landing-client";
import "@/components/redesign/base.css";
import "@/components/redesign/page.css";
import "./landing.css";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** The eight screens in the carousel: file, and the `shots` keys for title and detail. */
const SCREENS = [
  ["overview", "overview", "overviewDetail"],
  ["battery-health", "batteryHealth", "batteryHealthDetail"],
  ["cell-map", "cellMap", "cellMapDetail"],
  ["dtc-current", "faultCodes", "faultCodesDetail"],
  ["ppi", "inspection", "inspectionDetail"],
  ["connections", "connections", "connectionsDetail"],
  ["drive-units", "driveUnits", "driveUnitsDetail"],
  ["12v-sleep-draw", "sleepDraw", "sleepDrawDetail"],
] as const;

const OS = [
  { os: "mac", id: "macos", name: "macOS" },
  { os: "win", id: "windows", name: "Windows" },
  { os: "linux", id: "linux", name: "Linux" },
] as const;

const i = (n: number) => ({ ["--i" as string]: n });

/**
 * The homepage, ported 1:1 from design/redesign/index.html: hero and bench,
 * hardware, battery, app screens, vehicles, safety, privacy, download, FAQ.
 * Styles are in landing.css, scoped under `.hx`; the interactive parts are in
 * landing-client.tsx and SessionHero.tsx.
 */
export async function Landing() {
  const t = await getTranslations("landing");
  const tShots = await getTranslations("shots");
  const release = await getLatestRelease();

  const screens: ScreenItem[] = SCREENS.map(([file, title, detail]) => ({
    src: `${BASE}/assets/${file}.png`,
    root: `/assets/${file}.png`,
    title: tShots(title),
    detail: tShots(detail),
    picture: (
      <Shot
        root={`/assets/${file}.png`}
        alt={t("screens.alt", { title: tShots(title) })}
        width={3456}
        height={2088}
        sizes="(min-width: 1100px) 880px, 80vw"
      />
    ),
  }));

  const downloads: DownloadRow[] = OS.map(({ os, id, name }) => {
    const formats = release
      ? [...new Set(assetsForPlatform(release.assets, id).map((a) => assetFormat(a.name)).filter(Boolean))].join(", ")
      : "";
    return { os, name, formats: formats || t("download.noRelease"), href: `/download#${id}` };
  });

  const rows = t.raw("vehicles.rows") as VehicleRow[];
  const chain = t.raw("hardware.chain") as { n: string; l: string; items: string[] }[];

  return (
    <div className="hx">
      <LandingFx />

      {/* =================== OVERVIEW / HERO =================== */}
      <section className="hero" id="overview">
        <div className="wrap">
          <div className="hero-top">
            <h1 className="display rv" style={i(0)}>{t("hero.title")}</h1>
            <div className="side">
              <p className="lede rv" style={i(2)}>{t("hero.lede")}</p>
              <div className="actions rv" style={i(3)}>
                <Link className="btn primary" href="/download">{t("hero.download")}</Link>
                <Link className="btn secondary" href="/vehicles">{t("hero.check")}</Link>
              </div>
              <div className="meta-line muted rv" style={i(4)}>
                {(t.raw("hero.meta") as string[]).map((m) => <span key={m}>{m}</span>)}
              </div>
            </div>
          </div>
          <SessionHero />
        </div>
      </section>

      {/* =================== WHAT YOU NEED =================== */}
      <section id="hardware">
        <div className="wrap">
          <div className="sec-head narrow">
            <h2 className="sec rv">{t("hardware.title")}</h2>
            <p className="lede rv" style={i(1)}>{t("hardware.lede")}</p>
          </div>
          <div className="macro-frame rv" style={i(1)}>
            <Shot
              root="/assets/hero-enet-macro.png"
              alt="OBD-II ENET diagnostic connector macro photograph"
              width={2400}
              height={1350}
              sizes="(min-width: 1160px) 1160px, 100vw"
            />
          </div>
          <div className="chain rv" style={i(2)}>
            {chain.map((c) => (
              <div className="node" key={c.n}>
                <div className="n">{c.n}</div>
                <div className="label">{c.l}</div>
                <ul>{c.items.map((it) => <li key={it}>{it}</li>)}</ul>
              </div>
            ))}
          </div>
          <div className="two">
            <div className="rv" style={i(2)}>
              <p className="list-h"><i style={{ background: "var(--ok)" }} />{t("hardware.works")}</p>
              <ul className="plain">{(t.raw("hardware.worksList") as string[]).map((x) => <li key={x}>{x}</li>)}</ul>
            </div>
            <div className="rv" style={i(3)}>
              <p className="list-h"><i style={{ background: "var(--fault)" }} />{t("hardware.notWorks")}</p>
              <ul className="plain">{(t.raw("hardware.notWorksList") as string[]).map((x) => <li key={x}>{x}</li>)}</ul>
            </div>
          </div>
        </div>
      </section>

      {/* =================== BATTERY (FULL-BLEED STUDIO BAND) =================== */}
      <section id="battery" className="band-studio">
        <div className="wrap">
          <div className="sec-head statement">
            <div>
              <SessionBatteryTag />
              <div className="big108 rv">108</div>
              <h2 className="sec rv" style={{ ...i(1), marginTop: 18 }}>{t("battery.title")}</h2>
            </div>
            <p className="lede rv" style={i(2)}>{t("battery.lede")}</p>
          </div>
          <div style={{ marginBottom: 56 }}>
            <ChassisPackMap />
          </div>
          <CellMap
            more={
              <p style={{ marginTop: 14 }}>
                <Link href="/features/battery-health" style={{ fontWeight: 500 }}>{t("battery.more")}</Link>
              </p>
            }
          />
        </div>
      </section>

      {/* =================== STICKY SPLIT DIAGNOSTIC PROOF =================== */}
      <section id="proof">
        <div className="wrap">
          <ProofSection
            eyebrow={t("proof.eyebrow")}
            title={t("proof.title")}
            lede={t("proof.lede")}
            ctaWorkbench={t("proof.ctaWorkbench")}
            ctaInspect={t("proof.ctaInspect")}
            cards={t.raw("proof.cards") as ProofCard[]}
          />
        </div>
      </section>

      {/* =================== APP SCREENS =================== */}
      <section id="screens">
        <div className="wrap">
          <div className="sec-head">
            <h2 className="sec rv">{t("screens.title")}</h2>
            <p className="lede rv" style={i(1)}>{t("screens.lede")}</p>
          </div>
          <Screens items={screens} note={t("screens.captured")} />
        </div>
      </section>

      {/* =================== VEHICLES =================== */}
      <section id="vehicles">
        <div className="wrap">
          <div className="sec-head narrow">
            <h2 className="sec rv">{t("vehicles.title")}</h2>
            <p className="lede rv" style={i(1)}>{t("vehicles.lede")}</p>
          </div>
          <VehicleList
            rows={rows}
            label={t("vehicles.filterLabel")}
            filters={(["all", "tested", "progress", "exploring"] as const).map((id) => ({ id, label: t(`vehicles.filters.${id}`) }))}
            statuses={t.raw("vehicles.status") as Record<string, string>}
          />
          <div style={{ marginTop: 40 }}>
            <VinChecker />
          </div>
          <p className="small muted" style={{ marginTop: 20 }}>
            {t("vehicles.note")} <Link href="/vehicles">{t("vehicles.noteLink")}</Link>
          </p>
        </div>
      </section>

      {/* =================== SAFETY =================== */}
      <section id="safety">
        <div className="wrap">
          <div className="sec-head statement">
            <h2 className="sec rv">{t("safety.title")}</h2>
            <p className="lede rv" style={i(1)}>{t("safety.lede")}</p>
          </div>
          <div className="two">
            <div className="rv" style={i(1)}>
              <p className="list-h"><i style={{ background: "var(--ink)" }} />{t("safety.readsH")}</p>
              <ul className="kv">
                {(t.raw("safety.reads") as [string, string][]).map(([a, b]) => <li key={a}><span>{a}</span><span className="k">{b}</span></li>)}
              </ul>
            </div>
            <div className="rv" style={i(2)}>
              <p className="list-h"><i style={{ background: "var(--live)" }} />{t("safety.writesH")}</p>
              <ul className="kv">
                {(t.raw("safety.writes") as string[]).map((a) => <li key={a}><span>{a}</span><span className="k">{t("safety.asks")}</span></li>)}
              </ul>
            </div>
          </div>
          <HoldConfirm />
          <div className="hv rv" style={i(3)}>
            <span className="bar" />
            <div>
              <p className="small" style={{ color: "var(--fault)", fontWeight: 500 }}>{t("safety.hvTag")}</p>
              <p className="muted" style={{ marginTop: 4 }}>{t("safety.hvText")}</p>
            </div>
          </div>
        </div>
      </section>

      {/* =================== PRIVACY =================== */}
      <section id="privacy">
        <div className="wrap">
          <div className="sec-head stacked">
            <h2 className="sec rv">{t("privacy.title")}</h2>
            <p className="lede rv" style={i(1)}>{t("privacy.lede")}</p>
          </div>
          <div className="path rv" style={i(1)}><span>{t("privacy.car")}</span><span className="wire" /><span>{t("privacy.computer")}</span></div>
          <ul className="kv absent">
            {(t.raw("privacy.absent") as string[]).map((a, k) => (
              <li key={a} style={i(k)}><span className="k">{a}</span><span className="val">{t("privacy.none")}</span></li>
            ))}
          </ul>
        </div>
      </section>

      {/* =================== DOWNLOAD =================== */}
      <section id="download">
        <div className="wrap">
          <div className="sec-head narrow">
            <h2 className="sec rv">{t("download.title")}</h2>
            <p className="lede rv" style={i(1)}>{t("download.lede")}</p>
          </div>
          <DownloadList rows={downloads} detected={t("download.detected")} />
          <p className="small muted" style={{ marginTop: 16 }}>
            {release ? t("download.note", { version: release.version }) : t("download.noteNoVersion")}
          </p>
        </div>
      </section>

      {/* =================== FAQ =================== */}
      <section id="faq">
        <div className="wrap">
          <div className="sec-head stacked"><h2 className="sec rv">{t("faq.title")}</h2></div>
          <FaqList items={t.raw("faq.items") as { q: string; a: string }[]} />
        </div>
      </section>
    </div>
  );
}
