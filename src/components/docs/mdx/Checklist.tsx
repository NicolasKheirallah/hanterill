"use client";

import { useCallback, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";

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
    <div className="mx-check">
      <div className="mx-check-head">
        {title ? <p className="t">{title}</p> : <span />}
        <div className="s">
          <span className={allDone ? "ok" : undefined}>
            {allDone
              ? `${done} / ${items.length} · ${t("checklistAllReady")}`
              : t("checklistReady", { done, total: items.length })}
          </span>
          {done > 0 ? (
            <button type="button" onClick={reset} className="no-print">
              {t("checklistReset")}
            </button>
          ) : null}
        </div>
      </div>

      <ul className="hx-clean-list">
        {items.map((item) => {
          const isChecked = Boolean(checked[item.id]);
          return (
            <li key={item.id} className={isChecked ? "on" : undefined}>
              <label>
                <input type="checkbox" checked={isChecked} onChange={() => toggle(item.id)} className="sr-only" />
                <span aria-hidden className="box">
                  <svg viewBox="0 0 16 16" strokeWidth={2.4}>
                    <path d="M3.2 8.4 6.5 11.6 13 4.6" style={{ strokeDasharray: 20, strokeDashoffset: isChecked ? 0 : 20 }} />
                  </svg>
                </span>
                <span>
                  <span className="it">{item.title}</span>
                  {item.detail ? <span className="id">{item.detail}</span> : null}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
