import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { Hero, MoreLinks, Notes, RedesignPage, Sec } from "@/components/redesign/Page";
import { DownloadPanel } from "@/components/download/DownloadPanel";
import { VerifyCommand } from "@/components/download/VerifyCommand";
import { AdapterConfigurator } from "@/components/adapters/AdapterConfigurator";
import { ScopedMessages } from "@/components/i18n/ScopedMessages";
import { AdapterList } from "@/components/docs/mdx/AdapterList";
import { getLatestRelease } from "@/lib/github";
import { site } from "@/lib/site";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return pageMeta({ locale, path: "/download", id: "download" });
}

async function Panel() {
  const release = await getLatestRelease();
  return (
    <ScopedMessages namespaces={["download", "pricing", "platforms"]}>
      <DownloadPanel release={release} />
    </ScopedMessages>
  );
}

export default async function DownloadPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("body.download");
  const td = await getTranslations("download");
  const tc = await getTranslations("common");
  const tp = await getTranslations("pricing");
  const tPages = await getTranslations("pages");

  return (
    <RedesignPage>
      <Hero title={tPages("downloadTitle")} lede={tPages("downloadLead")}>
        <Suspense
          fallback={
            <div role="status" style={{ height: 280, borderTop: "1px solid var(--ink)", background: "var(--studio)" }}>
              <span className="sr-only">{tc("loading")}</span>
            </div>
          }
        >
          <Panel />
        </Suspense>
      </Hero>

      <Sec id="verify" title={t("hVerify")}>
        <Notes
          items={[
            { h: t("hSource"), p: t("pSource") },
            { h: t("hVerify"), p: t("pVerify") },
            { h: t("hCadence"), p: t("pCadence") },
          ]}
        />
        <VerifyCommand />
        <MoreLinks
          links={[
            { href: "/changelog", label: t("changelogLink") },
            { href: "/docs/releases", label: t("releasesDocsLink") },
            { href: site.releasesUrl, label: t("allReleasesLink"), external: true },
          ]}
        />
      </Sec>

      <Sec id="hardware" title={t("hHardware")} lead={td("adaptersCaption")}>
        <ScopedMessages namespaces={["adaptersPage"]}>
          <AdapterConfigurator />
        </ScopedMessages>
        <div className="pg-notes" style={{ marginTop: 48 }}>
          <div className="rv">
            <h3>{t("hHardware")}</h3>
            <p>{t("pHardware")}</p>
            <h3 style={{ marginTop: 28 }}>{t("hBudget")}</h3>
            <p>{t("pBudget")}</p>
          </div>
          <div className="rv">
            <AdapterList />
          </div>
        </div>
      </Sec>

      <Sec id="license" title={td("licenseHeading")}>
        <div className="rv" style={{ borderTop: "1px solid var(--ink)", paddingTop: 20, maxWidth: "60ch" }}>
          <p className="mono" style={{ fontSize: 13.5, color: "var(--ink)" }}>{site.license.short}</p>
          <p className="muted" style={{ marginTop: 10, fontSize: 17, lineHeight: 1.55 }}>{site.license.line}</p>
          <p className="muted" style={{ marginTop: 12, fontSize: 15, lineHeight: 1.5 }}>
            <span style={{ fontWeight: 500, color: "var(--ink)" }}>{tp("promise")}</span> {tp("commercial")}
          </p>
          <MoreLinks links={[{ href: "/docs/license", label: td("readLicense") }]} />
        </div>
      </Sec>
    </RedesignPage>
  );
}
