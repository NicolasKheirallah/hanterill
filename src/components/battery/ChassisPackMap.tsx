"use client";
import { useState } from "react";
import { useLocale } from "next-intl";
import { batteryDemo, cellOffsets, cellVoltage } from "@/lib/demo-data";
import { ChoiceRow } from "@/components/redesign/fx";

/**
 * Physical 27-module CMA / Polestar 2 skateboard battery pack floorplan.
 * Arranged by real vehicle bay geometry (front bay, center tunnel upper/lower
 * stack, rear under-seat bay) instead of an abstract rectangular table.
 * Each module holds 4 cell groups (27 x 4 = 108 cell groups total).
 */
type PackMode = "healthy" | "imbalanced";

interface ModPos {
  m: number; // 1..27
  bay: "front" | "tunnel" | "rear";
  x: number;
  y: number;
  w: number;
  h: number;
}

// 27 modules arranged in CMA skateboard geometry (viewBox 0 0 760 320)
const CHASSIS_MODULES: ModPos[] = [
  // Front footwell bay (8 modules: 2 cols x 4 rows)
  ...[0, 1, 2, 3].flatMap((r) => [
    { m: r * 2 + 1, bay: "front" as const, x: 52, y: 38 + r * 62, w: 72, h: 52 },
    { m: r * 2 + 2, bay: "front" as const, x: 132, y: 38 + r * 62, w: 72, h: 52 },
  ]),
  // Center tunnel + main floor bay (11 modules: 3 + 5 + 3 T-spine)
  { m: 9, bay: "tunnel", x: 224, y: 38, w: 74, h: 52 },
  { m: 10, bay: "tunnel", x: 306, y: 38, w: 74, h: 52 },
  { m: 11, bay: "tunnel", x: 388, y: 38, w: 74, h: 52 },
  { m: 12, bay: "tunnel", x: 224, y: 100, w: 74, h: 52 },
  { m: 13, bay: "tunnel", x: 306, y: 100, w: 74, h: 52 },
  { m: 14, bay: "tunnel", x: 388, y: 100, w: 74, h: 52 },
  { m: 15, bay: "tunnel", x: 224, y: 162, w: 74, h: 52 },
  { m: 16, bay: "tunnel", x: 306, y: 162, w: 74, h: 52 },
  { m: 17, bay: "tunnel", x: 388, y: 162, w: 74, h: 52 },
  { m: 18, bay: "tunnel", x: 265, y: 224, w: 74, h: 52 },
  { m: 19, bay: "tunnel", x: 347, y: 224, w: 74, h: 52 },
  // Rear under-seat bay (8 modules: 2 cols x 4 rows)
  ...[0, 1, 2, 3].flatMap((r) => [
    { m: 20 + r * 2, bay: "rear" as const, x: 486, y: 38 + r * 62, w: 72, h: 52 },
    { m: 21 + r * 2, bay: "rear" as const, x: 566, y: 38 + r * 62, w: 72, h: 52 },
  ]),
];

function moduleMetrics(m: number, mode: PackMode) {
  const start = (m - 1) * 4;
  const cells = [0, 1, 2, 3].map((k) => {
    const idx = start + k;
    const baseOff = cellOffsets[idx] ?? 0;
    const off = mode === "imbalanced" && m === 19 ? baseOff - 54 : baseOff;
    return {
      g: idx + 1,
      v: cellVoltage(idx) + (mode === "imbalanced" && m === 19 ? -0.054 : 0),
      mv: off,
    };
  });
  const avgV = cells.reduce((a, b) => a + b.v, 0) / 4;
  const maxAbsMv = Math.max(...cells.map((c) => Math.abs(c.mv)));
  const temp = +(21.2 + ((m * 3) % 15) * 0.1 + (mode === "imbalanced" && m === 19 ? 2.4 : 0)).toFixed(1);
  return { cells, avgV, maxAbsMv, temp };
}

