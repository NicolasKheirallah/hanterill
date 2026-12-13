import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { pageMeta } from "@/lib/seo";
import { Link } from "@/i18n/navigation";
import { FEATURES, Hero, RedesignPage, Sec, stagger } from "@/components/redesign/Page";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return pageMeta({ locale, path: "/features/walkthrough", id: "walkthrough" });
}

export default async function WalkthroughPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const tf = await getTranslations("featurePages.walkthrough");
  const tp = await getTranslations("pages");
  const tNav = await getTranslations("featureNav");
  const tHub = await getTranslations("features.hub");
  return (
    <RedesignPage className="wt">
      <Hero
        crumbs={[{ href: "/features", label: tNav("crumbFeatures") }, { label: tHub("walkthrough.title") }]}
        title={tp("walkthroughTitle")}
        lede={tp("walkthroughLead")}
        solo
      />
      <Sec id="features" title={tf("indexTitle")} lead={tf("indexLead")}>
        <ol className="wt-index">
          {FEATURES.filter((f) => f.key !== "walkthrough").map((f, k) => (
            <li key={f.href} className="rv" style={stagger(k % 3)}>
              <Link href={f.href}>
                <span className="i">{k + 1}</span>
                <span className="t">{tHub(`${f.key}.title`)}</span>
                <span className="d">{tHub(`${f.key}.body`)}</span>
                <span className="go">{tf("open")} <span aria-hidden>→</span></span>
              </Link>
            </li>
          ))}
        </ol>
      </Sec>
    </RedesignPage>
  );
}
