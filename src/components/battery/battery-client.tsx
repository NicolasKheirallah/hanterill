"use client";
/**
 * The interactive parts of the Battery health page, ported from
 * design/redesign/battery-health.html. Values come from the site's sample set
 * in lib/demo-data.ts; motion runs on the shared spring ticker.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Spring, run, stop, type Ticker } from "@/lib/spring";
import { NEUTRAL_MV, WARN_MV } from "@/lib/cell-scale";
import { batteryDemo, cellOffsets, cellVoltage, demoVehicle, moduleTemps } from "@/lib/demo-data";
import { ChoiceRow } from "@/components/redesign/fx";

const RM = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const signed = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : "±"}${Math.abs(n)}`;

/* ============================================================
   The instrument: the number counts up on a spring and the 100
   ticks fill behind it, one per percent. Below it, three detail
   levels; rows join and leave in place while the height follows.
============================================================ */
export type LevelRow = { min: 0 | 1 | 2; k: string; v: string; mono?: boolean };

export function Gauge({ rows, note }: { rows: LevelRow[]; note: ReactNode }) {
  const tb = useTranslations("batteryPage");
  const num = useRef<HTMLParagraphElement>(null);
  const ticks = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const [level, setLevel] = useState<"0" | "1" | "2">("0");
  const from = useRef<{ h: number; shown: Set<string> } | null>(null);
  const soh = batteryDemo.soh;

  useEffect(() => {
    const out = num.current!, T = [...ticks.current!.querySelectorAll<HTMLElement>("i")];
    let lastWhole = -1;
    const draw = (v: number) => {
      out.innerHTML = `${v.toFixed(1)}<small>%</small>`;
      const whole = Math.floor(v);
      if (whole !== lastWhole) {
        const start = Math.max(0, Math.min(lastWhole, whole));
        const end = Math.min(T.length - 1, Math.max(lastWhole, whole));
        for (let i = start; i <= end; i++) {
          T[i].className = i < whole ? "on" : i === whole ? "part" : "";
        }
        lastWhole = whole;
      }
      if (whole >= 0 && whole < T.length) {
        T[whole].style.setProperty("--f", (v - whole).toFixed(2));
      }
    };
    if (RM()) { draw(soh); return; }
    const s = new Spring(0, { response: 1.1, damping: 1 });
    s.t = soh;
    let tick: Ticker | null = null;
    let timer = 0;
    // start when the instrument is on screen, not before
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      tick = (dt) => { s.step(dt); draw(Math.max(0, Math.min(soh, s.x))); if (s.rest) { draw(soh); return false; } return true; };
      timer = window.setTimeout(() => tick && run(tick), 350);
    });
    io.observe(out);
    return () => { io.disconnect(); window.clearTimeout(timer); if (tick) stop(tick); };
  }, [soh]);

  const pick = (l: "0" | "1" | "2") => {
    const el = body.current!;
    from.current = {
      h: el.getBoundingClientRect().height,
      shown: new Set([...el.querySelectorAll("li:not([hidden])")].map((r) => r.textContent ?? "")),
    };
    setLevel(l);
  };
  useLayoutEffect(() => {
    const el = body.current!, f = from.current;
    from.current = null;
    if (!f || RM()) return;
    const to = el.getBoundingClientRect().height;
    const h = new Spring(f.h, { response: 0.38, damping: 1 });
    h.t = to;
    el.style.height = `${f.h}px`;
    const tick: Ticker = (dt) => { h.step(dt); el.style.height = `${h.x}px`; if (h.rest) { el.style.height = ""; return false; } return true; };
    run(tick);
    [...el.querySelectorAll<HTMLElement>("li:not([hidden])")]
      .filter((r) => !f.shown.has(r.textContent ?? ""))
      .forEach((r, i) => r.animate([{ opacity: 0, transform: "translateY(-6px)" }, { opacity: 1, transform: "none" }], { duration: 320, delay: i * 45, easing: "cubic-bezier(.2,.7,.2,1)", fill: "backwards" }));
    return () => stop(tick);
  }, [level]);

  return (
    <div className="bh-gauge">
      <div className="bh-g-top">
        <p className="label">{tb("sohLabel")}</p>
        <p className="label">{tb("car", { model: demoVehicle.model, year: demoVehicle.modelYear, odometer: demoVehicle.odometer })}</p>
      </div>
      <p className="bh-g-num" ref={num} aria-label={`${tb("sohLabel")} ${soh.toFixed(1)} %`}>0.0<small>%</small></p>
      <p className="bh-g-l">
        <span className="ok"><i aria-hidden />{tb("good")}</span>
        <span className="label">{tb("reportedBy")}</span>
      </p>
      <div className="bh-ticks" ref={ticks} aria-hidden>
        {Array.from({ length: 100 }, (_, i) => <i key={i} />)}
      </div>
      <div className="bh-scale" aria-hidden><span>0</span><span>50</span><span>100 %</span></div>
      <div className="bh-level">
        <ChoiceRow
          label={tb("levelLabel")}
          value={level}
          onChange={pick}
          options={[
            { id: "0", label: tb("levels.simple") },
            { id: "1", label: tb("levels.detailed") },
            { id: "2", label: tb("levels.engineering") },
          ] as const}
        />
        <div className="bh-lv-body" ref={body}>
          <ul className="bh-lv-rows">
            {rows.map((r) => (
              <li key={r.k} hidden={r.min > Number(level)}>
                <span className="k">{r.k}</span>
                <span className={`val${r.mono ? " mono" : ""}`}>{r.v}</span>
              </li>
            ))}
          </ul>
          {level === "2" ? <p className="bh-lv-note">{note}</p> : null}
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   The cell map: three views of the same 108 values. Switching
   view paints outward from the selected cell, like a wave.
============================================================ */
const BAND = { within: "var(--hair-strong)", drift: "var(--warn)", over: "var(--fault)" } as const;
const band = (mv: number) => (Math.abs(mv) <= NEUTRAL_MV ? "within" : Math.abs(mv) <= WARN_MV ? "drift" : "over");
const mix = (k: number) => `color-mix(in oklab, var(--ink) calc(var(--ramp-lo) + (var(--ramp-hi) - var(--ramp-lo)) * ${k.toFixed(3)}), var(--canvas))`;

const PACK_LO = Math.min(...cellOffsets);
const PACK_HI = Math.max(...cellOffsets);
const PACK_IMIN = cellOffsets.indexOf(PACK_LO);
const PACK_IMAX = cellOffsets.indexOf(PACK_HI);
const PACK_TLO = Math.min(...moduleTemps);
const PACK_THI = Math.max(...moduleTemps);

export function PackMap() {
  const tb = useTranslations("batteryPage");
  const [view, setView] = useState<"volt" | "dev" | "temp">("dev");
  const lo = PACK_LO, hi = PACK_HI;
  const iMin = PACK_IMIN, iMax = PACK_IMAX;
  const tLo = PACK_TLO, tHi = PACK_THI;
  const [sel, setSel] = useState(iMax);
  const [live, setLive] = useState("");
  const map = useRef<HTMLDivElement>(null);
  // the cell the last view change started from; the colour wave spreads out from it
  const [origin, setOrigin] = useState(-1);

  const m = Math.floor(sel / 4), g = sel % 4, mv = cellOffsets[sel];
  const select = (i: number, announce: boolean) => {
    setSel(i);
    if (announce) {
      const o = cellOffsets[i];
      setLive(tb("cellLive", { module: Math.floor(i / 4) + 1, group: (i % 4) + 1, volts: cellVoltage(i).toFixed(3), mv: Math.abs(o), dir: o >= 0 ? tb("above") : tb("below") }));
    }
  };
  const pickView = (v: "volt" | "dev" | "temp") => { setOrigin(sel); setView(v); };

  const cellStyles = useMemo(() => {
    const rm = RM();
    const b = origin >= 0 ? Math.floor(origin / 4) : -1;
    return Array.from({ length: 108 }, (_, i) => {
      const a = Math.floor(i / 4);
      const d = b < 0 || rm
        ? 0
        : Math.round((Math.abs((a % 9) - (b % 9)) + Math.abs(Math.floor(a / 9) - Math.floor(b / 9)) * 1.4) * 28);
      const bg =
        view === "volt" ? mix((cellOffsets[i] - lo) / (hi - lo))
          : view === "dev" ? BAND[band(cellOffsets[i])]
          : mix((moduleTemps[a] - tLo) / (tHi - tLo));
      return { backgroundColor: bg, ["--d" as string]: d };
    });
  }, [view, origin, lo, hi, tLo, tHi]);

  const cellArias = useMemo(
    () =>
      Array.from({ length: 108 }, (_, i) =>
        tb("cellAria", { module: Math.floor(i / 4) + 1, group: (i % 4) + 1, volts: cellVoltage(i).toFixed(3) }),
      ),
    [tb],
  );

  useEffect(() => {
    const box = map.current!;
    const cols = () => getComputedStyle(box).gridTemplateColumns.split(" ").length;
    const pos = (i: number) => { const mm = Math.floor(i / 4), gg = i % 4, c = cols(); return { c: (mm % c) * 2 + (gg % 2), r: Math.floor(mm / c) * 2 + Math.floor(gg / 2) }; };
    const idx = (cc: number, r: number) => { const c = cols(), mm = Math.min(26, Math.floor(r / 2) * c + Math.floor(cc / 2)); return mm * 4 + (r % 2) * 2 + (cc % 2); };
    const cellAt = (t: EventTarget | null) => (t as HTMLElement | null)?.closest?.<HTMLElement>(".bh-cell");
    let cur = iMax;
    const go = (i: number, announce: boolean) => { cur = i; select(i, announce); };
    const onMove = (e: PointerEvent) => { const el = cellAt(e.target); if (el) { const i = Number(el.dataset.i); if (i !== cur) go(i, false); } };
    const onDown = (e: PointerEvent) => { const el = cellAt(e.target); if (el) go(Number(el.dataset.i), true); };
    const onKey = (e: KeyboardEvent) => {
      const k = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, number[]>)[e.key];
      if (e.key === "Home") { e.preventDefault(); go(0, true); return; }
      if (e.key === "End") { e.preventDefault(); go(107, true); return; }
      if (!k) return;
      e.preventDefault();
      const p = pos(cur), c = cols();
      go(idx(Math.max(0, Math.min(c * 2 - 1, p.c + k[0])), Math.max(0, Math.min(Math.ceil(27 / c) * 2 - 1, p.r + k[1]))), true);
    };
    box.addEventListener("pointermove", onMove);
    box.addEventListener("pointerdown", onDown);
    box.addEventListener("keydown", onKey);
    return () => { box.removeEventListener("pointermove", onMove); box.removeEventListener("pointerdown", onDown); box.removeEventListener("keydown", onKey); };
    // select only sets state; the sample set is fixed
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const g0 = m * 4;
  return (
    <div className="bh-pack rv" style={{ ["--i" as string]: 1 }}>
      <div>
        <div className="bh-map-tools">
          <ChoiceRow
            label={tb("viewLabel")}
            value={view}
            onChange={pickView}
            options={[{ id: "volt", label: tb("views.volt") }, { id: "dev", label: tb("views.dev") }, { id: "temp", label: tb("views.temp") }] as const}
          />
          <span className="label bh-map-hint">{tb("mapHint")}</span>
        </div>
        <div className="bh-map" ref={map} tabIndex={0} role="listbox" aria-label={tb("mapAria")} aria-activedescendant={`bh-c${sel}`}>
          {Array.from({ length: 27 }, (_, mm) => (
            <div key={mm} className={`bh-mod${mm === m ? " on" : ""}`}>
              <span className="mn">{String(mm + 1).padStart(2, "0")}</span>
              {Array.from({ length: 4 }, (_, gg) => {
                const i = mm * 4 + gg;
                return (
                  <div
                    key={gg}
                    id={`bh-c${i}`}
                    data-i={i}
                    className={`bh-cell${i === sel ? " sel" : ""}`}
                    role="option"
                    aria-selected={i === sel}
                    aria-label={cellArias[i]}
                    style={cellStyles[i]}
                  />
                );
              })}
            </div>
          ))}
        </div>
        <div className="bh-legend">
          {view === "dev" ? (
            <>
              <span><i style={{ background: BAND.within }} />{tb("within")}</span>
              <span><i style={{ background: BAND.drift }} />{tb("drift")}</span>
              <span><i style={{ background: BAND.over }} />{tb("over")}</span>
            </>
          ) : (
            <>
              <span>{view === "volt" ? `${batteryDemo.minCellGroup.toFixed(3)} V` : `${tLo.toFixed(1)} °C`}</span>
              <span className="ramp" style={{ background: `linear-gradient(90deg,${mix(0)},${mix(1)})` }} />
              <span>{view === "volt" ? `${batteryDemo.maxCellGroup.toFixed(3)} V` : `${tHi.toFixed(1)} °C`}</span>
              {view === "temp" ? <span>{tb("onePerModule")}</span> : null}
            </>
          )}
        </div>
        <p className="sr" aria-live="polite">{live}</p>
      </div>
      <div className="bh-read">
        <div>
          <p className="label">{tb("selLabel", { module: m + 1, group: g + 1 })}</p>
          <p className="bh-sel-v">{cellVoltage(sel).toFixed(3)}<small>V</small></p>
        </div>
        <div className="bh-pair">
          <div><p className="n">{signed(mv)}<small>mV</small></p><p className="label">{tb("fromMean")}</p></div>
          <div><p className="n">{moduleTemps[m].toFixed(1)}<small>°C</small></p><p className="label">{tb("moduleTemp")}</p></div>
        </div>
        <div>
          <p className="label" style={{ marginBottom: 8 }}>{tb("groupByGroup")}</p>
          <div className="bh-modbars" aria-hidden>
            {[0, 1, 2, 3].map((k) => {
              const o = cellOffsets[g0 + k];
              // full half-height is 5 mV
              return (
                <i key={k}>
                  <b className={o < 0 ? "neg" : ""} style={{ transform: `scaleY(${Math.max(0.04, Math.min(1, Math.abs(o) / 5)).toFixed(3)})`, background: k === g ? "var(--live)" : "var(--ink)" }} />
                </i>
              );
            })}
          </div>
          <div className="bh-modbars-l" aria-hidden>
            {[0, 1, 2, 3].map((k) => <span key={k}>{signed(cellOffsets[g0 + k])}</span>)}
          </div>
        </div>
        <ul className="kv">
          <li><span className="k">{tb("packMean")}</span><span className="val">{batteryDemo.avgCellGroup.toFixed(3)} V</span></li>
          <li><span className="k">{tb("lowest")}</span><span className="val">{tb("atModule", { volts: batteryDemo.minCellGroup.toFixed(3), module: Math.floor(iMin / 4) + 1 })}</span></li>
          <li><span className="k">{tb("highest")}</span><span className="val">{tb("atModule", { volts: batteryDemo.maxCellGroup.toFixed(3), module: Math.floor(iMax / 4) + 1 })}</span></li>
          <li><span className="k">{tb("spread")}</span><span className="val">{batteryDemo.cellDelta} mV</span></li>
        </ul>
      </div>
    </div>
  );
}

/* ============================================================
   Capacity: the bar fills on a spring when it comes into view.
============================================================ */
export function CapBar() {
  const tb = useTranslations("batteryPage");
  const box = useRef<HTMLDivElement>(null);
  const now = batteryDemo.capacityEstimated, ref = batteryDemo.capacityNominal, k = now / ref;
  useEffect(() => {
    const el = box.current!, fill = el.querySelector<HTMLElement>(".fill")!;
    let tick: Ticker | null = null;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      if (RM()) { fill.style.transform = `scaleX(${k})`; return; }
      const s = new Spring(0, { response: 0.9, damping: 1 });
      s.t = k;
      tick = (dt) => { s.step(dt); fill.style.transform = `scaleX(${Math.max(0, s.x)})`; return !s.rest; };
      run(tick);
    }, { threshold: 0.6 });
    io.observe(el);
    return () => { io.disconnect(); if (tick) stop(tick); };
  }, [k]);
  return (
    <div className="bh-capbar" ref={box} role="img" aria-label={tb("capAria", { now, ref })}>
      <div className="track">
        <span className="lost" style={{ width: `${((1 - k) * 100).toFixed(1)}%` }} />
        <span className="fill" />
        <span className="ref" aria-hidden />
      </div>
      <div className="row">
        <span><b>{now} kWh</b> {tb("capNow")}</span>
        <span><b>{ref} kWh</b> {tb("capRef")}</span>
      </div>
    </div>
  );
}
