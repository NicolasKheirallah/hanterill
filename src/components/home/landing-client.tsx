"use client";
/**
 * The homepage's interactive parts, ported from design/redesign/index.html.
 * Each one renders its markup once and then moves on springs from the shared
 * ticker in lib/spring.ts, so every motion starts from where the thing is and
 * can be grabbed or redirected mid-flight.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Spring, run, stop } from "@/lib/spring";
import { NEUTRAL_MV, WARN_MV } from "@/lib/cell-scale";
import { batteryDemo, cellOffsets, cellVoltage } from "@/lib/demo-data";
import { ChoiceRow, RM } from "@/components/redesign/fx";

/* ============================================================
   Battery cell map: sample data + spring field under the pointer.
============================================================ */
type CellState = { el: HTMLElement; m: number; g: number; v: number; x: Spring; y: Spring; s: Spring; kick: number; kickAmp: number };

const VS = Array.from({ length: 108 }, (_, i) => cellVoltage(i));
const VS_MEAN = VS.reduce((a, b) => a + b, 0) / VS.length;
const VS_MIN = Math.min(...VS);
const VS_MAX = Math.max(...VS);
const VS_IMIN = VS.indexOf(VS_MIN);
const VS_IMAX = VS.indexOf(VS_MAX);

export function CellMap({ more }: { more: ReactNode }) {
  const tb = useTranslations("landing.battery");
  const [view, setView] = useState<"volt" | "dev">("volt");
  const map = useRef<HTMLDivElement>(null);
  const selV = useRef<HTMLDivElement>(null);
  const selL = useRef<HTMLDivElement>(null);
  const selD = useRef<HTMLDivElement>(null);
  const live = useRef<HTMLParagraphElement>(null);
  const api = useRef<{ ripple: () => void } | null>(null);

  const vs = VS;
  const mean = VS_MEAN;
  const min = VS_MIN, max = VS_MAX;
  const iMin = VS_IMIN, iMax = VS_IMAX;
  const band = (mv: number) => (Math.abs(mv) <= NEUTRAL_MV ? "within" : Math.abs(mv) <= WARN_MV ? "drift" : "over");
  const bg = (i: number) => {
    if (view === "volt") {
      const k = (vs[i] - min) / (max - min);
      return `color-mix(in oklab, var(--ink) calc(var(--ramp-lo) + (var(--ramp-hi) - var(--ramp-lo)) * ${k.toFixed(3)}), var(--canvas))`;
    }
    const b = band(cellOffsets[i]);
    return b === "within" ? "var(--hair-strong)" : b === "drift" ? "var(--warn)" : "var(--fault)";
  };

  useEffect(() => {
    const box = map.current;
    if (!box) return;
    const els = [...box.querySelectorAll<HTMLElement>(".cell")];
    const elToIdx = new Map<HTMLElement, number>();
    const cells: CellState[] = els.map((el, i) => {
      elToIdx.set(el, i);
      return {
        el, m: Math.floor(i / 4), g: i % 4, v: vs[i],
        x: new Spring(0, { response: 0.38, damping: 1 }), y: new Spring(0, { response: 0.38, damping: 1 }),
        s: new Spring(1, { response: 0.34, damping: 1 }), kick: 0, kickAmp: 0,
      };
    });
    let sel = -1;
    let ptr: { x: number; y: number } | null = null;
    let rects: { x: number; y: number }[] = [];
    const sign = (d: number) => (d > 0 ? "+" : d < 0 ? "−" : "");

    function field(dt: number, now: number) {
      let moving = false;
      const R = 110;
      for (let i = 0; i < cells.length; i++) {
        const c = cells[i];
        let tx = 0, ty = 0, ts = 1;
        if (ptr && rects[i] && !RM()) {
          const dx = rects[i].x - ptr.x, dy = rects[i].y - ptr.y, d = Math.hypot(dx, dy);
          if (d < R) { const f = Math.pow(1 - d / R, 2); tx = (dx / (d || 1)) * f * 7; ty = (dy / (d || 1)) * f * 7; ts = 1 - f * 0.18; }
        }
        if (c.kick && now >= c.kick) { c.s.v -= 7 * c.kickAmp; c.y.v -= 40 * c.kickAmp; c.kick = 0; }
        c.x.t = tx; c.y.t = ty; c.s.t = ts;
        const wasRest = c.x.rest && c.y.rest && c.s.rest;
        c.x.step(dt); c.y.step(dt); c.s.step(dt);
        const nowRest = c.x.rest && c.y.rest && c.s.rest;
        if (!wasRest || !nowRest) {
          c.el.style.transform = `translate(${c.x.x.toFixed(2)}px,${c.y.x.toFixed(2)}px) scale(${c.s.x.toFixed(3)})`;
        }
        if (!nowRest || c.kick) moving = true;
      }
      // Stop ticking as soon as all springs settle — even while the pointer rests
      // over the map. Moving the pointer restarts the ticker via onMove.
      return moving;
    }
    const measure = () => {
      rects = cells.map((c) => { const r = c.el.getBoundingClientRect(); return { x: r.left + r.width / 2 - c.x.x, y: r.top + r.height / 2 - c.y.x }; });
    };
    function select(i: number, announce = true) {
      if (sel >= 0) { cells[sel].el.classList.remove("sel"); cells[sel].el.setAttribute("aria-selected", "false"); }
      sel = i;
      const c = cells[i];
      c.el.classList.add("sel");
      c.el.setAttribute("aria-selected", "true");
      box!.setAttribute("aria-activedescendant", c.el.id);
      const d = Math.round((c.v - mean) * 10000) / 10;
      if (selV.current) selV.current.innerHTML = `${c.v.toFixed(3)}<small>V</small>`;
      if (selL.current) selL.current.textContent = tb("selLabel", { module: c.m + 1, group: c.g + 1 });
      if (selD.current) selD.current.innerHTML = `${sign(d)}${Math.abs(d).toFixed(1)}<small>mV</small>`;
      if (announce && live.current) {
        live.current.textContent = tb("cellLive", { module: c.m + 1, group: c.g + 1, volts: c.v.toFixed(3), mv: Math.abs(d).toFixed(1), dir: d >= 0 ? tb("above") : tb("below") });
      }
      c.s.v -= 6;
      run(field);
    }
    function ripple(src: CellState) {
      if (RM()) return;
      if (!rects.length) measure();
      const r0 = rects[cells.indexOf(src)], now = performance.now();
      cells.forEach((c, i) => { const d = Math.hypot(rects[i].x - r0.x, rects[i].y - r0.y); c.kick = now + d * 1.6; c.kickAmp = Math.max(0.15, 1 - d / 900); });
      run(field);
    }
    api.current = { ripple: () => ripple(cells[sel >= 0 ? sel : 54]) };

    const cols = () => getComputedStyle(box).gridTemplateColumns.split(" ").length;
    const pos = (i: number) => { const m = Math.floor(i / 4), g = i % 4, c = cols(); return { c: (m % c) * 2 + (g % 2), r: Math.floor(m / c) * 2 + Math.floor(g / 2) }; };
    const idx = (cc: number, r: number) => { const c = cols(); const m = Math.min(26, Math.floor(r / 2) * c + Math.floor(cc / 2)); return m * 4 + (r % 2) * 2 + (cc % 2); };
    const onKey = (e: KeyboardEvent) => {
      const k = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, number[]>)[e.key];
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (sel >= 0) ripple(cells[sel]); return; }
      if (e.key === "Home") { e.preventDefault(); select(0); return; }
      if (e.key === "End") { e.preventDefault(); select(107); return; }
      if (!k) return;
      e.preventDefault();
      if (sel < 0) { select(iMin); return; }
      const p = pos(sel), c = cols();
      select(idx(Math.max(0, Math.min(c * 2 - 1, p.c + k[0])), Math.max(0, Math.min(Math.ceil(27 / c) * 2 - 1, p.r + k[1]))));
    };
    const onFocus = () => { if (sel < 0) select(iMin); };
    const onEnter = () => measure();
    const onMove = (e: PointerEvent) => {
      if (!rects.length) measure();
      ptr = { x: e.clientX, y: e.clientY };
      const i = elToIdx.get(e.target as HTMLElement);
      if (i !== undefined && i !== sel) select(i, false);
      run(field);
    };
    const onLeave = () => { ptr = null; run(field); };
    const onDown = (e: PointerEvent) => { const i = elToIdx.get(e.target as HTMLElement); if (i !== undefined) { select(i); ripple(cells[i]); } };
    const forget = () => { rects = []; };
    box.addEventListener("keydown", onKey);
    box.addEventListener("focus", onFocus);
    box.addEventListener("pointerenter", onEnter);
    box.addEventListener("pointermove", onMove);
    box.addEventListener("pointerleave", onLeave);
    box.addEventListener("pointerdown", onDown);
    window.addEventListener("scroll", forget, { passive: true });
    window.addEventListener("resize", forget, { passive: true });
    return () => {
      stop(field);
      box.removeEventListener("keydown", onKey);
      box.removeEventListener("focus", onFocus);
      box.removeEventListener("pointerenter", onEnter);
      box.removeEventListener("pointermove", onMove);
      box.removeEventListener("pointerleave", onLeave);
      box.removeEventListener("pointerdown", onDown);
      window.removeEventListener("scroll", forget);
      window.removeEventListener("resize", forget);
    };
    // the sample set is fixed; labels follow the locale of the page
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pick = (v: "volt" | "dev") => { setView(v); requestAnimationFrame(() => api.current?.ripple()); };

  return (
    <div className="battery">
      <div className="rv" style={{ ["--i" as string]: 2 }}>
        <ChoiceRow
          label={tb("viewLabel")}
          value={view}
          onChange={pick}
          options={[{ id: "volt", label: tb("volt") }, { id: "dev", label: tb("dev") }] as const}
        />
        <div className="map-rows">
          <div className="map" ref={map} role="listbox" tabIndex={0} aria-label={tb("mapAria")}>
            {Array.from({ length: 27 }, (_, m) => (
              <div className="mod" key={m}>
                <span className="mn">{String(m + 1).padStart(2, "0")}</span>
                {Array.from({ length: 4 }, (_, g) => {
                  const i = m * 4 + g;
                  return (
                    <div
                      key={g}
                      id={`hx-c${i}`}
                      className={`cell${i === iMin || i === iMax ? " ext" : ""}`}
                      role="option"
                      aria-selected={false}
                      aria-label={tb("cellAria", { module: m + 1, group: g + 1, volts: vs[i].toFixed(3) })}
                      style={{ backgroundColor: bg(i) }}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
        <div className="legend">
          {view === "volt" ? (
            <>
              <span>{min.toFixed(3)} V</span>
              <span className="ramp" />
              <span>{max.toFixed(3)} V</span>
            </>
          ) : (
            <span className="bins">
              <span><i style={{ background: "var(--hair-strong)" }} />{tb("within")}</span>
              <span><i style={{ background: "var(--warn)" }} />{tb("drift")}</span>
              <span><i style={{ background: "var(--fault)" }} />{tb("over")}</span>
            </span>
          )}
        </div>
      </div>
      <div className="rv" style={{ ["--i" as string]: 3 }}>
        <div className="pair" style={{ marginBottom: 28 }}>
          <div className="fig"><div className="v" ref={selV}>–</div><div className="label" ref={selL}>{tb("select")}</div></div>
          <div className="fig"><div className="v" ref={selD}>–</div><div className="label">{tb("fromMean")}</div></div>
        </div>
        <ul className="kv">
          <li><span className="k">{tb("mean")}</span><span className="val">{mean.toFixed(3)} V</span></li>
          <li><span className="k">{tb("spread")}</span><span className="val">{Math.round((max - min) * 1000)} mV</span></li>
          <li><span className="k">{tb("lowest")}</span><span className="val">{tb("atModule", { volts: min.toFixed(3), module: Math.floor(iMin / 4) + 1 })}</span></li>
          <li><span className="k">{tb("highest")}</span><span className="val">{tb("atModule", { volts: max.toFixed(3), module: Math.floor(iMax / 4) + 1 })}</span></li>
          <li><span className="k">{tb("temp")}</span><span className="val">{batteryDemo.tempMin.toFixed(1)} – {batteryDemo.tempMax.toFixed(1)} °C</span></li>
        </ul>
        <p className="small muted" style={{ marginTop: 16 }}>{tb("note")}</p>
        {more}
        <p className="sr" ref={live} aria-live="polite" />
      </div>
    </div>
  );
}

export { Screens, type ScreenItem } from "./Screens";

export {
  VehicleList,
  HoldConfirm,
  FaqList,
  DownloadList,
  type VehicleRow,
  type DownloadRow,
} from "./LandingControls";
