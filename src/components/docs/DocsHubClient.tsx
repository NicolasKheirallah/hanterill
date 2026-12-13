"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowRight, Search, X } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { useCommandPalette } from "@/components/command/SiteCommand";
import type { DocGroup, DocSafetyClass } from "@/lib/docs";
import { cn } from "@/lib/cn";

export type HubDocRow = {
  slug: string;
  title: string;
  summary: string;
  group: DocGroup;
  safety: DocSafetyClass;
};

const QUICK_LOOKUPS = [
  { key: "enet", query: "ENET" },
  { key: "becm", query: "BECM" },
  { key: "soh", query: "0x496D" },
  { key: "dtc", query: "DTC" },
  { key: "ecus", query: "ECU" },
] as const;

export function DocsHubSearchBar() {
  const t = useTranslations("docs");
  const cmd = useCommandPalette();

  return (
    <div className="mt-7">
      <button
        type="button"
        onClick={() => cmd?.open()}
        className="flex min-h-12 w-full items-center gap-3 border border-text-primary bg-surface px-4 text-left text-[15px] text-text-muted transition-colors hover:bg-bg-secondary hover:text-text-primary"
      >
        <Search className="h-4 w-4 shrink-0 text-text-primary" strokeWidth={1.75} aria-hidden />
        <span className="flex-1 truncate">{t("searchPlaceholder")}</span>
        <kbd className="border border-line-strong px-1.5 py-0.5 font-mono text-[11.5px] text-text-muted">
          ⌘K
        </kbd>
      </button>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-[12px] text-text-muted">{t("quickLookupsLabel")}:</span>
        {QUICK_LOOKUPS.map((chip) => (
          <button
            key={chip.key}
            type="button"
            onClick={() => cmd?.open(chip.query)}
            className="border border-line bg-surface px-2.5 py-1 font-mono text-[12px] text-text-secondary transition-colors hover:border-text-primary hover:bg-bg-secondary hover:text-text-primary"
          >
            {t(`quickLookups.${chip.key}`)}
          </button>
        ))}
      </div>
    </div>
  );
}

export function DocsIndexCatalogue({
  rows,
  groups,
}: {
  rows: HubDocRow[];
  groups: readonly DocGroup[];
}) {
  const t = useTranslations("docs");
  const [selectedGroup, setSelectedGroup] = useState<DocGroup | "all">("all");
  const [query, setQuery] = useState("");

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: rows.length };
    for (const g of groups) map[g] = rows.filter((r) => r.group === g).length;
    return map;
  }, [rows, groups]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (selectedGroup !== "all" && r.group !== selectedGroup) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.summary.toLowerCase().includes(q) ||
        r.slug.toLowerCase().includes(q)
      );
    });
  }, [rows, selectedGroup, query]);

  const visibleGroups =
    selectedGroup === "all"
      ? groups.filter((g) => filtered.some((r) => r.group === g))
      : [selectedGroup];

  return (
    <section className="mt-16" aria-labelledby="docs-catalogue-heading">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-text-primary pb-4">
        <h2
          id="docs-catalogue-heading"
          className="text-[length:var(--text-title)] font-normal tracking-[var(--track-display)] text-text-primary"
        >
          {t("allDocs")}
        </h2>
        <span className="font-mono text-[12px] tabular-nums text-text-muted">
          {t("showingDocs", { shown: filtered.length, total: rows.length })}
        </span>
      </div>

      {/* Group filter tabs + live filter input */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
        <div role="tablist" aria-label={t("allDocs")} className="flex flex-wrap gap-5 border-b border-line">
          <button
            type="button"
            role="tab"
            aria-selected={selectedGroup === "all"}
            onClick={() => setSelectedGroup("all")}
            className={cn(
              "-mb-px border-b-2 pb-2.5 text-[13.5px] font-medium transition-colors",
              selectedGroup === "all"
                ? "border-text-primary text-text-primary"
                : "border-transparent text-text-muted hover:text-text-primary",
            )}
          >
            {t("allGroups")}{" "}
            <span className="ml-1 font-mono text-[11.5px] tabular-nums text-text-muted">
              {counts.all}
            </span>
          </button>
          {groups.map((g) => (
            <button
              key={g}
              type="button"
              role="tab"
              aria-selected={selectedGroup === g}
              onClick={() => setSelectedGroup(g)}
              className={cn(
                "-mb-px border-b-2 pb-2.5 text-[13.5px] font-medium transition-colors",
                selectedGroup === g
                  ? "border-text-primary text-text-primary"
                  : "border-transparent text-text-muted hover:text-text-primary",
              )}
            >
              {t(`groups.${g}`)}{" "}
              <span className="ml-1 font-mono text-[11.5px] tabular-nums text-text-muted">
                {counts[g]}
              </span>
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("filterDocsPlaceholder")}
            aria-label={t("filterDocsPlaceholder")}
            className="h-10 w-full border border-line-strong bg-surface pl-3 pr-9 text-[13.5px] text-text-primary outline-none placeholder:text-text-muted focus:border-text-primary"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label={t("filterDocsClear")}
              className="absolute right-1 top-1 flex h-8 w-8 items-center justify-center text-text-muted hover:text-text-primary"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          ) : null}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-8 border border-line bg-bg-secondary px-5 py-8 text-[14px] text-text-muted">
          {t("noResults")}
        </div>
      ) : (
        <div className="mt-8 space-y-10">
          {visibleGroups.map((group) => {
            const groupRows = filtered.filter((r) => r.group === group);
            if (!groupRows.length) return null;
            return (
              <div key={group}>
                <div className="mb-2 flex items-baseline justify-between">
                  <h3 className="text-[12.5px] font-medium text-text-muted">
                    {t(`groups.${group}`)}
                  </h3>
                  <span className="font-mono text-[11.5px] tabular-nums text-text-muted">
                    {groupRows.length}
                  </span>
                </div>
                <ul className="divide-y divide-line border-y border-line">
                  {groupRows.map((d) => (
                    <li key={d.slug}>
                      <Link
                        href={`/docs/${d.slug}`}
                        className="group grid items-baseline gap-1 py-3.5 transition-colors hover:bg-bg-secondary sm:grid-cols-[minmax(0,1fr)_minmax(0,1.55fr)_auto] sm:gap-6 sm:px-2"
                      >
                        <span className="flex items-center gap-2 text-[15px] font-medium text-text-primary">
                          <span>{d.title}</span>
                          {d.safety === "writes" ? (
                            <span className="border border-status-warning/50 px-1.5 py-0.5 font-mono text-[10.5px] font-normal text-status-warning">
                              {t("writesVehicle")}
                            </span>
                          ) : d.safety === "high-voltage" ? (
                            <span className="border border-status-error/50 px-1.5 py-0.5 font-mono text-[10.5px] font-normal text-status-error">
                              HV
                            </span>
                          ) : null}
                        </span>
                        <span className="text-[13.5px] leading-relaxed text-text-muted">
                          {d.summary}
                        </span>
                        <ArrowRight
                          className="hidden h-4 w-4 text-text-muted transition-transform duration-150 group-hover:translate-x-1 group-hover:text-text-primary sm:block"
                          strokeWidth={1.75}
                          aria-hidden
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
