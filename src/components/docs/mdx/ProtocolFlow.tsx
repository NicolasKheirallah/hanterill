"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Play, RotateCcw } from "lucide-react";
import { cn } from "@/lib/cn";

type Step = string | { node: string; detail?: string };

/**
 * Interactive Spec Grammar protocol wire:
 * Horizontal node topology (Hanterill -> ENET -> Gateway -> Target ECU)
 * with a live-amber packet pulse that traces the request hop-by-hop
 * and returns the response frame.
 */
export function ProtocolFlow({
  steps,
  request,
  response,
}: {
  steps: Step[];
  request?: string;
  response?: string;
}) {
  const t = useTranslations("docs");
  const norm = steps.map((s) => (typeof s === "string" ? { node: s } : s));
  const [phase, setPhase] = useState<"idle" | "running" | "done">("idle");
  const [activeHop, setActiveHop] = useState<number>(-1);
  const [direction, setDirection] = useState<"fwd" | "rev">("fwd");
  const timers = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      for (const id of timers.current) window.clearTimeout(id);
    };
  }, []);

  function runTrace() {
    for (const id of timers.current) window.clearTimeout(id);
    timers.current = [];

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduced || norm.length <= 1) {
      setActiveHop(norm.length - 1);
      setDirection("rev");
      setPhase("done");
      return;
    }

    setPhase("running");
    setDirection("fwd");
    setActiveHop(0);

    const stepMs = 240;
    const totalFwd = norm.length;

    // Forward pass (request)
    for (let i = 1; i < totalFwd; i++) {
      timers.current.push(
        window.setTimeout(() => {
          setDirection("fwd");
          setActiveHop(i);
        }, i * stepMs),
      );
    }

    // Return pass (response) if response is present
    if (response) {
      for (let i = totalFwd - 2; i >= 0; i--) {
        const idx = totalFwd + (totalFwd - 2 - i);
        timers.current.push(
          window.setTimeout(() => {
            setDirection("rev");
            setActiveHop(i);
          }, idx * stepMs + 120),
        );
      }
      timers.current.push(
        window.setTimeout(() => {
          setPhase("done");
        }, (totalFwd * 2 - 1) * stepMs + 180),
      );
    } else {
      timers.current.push(
        window.setTimeout(() => {
          setPhase("done");
        }, totalFwd * stepMs + 120),
      );
    }
  }

  const pct =
    activeHop < 0 || norm.length <= 1
      ? 0
      : Math.round((activeHop / (norm.length - 1)) * 96);

  return (
    <div className="hx-flow">
      <div className="hx-flow-nodes">
        {norm.map((s, i) => {
          const isLit =
            phase === "done" ||
            (phase === "running" &&
              (direction === "fwd" ? i <= activeHop : i >= activeHop));
          const isCurrent = phase === "running" && i === activeHop;
          return (
            <div key={`${s.node}-${i}`} className="hx-flow-node">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={cn(
                    "font-mono text-[14.5px] font-medium transition-colors",
                    isCurrent
                      ? "text-[var(--live)]"
                      : isLit
                        ? "text-text-primary"
                        : "text-text-muted",
                  )}
                >
                  {s.node}
                </span>
                <span className="font-mono text-[11px] tabular-nums text-text-muted">
                  0{i + 1}
                </span>
              </div>
              {s.detail ? (
                <p className="mt-1 text-[12.5px] leading-snug text-text-muted">{s.detail}</p>
              ) : null}
            </div>
          );
        })}
      </div>

      {/* Live wire */}
      <div className="hx-flow-wire" aria-hidden>
        <span
          className="hx-flow-packet"
          style={{
            left: `${pct}%`,
            opacity: phase === "running" ? 1 : 0,
          }}
        />
      </div>

      {/* Request / response readout + interactive trigger */}
      <div className="flex flex-wrap items-center justify-between gap-4 py-3.5">
        <dl className="min-w-0 space-y-1 font-mono text-[12.5px]">
          {request ? (
            <div className="flex flex-wrap gap-3">
              <dt className="min-w-[76px] text-text-muted">{t("flowRequest")}</dt>
              <dd
                className={cn(
                  "transition-colors",
                  phase !== "idle" ? "text-text-primary" : "text-text-secondary",
                )}
              >
                {request}
              </dd>
            </div>
          ) : null}
          {response ? (
            <div className="flex flex-wrap gap-3">
              <dt className="min-w-[76px] text-text-muted">{t("flowResponse")}</dt>
              <dd
                className={cn(
                  "transition-colors",
                  phase === "done" ? "text-status-ok" : "text-text-secondary",
                )}
              >
                {response}
              </dd>
            </div>
          ) : null}
        </dl>

        <button
          type="button"
          onClick={runTrace}
          className="no-print inline-flex h-9 shrink-0 items-center gap-2 border border-text-primary px-3.5 text-[12.5px] font-medium text-text-primary transition-colors hover:bg-bg-secondary"
        >
          {phase === "done" ? (
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
          ) : (
            <Play className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
          )}
          <span>
            {phase === "running"
              ? t("flowSending")
              : phase === "done"
                ? t("flowReplay")
                : t("flowSend")}
          </span>
        </button>
      </div>
    </div>
  );
}
