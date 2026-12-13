import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Hero, Notes, RedesignPage, Sec } from "@/components/redesign/Page";
import { HoldConfirm } from "@/components/home/LandingControls";
import { ScopedMessages } from "@/components/i18n/ScopedMessages";
import { SafetySection } from "@/components/sections/SafetySection";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return pageMeta({ locale, path: "/safety", id: "safety" });
}

export default async function SafetyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("body.safety");
  const tp = await getTranslations("pages");
  return (
    <RedesignPage>
      <Hero title={tp("safetyTitle")} lede={tp("safetyLead")} solo />

      <Sec id="principles" title={t("hReadOnly")}>
        <Notes
          items={[
            { h: t("hReadOnly"), p: t("pReadOnly") },
            { h: t("hChanges"), p: t("pChanges") },
            { h: t("hHv"), p: t("pHv") },
            { h: t("hNoSubstitute"), p: t("pNoSubstitute") },
            { h: t("hUnverified"), p: t("pUnverified") },
          ]}
        />
        <ScopedMessages namespaces={["landing.safety"]}>
          <HoldConfirm />
        </ScopedMessages>
      </Sec>

      <Sec id="summary">
        <SafetySection />
      </Sec>
    </RedesignPage>
  );
}
