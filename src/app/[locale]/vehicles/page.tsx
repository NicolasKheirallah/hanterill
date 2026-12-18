import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Hero, MoreLinks, RedesignPage, Sec } from "@/components/redesign/Page";
import { CarChecker, CarMatrix, Mark, ServiceList, TONE } from "@/components/vehicles/vehicles-client";
import { FaqList } from "@/components/home/LandingControls";
import { ScopedMessages } from "@/components/i18n/ScopedMessages";
import type { QA } from "@/components/sections/Faq";
import { platformMeta, platformsInOrder, vehicles, type SupportStatus } from "@/lib/vehicles";
import "@/components/home/landing.css";
import "@/components/vehicles/vehicles-page.css";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return pageMeta({ locale, path: "/vehicles", id: "vehicles" });
}

const LABELS: SupportStatus[] = ["supported", "partial", "testing", "wip", "research", "detection"];

export default async function VehiclesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, tp, tf] = await Promise.all([
    getTranslations("vehiclePage"),
    getTranslations("platforms"),
    getTranslations("faq"),
  ]);
  const compatFaq = tf.raw("compat") as QA[];

  return (
    <ScopedMessages namespaces={["vehiclePage", "platforms"]}>
    <RedesignPage className="vh">
      <Hero title={t("title")} lede={t("lede")}>
        <CarChecker />
      </Hero>

      <Sec id="matrix" title={t("matrixTitle")} lead={t("matrixLead")}>
        <CarMatrix />
      </Sec>

      <Sec id="platforms" title={t("platformsTitle")} lead={t("platformsLead")}>
        <div className="vh-plats rv">
          {platformsInOrder.map((p) => {
            const P = platformMeta[p];
            return (
              <div className="vh-plat" key={p}>
                <p className="nm">{P.label}</p>
                <Mark tone={TONE[P.status]}>{tp(`status.${P.status}`)}</Mark>
                <p>{tp(`blurbs.${p}`)}</p>
                <p className="ta">
                  <b>{tp("testedAgainst")}</b>
                  {P.testedAgainst.length
                    ? P.testedAgainst.map((x, i) => (
                        <span key={x}>
                          {i ? <br /> : null}
                          {x}
                        </span>
                      ))
                    : t("noCarYet")}
                </p>
                <p className="ta">
                  <b>{t("carsOnPage")}</b>
                  {vehicles.filter((v) => v.platform === p).length}
                </p>
              </div>
            );
          })}
        </div>
      </Sec>

      <Sec id="service" title={t("serviceTitle")} lead={t("serviceLead")}>
        <ServiceList />
        <div className="notice warn rv" style={{ marginTop: 28, maxWidth: 760 }}>
          <span className="tag">{t("serviceWarnTag")}</span>
          <span>{tp("serviceModesNote")}</span>
        </div>
        <MoreLinks links={[{ href: "/safety", label: tp("serviceModesSafety") }]} />
      </Sec>

      <Sec id="labels" title={t("labelsTitle")} lead={tp("disclaimer")}>
        <ul className="vh-labels rv">
          {LABELS.map((s) => (
            <li key={s}>
              <Mark tone={TONE[s]}>{tp(`status.${s}`)}</Mark>
              <p>{tp(`statusNotes.${s}`)}</p>
            </li>
          ))}
        </ul>
      </Sec>

      <Sec id="faq" title={t("faqTitle")}>
        <FaqList items={compatFaq} />
      </Sec>
    </RedesignPage>
    </ScopedMessages>
  );
}
