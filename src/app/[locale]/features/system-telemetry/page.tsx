import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { pageMeta } from "@/lib/seo";
import { FeatureNext, Hero, Ledger, MoreLinks, Notes, RedesignPage, Sec, ShotStrip } from "@/components/redesign/Page";
import { SleepDrawSimulator } from "@/components/telemetry/SleepDrawSimulator";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return pageMeta({ locale, path: "/features/system-telemetry", id: "systemTelemetry" });
}

export default async function SystemTelemetryPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("body.systemTelemetry");
  const tf = await getTranslations("featurePages.systems");
  const tp = await getTranslations("pages");
  const tNav = await getTranslations("featureNav");
  const tHub = await getTranslations("features.hub");
  const views = t.raw("pages") as string[][];
  return (
    <RedesignPage>
      <Hero
        crumbs={[{ href: "/features", label: tNav("crumbFeatures") }, { label: tHub("systems.title") }]}
        title={tp("systemTelemetryTitle")}
        lede={tp("systemTelemetryLead")}
        solo
      />
      <Sec id="readouts" title={tf("readoutsTitle")} lead={tf("readoutsLead")}>
        <Ledger rows={views.map(([n, d]) => ({ n, d }))} />
      </Sec>
      <Sec id="sleep-draw">
        <SleepDrawSimulator />
      </Sec>
      <Sec id="rules" title={tf("rulesTitle")}>
        <Notes
          items={[
            { h: t("hMeasured"), p: t("pMeasured") },
            { h: t("hChecks"), p: t("pChecks") },
            { h: t("hBoundaries"), p: t("pBoundaries") },
          ]}
        />
        <MoreLinks links={[{ href: "/docs/battery-diagnostics", label: t("thermalDocs") }]} />
      </Sec>
      <Sec id="screens" title={tNav("screensTitle")} lead={tNav("screensLead")}>
        <ShotStrip href="/features/system-telemetry" />
      </Sec>
      <FeatureNext current="systems" docsLabel={tf("docs")} />
    </RedesignPage>
  );
}
