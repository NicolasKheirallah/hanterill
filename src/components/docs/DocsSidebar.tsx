"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronRight } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import type { DocGroup } from "@/lib/docs";
import { cn } from "@/lib/cn";

export type DocsNavItem = {
  slug: string;
  group: DocGroup;
  title: string;
  writes?: boolean;
};

const DOC_GROUPS: readonly DocGroup[] = ["Start", "Diagnostics", "Reference", "Project"];

/**
 * Spec Grammar docs sidebar:
 * - Collapsible group accordions (active group open by default, tabular page counts)
 * - Spring-sliding 2px vertical ink marker tracking the active link along the 1px rail
 * - Semantic amber dot on vehicle-writing guides
 */
export function DocsSidebar({
  items: allDocs,
  className,
  onNavigate,
}: {
  items: DocsNavItem[];
  className?: string;
  onNavigate?: () => void;
}) {
  const raw = usePathname();
  const pathname = raw.endsWith("/") && raw !== "/" ? raw.slice(0, -1) : raw;
  const t = useTranslations("docs");

  const activeDoc = allDocs.find((d) => `/docs/${d.slug}` === pathname);
  const activeGroup: DocGroup = activeDoc?.group ?? "Start";

  const [toggles, setToggles] = useState<Partial<Record<DocGroup, boolean>>>({});

  function isGroupOpen(group: DocGroup) {
    if (group in toggles) return Boolean(toggles[group]);
    return group === activeGroup || group === "Start";
  }

  const navRef = useRef<HTMLElement>(null);
  const [marker, setMarker] = useState<{ top: number; height: number; visible: boolean }>({
    top: 0,
    height: 0,
    visible: false,
  });

  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const current = nav.querySelector<HTMLAnchorElement>('a[aria-current="page"]');
    if (!current) {
      setMarker((m) => (m.visible ? { ...m, visible: false } : m));
      return;
    }
    const navRect = nav.getBoundingClientRect();
    const linkRect = current.getBoundingClientRect();
    setMarker({
      top: linkRect.top - navRect.top,
      height: linkRect.height,
      visible: true,
    });
  }, [pathname, toggles]);

  function toggleGroup(group: DocGroup) {
    const currentlyOpen = isGroupOpen(group);
    setToggles((prev) => ({ ...prev, [group]: !currentlyOpen }));
  }

  return (
    <nav
      ref={navRef}
      aria-label={t("eyebrow")}
      className={cn("hx-rail text-[length:var(--text-ui)]", className)}
    >
      <span
        aria-hidden
        className="hx-rail-marker"
        style={{
          opacity: marker.visible ? 1 : 0,
          transform: `translateY(${marker.top}px) scaleY(${Math.max(1, marker.height)})`,
        }}
      />

      {DOC_GROUPS.map((group) => {
        const items = allDocs.filter((d) => d.group === group);
        const isOpen = isGroupOpen(group);
        return (
          <div key={group} className="mb-4 last:mb-0">
            <button
              type="button"
              onClick={() => toggleGroup(group)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between py-1.5 pl-3.5 text-left text-[12px] font-medium text-text-muted transition-colors hover:text-text-primary"
            >
              <span className="flex items-center gap-2">
                <ChevronRight
                  className={cn(
                    "h-3 w-3 transition-transform duration-150",
                    isOpen && "rotate-90 text-text-primary",
                  )}
                  strokeWidth={2}
                  aria-hidden
                />
                <span>{t(`groups.${group}`)}</span>
              </span>
              <span className="font-mono text-[11px] tabular-nums text-text-muted">
                {items.length}
              </span>
            </button>

            {isOpen ? (
              <ul className="mt-0.5">
                {items.map((d) => {
                  const href = `/docs/${d.slug}`;
                  const active = pathname === href;
                  return (
                    <li key={d.slug}>
                      <Link
                        href={href}
                        onClick={onNavigate}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex items-center justify-between gap-2 py-1.5 pl-4 pr-1 text-[14px] leading-[1.35] transition-colors",
                          active
                            ? "font-medium text-text-primary"
                            : "text-text-muted hover:text-text-primary",
                        )}
                      >
                        <span className="truncate">{d.title}</span>
                        {d.writes ? (
                          <span
                            title={t("writesVehicle")}
                            className="h-1.5 w-1.5 shrink-0 bg-status-warning"
                            aria-label={t("writesVehicle")}
                          />
                        ) : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </div>
        );
      })}
    </nav>
  );
}
