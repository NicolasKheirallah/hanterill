"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

export type StepRailItem = {
  title: string;
  body: string;
  code?: string;
};

/**
 * Ordinal Spec Grammar procedure rail:
 * Large tabular numerals (01, 02, 03) beside a vertical hairline that fills
 * in solid ink as the reader scrolls through the steps.
 */
export function StepRail({ steps }: { steps: StepRailItem[] }) {
  const rootRef = useRef<HTMLOListElement>(null);
  const [progress, setProgress] = useState(0);
  const [reached, setReached] = useState(0);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const anchor = vh * 0.58;
      const raw = (anchor - rect.top) / Math.max(1, rect.height);
      const clamped = Math.max(0, Math.min(1, raw));
      setProgress(clamped);
      setReached(Math.floor(clamped * steps.length));
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [steps.length]);

  return (
    <ol ref={rootRef} className="hx-clean-list relative my-7 space-y-6">
      {/* Vertical rail background + ink fill */}
      <span
        aria-hidden
        className="pointer-events-none absolute bottom-4 left-[15px] top-6 w-[2px] bg-line"
      >
        <i
          className="block h-full w-full origin-top bg-text-primary transition-transform duration-150"
          style={{ transform: `scaleY(${progress})` }}
        />
      </span>

      {steps.map((step, i) => {
        const num = String(i + 1).padStart(2, "0");
        const isReached = i <= reached;
        return (
          <li
            key={`${num}-${step.title}`}
            className="relative grid grid-cols-[44px_minmax(0,1fr)] gap-4 border-t border-line pt-5 first:border-t-text-primary"
          >
            <span
              className={cn(
                "relative z-10 inline-block self-start bg-[var(--canvas)] py-1 font-mono text-[24px] leading-none tracking-[-0.03em] tabular-nums transition-colors",
                isReached ? "text-text-primary" : "text-text-muted",
              )}
            >
              {num}
            </span>
            <div className="min-w-0">
              <p className="text-[16px] font-medium text-text-primary">{step.title}</p>
              <p className="mt-1.5 text-[14.5px] leading-relaxed text-text-secondary">
                {step.body}
              </p>
              {step.code ? (
                <p className="mt-2.5 inline-block border border-line bg-bg-secondary px-2 py-1 font-mono text-[12.5px] text-text-primary">
                  {step.code}
                </p>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
