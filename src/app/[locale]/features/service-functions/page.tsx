import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { pageMeta } from "@/lib/seo";
import { Link } from "@/i18n/navigation";
import { HoldConfirm } from "@/components/home/LandingControls";
import { ScopedMessages } from "@/components/i18n/ScopedMessages";
import { FeatureNext, Hero, MoreLinks, Notes, RedesignPage, Sec, ShotStrip } from "@/components/redesign/Page";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return pageMeta({ locale, path: "/features/service-functions", id: "serviceFunctions" });
}

export default async function ServiceFunctionsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("body.serviceFunctions");
  const tf = await getTranslations("featurePages.service");
  const tp = await getTranslations("pages");
  const tNav = await getTranslations("featureNav");
  const tHub = await getTranslations("features.hub");
  const routines = t.raw("routines") as string[][];
  return (
    <RedesignPage>
      <Hero
        crumbs={[{ href: "/features", label: tNav("crumbFeatures") }, { label: tHub("service.title") }]}
        title={tp("serviceFunctionsTitle")}
        lede={tp("serviceFunctionsLead")}
        solo
      />
      <Sec id="routines" title={tf("routinesTitle")} lead={tf("routinesLead")}>
        <div className="notice warn rv" style={{ marginBottom: 40, maxWidth: 720 }}>
          <span className="tag">{t("warningLead")}</span>
          <span>{t("warningBody")}</span>
        </div>
        <div className="pg-table-wrap rv">
          <table className="pg-table">
            <caption className="sr-only">{t("hAvail")}</caption>
            <thead>
              <tr><th>{t("thSystem")}</th><th>{t("thRoutine")}</th><th>{t("thService")}</th></tr>
            </thead>
            <tbody>
              {routines.map(([sys, desc, svc]) => (
                <tr key={sys}><td>{sys}</td><td className="muted">{desc}</td><td className="mono">{svc}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </Sec>
      <Sec id="try" title={tf("tryTitle")} lead={tf("tryLead")}>
        <ScopedMessages namespaces={["landing.safety"]}>
          <HoldConfirm />
        </ScopedMessages>
      </Sec>
      <Sec id="notes" title={tf("notesTitle")}>
        <Notes
          items={[
            { h: t("hClearing"), p: t.rich("pClearing", { link: (c) => <Link href="/features/vehicle-diagnostics">{c}</Link> }) },
            { h: t("hAvail"), p: t("pAvail") },
          ]}
        />
        <MoreLinks links={[{ href: "/safety", label: t("safetyDocs") }]} />
      </Sec>
      <Sec id="screens" title={tNav("screensTitle")} lead={tNav("screensLead")}>
        <ShotStrip href="/features/service-functions" />
      </Sec>
      <FeatureNext current="service" docsLabel={tf("docs")} />
    </RedesignPage>
  );
}
