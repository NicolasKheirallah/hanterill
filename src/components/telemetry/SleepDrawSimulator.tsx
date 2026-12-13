"use client";
import { useState } from "react";
import { useLocale } from "next-intl";
import { ChoiceRow } from "@/components/redesign/fx";

type Mode = "normal" | "drain";

const POINTS: Record<Mode, { pts: string; avg: string; peak: string; state: string; ok: boolean }> = {
  normal: {
    pts: "0,24 40,26 70,58 110,104 160,106 240,106 320,105 420,106 520,106 600,106",
    avg: "14 mA",
    peak: "22 mA",
    state: "Bus asleep · normal",
    ok: true,
  },
  drain: {
    pts: "0,24 40,26 70,58 110,82 150,34 190,38 230,78 270,30 310,36 350,76 390,32 450,38 520,34 600,36",
    avg: "385 mA",
    peak: "440 mA",
    state: "Repeated wake loop (TCAM / IHU)",
    ok: false,
  },
};

export function SleepDrawSimulator() {
  const locale = useLocale();
  const sv = locale === "sv";
  const [mode, setMode] = useState<Mode>("normal");
  const d = POINTS[mode];

  return (
    <div style={{ borderTop: "1px solid var(--ink)", paddingTop: 24 }}>
      <ChoiceRow<Mode>
        label={sv ? "Exempel på vilström" : "Sleep draw sample"}
        value={mode}
        onChange={setMode}
        options={[
          { id: "normal", label: sv ? "Normalt viloläge (< 25 mA)" : "Normal sleep (< 25 mA)" },
          { id: "drain", label: sv ? "Förhöjd vilström (väckningsloop)" : "Elevated draw (wake loop)" },
        ]}
      />

      <div key={mode} className="anim-land" aria-live="polite" style={{ marginTop: 24 }}>
        <svg viewBox="0 0 600 130" style={{ width: "100%", height: "auto", display: "block", borderBottom: "1px solid var(--hair)" }} role="img" aria-label={sv ? "8-timmars kurva för 12 V vilström" : "8-hour 12 V sleep draw curve"}>
          <line x1="0" y1="100" x2="600" y2="100" stroke={d.ok ? "var(--hair-strong)" : "var(--warn)"} strokeDasharray="4 4" />
          <polyline
            key={`trace-${mode}`}
            className="svg-trace"
            pathLength={100}
            fill="none"
            stroke={d.ok ? "var(--ink)" : "var(--warn)"}
            strokeWidth="2"
            points={d.pts}
          />
        </svg>

        <ul className="kv" style={{ marginTop: 12 }}>
          <li>
            <span className="k">{sv ? "Genomsnittlig vilström (8 h)" : "Average sleep draw (8 h)"}</span>
            <span className="val">{d.avg}</span>
          </li>
          <li>
            <span className="k">{sv ? "Toppvärde" : "Peak current"}</span>
            <span className="val">{d.peak}</span>
          </li>
          <li>
            <span className="k">{sv ? "Bedömning" : "Assessment"}</span>
            <span className="val" style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
              <i style={{ width: 8, height: 8, background: d.ok ? "var(--ok)" : "var(--warn)", display: "inline-block" }} aria-hidden />
              {d.state}
            </span>
          </li>
        </ul>
      </div>
    </div>
  );
}
