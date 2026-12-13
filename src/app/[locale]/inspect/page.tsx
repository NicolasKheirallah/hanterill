import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { pageMeta } from "@/lib/seo";
import { Link } from "@/i18n/navigation";
import { Hero, Ledger, MoreLinks, RedesignPage, Sec } from "@/components/redesign/Page";
import { InspectSimulator } from "@/components/inspect/InspectSimulator";
import { ScopedMessages } from "@/components/i18n/ScopedMessages";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return pageMeta({ locale, path: "/inspect", id: "inspect" });
}

export default async function InspectPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("inspectPage");
  const checks = t.raw("checks") as { n: string; m: string; d: string }[];

  return (
    <RedesignPage>
      <Hero
        title={t("title")}
        lede={t("lede")}
        tagline={t.raw("tagline") as string[]}
      >
        <ScopedMessages namespaces={["inspectPage"]}>
          <InspectSimulator />
        </ScopedMessages>
      </Hero>

      <Sec id="checks" title={t("checksTitle")} lead={t("checksLead")}>
        <Ledger rows={checks} />
      </Sec>

      <Sec id="next" title={t("nextTitle")}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
          <Link className="btn primary" href="/download">{t("nextDownload")}</Link>
          <Link className="btn secondary" href="/adapters">{t("nextAdapters")}</Link>
        </div>
        <MoreLinks links={[{ href: "/features/battery-health", label: t("nextBattery") }]} />
      </Sec>
    </RedesignPage>
  );
}
