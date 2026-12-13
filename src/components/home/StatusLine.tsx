"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/cn";
import {
  SAMPLE,
  SERVER_SESSION,
  SESSION_STEPS,
  getSession,
  subscribeSession,
} from "@/lib/sample-session";

/**
 * The app's footer status bar, on the homepage only (design.md A3): link mark
 * and its word, the sample car, the session clock, then "Sample data · Writes
 * ask first". It narrates the hero's sample session. Shown at every width, as in the
 * prototype; the car and the clock drop out on small screens. Purely
 * presentational, so it is hidden from assistive tech (the hero announces).
 */
export function StatusLine() {
  const t = useTranslations("sampleSession");
  const s = useSyncExternalStore(subscribeSession, getSession, () => SERVER_SESSION);
  const [now, setNow] = useState(0);

  const lost = !!s.lost;
  const live = !lost && s.step >= 0 && s.step < SESSION_STEPS.length;
  const up = !lost && s.step >= SESSION_STEPS.length;

  // One 1 Hz tick while a session exists and the tab is visible; paused when hidden.
  useEffect(() => {
    if (s.startedAt === null || s.lost) return;
    let id: number | null = null;
    const tick = () => setNow(Date.now());
    const start = () => {
      if (id !== null || document.hidden) return;
      tick();
      id = window.setInterval(tick, 1000);
    };
    const stop = () => {
      if (id !== null) {
        window.clearInterval(id);
        id = null;
      }
    };
    const onVis = () => (document.hidden ? stop() : start());
    start();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [s.startedAt, s.lost]);

  const secs = s.startedAt ? Math.max(0, Math.floor((now - s.startedAt) / 1000)) : 0;
  const clock = [secs / 3600, (secs / 60) % 60, secs % 60]
    .map((n) => String(Math.floor(n)).padStart(2, "0"))
    .join(":");

  return (
    <div
      aria-hidden
      data-status-line
      className="fixed inset-x-0 bottom-0 z-40 h-10 border-t border-line bg-bg-primary"
    >
      <div className="mx-auto flex h-full max-w-[var(--page-max)] items-center gap-5 px-5 text-[length:var(--text-meta)] xl:px-8">
        <span className="flex items-center gap-2 font-medium">
          <span
            className={cn(
              "inline-block h-2 w-2",
              lost ? "bg-status-warning" : up ? "bg-status-ok" : live ? "live-mark bg-[var(--live)]" : "bg-text-muted",
            )}
          />
          {lost ? t("linkLost") : up ? t("linkUp") : live ? t("linkLive") : t("linkIdle")}
        </span>
        <span className="hidden text-text-muted sm:inline">{s.step >= 0 || lost ? t("carSample", { model: SAMPLE.model }) : t("noCar")}</span>
        <span className="hidden font-mono tabular-nums text-text-muted sm:inline">{clock}</span>
        <span className="ml-auto flex gap-4 whitespace-nowrap text-text-muted">
          <span className="hidden sm:inline">{t("statusSample")}</span>
          <span>{t("statusWrites")}</span>
        </span>
      </div>
    </div>
  );
}
