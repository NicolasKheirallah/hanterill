import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { pageMeta } from "@/lib/seo";
import { Hero, MoreLinks, RedesignPage, Sec } from "@/components/redesign/Page";
import { AdapterConfigurator } from "@/components/adapters/AdapterConfigurator";
import { ScopedMessages } from "@/components/i18n/ScopedMessages";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return pageMeta({ locale, path: "/adapters", id: "adapters" });
}

export default async function AdaptersPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("adaptersPage");

  return (
    <RedesignPage>
      <Hero
        title={t("title")}
        lede={t("lede")}
        tagline={t.raw("tagline") as string[]}
      >
        <ScopedMessages namespaces={["adaptersPage"]}>
          <AdapterConfigurator />
        </ScopedMessages>
      </Hero>

      <Sec id="links">
        <MoreLinks
          links={[
            { href: "/troubleshooting", label: t("linkTroubleshoot") },
            { href: "/docs/hardware-and-adapters", label: t("linkDocs") },
            { href: "/vehicles", label: t("linkVehicles") },
          ]}
        />
      </Sec>
    </RedesignPage>
  );
}
