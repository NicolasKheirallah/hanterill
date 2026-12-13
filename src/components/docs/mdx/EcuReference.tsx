"use client";

import { Fragment, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowUpDown, Check, ChevronRight, Copy, X } from "lucide-react";
import { ecus, type Ecu } from "@/lib/ecus";
import { cn } from "@/lib/cn";

type DomainFilter = "all" | Ecu["domain"];
type SortKey = "code" | "address" | "name" | "domain";

const DOMAINS: DomainFilter[] = ["all", "gateway", "energy", "chassis", "cabin"];

/**
 * Interactive CMA ECU catalogue straight from src/lib/ecus.ts.
 * For full/domain views (> 6 rows), provides instant search, domain tabs,
 * DTC-only toggle, sortable headers, and expandable rows with one-click copy.
 */
export function EcuReference({
  domain,
  codes,
  caption,
}: {
  domain?: Ecu["domain"];
  codes?: string[];
  caption?: string;
}) {
  const t = useTranslations("docs");
  const baseRows = useMemo(() => {
    const want = codes?.map((c) => c.toUpperCase());
    return ecus.filter((e) => {
      if (want) return want.includes(e.code);
      if (domain) return e.domain === domain;
      return true;
    });
  }, [codes, domain]);

  const interactive = !codes && baseRows.length > 6;

  const [query, setQuery] = useState("");
  const [selectedDomain, setSelectedDomain] = useState<DomainFilter>(domain ?? "all");
  const [dtcOnly, setDtcOnly] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>("address");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const domainCounts = useMemo(() => {
    const counts: Record<DomainFilter, number> = {
      all: baseRows.length,
      gateway: 0,
      energy: 0,
      chassis: 0,
      cabin: 0,
    };
    for (const r of baseRows) counts[r.domain]++;
    return counts;
  }, [baseRows]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = baseRows.filter((e) => {
      if (interactive && selectedDomain !== "all" && e.domain !== selectedDomain) return false;
      if (interactive && dtcOnly && !e.dtc) return false;
      if (!q) return true;
      return (
        e.code.toLowerCase().includes(q) ||
        e.name.toLowerCase().includes(q) ||
        e.address.toLowerCase().includes(q) ||
        (e.partNumber ?? "").toLowerCase().includes(q)
      );
    });

    if (!interactive) return filtered;

    return [...filtered].sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      const cmp = av.localeCompare(bv, undefined, { numeric: true });
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [baseRows, interactive, selectedDomain, dtcOnly, query, sortKey, sortDir]);

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setSortDir("asc");
    }
  }

  function copyValue(key: string, value: string) {
    navigator.clipboard
      ?.writeText(value)
      .then(() => {
        setCopiedKey(key);
        window.setTimeout(() => setCopiedKey(null), 1500);
      })
      .catch(() => {
        // clipboard unavailable
      });
  }

  function resetFilters() {
    setQuery("");
    setSelectedDomain(domain ?? "all");
    setDtcOnly(false);
  }

  const hasVariant = rows.some((r) => r.variant);

  return (
    <figure className="my-6">
      {interactive ? (
        <div className="no-print mb-3 space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-[220px] flex-1">
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("ecuFilterPlaceholder")}
                aria-label={t("ecuFilterPlaceholder")}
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

            <label className="inline-flex h-10 cursor-pointer items-center gap-2.5 border border-line-strong px-3 text-[13px] text-text-secondary hover:border-text-primary">
              <input
                type="checkbox"
                checked={dtcOnly}
                onChange={(e) => setDtcOnly(e.target.checked)}
                className="accent-current"
              />
              <span>{t("ecuDtcOnly")}</span>
            </label>
          </div>

          {!domain ? (
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line">
              <div role="tablist" className="flex flex-wrap gap-4">
                {DOMAINS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    role="tab"
                    aria-selected={selectedDomain === d}
                    onClick={() => setSelectedDomain(d)}
                    className={cn(
                      "-mb-px border-b-2 pb-2 text-[13px] font-medium transition-colors",
                      selectedDomain === d
                        ? "border-text-primary text-text-primary"
                        : "border-transparent text-text-muted hover:text-text-primary",
                    )}
                  >
                    {t(`ecuDomains.${d}`)}{" "}
                    <span className="ml-0.5 font-mono text-[11px] tabular-nums text-text-muted">
                      {domainCounts[d]}
                    </span>
                  </button>
                ))}
              </div>
              <span className="pb-2 font-mono text-[11.5px] tabular-nums text-text-muted">
                {t("ecuShowing", { shown: rows.length, total: baseRows.length })}
              </span>
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="overflow-x-auto border-t border-text-primary">
        <table className="w-full border-collapse text-[13.5px]">
          <thead>
            <tr className="border-b border-line-strong text-left text-[12px] text-text-muted">
              {(
                [
                  ["code", t("ecuCols.code")],
                  ["address", t("ecuCols.address")],
                  ["name", t("ecuCols.name")],
                ] as [SortKey, string][]
              ).map(([key, label]) => (
                <th key={key} className="py-2.5 pr-3 font-medium">
                  {interactive ? (
                    <button
                      type="button"
                      onClick={() => toggleSort(key)}
                      className={cn(
                        "inline-flex items-center gap-1 transition-colors hover:text-text-primary",
                        sortKey === key && "text-text-primary",
                      )}
                    >
                      <span>{label}</span>
                      <ArrowUpDown className="h-3 w-3 opacity-60" strokeWidth={1.75} aria-hidden />
                    </button>
                  ) : (
                    label
                  )}
                </th>
              ))}
              <th className="hidden py-2.5 pr-3 font-medium sm:table-cell">
                {t("ecuCols.partNumber")}
              </th>
              <th className="hidden py-2.5 pr-3 font-medium md:table-cell">
                {t("ecuCols.domain")}
              </th>
              <th className="py-2.5 pr-3 font-medium">{t("ecuCols.dtc")}</th>
              <th className="w-6 py-2.5" aria-hidden />
            </tr>
          </thead>

          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-6 text-[13.5px] text-text-muted">
                  <span>{t("ecuNoMatches")} </span>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="underline underline-offset-2 text-text-primary"
                  >
                    {t("ecuResetFilters")}
                  </button>
                </td>
              </tr>
            ) : (
              rows.map((e) => {
                const isOpen = expanded === e.code;
                return (
                  <Fragment key={e.code}>
                    <tr
                      onClick={() => setExpanded(isOpen ? null : e.code)}
                      className={cn(
                        "cursor-pointer border-b border-line transition-colors hover:bg-bg-secondary",
                        isOpen && "border-b-transparent bg-bg-secondary",
                        e.variant && "text-text-muted",
                      )}
                    >
                      <td className="py-2.5 pr-3 font-mono font-medium text-text-primary">
                        {e.code}
                        {e.variant ? (
                          <span className="ml-1.5 border border-line-strong px-1 font-sans text-[10.5px] font-normal text-text-muted">
                            {t("ecuReferenceTag")}
                          </span>
                        ) : null}
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-[13px] text-text-secondary">
                        {e.address}
                      </td>
                      <td className="py-2.5 pr-3 text-text-secondary">{e.name}</td>
                      <td className="hidden py-2.5 pr-3 font-mono text-[12.5px] text-text-muted sm:table-cell">
                        {e.partNumber ?? t("ecuNotListed")}
                      </td>
                      <td className="hidden py-2.5 pr-3 text-text-muted md:table-cell">
                        {t(`ecuDomains.${e.domain}`)}
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-[12.5px]">
                        <span className={e.dtc ? "text-text-primary" : "text-text-muted"}>
                          {e.dtc ? t("ecuYes") : t("ecuNo")}
                        </span>
                      </td>
                      <td className="py-2.5 text-right text-text-muted">
                        <ChevronRight
                          className={cn(
                            "inline h-3.5 w-3.5 transition-transform duration-150",
                            isOpen && "rotate-90 text-text-primary",
                          )}
                          strokeWidth={1.75}
                          aria-hidden
                        />
                      </td>
                    </tr>

                    {isOpen ? (
                      <tr className="border-b border-line bg-bg-secondary">
                        <td colSpan={7} className="px-3 pb-4 pt-1">
                          <div className="grid grid-cols-2 gap-3 border-t border-line pt-3 text-[13px] sm:grid-cols-4">
                            <div>
                              <span className="block text-[11.5px] text-text-muted">
                                {t("ecuCols.address")}
                              </span>
                              <span className="font-mono text-text-primary">{e.address}</span>
                            </div>
                            <div>
                              <span className="block text-[11.5px] text-text-muted">
                                {t("ecuCols.partNumber")}
                              </span>
                              <span className="font-mono text-text-primary">
                                {e.partNumber ?? t("ecuNotListed")}
                              </span>
                            </div>
                            <div>
                              <span className="block text-[11.5px] text-text-muted">
                                {t("ecuCols.uds")}
                              </span>
                              <span className="font-mono text-text-primary">
                                {e.diagnostic ? t("ecuYes") : t("ecuNo")}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={(ev) => {
                                  ev.stopPropagation();
                                  copyValue(`${e.code}-addr`, e.address);
                                }}
                                className="inline-flex h-8 items-center gap-1.5 border border-line-strong bg-surface px-2.5 font-mono text-[11.5px] text-text-primary hover:border-text-primary"
                              >
                                {copiedKey === `${e.code}-addr` ? (
                                  <Check className="h-3 w-3 text-status-ok" strokeWidth={2} />
                                ) : (
                                  <Copy className="h-3 w-3" strokeWidth={1.75} />
                                )}
                                <span>{t("ecuCopyAddress")}</span>
                              </button>
                              {e.partNumber ? (
                                <button
                                  type="button"
                                  onClick={(ev) => {
                                    ev.stopPropagation();
                                    copyValue(`${e.code}-pn`, e.partNumber!);
                                  }}
                                  className="inline-flex h-8 items-center gap-1.5 border border-line-strong bg-surface px-2.5 font-mono text-[11.5px] text-text-primary hover:border-text-primary"
                                >
                                  {copiedKey === `${e.code}-pn` ? (
                                    <Check className="h-3 w-3 text-status-ok" strokeWidth={2} />
                                  ) : (
                                    <Copy className="h-3 w-3" strokeWidth={1.75} />
                                  )}
                                  <span>{t("ecuCopyPart")}</span>
                                </button>
                              ) : null}
                            </div>
                          </div>
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {hasVariant ? (
        <p className="mt-2 text-[12px] text-text-muted">{t("ecuReferenceLegend")}</p>
      ) : null}
      {caption ? <figcaption className="mt-2 text-[12px] text-text-muted">{caption}</figcaption> : null}
    </figure>
  );
}
