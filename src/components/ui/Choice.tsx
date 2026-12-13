"use client";
import { useEffect, useLayoutEffect, useRef, type KeyboardEvent } from "react";
import { cn } from "@/lib/cn";
import { Spring, run, stop, type Ticker } from "@/lib/spring";

/**
 * The app's segmented choice: text options on a hairline, with a 2px ink
 * underline under the selected one. The underline moves on a spring, from
 * wherever it is, so a quick second click redirects it mid-flight.
 *
 * Arrow keys, Home and End move the selection (roving tabindex), as a
 * tablist. `controls` names the panel the choice drives, when there is one.
 */
export function Choice<T extends string>({
  options,
  value,
  onChange,
  label,
  controls,
  kind = "tabs",
  className,
}: {
  options: readonly { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
  label: string;
  controls?: string;
  /** "tabs" drives a panel (tablist); "toggle" is a plain pressed-button group. */
  kind?: "tabs" | "toggle";
  className?: string;
}) {
  const row = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const x = useRef(new Spring(0, { response: 0.32, damping: 0.9 }));
  const w = useRef(new Spring(0, { response: 0.32, damping: 0.9 }));
  const placed = useRef(false);
  const tick = useRef<Ticker | null>(null);

  useLayoutEffect(() => {
    const place = (instant: boolean) => {
      const el = row.current?.querySelector<HTMLElement>(`[data-id="${value}"]`);
      const b = bar.current;
      if (!el || !b) return;
      x.current.t = el.offsetLeft;
      w.current.t = el.offsetWidth;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (instant || reduce) {
        if (tick.current) stop(tick.current);
        x.current.snap(el.offsetLeft);
        w.current.snap(el.offsetWidth);
        b.style.transform = `translateX(${el.offsetLeft}px) scaleX(${el.offsetWidth})`;
        return;
      }
      if (tick.current) stop(tick.current);
      const t: Ticker = (dt) => {
        x.current.step(dt);
        w.current.step(dt);
        b.style.transform = `translateX(${x.current.x}px) scaleX(${Math.max(0, w.current.x)})`;
        return !(x.current.rest && w.current.rest);
      };
      tick.current = t;
      run(t);
    };
    place(!placed.current);
    placed.current = true;
  }, [value]);

  // Fonts and resizes move the options: follow them without animating.
  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const opt = el.querySelector<HTMLElement>(`[data-id="${value}"]`);
      if (!opt || !bar.current) return;
      x.current.snap(opt.offsetLeft);
      w.current.snap(opt.offsetWidth);
      bar.current.style.transform = `translateX(${opt.offsetLeft}px) scaleX(${opt.offsetWidth})`;
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
      if (tick.current) stop(tick.current);
    };
  }, [value]);

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = options.findIndex((o) => o.id === value);
    const n = options.length;
    const next =
      e.key === "ArrowRight" ? (i + 1) % n
      : e.key === "ArrowLeft" ? (i - 1 + n) % n
      : e.key === "Home" ? 0
      : e.key === "End" ? n - 1
      : -1;
    if (next < 0) return;
    e.preventDefault();
    onChange(options[next].id);
    row.current?.querySelector<HTMLElement>(`[data-id="${options[next].id}"]`)?.focus();
  };

  return (
    <div
      ref={row}
      role={kind === "tabs" ? "tablist" : "group"}
      aria-label={label}
      onKeyDown={kind === "tabs" ? onKey : undefined}
      className={cn("relative flex gap-6 border-b border-line", className)}
    >
      {options.map((o) => {
        const on = o.id === value;
        return (
          <button
            key={o.id}
            type="button"
            role={kind === "tabs" ? "tab" : undefined}
            data-id={o.id}
            aria-selected={kind === "tabs" ? on : undefined}
            aria-pressed={kind === "toggle" ? on : undefined}
            aria-controls={controls}
            tabIndex={kind === "tabs" ? (on ? 0 : -1) : undefined}
            onPointerDown={() => onChange(o.id)}
            onClick={() => onChange(o.id)}
            className={cn(
              "h-10 whitespace-nowrap font-medium transition-colors duration-[var(--motion-fast)]",
              on ? "text-text-primary" : "text-text-muted hover:text-text-primary",
            )}
          >
            {o.label}
          </button>
        );
      })}
      <span
        ref={bar}
        aria-hidden
        className="pointer-events-none absolute -bottom-px left-0 h-[var(--underline)] w-px origin-left bg-text-primary"
      />
    </div>
  );
}
