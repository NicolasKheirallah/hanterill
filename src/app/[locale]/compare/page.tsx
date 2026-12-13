import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { pageMeta } from "@/lib/seo";
import { Hero, MoreLinks, Notes, RedesignPage, Sec } from "@/components/redesign/Page";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return pageMeta({ locale, path: "/compare", id: "compare" });
}

export default async function ComparePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("comparePage");
  const rows = t.raw("rows") as string[][];
  const notes = t.raw("notes") as { h: string; p: string }[];

  return (
    <RedesignPage>
      <Hero title={t("title")} lede={t("lede")} tagline={t.raw("tagline") as string[]} solo />

      <Sec id="transport" title="100 Mbps DoIP vs 500 kbps CAN">
        <div className="rv" style={{ borderTop: "1px solid var(--ink)", paddingTop: 24, display: "grid", gap: 24 }}>
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}>
              <span style={{ fontWeight: 500 }}>Hanterill · Wired ENET (ISO 13400 DoIP)</span>
              <span className="mono small">100 Mbps · 49 ECUs · 108 cells in 1.8 s</span>
            </div>
            <div style={{ height: 10, width: "100%", background: "var(--studio)" }}>
              <div className="anim-bar" style={{ height: 10, width: "100%", background: "var(--ink)" }} />
            </div>
          </div>
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}>
              <span className="muted">Generic Bluetooth OBD-II (ELM327 / CAN)</span>
              <span className="mono small muted">0.5 Mbps · Powertrain only · No DoIP gateway</span>
            </div>
            <div style={{ height: 10, width: "100%", background: "var(--studio)" }}>
              <div className="anim-bar" style={{ height: 10, width: "4%", minWidth: 8, background: "var(--muted)" }} />
            </div>
          </div>
        </div>
      </Sec>

      <Sec id="matrix">
        <div className="pg-table-wrap rv">
          <table className="pg-table">
            <thead>
              <tr>
                <th>{t("thAxis")}</th>
                <th>{t("thHanterill")}</th>
                <th>{t("thDongle")}</th>
                <th>{t("thOem")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([axis, hant, dongle, oem]) => (
                <tr key={axis}>
                  <td style={{ fontWeight: 500 }}>{axis}</td>
                  <td>{hant}</td>
                  <td className="muted">{dongle}</td>
                  <td className="muted">{oem}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Sec>

      <Sec id="guidance" title={t("notesTitle")}>
        <Notes items={notes} />
        <MoreLinks
          links={[
            { href: "/vehicles", label: t("linkVehicles") },
            { href: "/download", label: t("linkDownload") },
          ]}
        />
      </Sec>
    </RedesignPage>
  );
}
