import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { pageMeta } from "@/lib/seo";
import { Hero, MoreLinks, RedesignPage, Sec } from "@/components/redesign/Page";
import { DtcExplorer } from "@/components/dtc/DtcExplorer";
import { ScopedMessages } from "@/components/i18n/ScopedMessages";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return pageMeta({ locale, path: "/dtc", id: "dtc" });
}

export default async function DtcPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("dtcPage");

  return (
    <RedesignPage>
      <Hero title={t("title")} lede={t("lede")} tagline={t.raw("tagline") as string[]}>
        <ScopedMessages namespaces={["dtcPage"]}>
          <DtcExplorer />
        </ScopedMessages>
      </Hero>

      <Sec id="docs">
        <MoreLinks links={[{ href: "/docs/dtc-scanning", label: t("docsLink") }]} />
      </Sec>
    </RedesignPage>
  );
}
