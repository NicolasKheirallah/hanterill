import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Hero, RedesignPage, Sec } from "@/components/redesign/Page";
import { FeatureFilterHub, type HubItem } from "@/components/features/FeatureFilterHub";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return pageMeta({ locale, path: "/features", id: "features" });
}

const HUB_META = [
  { key: "battery", href: "/features/battery-health", tag: "108 CELLS", roles: ["owner", "buyer", "tech"] as ("owner" | "buyer" | "tech")[] },
  { key: "diagnostics", href: "/features/vehicle-diagnostics", tag: "UDS 0x19", roles: ["owner", "buyer", "tech"] as ("owner" | "buyer" | "tech")[] },
  { key: "live", href: "/features/live-data", tag: "LIVE 4 HZ", roles: ["owner", "tech"] as ("owner" | "buyer" | "tech")[] },
  { key: "systems", href: "/features/system-telemetry", tag: "12 V / HV", roles: ["owner", "buyer", "tech"] as ("owner" | "buyer" | "tech")[] },
  { key: "reports", href: "/features/inspection-reports", tag: "PPI REPORT", roles: ["buyer", "owner"] as ("owner" | "buyer" | "tech")[] },
  { key: "sessions", href: "/features/sessions-and-evidence", tag: "LOCAL LOG", roles: ["tech", "buyer"] as ("owner" | "buyer" | "tech")[] },
  { key: "service", href: "/features/service-functions", tag: "HOLD 1.1S", roles: ["tech", "owner"] as ("owner" | "buyer" | "tech")[] },
  { key: "walkthrough", href: "/features/walkthrough", tag: "GUIDE", roles: ["owner", "buyer"] as ("owner" | "buyer" | "tech")[] },
  { key: "caseStudy", href: "/case-study", tag: "SESSION", roles: ["buyer", "tech"] as ("owner" | "buyer" | "tech")[] },
] as const;

export default async function FeaturesIndex({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("features.hub");
  const tp = await getTranslations("pages");

  const items: HubItem[] = HUB_META.map((m) => ({
    href: m.href,
    title: t(`${m.key}.title`),
    body: t(`${m.key}.body`),
    tag: m.tag,
    roles: [...m.roles],
  }));

  return (
    <RedesignPage>
      <Hero title={tp("featuresTitle")} lede={tp("featuresLead")}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
          <Link className="btn primary" href="/sandbox">Web Workbench</Link>
          <Link className="btn secondary" href="/inspect">Pre-purchase inspection</Link>
          <Link className="btn secondary" href="/network">CMA Network Explorer</Link>
          <Link className="btn secondary" href="/dtc">Fault code explorer</Link>
        </div>
      </Hero>
      <Sec id="index">
        <FeatureFilterHub items={items} />
      </Sec>
    </RedesignPage>
  );
}
