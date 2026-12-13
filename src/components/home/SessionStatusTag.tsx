"use client";
import { useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import {
  SERVER_SESSION,
  SESSION_STEPS,
  getSession,
  subscribeSession,
} from "@/lib/sample-session";

/**
 * Live ECU provenance tag subscribed to the homepage sample session store.
 * Connects sections below the hero to the ENET cable rig so plugging or
 * unplugging updates the battery instrument's read state in real time.
 */
export function SessionBatteryTag() {
  const ts = useTranslations("sampleSession");
  const s = useSyncExternalStore(subscribeSession, getSession, () => SERVER_SESSION);

  const batteryIdx = SESSION_STEPS.indexOf("battery");
  const lost = s.lost ?? null;
  const lostDuring = lost && "duringStep" in lost ? lost.duringStep : null;
  const lostAfter = lost && "afterSecs" in lost ? lost.afterSecs : null;
  const idle = s.step < 0;
  const reading = !lost && s.step === batteryIdx;
  const read = (!lost && s.step > batteryIdx) || (lostDuring !== null && lostDuring > batteryIdx) || lostAfter !== null;

  const tone = reading ? "var(--live)" : lostAfter !== null ? "var(--warn)" : read ? "var(--ok)" : "var(--hair-strong)";
  const text = reading
    ? `${ts("steps.battery")}…`
    : lostAfter !== null
      ? ts("noticeLostTag")
      : read
        ? "BECM · 0x7E4"
        : idle
          ? "BECM · –"
          : "BECM · –";

  return (
    <span className="session-tag" aria-live="polite">
      <i className={reading ? "pulse" : undefined} style={{ background: tone }} aria-hidden />
      <span className="mono">{text}</span>
    </span>
  );
}
