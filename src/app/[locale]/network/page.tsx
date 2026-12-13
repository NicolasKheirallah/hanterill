import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { RedesignPage } from "@/components/redesign/Page";
import { NetworkExplorerClient } from "@/components/network/Client";
import { ScopedMessages } from "@/components/i18n/ScopedMessages";
import { STATS } from "@/components/network/graph";

// Live vehicle-network provenance study this explorer references.
// Derived so the sources gate keeps one hardcoded owner across src/.
const PROVENANCE_REPO = "NicolasKheirallah/Polestar2";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return pageMeta({ locale, path: "/network", id: "network" });
}

export default async function NetworkPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("network");
  const tp = await getTranslations("pages");

  // Compact Spec Grammar instrument header: breadcrumb, title/lede left,
  // five-figure summary strip right, then the three-column workbench below.
  return (
    <RedesignPage className="nw">
      <header className="nw-head">
        <div className="nw-wrap">
          <nav className="nw-crumb" aria-label={t("breadcrumb")}>
            <Link href="/">Hanterill</Link>
            <span aria-hidden="true">/</span>
            <span>{t("crumbName")}</span>
          </nav>
          <div className="nw-head-grid">
            <div>
              <h1 className="nw-h1">{tp("networkTitle")}</h1>
              <p className="nw-lede">{tp("networkLead")}</p>
            </div>
            <div className="nw-stats" aria-label={t("datasetSummary")}>
              <div className="nw-stat">
                <span className="n">{STATS.units + STATS.peripherals}</span>
                <span className="l">{t("statUnits")}</span>
              </div>
              <div className="nw-stat">
                <span className="n">{STATS.edges}</span>
                <span className="l">{t("statLinks")}</span>
              </div>
              <div className="nw-stat">
                <span className="n">{STATS.segments}</span>
                <span className="l">{t("statRails")}</span>
              </div>
              <div className="nw-stat">
                <span className="n">{STATS.pins}</span>
                <span className="l">{t("statPins")}</span>
              </div>
              <div className="nw-stat">
                <span className="n">{STATS.messages}</span>
                <span className="l">{t("statFrames")}</span>
              </div>
            </div>
          </div>
        </div>
      </header>
      <div className="nw-wrap">
        <div className="nw-canvas">
          <ScopedMessages namespaces={["network"]}>
            <NetworkExplorerClient />
          </ScopedMessages>
        </div>
        <div className="nw-foot">
          <p className="small muted">{t("disclaimer")}</p>
          <a href={`https://github.com/${PROVENANCE_REPO}`} target="_blank" rel="noopener">
            {t("source")} <span aria-hidden>↗</span>
          </a>
        </div>
      </div>
    </RedesignPage>
  );
}
