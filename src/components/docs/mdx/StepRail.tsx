"use client";

import { useEffect, useRef, useState } from "react";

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
    <ol ref={rootRef} className="hx-clean-list mx-steps">
      <span aria-hidden className="mx-steps-rail">
        <i style={{ transform: `scaleY(${progress})` }} />
      </span>
      {steps.map((step, i) => (
        <li key={`${i}-${step.title}`} className={i <= reached ? "on" : undefined}>
          <span className="n">{i + 1}</span>
          <div>
            <p className="t">{step.title}</p>
            <p className="d">{step.body}</p>
            {step.code ? <code className="c">{step.code}</code> : null}
          </div>
        </li>
      ))}
    </ol>
  );
}
