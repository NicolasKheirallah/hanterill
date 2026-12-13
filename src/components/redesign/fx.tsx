"use client";
/**
 * Shared behaviour for every page ported from design/redesign/: the spring
 * curve for CSS, scroll reveals, count-ups, and the choice row with its
 * gliding underline. Styles are in ./base.css.
 */
import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { Spring, run, stop, type Ticker } from "@/lib/spring";

export const RM = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
export const cssVar = (el: Element, n: string) => getComputedStyle(el).getPropertyValue(n).trim();

/* ============================================================
   Page effects: the spring curve for CSS, reveals, count-ups.
============================================================ */
/** Mount once per page, inside the `.hx` root. */
export function LandingFx() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".hx");
    if (!root) return;
    // Sample a spring into a CSS linear() easing so CSS transitions share the physics.
    const s = new Spring(0, { response: 0.55, damping: 1 });
    s.t = 1;
    const pts: number[] = [];
    let t = 0;
    while (t < 2.2) {
      pts.push(s.x);
      s.step(1 / 120);
      t += 1 / 120;
      if (t > 0.3 && s.rest) break;
    }
    pts.push(1);
    const k = Math.max(1, Math.floor(pts.length / 60));
    const out = pts.filter((_, i) => i % k === 0 || i === pts.length - 1).map((v) => +v.toFixed(4));
    if (CSS.supports("transition-timing-function", "linear(0, 1)")) {
      root.style.setProperty("--spring", `linear(${out.join(",")})`);
      root.style.setProperty("--spring-dur", `${Math.round(t * 1000)}ms`);
    }
    root.dataset.fx = "";

    const countTickers: Ticker[] = [];
    const countUp = (el: HTMLElement, to: number) => {
      if (RM()) { el.textContent = String(to); return; }
      const sp = new Spring(0, { response: 0.9, damping: 1 });
      sp.t = to;
      const tk: Ticker = (dt) => { sp.step(dt); el.textContent = (sp.rest ? to : Math.max(0, sp.x)).toFixed(0); return !sp.rest; };
      countTickers.push(tk);
      run(tk);
    };
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => {
        if (!e.isIntersecting) return;
        const el = e.target as HTMLElement;
        el.classList.add("in");
        io.unobserve(el);
        if (el.dataset.count) countUp(el, Number(el.dataset.count));
      }),
      { rootMargin: "0px 0px -8% 0px" },
    );
    root.querySelectorAll(".rv, .absent").forEach((el) => io.observe(el));
    return () => {
      io.disconnect();
      for (const tk of countTickers) stop(tk);
    };
  }, []);
  return null;
}

/* ============================================================
   Underline that glides between options (choice rows).
============================================================ */
function useUnderline(box: React.RefObject<HTMLElement | null>, active: string) {
  const x = useRef(new Spring(0, { response: 0.32, damping: 1 }));
  const w = useRef(new Spring(0, { response: 0.32, damping: 1 }));
  const primed = useRef(false);
  const tick = useRef<Ticker | null>(null);
  useLayoutEffect(() => {
    const el = box.current;
    const ul = el?.querySelector<HTMLElement>(".ul");
    if (!el || !ul) return;
    const draw = () => { ul.style.transform = `translateX(${x.current.x}px) scaleX(${Math.max(0, w.current.x)})`; };
    const place = (instant: boolean) => {
      const a = el.querySelector<HTMLElement>(`[data-v="${active}"]`);
      if (!a || !el.offsetParent) return;
      const cr = el.getBoundingClientRect(), ar = a.getBoundingClientRect();
      x.current.t = ar.left - cr.left + el.scrollLeft;
      w.current.t = ar.width;
      if (!primed.current || instant || RM()) { x.current.snap(x.current.t); w.current.snap(w.current.t); primed.current = true; draw(); return; }
      const tk: Ticker = (dt) => { x.current.step(dt); w.current.step(dt); draw(); return !(x.current.rest && w.current.rest); };
      if (tick.current) stop(tick.current);
      tick.current = tk;
      run(tk);
    };
    place(false);
    let resizeRaf = 0;
    const onResize = () => {
      if (resizeRaf) return;
      resizeRaf = requestAnimationFrame(() => {
        resizeRaf = 0;
        place(true);
      });
    };
    window.addEventListener("resize", onResize, { passive: true });
    document.fonts?.ready.then(() => place(true));
    const io = new IntersectionObserver(() => place(true));
    io.observe(el);
    return () => {
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      if (tick.current) stop(tick.current);
      window.removeEventListener("resize", onResize);
      io.disconnect();
    };
  }, [box, active]);
}

export function ChoiceRow<T extends string>({
  options,
  value,
  onChange,
  label,
  className,
  style,
}: {
  options: readonly { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useUnderline(ref, value);
  return (
    <div ref={ref} className={`choice ${className ?? ""}`} role="group" aria-label={label} style={style}>
      {options.map((o) => (
        <button key={o.id} type="button" data-v={o.id} aria-pressed={o.id === value} onClick={() => onChange(o.id)}>
          {o.label}
        </button>
      ))}
      <span className="ul" aria-hidden />
    </div>
  );
}


/**
 * An ordered list whose rail fills as the reader scrolls through it; each step
 * turns to ink once its top passes the middle of the screen. Without script
 * (or with reduced motion) the rail is simply full.
 */
export function StepRail({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (RM()) { el.style.setProperty("--p", "1"); el.querySelectorAll("li").forEach((li) => li.classList.add("done")); return; }
    const items = [...el.querySelectorAll("li")];
    let raf = 0;
    const tick = () => {
      raf = 0;
      // Batch all DOM reads before any style/class writes to avoid layout thrashing.
      const r = el.getBoundingClientRect();
      const mid = innerHeight * 0.55;
      const tops = items.map((li) => li.getBoundingClientRect().top);
      el.style.setProperty("--p", String(Math.max(0, Math.min(1, (mid - r.top) / r.height))));
      for (let i = 0; i < items.length; i++) {
        items[i].classList.toggle("done", tops[i] < mid);
      }
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(tick); };
    tick();
    addEventListener("scroll", on, { passive: true });
    addEventListener("resize", on, { passive: true });
    return () => { removeEventListener("scroll", on); removeEventListener("resize", on); cancelAnimationFrame(raf); };
  }, []);
  return <ol className="rail" ref={ref}>{children}</ol>;
}