export function ChassisPackMap() {
  const locale = useLocale();
  const sv = locale === "sv";
  const [mode, setMode] = useState<PackMode>("healthy");
  const [selected, setSelected] = useState<number>(19);

  const info = moduleMetrics(selected, mode);
  const selPos = CHASSIS_MODULES.find((c) => c.m === selected) ?? CHASSIS_MODULES[0];
  const spread = mode === "healthy" ? `${batteryDemo.cellDelta} mV` : "68 mV";
  const soh = mode === "healthy" ? `${batteryDemo.soh} %` : "83.6 %";

  return (
    <div className="chassis-pack">
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 16, marginBottom: 24 }}>
        <ChoiceRow<PackMode>
          label={sv ? "Batteripaketläge" : "Pack condition"}
          value={mode}
          onChange={setMode}
          options={[
            { id: "healthy", label: sv ? "Friskt paket (11 mV)" : "Healthy pack (11 mV)" },
            { id: "imbalanced", label: sv ? "Svag modul 19 (68 mV)" : "Weak module 19 (68 mV)" },
          ]}
        />
        <span className="small muted mono">
          CMA · 27 × 4 = 108 · SoH {soh} · Δ {spread}
        </span>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.5fr) minmax(0, 1fr)", gap: "28px 48px", alignItems: "start" }} className="chassis-grid">
        <div style={{ border: "1px solid var(--hair-strong)", background: "var(--canvas)", padding: "20px 16px" }}>
          <svg
            viewBox="0 0 700 314"
            style={{ width: "100%", height: "auto", display: "block" }}
            role="listbox"
            aria-label={sv ? "Fysisk 27-moduls batterikarta i CMA-chassi" : "Physical 27-module CMA chassis battery map"}
          >
            {/* Subtle vehicle chassis outline */}
            <path
              d="M 28 24 L 656 24 L 672 56 L 672 258 L 656 290 L 28 290 L 14 258 L 14 56 Z"
              fill="none"
              stroke="var(--hair)"
              strokeWidth="1"
            />
            <text x="52" y="18" fontSize="11" fill="var(--muted)" fontFamily="var(--font-mono)">FRONT</text>
            <text x="306" y="18" fontSize="11" fill="var(--muted)" fontFamily="var(--font-mono)">CENTER TUNNEL</text>
            <text x="566" y="18" fontSize="11" fill="var(--muted)" fontFamily="var(--font-mono)">REAR</text>

            {CHASSIS_MODULES.map((mod) => {
              const mData = moduleMetrics(mod.m, mode);
              const isSel = mod.m === selected;
              const isWeak = mode === "imbalanced" && mod.m === 19;
              const fill = isWeak
                ? "var(--warn)"
                : isSel
                  ? "var(--ink)"
                  : mData.maxAbsMv > 5
                    ? "var(--hair-strong)"
                    : "var(--studio)";
              const textFill = isWeak ? "#000000" : isSel ? "var(--canvas)" : "var(--ink)";

              return (
                <g
                  key={mod.m}
                  className="chassis-mod"
                  role="option"
                  aria-selected={isSel}
                  tabIndex={0}
                  style={{ cursor: "pointer", outline: "none" }}
                  onClick={() => setSelected(mod.m)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSelected(mod.m); }
                    else if (e.key === "ArrowRight") { e.preventDefault(); setSelected((s) => Math.min(27, s + 1)); }
                    else if (e.key === "ArrowLeft") { e.preventDefault(); setSelected((s) => Math.max(1, s - 1)); }
                  }}
                >
                  <rect
                    x={mod.x}
                    y={mod.y}
                    width={mod.w}
                    height={mod.h}
                    fill={fill}
                    stroke="var(--hair-strong)"
                    strokeWidth={1}
                  />
                  <text x={mod.x + 8} y={mod.y + 18} fontSize="11" fontFamily="var(--font-mono)" fill={textFill}>
                    M{String(mod.m).padStart(2, "0")}
                  </text>
                  <text x={mod.x + 8} y={mod.y + 38} fontSize="12" fontFamily="var(--font-sans)" fill={textFill}>
                    {mData.avgV.toFixed(3)} V
                  </text>
                </g>
              );
            })}
            {/* Gliding 2px live-amber selection frame */}
            <rect
              className="chassis-sel"
              x={0}
              y={0}
              width={selPos.w}
              height={selPos.h}
              fill="none"
              stroke="var(--live)"
              strokeWidth={2}
              style={{ transform: `translate(${selPos.x}px, ${selPos.y}px)` }}
            />
          </svg>
        </div>

        <div key={`${selected}-${mode}`} className="anim-land" aria-live="polite" style={{ borderTop: "1px solid var(--ink)", paddingTop: 18 }}>
          <p className="mono small muted">BECM · 0x7E4 · MODULE {String(selected).padStart(2, "0")}</p>
          <div style={{ fontSize: "clamp(40px, 5vw, 56px)", lineHeight: 1, letterSpacing: "var(--track-display)", fontVariantNumeric: "tabular-nums", marginTop: 10 }}>
            {info.avgV.toFixed(3)}
            <small style={{ fontSize: "0.45em", marginLeft: 4 }}>V</small>
          </div>
          <p className="label" style={{ marginTop: 6 }}>
            {sv ? `Medelspänning · ${info.temp} °C` : `Module average · ${info.temp} °C`}
          </p>

          <ul className="kv" style={{ marginTop: 20 }}>
            {info.cells.map((c) => (
              <li key={c.g}>
                <span className="k mono">Group {String(c.g).padStart(3, "0")}</span>
                <span className="val">
                  {c.v.toFixed(3)} V ({c.mv >= 0 ? `+${c.mv}` : c.mv} mV)
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
