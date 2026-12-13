import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Hero, Ledger, MoreLinks, Notes, RedesignPage, Sec } from "@/components/redesign/Page";
import { HoldConfirm } from "@/components/home/LandingControls";
import { ScopedMessages } from "@/components/i18n/ScopedMessages";
import { ContributorsSection } from "@/components/about/ContributorsSection";
import { otherProjects, site } from "@/lib/site";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return pageMeta({ locale, path: "/about", id: "about" });
}

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("body.about");
  const tp = await getTranslations("pages");
  return (
    <RedesignPage>
      <Hero title={tp("aboutTitle")} lede={tp("aboutLead")} solo />

      <Sec id="contract" title="Engineering contract">
        <Ledger
          rows={[
            { n: "Read-only by default", m: "0 writes", d: "Connecting and scanning never alters vehicle configuration or clears memory without explicit confirmation." },
            { n: "Hold-to-confirm write guard", m: "1.1 s hold", d: "Every service routine or fault clear requires a continuous 1.1-second hold; releasing early cancels immediately." },
            { n: "100% local execution", m: "0 cloud", d: "Your VIN, battery measurements, and inspection reports stay strictly on your laptop disk." },
            { n: "Free for private use", m: site.license.short, d: site.license.line },
          ]}
        />
        <ScopedMessages namespaces={["landing.safety"]}>
          <HoldConfirm />
        </ScopedMessages>
      </Sec>

      <Sec id="contributors" title={t("hContrib")}>
        <ContributorsSection />
      </Sec>

      <Sec id="project" title={t("hWhy")}>
        <Notes
          items={[
            { h: t("hIndependence"), p: t("pIndependence") },
            {
              h: t("hLicense"),
              p: t.rich("pLicense", {
                link: (chunks) => <Link href="/docs/license">{chunks}</Link>,
              }),
            },
            { h: t("hWhy"), p: t("pWhy") },
            { h: t("hFree"), p: t("pFree") },
            { h: t("hHow"), p: t("pHow") },
            { h: t("hContrib"), p: t("pContrib") },
          ]}
        />
        <MoreLinks
          links={[
            { href: site.repoUrl, label: t("moreRepo"), external: true },
            { href: "/docs/architecture", label: t("moreArch") },
            ...otherProjects.map((p) => ({ href: p.repoUrl, label: `${p.name} (${p.platform})`, external: true })),
          ]}
        />
      </Sec>
    </RedesignPage>
  );
}
