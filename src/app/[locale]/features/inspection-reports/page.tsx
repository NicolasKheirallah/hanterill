import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { pageMeta } from "@/lib/seo";
import { Link } from "@/i18n/navigation";
import { FeatureNext, Hero, Ledger, MoreLinks, Notes, RedesignPage, Sec, ShotStrip } from "@/components/redesign/Page";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return pageMeta({ locale, path: "/features/inspection-reports", id: "inspectionReports" });
}

export default async function InspectionReportsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("body.inspectionReports");
  const tf = await getTranslations("featurePages.reports");
  const tp = await getTranslations("pages");
  const tNav = await getTranslations("featureNav");
  const tHub = await getTranslations("features.hub");
  const domains = t.raw("domains") as string[][];
  return (
    <RedesignPage>
      <Hero
        crumbs={[{ href: "/features", label: tNav("crumbFeatures") }, { label: tHub("reports.title") }]}
        title={tp("inspectionReportsTitle")}
        lede={tp("inspectionReportsLead")}
        solo
      />
      <Sec id="domains" title={t("scoredDomains")} lead={tf("domainsLead")}>
        <Ledger rows={domains.map(([n, d], k) => ({ n, d, lead: k === 0 }))} />
      </Sec>
      <Sec id="how" title={tf("howTitle")}>
        <Notes
          items={[
            { h: t("hRules"), p: t("pRules") },
            { h: t("hMissing"), p: t("pMissing") },
            { h: t("hReport"), p: t("pReport") },
            { h: t("hBuying"), p: t.rich("pBuying", { link: (c) => <Link href="/docs/inspection-reports">{c}</Link> }) },
          ]}
        />
        <MoreLinks links={[{ href: "/features/sessions-and-evidence", label: t("sessionsLink") }]} />
      </Sec>
      <Sec id="screens" title={tNav("screensTitle")} lead={tNav("screensLead")}>
        <ShotStrip href="/features/inspection-reports" />
      </Sec>
      <FeatureNext current="reports" docsLabel={tf("docs")} />
    </RedesignPage>
  );
}
