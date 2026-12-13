"use client";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { useReducedMotionSafe } from "@/lib/use-motion-prefs";
import {
  SAMPLE,
  SERVER_SESSION,
  SESSION_STEPS,
  STEP_MS,
  getSession,
  setSession,
  subscribeSession,
  type SessionState,
} from "@/lib/sample-session";
import { scanTotals, simEcus } from "@/lib/scan-sim";
import { Spring, run } from "@/lib/spring";
import { CableRig, type RigPhase } from "./cable-rig";

/** Fault counts by status, from the one sample scan. */
const FAULTS = simEcus.flatMap((e) => e.faults);
const countOf = (s: string) => FAULTS.filter((f) => f.status === s).length;

/**
 * The homepage bench (design/redesign/index.html, "OVERVIEW / HERO"). On the
 * left, the rig: a loose ENET cable the visitor drags or throws into the car's
 * OBD-II port. Seating the plug runs the five sample steps; pulling it out
 * mid-read shows a lost link, and after the read leaves the last values,
 * marked stale. On the right, the readout in the app's grammar.
 *
 * Nobody has to touch it: the plug hops once on first view, and if it is still
 * untouched seven seconds later the sample seats itself. The button does the
 * same from the keyboard. The five steps finish inside five seconds (WCAG
 * 2.2.2); reduced motion seats the plug without animation.
 */
