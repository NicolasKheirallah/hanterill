import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Hero, Notes, RedesignPage, Sec, stagger } from "@/components/redesign/Page";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return pageMeta({ locale, path: "/privacy", id: "privacy" });
}

export default async function PrivacyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("body.privacy");
  const tp = await getTranslations("pages");
  const tl = await getTranslations("landing.privacy");
  const stays = t.raw("stays") as string[];
  const never = t.raw("never") as string[];

  return (
    <RedesignPage>
      <Hero title={tp("privacyTitle")} lede={tp("privacyLead")} solo />

      <Sec id="boundary" title={t("hStays")}>
        <div
          className="rv"
          style={{
            display: "grid",
            gridTemplateColumns: "auto 1fr auto",
            alignItems: "center",
            gap: 20,
            padding: "28px 0",
            borderTop: "1px solid var(--ink)",
            borderBottom: "1px solid var(--hair)",
            marginBottom: 48,
          }}
        >
          <span>{tl("car")}</span>
          <span className="anim-wire" style={{ height: 1, background: "var(--ink)", display: "block" }} aria-hidden />
          <span>{tl("computer")}</span>
        </div>

        <div className="pg-notes">
          <div className="rv" style={stagger(0)}>
            <h3>{t("hStays")}</h3>
            <ul className="kv" style={{ marginTop: 16 }}>
              {stays.map((line) => (
                <li key={line}>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rv" style={stagger(1)}>
            <h3>{t("hNever")}</h3>
            <ul className="kv" style={{ marginTop: 16 }}>
              {never.map((line) => (
                <li key={line}>
                  <span>{line}</span>
                  <span className="val muted">{tl("none")}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Sec>

      <Sec id="details" title={t("hVin")}>
        <Notes
          items={[
            { h: t("hVin"), p: t("pVin") },
            { h: t("hNetwork"), p: t("pNetwork") },
            { h: t("hNoSub"), p: t("pNoSub") },
          ]}
        />
      </Sec>
    </RedesignPage>
  );
}
