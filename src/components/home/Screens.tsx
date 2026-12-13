"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Spring, run, stop, type Ticker } from "@/lib/spring";
import { RM } from "@/components/redesign/fx";

export type ScreenItem = { src: string; root?: string; title: string; detail: string; picture: ReactNode };

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Prefer the prebuilt 1600w WebP rendition in the lightbox (~30 KB vs ~280 KB raw PNG). */
function lightboxSrc(item: ScreenItem): string {
  if (!item.root) return item.src;
  const key = item.root.replace(/^\/assets\//, "").replace(/\.[^.]+$/, "");
  return `${BASE}/assets/gen/${key}/${key}-1600w.webp`;
}

const project = (v: number, d = 0.998) => ((v / 1000) * d) / (1 - d);
const band = (o: number, dim: number) => (o * dim * 0.55) / (dim + 0.55 * Math.abs(o));
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const velocity = (h: { x: number; y: number; t: number }[]) => {
  const a = h[0], b = h[h.length - 1], dt = Math.max(16, b.t - a.t);
  return { vx: ((b.x - a.x) / dt) * 1000, vy: ((b.y - a.y) / dt) * 1000 };
};

export function Screens({ items, note }: { items: ScreenItem[]; note: string }) {
  const tsc = useTranslations("landing.screens");
  const box = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const ticks = useRef<HTMLSpanElement>(null);
  const lb = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(0);
  const [lbI, setLbI] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const api = useRef<{ go: (k: number) => void; page: (d: number) => void }>({ go: () => {}, page: () => {} });
  const n = items.length;

  useEffect(() => {
    const bx = box.current!, tr = track.current!, lbx = lb.current!, tk = ticks.current!;
    const cards = [...tr.querySelectorAll<HTMLElement>(".shot")];
    const btns = cards.map((c) => c.querySelector<HTMLElement>("button")!);
    const caps = cards.map((c) => c.querySelector<HTMLElement>("figcaption")!);
    const fills = [...tk.querySelectorAll<HTMLElement>("b")];

    /* ---------------- the strip ---------------- */
    let idx = 0;
    const x = new Spring(0, { response: 0.42, damping: 1 });
    let cachedStepW = cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : 1;
    let cachedBoxW = bx.clientWidth || 1;
    const measureStrip = () => {
      if (cards.length > 1) cachedStepW = Math.max(1, cards[1].offsetLeft - cards[0].offsetLeft);
      cachedBoxW = Math.max(1, bx.clientWidth);
    };
    const minX = () => -(n - 1) * cachedStepW;
    const draw = () => {
      tr.style.transform = `translate3d(${x.x}px,0,0)`;
      const p = -x.x / cachedStepW;
      for (let k = 0; k < cards.length; k++) {
        // depth: the screens beside the current one sit back and dim
        const d = Math.min(1, Math.abs(k - p));
        btns[k].style.transform = `scale(${(1 - d * 0.06).toFixed(4)})`;
        btns[k].style.opacity = (1 - d * 0.55).toFixed(3);
        caps[k].style.opacity = Math.max(0, 1 - d * 1.6).toFixed(3);
      }
      // the progress ticks fill continuously with the strip, not per step
      for (let k = 0; k < fills.length; k++) {
        fills[k].style.transform = `scaleX(${clamp(p - k + 1, 0, 1).toFixed(3)})`;
      }
    };
    const tick: Ticker = (dt) => { x.step(dt); draw(); return !x.rest; };
    const setIdx = (k: number) => { if (k !== idx) { idx = k; setI(k); } };
    const goTo = (k: number, v = 0, damping = 1) => {
      setIdx(clamp(k, 0, n - 1));
      x.tune(0.42, damping); x.t = -idx * cachedStepW; x.v = v;
      if (RM()) { x.snap(x.t); draw(); } else run(tick);
    };
    api.current.go = (k) => goTo(k);
    const place = (raw: number) => {
      const lo = minX();
      x.x = raw > 0 ? band(raw, cachedBoxW) : raw < lo ? lo + band(raw - lo, cachedBoxW) : raw;
      x.v = 0; draw();
    };

    const onKey = (e: KeyboardEvent) => {
      const k = ({ ArrowRight: idx + 1, ArrowLeft: idx - 1, Home: 0, End: n - 1 } as Record<string, number>)[e.key];
      if (k === undefined) return;
      e.preventDefault(); goTo(k);
    };

    // pointer: 10 px of slack decides between a swipe and a page scroll
    let drag: { x0: number; y0: number; s: number; hist: { x: number; y: number; t: number }[]; moved: boolean; id: number } | null = null;
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      stop(tick);
      drag = { x0: e.clientX, y0: e.clientY, s: x.x, hist: [{ x: e.clientX, y: 0, t: e.timeStamp }], moved: false, id: e.pointerId };
    };
    const onMove = (e: PointerEvent) => {
      if (!drag) return;
      const dx = e.clientX - drag.x0;
      if (!drag.moved) {
        if (Math.abs(dx) < 10) return;
        if (Math.abs(e.clientY - drag.y0) > Math.abs(dx)) { drag = null; goTo(idx); return; }
        drag.moved = true; bx.setPointerCapture(drag.id); bx.classList.add("dragging");
      }
      place(drag.s + dx);
      drag.hist.push({ x: e.clientX, y: 0, t: e.timeStamp });
      if (drag.hist.length > 6) drag.hist.shift();
    };
    const onUp = (e: PointerEvent) => {
      if (!drag) return;
      const d = drag; drag = null; bx.classList.remove("dragging");
      if (!d.moved) {
        const b = (e.target as HTMLElement).closest?.<HTMLElement>("button[data-i]");
        if (b) open(Number(b.dataset.i)); else goTo(idx);
        return;
      }
      const { vx } = velocity(d.hist);
      const startI = Math.round(-d.s / cachedStepW);
      const k = Math.round(-(x.x + project(vx) * 0.35) / cachedStepW);
      goTo(clamp(k, startI - 2, startI + 2), vx, 0.86);
    };
    const onCancel = () => { drag = null; bx.classList.remove("dragging"); goTo(idx); };
    // keyboard activation of a card (pointer activation is handled on pointerup)
    const onClick = (e: MouseEvent) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>("button[data-i]");
      if (b && e.detail === 0) open(Number(b.dataset.i));
    };

    // trackpad: a sideways two-finger swipe moves the strip 1:1 and the
    // system's own momentum carries it; when the events stop it settles
    let wh: { start: number; raw: number; timer: number } | null = null;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || drag) return;
      e.preventDefault();
      if (!wh) { stop(tick); wh = { start: x.x, raw: x.x, timer: 0 }; }
      wh.raw -= e.deltaMode === 1 ? e.deltaX * 16 : e.deltaX;
      place(wh.raw);
      window.clearTimeout(wh.timer);
      wh.timer = window.setTimeout(() => {
        const w = wh!; wh = null;
        const sw = cachedStepW, net = w.raw - w.start, from = Math.round(-w.start / sw);
        let k = Math.round(-w.raw / sw);
        if (k === from && Math.abs(net) > sw * 0.15) k = from - Math.sign(net);
        goTo(k);
      }, 120);
    };
    let resizeRaf = 0;
    const onResize = () => {
      if (resizeRaf) return;
      resizeRaf = requestAnimationFrame(() => {
        resizeRaf = 0;
        measureStrip();
        x.snap(-idx * cachedStepW);
        draw();
      });
    };
    bx.addEventListener("keydown", onKey);
    bx.addEventListener("pointerdown", onDown);
    bx.addEventListener("pointermove", onMove);
    bx.addEventListener("pointerup", onUp);
    bx.addEventListener("pointercancel", onCancel);
    bx.addEventListener("click", onClick);
    bx.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("resize", onResize, { passive: true });
    draw();

    /* ---------------- full size ---------------- */
    const img = lbx.querySelector<HTMLImageElement>("img")!;
    const bg = lbx.querySelector<HTMLElement>(".bg")!;
    const ui = [...lbx.querySelectorAll<HTMLElement>(".lb-ui")];
    const sx = new Spring(0), sy = new Spring(0), ss = new Spring(1), so = new Spring(0), sf = new Spring(1);
    [sx, sy, ss, so, sf].forEach((s) => s.tune(0.38, 1));
    sf.tune(0.3, 1);
    const all = [sx, sy, ss, so, sf];
    let cur = -1, zoom = false, last: HTMLElement | null = null, hidden: HTMLElement | null = null;
    let base = { x: 0, y: 0, w: 0, h: 0 };
    const fit = () => {
      const pad = innerWidth < 700 ? 12 : 48, chrome = 64;
      const w = Math.min(innerWidth - pad * 2, ((innerHeight - chrome * 2) * 3456) / 2088);
      const h = (w * 2088) / 3456;
      return { x: (innerWidth - w) / 2, y: Math.max(chrome, (innerHeight - h) / 2), w, h };
    };
    const zoomScale = () => Math.max(2, 1728 / base.w);
    const range = (z: number) => {
      const W = base.w * z, H = base.h * z;
      return {
        x: W <= innerWidth ? [(innerWidth - W) / 2, (innerWidth - W) / 2] : [innerWidth - W, 0],
        y: H <= innerHeight ? [(innerHeight - H) / 2, (innerHeight - H) / 2] : [innerHeight - H, 0],
      };
    };
    const paint = () => {
      img.style.transform = `translate3d(${sx.x}px,${sy.x}px,0) scale(${ss.x})`;
      img.style.opacity = clamp(sf.x, 0, 1).toFixed(3);
      bg.style.opacity = (clamp(so.x, 0, 1) * 0.97).toFixed(3);
      const u = clamp(so.x, 0, 1).toFixed(3);
      for (let j = 0; j < ui.length; j++) ui[j].style.opacity = u;
    };
    const lbTick: Ticker = (dt) => {
      all.forEach((s) => s.step(dt));
      paint();
      const done = all.every((s) => s.rest);
      if (done && so.t === 0) {
        lbx.classList.remove("open");
        if (hidden) hidden.style.visibility = "";
        hidden = null;
      }
      return !done;
    };
    const go = () => { if (RM()) all.forEach((s) => s.snap(s.t)); run(lbTick); };
    const hide = (k: number) => {
      if (hidden) hidden.style.visibility = "";
      hidden = btns[k];
      hidden.style.visibility = "hidden";
    };
    const preload = (k: number) => { if (k >= 0 && k < n) new Image().src = lightboxSrc(items[k]); };
    const show = (k: number) => {
      cur = k; setLbI(k);
      const preferred = lightboxSrc(items[k]);
      img.onerror = preferred !== items[k].src ? () => { img.onerror = null; img.src = items[k].src; } : null;
      img.src = preferred;
      img.alt = tsc("alt", { title: items[k].title });
      preload(k - 1); preload(k + 1);
    };
    const setZoom = (z: boolean) => { zoom = z; lbx.classList.toggle("zoomed", z); setZoomed(z); };
    const home = () => { setZoom(false); ss.t = 1; sx.t = base.x; sy.t = base.y; };

    function open(k: number) {
      last = document.activeElement as HTMLElement | null;
      const r = btns[k].getBoundingClientRect();
      if (k !== idx) goTo(k);
      base = fit();
      img.style.width = `${base.w}px`;
      img.style.height = `${base.h}px`;
      show(k);
      lbx.classList.add("open");
      hide(k);
      setZoom(false);
      sx.snap(r.left); sy.snap(r.top); ss.snap(r.width / base.w); so.snap(0); sf.snap(1);
      sx.t = base.x; sy.t = base.y; ss.t = 1; so.t = 1;
      paint(); go();
      lbx.querySelector<HTMLElement>(".close")?.focus({ preventScroll: true });
    }
    const page = (d: number, v = 0) => {
      const k = cur + d;
      if (zoom) home();
      if (k < 0 || k >= n) { sx.t = base.x; sx.v = -d * 900 + v; go(); return; }
      show(k);
      x.snap(-k * cachedStepW); setIdx(k); draw(); hide(k);
      sx.snap(base.x + d * Math.min(160, innerWidth * 0.14)); sx.v = v;
      sx.t = base.x; sy.t = base.y; ss.t = 1; sf.snap(0); sf.t = 1;
      go();
    };
    api.current.page = page;
    const shut = (vy = 0) => {
      const r = btns[cur].getBoundingClientRect();
      setZoom(false);
      sx.t = r.left; sy.t = r.top; ss.t = r.width / base.w; so.t = 0; sf.t = 1; sy.v = vy;
      go();
      last?.focus?.({ preventScroll: true });
    };
    const zoomAt = (px: number, py: number) => {
      const z = zoomScale(), rg = range(z);
      const ix = (px - sx.x) / ss.x, iy = (py - sy.x) / ss.x;
      setZoom(true);
      ss.t = z;
      sx.t = clamp(px - ix * z, rg.x[0], rg.x[1]);
      sy.t = clamp(py - iy * z, rg.y[0], rg.y[1]);
      go();
    };

    const onDocKey = (e: KeyboardEvent) => {
      if (!lbx.classList.contains("open") || so.t !== 1) return;
      if (e.key === "Escape") { e.preventDefault(); shut(); }
      else if (e.key === "ArrowRight") { e.preventDefault(); page(1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); page(-1); }
      else if (e.key === "Tab") {
        const f = [...lbx.querySelectorAll<HTMLButtonElement>("button:not([disabled])")];
        const at = f.indexOf(document.activeElement as HTMLButtonElement);
        e.preventDefault();
        f[(at + (e.shiftKey ? -1 : 1) + f.length) % f.length]?.focus();
      }
    };
    let pd: { x0: number; y0: number; sx: number; sy: number; hist: { x: number; y: number; t: number }[]; axis: "" | "x" | "y"; onImg: boolean } | null = null;
    const lbDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest("button") || so.t !== 1) return;
      lbx.setPointerCapture(e.pointerId);
      stop(lbTick);
      pd = { x0: e.clientX, y0: e.clientY, sx: sx.x, sy: sy.x, hist: [{ x: e.clientX, y: e.clientY, t: e.timeStamp }], axis: "", onImg: e.target === img };
    };
    const lbMove = (e: PointerEvent) => {
      if (!pd) return;
      const dx = e.clientX - pd.x0, dy = e.clientY - pd.y0;
      pd.hist.push({ x: e.clientX, y: e.clientY, t: e.timeStamp });
      if (pd.hist.length > 6) pd.hist.shift();
      if (zoom) {
        const rg = range(ss.x);
        const rx = pd.sx + dx, ry = pd.sy + dy;
        sx.x = rx < rg.x[0] ? rg.x[0] + band(rx - rg.x[0], innerWidth) : rx > rg.x[1] ? rg.x[1] + band(rx - rg.x[1], innerWidth) : rx;
        sy.x = ry < rg.y[0] ? rg.y[0] + band(ry - rg.y[0], innerHeight) : ry > rg.y[1] ? rg.y[1] + band(ry - rg.y[1], innerHeight) : ry;
        paint(); return;
      }
      if (!pd.axis) {
        if (Math.hypot(dx, dy) < 10) return;
        pd.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      }
      if (pd.axis === "x") {
        const end = (cur === 0 && dx > 0) || (cur === n - 1 && dx < 0);
        sx.x = pd.sx + (end ? band(dx, innerWidth) : dx);
        sf.x = 1 - Math.min(0.5, Math.abs(dx) / innerWidth);
      } else {
        sy.x = pd.sy + (dy < 0 ? band(dy, innerHeight) : dy); sx.x = pd.sx + dx * 0.4;
        const k = clamp(dy / 400, 0, 1);
        ss.x = 1 - k * 0.25; so.x = 1 - k;
      }
      paint();
    };
    const lbUp = (e: PointerEvent) => {
      if (!pd) return;
      const p = pd; pd = null;
      const dx = e.clientX - p.x0, dy = e.clientY - p.y0;
      const { vx, vy } = velocity(p.hist);
      if (Math.hypot(dx, dy) < 6) {
        if (zoom) { home(); go(); } else if (p.onImg) zoomAt(e.clientX, e.clientY); else shut();
        return;
      }
      if (zoom) {
        const rg = range(ss.x);
        sx.t = clamp(sx.x + project(vx, 0.995), rg.x[0], rg.x[1]);
        sy.t = clamp(sy.x + project(vy, 0.995), rg.y[0], rg.y[1]);
        sx.v = vx; sy.v = vy; go(); return;
      }
      if (p.axis === "x") {
        const proj = dx + project(vx, 0.99);
        const d = proj < -innerWidth * 0.18 ? 1 : proj > innerWidth * 0.18 ? -1 : 0;
        if (d && cur + d >= 0 && cur + d < n) { page(d, vx); return; }
        sx.t = base.x; sx.v = vx; sf.t = 1; go(); return;
      }
      const proj = dy + project(vy, 0.99);
      if (proj > 140) shut(vy);
      else { sx.t = base.x; sy.t = base.y; ss.t = 1; so.t = 1; sy.v = vy; go(); }
    };
    const lbCancel = () => { if (!pd) return; pd = null; if (!zoom) { sx.t = base.x; sy.t = base.y; ss.t = 1; so.t = 1; sf.t = 1; go(); } };
    const lbClick = (e: MouseEvent) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>("button");
      if (!b) return;
      if (b.classList.contains("close")) shut();
      else if (b.dataset.d) page(Number(b.dataset.d));
    };
    let lbResizeRaf = 0;
    const lbResize = () => {
      if (!lbx.classList.contains("open") || so.t !== 1 || lbResizeRaf) return;
      lbResizeRaf = requestAnimationFrame(() => {
        lbResizeRaf = 0;
        base = fit();
        img.style.width = `${base.w}px`; img.style.height = `${base.h}px`;
        setZoom(false); sx.snap(base.x); sy.snap(base.y); ss.snap(1); paint();
      });
    };
    document.addEventListener("keydown", onDocKey);
    lbx.addEventListener("pointerdown", lbDown);
    lbx.addEventListener("pointermove", lbMove);
    lbx.addEventListener("pointerup", lbUp);
    lbx.addEventListener("pointercancel", lbCancel);
    lbx.addEventListener("click", lbClick);
    window.addEventListener("resize", lbResize, { passive: true });
    return () => {
      stop(tick); stop(lbTick);
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      if (lbResizeRaf) cancelAnimationFrame(lbResizeRaf);
      if (wh) window.clearTimeout(wh.timer);
      bx.removeEventListener("keydown", onKey);
      bx.removeEventListener("pointerdown", onDown);
      bx.removeEventListener("pointermove", onMove);
      bx.removeEventListener("pointerup", onUp);
      bx.removeEventListener("pointercancel", onCancel);
      bx.removeEventListener("click", onClick);
      bx.removeEventListener("wheel", onWheel);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("keydown", onDocKey);
      lbx.removeEventListener("pointerdown", lbDown);
      lbx.removeEventListener("pointermove", lbMove);
      lbx.removeEventListener("pointerup", lbUp);
      lbx.removeEventListener("pointercancel", lbCancel);
      lbx.removeEventListener("click", lbClick);
      window.removeEventListener("resize", lbResize);
    };
    // items and labels are fixed for the life of the page
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const it = items[lbI];
  return (
    <>
      <div className="shots rv" style={{ ["--i" as string]: 2 }} ref={box} tabIndex={0} role="region" aria-roledescription="carousel" aria-label={tsc("aria")}>
        <div className="track" ref={track}>
          {items.map((s, k) => (
            <figure className="shot" key={s.src} aria-roledescription="slide" aria-label={tsc("slide", { n: k + 1, total: n, title: s.title })}>
              <button type="button" data-i={k} aria-label={tsc("view", { title: s.title })}>
                {s.picture}
              </button>
              <figcaption><span className="t">{s.title}</span><span className="d">{s.detail}</span></figcaption>
            </figure>
          ))}
        </div>
      </div>
      <div className="shots-foot">
        <button className="sq" type="button" aria-label={tsc("prev")} disabled={i === 0} onClick={() => api.current.go(i - 1)}>←</button>
        <button className="sq" type="button" aria-label={tsc("next")} disabled={i === n - 1} onClick={() => api.current.go(i + 1)}>→</button>
        <span className="count" aria-live="polite">{tsc("count", { n: i + 1, total: n })}</span>
        <span className="ticks" ref={ticks}>
          {items.map((s, k) => (
            <button key={s.src} type="button" className="tick" aria-label={tsc("goTo", { title: s.title })} aria-current={k === i ? "true" : undefined} onClick={() => api.current.go(k)}>
              <b />
            </button>
          ))}
        </span>
        <span className="capture-note small muted" data-capture-note>{note}</span>
      </div>
      <div className="lb" ref={lb} role="dialog" aria-modal="true" aria-label={tsc("lbAria")}>
        <div className="bg" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img alt="" decoding="async" draggable={false} />
        <div className="lb-top lb-ui">
          <span className="count">{tsc("count", { n: lbI + 1, total: n })}</span>
          <span className="small muted hint">{zoomed ? tsc("lbHintZoomed") : tsc("lbHint")}</span>
          <button className="close btn secondary" type="button">{tsc("close")}</button>
        </div>
        <div className="cap lb-ui">
          <p><span className="t">{it.title}</span> <span className="muted">{it.detail}</span></p>
          <span className="nav">
            <button className="sq" type="button" data-d="-1" aria-label={tsc("prev")} disabled={lbI === 0}>←</button>
            <button className="sq" type="button" data-d="1" aria-label={tsc("next")} disabled={lbI === n - 1}>→</button>
          </span>
        </div>
        <p className="sr" aria-live="polite">{tsc("slide", { n: lbI + 1, total: n, title: it.title })}</p>
      </div>
    </>
  );
}
