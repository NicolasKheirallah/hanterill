import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Hero, MoreLinks, RedesignPage, Sec } from "@/components/redesign/Page";
import { PlatformExplorer, StatusLegend } from "@/components/vehicles/PlatformExplorer";
import { ScopedMessages } from "@/components/i18n/ScopedMessages";
import { VinChecker } from "@/components/vehicles/VinChecker";
import { ServiceModes } from "@/components/vehicles/ServiceModes";
import { FaqList } from "@/components/home/LandingControls";
import type { QA } from "@/components/sections/Faq";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return pageMeta({ locale, path: "/vehicles", id: "vehicles" });
}

export default async function VehiclesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [tp, tPages, tf] = await Promise.all([
    getTranslations("platforms"),
    getTranslations("pages"),
    getTranslations("faq"),
  ]);
  const compatFaq = tf.raw("compat") as QA[];

  return (
    <RedesignPage>
      <Hero title={tPages("vehiclesTitle")} lede={tPages("vehiclesLead")}>
        <ScopedMessages namespaces={["platforms"]}>
          <PlatformExplorer />
        </ScopedMessages>
      </Hero>

      <Sec id="vin-check">
        <VinChecker />
      </Sec>

      <Sec id="service-modes" title={tp("serviceModesHeading")} lead={tp("serviceModesLead")}>
        <ServiceModes />
        <p className="label rv" style={{ marginTop: 20, maxWidth: "64ch" }}>
          {tp("serviceModesNote")}
        </p>
        <MoreLinks links={[{ href: "/safety", label: tp("serviceModesSafety") }]} />
      </Sec>

      <Sec id="labels" title={tp("labelsHeading")} lead={tp("disclaimer")}>
        <ScopedMessages namespaces={["platforms"]}>
          <StatusLegend />
        </ScopedMessages>
      </Sec>

      <Sec id="faq" title={tf("compatTitle")}>
        <FaqList items={compatFaq} />
      </Sec>
    </RedesignPage>
  );
}
