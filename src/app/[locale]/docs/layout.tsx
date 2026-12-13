import { setRequestLocale, getTranslations } from "next-intl/server";
import { DocsSidebar, type DocsNavItem } from "@/components/docs/DocsSidebar";
import { DocsMobileSheet } from "@/components/docs/DocsMobileSheet";
import { CommandTrigger } from "@/components/command/SiteCommand";
import { docs, docTitle, getDocSafetyClass } from "@/lib/docs";
import { getLatestRelease } from "@/lib/github";
import "@/components/docs/docs.css";

export default async function DocsLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, release] = await Promise.all([getTranslations("docs"), getLatestRelease()]);
  const navItems: DocsNavItem[] = docs.map((d) => ({
    slug: d.slug,
    group: d.group,
    title: docTitle(d, locale),
    writes: getDocSafetyClass(d.slug) === "writes",
  }));

  return (
    <div className="hx-docs border-t border-line">
      <div className="docs-progress" aria-hidden />
      <DocsMobileSheet items={navItems} />

      <div className="hx-docs-shell">
        <aside className="hx-docs-side no-print" aria-label={t("eyebrow")}>
          <div className="mb-6">
            <CommandTrigger />
          </div>
          <DocsSidebar items={navItems} />
          <p className="mt-8 border-t border-line pt-3 font-mono text-[11.5px] tabular-nums text-text-muted">
            {t("versionStamp")} {release?.version ?? t("versionUnknown")}
          </p>
        </aside>

        <div className="hx-docs-main">{children}</div>
      </div>
    </div>
  );
}
