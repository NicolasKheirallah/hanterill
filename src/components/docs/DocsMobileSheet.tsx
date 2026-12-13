"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronDown, Search, X } from "lucide-react";
import { usePathname } from "@/i18n/navigation";
import { DocsSidebar, type DocsNavItem } from "./DocsSidebar";
import { useCommandPalette } from "@/components/command/SiteCommand";
import { cn } from "@/lib/cn";

type HeadingLink = { id: string; text: string; level: number };

/**
 * Sticky mobile docs context bar + bottom sheet drawer with
 * "All pages" and "On this page" tabs.
 */
export function DocsMobileSheet({ items }: { items: DocsNavItem[] }) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"pages" | "toc">("pages");
  const [headings, setHeadings] = useState<HeadingLink[]>([]);
  const raw = usePathname();
  const pathname = raw.endsWith("/") && raw !== "/" ? raw.slice(0, -1) : raw;
  const t = useTranslations("docs");
  const cmd = useCommandPalette();

  const currentDoc = items.find((d) => `/docs/${d.slug}` === pathname);
  const currentLabel = currentDoc ? currentDoc.title : t("allDocs");

  function openDrawer(initialTab: "pages" | "toc" = "pages") {
    const nodes = Array.from(
      document.querySelectorAll<HTMLHeadingElement>("article h2[id], article h3[id]"),
    );
    const extracted: HeadingLink[] = nodes
      .map((el) => ({
        id: el.id,
        text: (el.textContent ?? "").replace(/#\s*$/, "").trim(),
        level: el.tagName === "H3" ? 3 : 2,
      }))
      .filter((h) => h.id && h.text);
    setHeadings(extracted);
    setTab(initialTab === "toc" && extracted.length === 0 ? "pages" : initialTab);
    setOpen(true);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <div className="hx-docs-mbar no-print">
        <div className="flex items-center justify-between gap-2 px-5">
          <button
            type="button"
            onClick={() => openDrawer("pages")}
            aria-expanded={open}
            className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left text-[13.5px] font-medium text-text-muted"
          >
            <span className="shrink-0">{t("eyebrow")}</span>
            <span aria-hidden className="text-text-muted">
              /
            </span>
            <span className="truncate text-text-primary">{currentLabel}</span>
            <ChevronDown className="ml-auto h-4 w-4 shrink-0 text-text-muted" strokeWidth={1.75} />
          </button>

          <button
            type="button"
            onClick={() => cmd?.open()}
            aria-label={t("search")}
            className="flex min-h-11 shrink-0 items-center gap-1.5 border-l border-line pl-3 text-[13px] font-medium text-text-muted hover:text-text-primary"
          >
            <Search className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
            <span>{t("search").split(" ")[0]}</span>
          </button>
        </div>
      </div>

      {open ? (
        <div className="no-print" role="dialog" aria-modal="true" aria-label={t("allDocs")}>
          <div className="hx-docs-scrim" onClick={() => setOpen(false)} />
          <div className="hx-docs-sheet">
            <div className="flex items-center justify-between border-b border-line px-5">
              <div role="tablist" className="flex gap-5">
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === "pages"}
                  onClick={() => setTab("pages")}
                  className={cn(
                    "-mb-px border-b-2 py-3.5 text-[13px] font-medium transition-colors",
                    tab === "pages"
                      ? "border-text-primary text-text-primary"
                      : "border-transparent text-text-muted hover:text-text-primary",
                  )}
                >
                  {t("mobileAllPages")}
                </button>
                {headings.length > 0 ? (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={tab === "toc"}
                    onClick={() => setTab("toc")}
                    className={cn(
                      "-mb-px border-b-2 py-3.5 text-[13px] font-medium transition-colors",
                      tab === "toc"
                        ? "border-text-primary text-text-primary"
                        : "border-transparent text-text-muted hover:text-text-primary",
                    )}
                  >
                    {t("mobileOnThisPage")}{" "}
                    <span className="ml-1 font-mono text-[11px] tabular-nums text-text-muted">
                      {headings.length}
                    </span>
                  </button>
                ) : null}
              </div>

              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={t("mobileClose")}
                className="flex h-9 w-9 items-center justify-center border border-line text-text-muted hover:border-text-primary hover:text-text-primary"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            <div className="overflow-y-auto px-5 py-4">
              {tab === "toc" && headings.length > 0 ? (
                <ul className="divide-y divide-line">
                  {headings.map((h) => (
                    <li key={h.id}>
                      <a
                        href={`#${h.id}`}
                        onClick={() => setOpen(false)}
                        className={cn(
                          "block py-2.5 text-[14px] text-text-secondary transition-colors hover:text-text-primary",
                          h.level === 3 && "pl-4 text-[13px] text-text-muted",
                        )}
                      >
                        {h.text}
                      </a>
                    </li>
                  ))}
                </ul>
              ) : (
                <DocsSidebar items={items} onNavigate={() => setOpen(false)} />
              )}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
