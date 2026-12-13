import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import {
  docGroups,
  docSummary,
  docTitle,
  docs,
  getDocSafetyClass,
} from "@/lib/docs";
import { docTasks } from "@/lib/task-routes";
import { pageMeta } from "@/lib/seo";
import {
  DocsHubSearchBar,
  DocsIndexCatalogue,
  type HubDocRow,
} from "@/components/docs/DocsHubClient";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return pageMeta({ locale, path: "/docs", id: "docs" });
}

const FIRST_PATH = [
  { key: "install", href: "/docs/installation" },
  { key: "connect", href: "/docs/connection" },
  { key: "session", href: "/docs/getting-started" },
  { key: "results", href: "/docs/reading-results" },
] as const;

export default async function DocsIndex({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("docs");

  const rows: HubDocRow[] = docs.map((d) => ({
    slug: d.slug,
    title: docTitle(d, locale),
    summary: docSummary(d, locale),
    group: d.group,
    safety: getDocSafetyClass(d.slug),
  }));

  const safetyWord = (slug: string) => {
    const s = getDocSafetyClass(slug);
    return s === "writes" ? ["test", t("writesVehicle")] : s === "high-voltage" ? ["fault", t("highVoltage")] : ["ok", t("readOnly")];
  };

  return (
    <div className="hx dh">
      <p className="dh-eyebrow">{t("eyebrow")}</p>
      <h1 className="hx-docs-h1">{t("title")}</h1>
      <p className="hx-docs-lede">{t("lead")}</p>

      <DocsHubSearchBar />

      {/* First-time path */}
      <section className="dh-sec" aria-labelledby="docs-first-path">
        <div className="dh-head">
          <h2 id="docs-first-path">{t("firstPathTitle")}</h2>
        </div>
        <ol className="dh-path">
          {FIRST_PATH.map((step, i) => (
            <li key={step.key}>
              <Link href={step.href}>
                <span className="n">{i + 1}</span>
                <span className="t">
                  {t(`firstPathSteps.${step.key}.title`)} <span aria-hidden>→</span>
                </span>
                <span className="d">{t(`firstPathSteps.${step.key}.desc`)}</span>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      {/* Start from a task */}
      <section className="dh-sec" aria-labelledby="docs-tasks-heading">
        <div className="dh-head">
          <h2 id="docs-tasks-heading">{t("tasks.title")}</h2>
        </div>
        <ul className="dh-tasks">
          {docTasks.map((task) => {
            const [tone, word] = safetyWord(task.href.replace(/^\/docs\//, ""));
            return (
              <li key={task.href}>
                <Link href={task.href}>
                  <span className="t">
                    {t(`tasks.${task.key}.title`)} <span aria-hidden>→</span>
                  </span>
                  <span className="d">{t(`tasks.${task.key}.body`)}</span>
                  <span className={`status ${tone}`}>
                    <i aria-hidden />
                    {word}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <DocsIndexCatalogue rows={rows} groups={docGroups} />
    </div>
  );
}
