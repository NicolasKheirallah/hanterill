import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { pageMeta } from "@/lib/seo";
import { Link } from "@/i18n/navigation";
import { Hero, RedesignPage, Sec } from "@/components/redesign/Page";
import { DiagnosticWorkbench } from "@/components/sandbox/DiagnosticWorkbench";
import { ScopedMessages } from "@/components/i18n/ScopedMessages";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return pageMeta({ locale, path: "/sandbox", id: "sandbox" });
}

export default async function SandboxPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("sandboxPage");

  return (
    <RedesignPage>
      <Hero title={t("title")} lede={t("lede")} tagline={t.raw("tagline") as string[]}>
        <ScopedMessages namespaces={["sandboxPage", "landing.safety"]}>
          <DiagnosticWorkbench />
        </ScopedMessages>
      </Hero>

      <Sec id="next">
        <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
          <Link className="btn primary" href="/download">{t("ctaDownload")}</Link>
          <Link className="btn secondary" href="/network">{t("ctaNetwork")}</Link>
        </div>
      </Sec>
    </RedesignPage>
  );
}