export function SessionHero() {
  const t = useTranslations("landing.bench");
  const ts = useTranslations("sampleSession");
  const reduce = useReducedMotionSafe();
  const s = useSyncExternalStore(subscribeSession, getSession, () => SERVER_SESSION);
  const canvas = useRef<HTMLCanvasElement>(null);
  const rig = useRef<CableRig | null>(null);
  const timers = useRef<number[]>([]);
  const progress = useRef(0);
  const touched = useRef(false);
  const reduceRef = useRef(reduce);
  useEffect(() => {
    reduceRef.current = reduce;
  }, [reduce]);
  const [hint, setHintMode] = useState<"idle" | "busy" | "auto">("idle");

  const clear = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  };

  const phase = (st: SessionState): RigPhase =>
    st.lost ? (st.step >= SESSION_STEPS.length ? "lost" : "idle") : st.step < 0 ? "idle" : st.step >= SESSION_STEPS.length ? "done" : "busy";

  // Seated: run the steps. Packets ride the cable while each one is in flight.
  const connect = useCallback(() => {
    clear();
    setHintMode((h) => (h === "auto" ? h : "busy"));
    const startedAt = Date.now();
    const fast = reduceRef.current;
    setSession({ step: 0, startedAt, lost: null });
    const ms = STEP_MS.map((m) => (fast ? 120 : m));
    const total = ms.reduce((a, b) => a + b, 0);
    let at = 0;
    ms.forEach((m, i) => {
      if (!fast) {
        for (let p = 0; p < m; p += 360) {
          timers.current.push(window.setTimeout(() => {
            rig.current?.packet(1);
            timers.current.push(window.setTimeout(() => rig.current?.packet(-1), 260));
          }, at + p));
        }
      }
      at += m;
      const landed = at;
      timers.current.push(window.setTimeout(() => {
        setSession({ step: i + 1, startedAt: i + 1 === ms.length ? Date.now() : startedAt, lost: null });
        progress.current = landed / total;
        rig.current?.wake();
      }, at));
    });
    const t0 = performance.now();
    const ramp = () => {
      const st = getSession();
      if (st.lost || st.step < 0 || st.step >= SESSION_STEPS.length) return;
      progress.current = Math.min(1, (performance.now() - t0) / total);
      timers.current.push(window.setTimeout(ramp, 40));
    };
    ramp();
  }, []);

  // Unseated: what happens depends on when the cable came out.
  const unseat = useCallback(() => {
    clear();
    setHintMode("idle");
    const st = getSession();
    if (st.step < 0 || st.lost) {
      setSession({ step: -1, startedAt: null, lost: null });
    } else if (st.step < SESSION_STEPS.length) {
      setSession({ ...st, lost: { duringStep: st.step } });
    } else {
      const secs = st.startedAt ? Math.floor((Date.now() - st.startedAt) / 1000) : 0;
      setSession({ ...st, lost: { afterSecs: secs } });
    }
    rig.current?.wake();
  }, []);

  const touch = useCallback(() => {
    touched.current = true;
    setHintMode((h) => (h === "auto" ? "busy" : h));
    rig.current?.hint(false);
  }, []);

  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    const pins: Record<number, string> = {};
    for (const n of [3, 4, 5, 6, 8, 11, 12, 13, 14, 16]) pins[n] = ts(`pins.${n}`);
    const r = new CableRig(
      cv,
      { computer: ts("computerLabel"), port: ts("portLabel"), dragHere: ts("dragHere"), ethernetPins: ts("ethernetPins"), pins },
      () => ({ phase: phase(getSession()), progress: progress.current, soh: String(Math.round(Number(SAMPLE.soh))) }),
      () => reduceRef.current,
      { seat: connect, unseat, touch },
    );
    rig.current = r;
    const mo = new MutationObserver(() => r.redraw());
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onScheme = () => r.redraw();
    mq.addEventListener("change", onScheme);
    document.fonts?.ready.then(() => r.redraw());
    setSession({ step: -1, startedAt: null, lost: null });
    return () => {
      mo.disconnect();
      mq.removeEventListener("change", onScheme);
      r.dispose();
      rig.current = null;
    };
    // labels are fixed for the life of the page; the locale changes on navigation
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connect, unseat, touch]);

  // First view: hint and hop; if still untouched after seven seconds, seat it slowly.
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let wait = 0;
    const io = new IntersectionObserver(
      (entries) => {
        if (touched.current) { io.disconnect(); return; }
        if (entries.some((e) => e.isIntersecting)) {
          timers.current.push(window.setTimeout(() => {
            if (touched.current) return;
            rig.current?.hint(true);
            rig.current?.nudge();
          }, 700));
          window.clearTimeout(wait);
          wait = window.setTimeout(() => {
            const r = rig.current;
            if (touched.current || !r?.free || getSession().step !== -1) return;
            touched.current = true;
            r.hint(false);
            setHintMode("auto");
            r.seat(true);
          }, 7000);
        } else window.clearTimeout(wait);
      },
      { threshold: 0.55 },
    );
    io.observe(el);
    return () => { io.disconnect(); window.clearTimeout(wait); };
  }, []);

  useEffect(() => () => clear(), []);

  const lost = s.lost ?? null;
  const lostDuring = lost && "duringStep" in lost ? lost.duringStep : null;
  const lostAfter = lost && "afterSecs" in lost ? lost.afterSecs : null;
  const done = !lost && s.step >= SESSION_STEPS.length;
  const idle = s.step < 0;
  const busy = !lost && !idle && !done;
  const plugged = busy || done;
  // values read before the cable came out stay; a step that failed reads as failed
  const reached = lostDuring !== null ? lostDuring : s.step;
  const batteryRead = reached > SESSION_STEPS.indexOf("battery");
  const allRead = !idle && (done || lostAfter !== null);

  const fmt = (secs: number) =>
    [secs / 3600, (secs / 60) % 60, secs % 60].map((n) => String(Math.floor(n)).padStart(2, "0")).join(":");
  const stepName = (i: number) => ts(`steps.${SESSION_STEPS[i]}`);

  const title = idle
    ? ts("titleIdle")
    : lostDuring !== null
      ? ts("titleLost")
      : busy
        ? t("readingTitle")
        : t("doneTitle", { model: SAMPLE.model });
  const fresh = idle
    ? ts("freshIdle")
    : lostDuring !== null
      ? ts("freshLostDuring")
      : lostAfter !== null
        ? ts("freshLostAfter", { time: fmt(lostAfter) })
        : done
          ? ts("freshDone", { answered: SAMPLE.modulesAnswered, total: SAMPLE.modulesTotal })
          : t("freshStep", { step: stepName(s.step).toLocaleLowerCase() });

  const stale = lostAfter !== null;
  const figCls = (on: boolean) => `fig ${on ? (stale ? "stale" : "") : "empty"}`;

  return (
    <div className="bench rv" style={{ ["--i" as string]: 5 }} data-session-hero>
      <div className="rig">
        <canvas ref={canvas} role="img" aria-label={ts("rigAria")} />
        <div className="rig-foot">
          <span className="small muted">
            {hint === "auto" && plugged ? ts("rigHintAuto") : plugged ? ts("rigHintBusy") : ts("rigHint")}
          </span>
          <button
            className="btn secondary"
            type="button"
            onPointerDown={touch}
            onKeyDown={touch}
            onClick={() => (plugged && rig.current?.seated ? rig.current.unplug() : rig.current?.seat())}
          >
            {plugged ? ts("unplug") : ts("plugIn")}
          </button>
        </div>
      </div>
      <div className="readout" aria-live="polite">
        <div>
          <h2>{title}</h2>
          <p className="fresh">{fresh}</p>
        </div>
        {lostDuring !== null ? (
          <div className="notice fault">
            <span className="tag">{ts("noticeLostTag")}</span>
            <span>{ts("noticeLostDuring", { step: stepName(lostDuring) })}</span>
          </div>
        ) : lostAfter !== null ? (
          <div className="notice warn">
            <span className="tag">{ts("noticeLostTag")}</span>
            <span>{ts("noticeLostAfter")}</span>
          </div>
        ) : done ? (
          <div className="notice warn">
            <span className="tag">{t("noticeTag")}</span>
            <span>
              {t("noticeDone", {
                faults: scanTotals.faults,
                modules: scanTotals.modulesWithFaults,
                stored: countOf("stored"),
                pending: countOf("pending"),
                historical: countOf("historical"),
              })}
            </span>
          </div>
        ) : null}
        <div className="pair">
          <div className={figCls(batteryRead)}>
            <div className="v">
              {batteryRead ? <CountUp to={Number(SAMPLE.soh)} decimals={1} unit="%" /> : "–"}
            </div>
            <div className="l label">{batteryRead ? t("sohRead") : ts("notRead", { label: ts("figSoh") })}</div>
          </div>
          <div className={figCls(batteryRead)}>
            <div className="v">
              {batteryRead ? <CountUp to={Number(SAMPLE.packVoltage)} decimals={1} unit="V" /> : "–"}
            </div>
            <div className="l label">{batteryRead ? t("voltRead") : ts("notRead", { label: ts("figVoltage") })}</div>
          </div>
        </div>
        <ol className="steps" aria-label={ts("stepsLabel")}>
          {SESSION_STEPS.map((step, i) => {
            const cls = lostDuring === i ? "failed" : reached > i ? "done" : busy && s.step === i ? "now" : "";
            return (
              <li key={step} className={cls} aria-current={cls === "now" ? "step" : undefined}>
                {stepName(i)}
              </li>
            );
          })}
        </ol>
        <div className="strip">
          <ul className="kv">
            <li><span className="k">{t("kvFaults")}</span><span className="val">{allRead ? scanTotals.faults : "–"}</span></li>
            <li><span className="k">{t("kvFaultModules")}</span><span className="val">{allRead ? scanTotals.modulesWithFaults : "–"}</span></li>
          </ul>
          <ul className="kv">
            <li>
              <span className="k">{t("kvModules")}</span>
              <span className="val">{batteryRead ? t("ofTotal", { n: SAMPLE.modulesAnswered, total: SAMPLE.modulesTotal }) : "–"}</span>
            </li>
            <li><span className="k">{t("kvSpread")}</span><span className="val">{batteryRead ? `${SAMPLE.spreadMv} mV` : "–"}</span></li>
          </ul>
        </div>
        <p className="small muted">{t("simulated")}</p>
      </div>
    </div>
  );
}

/** The value counts up on a critically damped spring when it is first read. */
function CountUp({ to, decimals, unit }: { to: number; decimals: number; unit: string }) {
  const el = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const node = el.current;
    if (!node) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const sp = new Spring(0, { response: 0.9, damping: 1 });
    sp.t = to;
    let alive = true;
    run((dt) => {
      if (!alive) return false;
      sp.step(dt);
      node.textContent = (sp.rest ? to : Math.max(0, sp.x)).toFixed(decimals);
      return !sp.rest;
    });
    return () => { alive = false; };
  }, [to, decimals]);
  return (
    <>
      <span ref={el}>{to.toFixed(decimals)}</span>
      <small>{unit}</small>
    </>
  );
}
