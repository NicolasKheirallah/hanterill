"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Search, X } from "lucide-react";
import { ChoiceRow } from "@/components/redesign/fx";
import { Link } from "@/i18n/navigation";
import { useCommandPalette } from "@/components/command/SiteCommand";
import type { DocGroup, DocSafetyClass } from "@/lib/docs";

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
    <div className="dh-search">
      <button type="button" className="dh-search-btn" onClick={() => cmd?.open()}>
        <Search className="ico" strokeWidth={1.75} aria-hidden />
        <span className="ph">{t("searchPlaceholder")}</span>
        <kbd>⌘K</kbd>
      </button>
      <div className="dh-chips">
        <span className="label">{t("quickLookupsLabel")}</span>
        {QUICK_LOOKUPS.map((chip) => (
          <button key={chip.key} type="button" onClick={() => cmd?.open(chip.query)}>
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
      return r.title.toLowerCase().includes(q) || r.summary.toLowerCase().includes(q) || r.slug.toLowerCase().includes(q);
    });
  }, [rows, selectedGroup, query]);

  const visibleGroups =
    selectedGroup === "all" ? groups.filter((g) => filtered.some((r) => r.group === g)) : [selectedGroup];

  return (
    <section className="dh-sec" aria-labelledby="docs-catalogue-heading">
      <div className="dh-head">
        <h2 id="docs-catalogue-heading">{t("allDocs")}</h2>
        <span className="label">{t("showingDocs", { shown: filtered.length, total: rows.length })}</span>
      </div>

      <div className="dh-tools">
        <ChoiceRow
          label={t("allDocs")}
          value={selectedGroup}
          onChange={setSelectedGroup}
          options={[
            { id: "all" as const, label: `${t("allGroups")} ${counts.all}` },
            ...groups.map((g) => ({ id: g, label: `${t(`groups.${g}`)} ${counts[g]}` })),
          ]}
        />
        <div className="dh-filter">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("filterDocsPlaceholder")}
            aria-label={t("filterDocsPlaceholder")}
          />
          {query ? (
            <button type="button" onClick={() => setQuery("")} aria-label={t("filterDocsClear")}>
              <X className="ico" strokeWidth={1.75} />
            </button>
          ) : null}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="dh-empty">{t("noResults")}</p>
      ) : (
        visibleGroups.map((group) => {
          const groupRows = filtered.filter((r) => r.group === group);
          if (!groupRows.length) return null;
          return (
            <div key={group} className="dh-group">
              <h3>
                <span>{t(`groups.${group}`)}</span>
                <span>{groupRows.length}</span>
              </h3>
              <ul className="dh-rows">
                {groupRows.map((d) => (
                  <li key={d.slug}>
                    <Link href={`/docs/${d.slug}`}>
                      <span className="t">
                        {d.title}
                        {d.safety === "writes" ? (
                          <span className="status test"><i aria-hidden />{t("writesVehicle")}</span>
                        ) : d.safety === "high-voltage" ? (
                          <span className="status fault"><i aria-hidden />{t("highVoltage")}</span>
                        ) : null}
                      </span>
                      <span className="d">{d.summary}</span>
                      <span className="go" aria-hidden>→</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          );
        })
      )}
    </section>
  );
}
