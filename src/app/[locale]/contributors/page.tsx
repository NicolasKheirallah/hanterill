import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { pageMeta } from "@/lib/seo";
import { site } from "@/lib/site";
import { Hero, Ledger, MoreLinks, RedesignPage, Sec } from "@/components/redesign/Page";
import { ContributorsSection } from "@/components/about/ContributorsSection";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return pageMeta({ locale, path: "/contributors", id: "contributors" });
}

export default async function ContributorsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("contributorsPage");
  const ways = t.raw("ways") as { n: string; m: string; d: string }[];

  return (
    <RedesignPage>
      <Hero title={t("title")} lede={t("lede")} tagline={t.raw("tagline") as string[]}>
        <ContributorsSection />
      </Hero>

      <Sec id="ways" title={t("waysTitle")} lead={t("waysLead")}>
        <Ledger one rows={ways} />
        <MoreLinks
          links={[
            { href: site.repoUrl, label: t("ctaRepo"), external: true },
            { href: "/roadmap", label: t("ctaRoadmap") },
            { href: "/projects", label: t("ctaProjects") },
          ]}
        />
      </Sec>
    </RedesignPage>
  );
}
