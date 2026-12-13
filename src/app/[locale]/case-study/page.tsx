import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SessionSimulator } from "@/components/product/SessionSimulator";
import { ScopedMessages } from "@/components/i18n/ScopedMessages";
import { StepRail } from "@/components/redesign/fx";
import { Hero, MoreLinks, RedesignPage, Sec } from "@/components/redesign/Page";

const STEPS = ["arrival", "scan", "codes", "freeze", "battery", "verdict", "after"] as const;
// Status words from the sample: active is a fault now, pending waits, stored is history.
const CODES = [["becm", "part"], ["ccm", "fault"], ["tcam", "test"]] as const;
const FIELDS = [
  ["vehicle", "vehicle"],
  ["odometer", "odometer"],
  ["packsoc", "packSoc"],
  ["soh", "soh"],
  ["spread", "spread"],
  ["temp", "temp"],
] as const;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return pageMeta({ locale, path: "/case-study", id: "caseStudy" });
}

export default async function CaseStudyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("caseStudy");
  const tp = await getTranslations("pages");
  return (
    <RedesignPage className="cs">
      <Hero title={tp("caseStudyTitle")} lede={tp("caseStudyLead")} tagline={[t("disclaimer")]} solo />
      <Sec id="play">
        <div className="cs-sim rv">
          <ScopedMessages namespaces={["session", "demo", "common"]}>
            <SessionSimulator />
          </ScopedMessages>
        </div>
      </Sec>
      <Sec id="session" title={t("title")} lead={t("lead")}>
        <div className="cs-grid">
          <StepRail>
            {STEPS.map((s, k) => (
              <li key={s}>
                <span className="i">{k + 1}</span>
                <h3>{t(`steps.${s}.title`)}</h3>
                <p>{t(`steps.${s}.body`)}</p>
              </li>
            ))}
          </StepRail>
          <aside className="cs-readout">
            <p className="label">{t("readout")}</p>
            <ul className="kv">
              {FIELDS.map(([k, v]) => (
                <li key={k}><span className="k">{t(`fields.${k}`)}</span><span className="val">{t(v)}</span></li>
              ))}
            </ul>
            <p className="label" style={{ marginTop: 28 }}>{t("codesFound")}</p>
            <ul className="kv">
              {CODES.map(([c, tone]) => (
                <li key={c}>
                  <span className="mono">{t(`codes.${c}.id`)}</span>
                  <span className={`status ${tone}`}><i />{t(`codes.${c}.status`)}</span>
                </li>
              ))}
            </ul>
            <p className="small muted" style={{ marginTop: 20 }}>{t("disclaimer")}</p>
          </aside>
        </div>
        <MoreLinks links={[{ href: "/features/sessions-and-evidence", label: t("more") }]} />
      </Sec>
    </RedesignPage>
  );
}
