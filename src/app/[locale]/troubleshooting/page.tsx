import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { pageMeta } from "@/lib/seo";
import { Hero, Ledger, MoreLinks, RedesignPage, Sec } from "@/components/redesign/Page";
import { FaqList } from "@/components/home/LandingControls";
import { AdapterList } from "@/components/docs/mdx/AdapterList";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return pageMeta({ locale, path: "/troubleshooting", id: "troubleshooting" });
}

const STEPS = ["ignition", "port", "firewall", "adapter", "exclusive"] as const;
const RECOVERY = ["route", "stale", "keepalive", "identity"] as const;

export default async function TroubleshootingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("troubleshooting");
  const tp = await getTranslations("pages");

  return (
    <RedesignPage>
      <Hero title={tp("troubleshootingTitle")} lede={tp("troubleshootingLead")} solo />

      <Sec id="no-car" title={t("noCarTitle")} lead={t("noCarLead")}>
        <Ledger
          one
          rows={STEPS.map((step, i) => ({
            n: t(`steps.${step}.check`),
            m: String(i + 1).padStart(2, "0"),
            d: t(`steps.${step}.detail`),
          }))}
        />
        <div className="notice warn rv" style={{ marginTop: 32, maxWidth: 720 }}>
          <span className="tag">{t("oneCableTitle")}</span>
          <span>{t("oneCableBody")}</span>
        </div>
      </Sec>

      <Sec id="drops" title={t("dropsTitle")} lead={t("dropsLead")}>
        <Ledger
          rows={RECOVERY.map((k) => ({
            n: t(`recovery.${k}.label`),
            d: t(`recovery.${k}.detail`),
          }))}
        />
        <div style={{ marginTop: 36 }}>
          <FaqList items={[{ q: t("wirelessTitle"), a: t("wirelessBody") }]} />
        </div>
      </Sec>

      <Sec id="adapters" title={t("figureCaption")} lead={t("stillStuck")}>
        <AdapterList />
        <MoreLinks
          links={[
            { href: "/docs/connection", label: t("connectionGuide") },
            { href: "/docs/supported-vehicles", label: t("supportedVehicles") },
          ]}
        />
      </Sec>
    </RedesignPage>
  );
}
