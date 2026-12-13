import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { FeatureNext, Hero, RedesignPage, Sec, ShotStrip } from "@/components/redesign/Page";
import { BeforeAfter, DiagScan, FaultList, Registry } from "@/components/diagnostics/diag-client";
import { ScopedMessages } from "@/components/i18n/ScopedMessages";
import { ecuStats } from "@/lib/ecus";
import "@/components/diagnostics/diag-page.css";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return pageMeta({ locale, path: "/features/vehicle-diagnostics", id: "vehicleDiagnostics" });
}

export default async function VehicleDiagnosticsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("diagPage");
  const tb = await getTranslations("body.vehicleDiagnostics");
  const tNav = await getTranslations("featureNav");
  const tHub = await getTranslations("features.hub");

  const reads: [string, string, string][] = [
    [t("reads.0"), "#top", `${t("goAbove")} ↑`],
    [t("reads.1"), "#faults", `${t("goFaults")} ↓`],
    [t("reads.2"), "#faults", `${t("goFaults")} ↓`],
    [t("reads.3"), "#compare", `${t("goCompare")} ↓`],
    [t("reads.4"), "#inventory", `${t("goInventory")} ↓`],
    [t("reads.5"), "/docs/dtc-scanning", `${t("goDocs")} →`],
  ];

  return (
    <ScopedMessages namespaces={["demo", "diagPage"]}>
    <RedesignPage className="dg">
      <Hero
        crumbs={[{ href: "/features", label: tNav("crumbFeatures") }, { label: tHub("diagnostics.title") }]}
        title={t("title")}
        lede={t("lede")}
        tagline={[t("tagline")]}
      >
        <DiagScan />
      </Hero>

      <Sec id="reads" title={t("readsTitle")} lead={t("readsLead")}>
        <ol className="pg-list rv">
          {reads.map(([label, href, go]) => (
            <li key={label}>
              <span>{label}</span>
              {href.startsWith("#") ? <a href={href}>{go}</a> : <Link href={href}>{go}</Link>}
            </li>
          ))}
        </ol>
      </Sec>

      <Sec id="faults" title={t("faultsTitle")} lead={t("faultsLead")}>
        <FaultList />
      </Sec>

      <Sec id="compare" title={t("cmpTitle")} lead={t("cmpLead")}>
        <BeforeAfter />
        <p className="small muted" style={{ marginTop: 14 }}>{t("cmpNote")}</p>
      </Sec>

      <Sec id="inventory" title={t("invTitle")} lead={t("invLead", { total: ecuStats.registered, dtc: ecuStats.dtc })}>
        <Registry />
        <p className="small muted" style={{ marginTop: 14 }}>{t("invNote")}</p>
      </Sec>

      <Sec id="screens" title={tNav("screensTitle")} lead={tNav("screensLead")}>
        <ShotStrip href="/features/vehicle-diagnostics" />
      </Sec>

      <FeatureNext current="diagnostics" docsLabel={tb("dtcDocs")} />
    </RedesignPage>
    </ScopedMessages>
  );
}
