import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { pageMeta } from "@/lib/seo";
import { Link } from "@/i18n/navigation";
import { evidenceDemo } from "@/lib/demo-data";
import { FeatureNext, Hero, Ledger, MoreLinks, Notes, RedesignPage, Sec, ShotStrip } from "@/components/redesign/Page";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return pageMeta({ locale, path: "/features/sessions-and-evidence", id: "sessionsEvidence" });
}

export default async function SessionsEvidencePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("body.sessionsEvidence");
  const tf = await getTranslations("featurePages.sessions");
  const tp = await getTranslations("pages");
  const tNav = await getTranslations("featureNav");
  const tHub = await getTranslations("features.hub");
  const diffs = t.raw("diffs") as string[][];
  const pair = [
    { label: tf("before"), n: evidenceDemo.before.total },
    { label: tf("after"), n: evidenceDemo.after.total },
  ];
  return (
    <RedesignPage className="se">
      <Hero
        crumbs={[{ href: "/features", label: tNav("crumbFeatures") }, { label: tHub("sessions.title") }]}
        title={tp("sessionsEvidenceTitle")}
        lede={tp("sessionsEvidenceLead")}
        solo
      />
      <Sec id="how" title={tf("howTitle")}>
        <Notes
          items={[
            { h: t("hArchive"), p: t("pArchive") },
            { h: t("hCompare"), p: t("pCompare") },
            { h: t("hReplay"), p: t("pReplay") },
            { h: t("hExports"), p: t("pExports") },
          ]}
        />
      </Sec>
      <Sec id="compare" title={tf("diffsTitle")} lead={tf("diffsLead")}>
        <div className="se-pair rv">
          {pair.map((c) => (
            <div key={c.label}>
              <p className="label">{c.label}</p>
              <p className="se-n">{c.n}<small>{tf("faults")}</small></p>
            </div>
          ))}
        </div>
        <p className="small muted se-sample">{tf("sample")}</p>
        <Ledger rows={diffs.map(([n, d]) => ({ n, d }))} />
        <p className="se-uses rv">
          {t.rich("pUsesArchive", { link: (c) => <Link href="/features/inspection-reports">{c}</Link> })}
        </p>
        <MoreLinks links={[{ href: "/docs/sessions-and-evidence", label: t("cliLink") }]} />
      </Sec>
      <Sec id="screens" title={tNav("screensTitle")} lead={tNav("screensLead")}>
        <ShotStrip href="/features/sessions-and-evidence" />
      </Sec>
      <FeatureNext current="sessions" docsLabel={tf("docs")} />
    </RedesignPage>
  );
}
