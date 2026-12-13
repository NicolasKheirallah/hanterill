"use client";

import { useCallback, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/cn";

export type ChecklistItem = {
  id: string;
  title: string;
  detail?: string;
};

const EMPTY_RAW = "{}";
const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

function notify() {
  for (const cb of listeners) cb();
}

function readRaw(key: string): string {
  try {
    return window.sessionStorage.getItem(key) ?? EMPTY_RAW;
  } catch {
    return EMPTY_RAW;
  }
}

/**
 * Interactive Spec Grammar pre-flight checklist.
 * Persists checked items in sessionStorage per checklist id so a reader
 * working beside a vehicle keeps their progress across refreshes.
 */
export function Checklist({
  id,
  title,
  items,
}: {
  id: string;
  title?: string;
  items: ChecklistItem[];
}) {
  const t = useTranslations("docs");
  const storageKey = `hx-check:${id}`;

  const getSnapshot = useCallback(() => readRaw(storageKey), [storageKey]);
  const raw = useSyncExternalStore(subscribe, getSnapshot, () => EMPTY_RAW);

  let checked: Record<string, boolean> = {};
  try {
    const parsed = JSON.parse(raw) as Record<string, boolean>;
    if (parsed && typeof parsed === "object") checked = parsed;
  } catch {
    checked = {};
  }

  function toggle(itemId: string) {
    const next = { ...checked, [itemId]: !checked[itemId] };
    try {
      window.sessionStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // sessionStorage unavailable
    }
    notify();
  }

  function reset() {
    try {
      window.sessionStorage.removeItem(storageKey);
    } catch {
      // ignore
    }
    notify();
  }

  const done = items.filter((item) => checked[item.id]).length;
  const allDone = done === items.length && items.length > 0;

  return (
    <div className="my-6">
      <div className="flex flex-wrap items-baseline justify-between gap-3 pb-2.5">
        {title ? (
          <p className="text-[13px] font-medium text-text-primary">{title}</p>
        ) : (
          <span />
        )}
        <div className="flex items-center gap-3 font-mono text-[12px] tabular-nums">
          <span className={cn(allDone ? "text-status-ok" : "text-text-muted")}>
            {allDone
              ? `${done} / ${items.length} · ${t("checklistAllReady")}`
              : t("checklistReady", { done, total: items.length })}
          </span>
          {done > 0 ? (
            <button
              type="button"
              onClick={reset}
              className="no-print text-text-muted underline underline-offset-2 hover:text-text-primary"
            >
              {t("checklistReset")}
            </button>
          ) : null}
        </div>
      </div>

      <ul className="hx-clean-list my-0 divide-y divide-line border-t border-text-primary border-b border-b-line">
        {items.map((item) => {
          const isChecked = Boolean(checked[item.id]);
          return (
            <li key={item.id}>
              <label className="grid cursor-pointer grid-cols-[28px_minmax(0,1fr)] items-start gap-3 py-3.5 transition-colors hover:bg-bg-secondary/60">
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => toggle(item.id)}
                  className="sr-only"
                />
                <span
                  aria-hidden
                  className={cn(
                    "mt-0.5 grid h-[22px] w-[22px] place-items-center border transition-colors",
                    isChecked
                      ? "border-text-primary bg-text-primary text-[var(--canvas)]"
                      : "border-line-strong bg-surface",
                  )}
                >
                  <svg
                    viewBox="0 0 16 16"
                    className="h-3.5 w-3.5 fill-none stroke-current"
                    strokeWidth={2.4}
                  >
                    <path
                      d="M3.2 8.4 6.5 11.6 13 4.6"
                      style={{
                        strokeDasharray: 20,
                        strokeDashoffset: isChecked ? 0 : 20,
                        transition: "stroke-dashoffset 220ms cubic-bezier(0.2, 0.7, 0.2, 1)",
                      }}
                    />
                  </svg>
                </span>
                <span className="min-w-0">
                  <span
                    className={cn(
                      "block text-[15px] font-medium transition-colors",
                      isChecked ? "text-text-muted line-through" : "text-text-primary",
                    )}
                  >
                    {item.title}
                  </span>
                  {item.detail ? (
                    <span className="mt-1 block text-[13.5px] leading-relaxed text-text-muted">
                      {item.detail}
                    </span>
                  ) : null}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
