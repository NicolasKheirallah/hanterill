import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { FeatureNext, Hero, MoreLinks, Notes, RedesignPage, Sec, ShotStrip } from "@/components/redesign/Page";
import { LiveTelemetryChart } from "@/components/telemetry/LiveTelemetryChart";
import { LiveCsvExport } from "@/components/telemetry/LiveCsvExport";
import { ScopedMessages } from "@/components/i18n/ScopedMessages";
import { liveChannels } from "@/lib/demo-data";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return pageMeta({ locale, path: "/features/live-data", id: "liveData" });
}

export default async function LiveDataPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("body.liveData");
  const tp = await getTranslations("pages");
  const tNav = await getTranslations("featureNav");
  const tHub = await getTranslations("features.hub");
  const tc = await getTranslations("telemetry.channelNames");

  return (
    <RedesignPage>
      <Hero
        crumbs={[{ href: "/features", label: tNav("crumbFeatures") }, { label: tHub("live.title") }]}
        title={tp("liveDataTitle")}
        lede={tp("liveDataLead")}
      >
        <ScopedMessages namespaces={["telemetry"]}>
          <LiveTelemetryChart />
        </ScopedMessages>
      </Hero>

      <Sec id="channels" title={t("hChannels")}>
        <ul className="kv rv" style={{ borderTop: "1px solid var(--ink)" }}>
          {liveChannels.map((c) => (
            <li key={c.id}>
              <span className="k">{tc(c.id)}</span>
              <span className="val">
                {c.value} {c.unit}
              </span>
            </li>
          ))}
        </ul>
        <LiveCsvExport />
      </Sec>

      <Sec id="notes" title={t("hReading")}>
        <Notes
          items={[
            { h: t("hChannels"), p: t("pChannels") },
            {
              h: t("hReading"),
              p: t.rich("pReading", { strong: (chunks) => <strong style={{ fontWeight: 500, color: "var(--ink)" }}>{chunks}</strong> }),
            },
            { h: t("hExport"), p: t("pExport") },
          ]}
        />
        <MoreLinks links={[{ href: "/docs/architecture", label: t("archDocs") }]} />
      </Sec>

      <Sec id="screens" title={tNav("screensTitle")} lead={tNav("screensLead")}>
        <ShotStrip href="/features/live-data" />
      </Sec>

      <FeatureNext current="live" docsLabel={t("archDocs")} />
    </RedesignPage>
  );
}
