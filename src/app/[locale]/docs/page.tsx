import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { ArrowRight } from "lucide-react";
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

  return (
    <div className="max-w-[920px]">
      {/* Spec-sheet Hub Hero */}
      <p className="text-[12.5px] font-medium text-text-muted">{t("eyebrow")}</p>
      <h1 className="hx-docs-h1 mt-3">{t("title")}</h1>
      <p className="hx-docs-lede mt-4">{t("lead")}</p>

      <DocsHubSearchBar />

      {/* 01 -> 04 First-Time Path */}
      <section className="mt-14" aria-labelledby="docs-first-path">
        <div className="flex items-baseline justify-between border-b border-text-primary pb-3">
          <h2
            id="docs-first-path"
            className="text-[length:var(--text-title)] font-normal tracking-[var(--track-display)] text-text-primary"
          >
            {t("firstPathTitle")}
          </h2>
          <span className="font-mono text-[12px] tabular-nums text-text-muted">01 - 04</span>
        </div>

        <ol className="grid grid-cols-1 divide-y divide-line border-b border-line sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4">
          {FIRST_PATH.map((step, i) => (
            <li
              key={step.key}
              className="border-line sm:border-r sm:last:border-r-0 lg:border-b-0"
            >
              <Link
                href={step.href}
                className="group flex h-full flex-col justify-between p-5 transition-colors hover:bg-bg-secondary"
              >
                <div>
                  <span className="font-mono text-[26px] leading-none tracking-[-0.03em] tabular-nums text-text-muted transition-colors group-hover:text-text-primary">
                    {t(`firstPathSteps.${step.key}.num`)}
                  </span>
                  <h3 className="mt-4 flex items-center justify-between gap-2 text-[15.5px] font-medium text-text-primary">
                    <span>{t(`firstPathSteps.${step.key}.title`)}</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 shrink-0 text-text-muted transition-transform duration-150 group-hover:translate-x-1 group-hover:text-text-primary"
                      strokeWidth={1.75}
                      aria-hidden
                    />
                  </h3>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-text-muted">
                    {t(`firstPathSteps.${step.key}.desc`)}
                  </p>
                </div>
                <span className="mt-4 block h-[2px] w-6 bg-line-strong transition-all duration-150 group-hover:w-12 group-hover:bg-text-primary" />
                <span className="sr-only">{i + 1}</span>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      {/* Start from a task */}
      <section className="mt-14" aria-labelledby="docs-tasks-heading">
        <h2
          id="docs-tasks-heading"
          className="text-[length:var(--text-title)] font-normal tracking-[var(--track-display)] text-text-primary"
        >
          {t("tasks.title")}
        </h2>
        <ul className="mt-5 grid gap-px border border-line bg-line sm:grid-cols-2">
          {docTasks.map((task) => {
            const slug = task.href.replace(/^\/docs\//, "");
            const safety = getDocSafetyClass(slug);
            return (
              <li key={task.href} className="bg-surface">
                <Link
                  href={task.href}
                  className="group flex h-full flex-col justify-between p-6 transition-colors hover:bg-bg-secondary"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[16px] font-medium tracking-tight text-text-primary">
                        {t(`tasks.${task.key}.title`)}
                      </span>
                      <ArrowRight
                        className="h-4 w-4 shrink-0 text-text-muted transition-transform duration-150 group-hover:translate-x-1 group-hover:text-text-primary"
                        strokeWidth={1.75}
                        aria-hidden
                      />
                    </div>
                    <p className="mt-2 text-[14px] leading-relaxed text-text-muted">
                      {t(`tasks.${task.key}.body`)}
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-line flex items-center justify-between font-mono text-[11.5px] text-text-muted">
                    <span>
                      {safety === "writes"
                        ? t("writesVehicle")
                        : safety === "high-voltage"
                          ? t("highVoltage")
                          : t("readOnly")}
                    </span>
                    <span
                      className={
                        safety === "writes"
                          ? "h-1.5 w-1.5 bg-status-warning"
                          : safety === "high-voltage"
                            ? "h-1.5 w-1.5 bg-status-error"
                            : "h-1.5 w-1.5 bg-status-ok"
                      }
                      aria-hidden
                    />
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Filterable 38-doc reference catalogue */}
      <DocsIndexCatalogue rows={rows} groups={docGroups} />
    </div>
  );
}
