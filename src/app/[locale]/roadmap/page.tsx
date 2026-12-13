import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { pageMeta } from "@/lib/seo";
import { platformMeta, type Platform } from "@/lib/vehicles";
import { Hero, Ledger, MoreLinks, RedesignPage, Sec } from "@/components/redesign/Page";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return pageMeta({ locale, path: "/roadmap", id: "roadmap" });
}

const ORDER: Platform[] = ["CMA", "SPA", "SEA", "SPA2"];

export default async function RoadmapPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("roadmapPage");
  const tp = await getTranslations("platforms");
  const steps = t.raw("contribSteps") as { n: string; m: string; d: string }[];

  return (
    <RedesignPage>
      <Hero title={t("title")} lede={t("lede")} tagline={t.raw("tagline") as string[]} solo />

      <Sec id="platforms" title={t("platformsTitle")} lead={t("platformsLead")}>
        <Ledger
          rows={ORDER.map((id) => {
            const p = platformMeta[id];
            const tested = p.testedAgainst.length
              ? `${t("testedPrefix")} ${p.testedAgainst.join(", ")}`
              : t("notTested");
            return {
              n: p.label,
              m: tp(`status.${p.status}`),
              d: (
                <>
                  <span>{tp(`blurbs.${id}`)}</span>
                  <span style={{ display: "block", marginTop: 6, fontSize: 13.5 }}>{tested}</span>
                </>
              ),
            };
          })}
        />
      </Sec>

      <Sec id="contribute" title={t("contribTitle")} lead={t("contribLead")}>
        <Ledger one rows={steps} />
        <MoreLinks
          links={[
            { href: "/vehicles", label: t("linkVehicles") },
            { href: "/adapters", label: t("linkAdapters") },
          ]}
        />
      </Sec>
    </RedesignPage>
  );
}
