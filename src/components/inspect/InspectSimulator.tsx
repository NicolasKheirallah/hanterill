"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { ChoiceRow } from "@/components/redesign/fx";

type Scenario = "healthy" | "degraded";

const SAMPLES: Record<
  Scenario,
  {
    soh: string;
    spread: string;
    capacity: string;
    dcShare: string;
    sleepDraw: string;
    tone: "ok" | "warn";
    frames: { dir: "TX" | "RX"; addr: string; hex: string; note: string }[];
  }
> = {
  healthy: {
    soh: "94.2",
    spread: "11",
    capacity: "70.7 / 75.0 kWh",
    dcShare: "18 %",
    sleepDraw: "14 mA",
    tone: "ok",
    frames: [
      { dir: "TX", addr: "0x7E4", hex: "02 22 DD 02", note: "ReadDataByIdentifier · SoH" },
      { dir: "RX", addr: "0x7EC", hex: "05 62 DD 02 24 CC", note: "Positive response · 94.2 %" },
      { dir: "TX", addr: "0x7E4", hex: "02 22 48 03", note: "ReadDataByIdentifier · Cell delta" },
      { dir: "RX", addr: "0x7EC", hex: "05 62 48 03 00 0B", note: "Positive response · 11 mV" },
    ],
  },
  degraded: {
    soh: "83.6",
    spread: "68",
    capacity: "62.7 / 75.0 kWh",
    dcShare: "54 %",
    sleepDraw: "410 mA",
    tone: "warn",
    frames: [
      { dir: "TX", addr: "0x7E4", hex: "02 22 DD 02", note: "ReadDataByIdentifier · SoH" },
      { dir: "RX", addr: "0x7EC", hex: "05 62 DD 02 20 A8", note: "Positive response · 83.6 %" },
      { dir: "TX", addr: "0x7E4", hex: "02 22 48 03", note: "ReadDataByIdentifier · Cell delta" },
      { dir: "RX", addr: "0x7EC", hex: "05 62 48 03 00 44", note: "Positive response · 68 mV (Module 19 low)" },
    ],
  },
};

export function InspectSimulator() {
  const t = useTranslations("inspectPage");
  const [scenario, setScenario] = useState<Scenario>("healthy");
  const [showFrames, setShowFrames] = useState(false);
  const d = SAMPLES[scenario];

  return (
    <div style={{ borderTop: "1px solid var(--ink)", paddingTop: 28 }}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 20 }}>
        <ChoiceRow<Scenario>
          label={t("toggleLabel")}
          value={scenario}
          onChange={setScenario}
          options={[
            { id: "healthy", label: t("healthy") },
            { id: "degraded", label: t("degraded") },
          ]}
        />
        <button
          type="button"
          className="btn secondary"
          aria-pressed={showFrames}
          onClick={() => setShowFrames((v) => !v)}
        >
          {showFrames ? t("framesHide") : t("framesShow")}
        </button>
      </div>

      <div
        key={scenario}
        className="anim-land"
        aria-live="polite"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "28px 48px",
          padding: "36px 0",
          borderBottom: "1px solid var(--hair)",
        }}
      >
        <div>
          <div style={{ fontSize: "clamp(48px, 6vw, 72px)", lineHeight: 1, letterSpacing: "var(--track-display)", fontVariantNumeric: "tabular-nums" }}>
            {d.soh}
            <small style={{ fontSize: "0.45em", marginLeft: 4 }}>%</small>
          </div>
          <p className="label" style={{ marginTop: 8 }}>{t("sohLabel")}</p>
        </div>
        <div>
          <div style={{ fontSize: "clamp(48px, 6vw, 72px)", lineHeight: 1, letterSpacing: "var(--track-display)", fontVariantNumeric: "tabular-nums" }}>
            {d.spread}
            <small style={{ fontSize: "0.45em", marginLeft: 4 }}>mV</small>
          </div>
          <p className="label" style={{ marginTop: 8 }}>{t("spreadLabel")}</p>
        </div>
        <div style={{ alignSelf: "end" }}>
          <p className="label">{t("verdictLabel")}</p>
          <p style={{ marginTop: 8, display: "inline-flex", alignItems: "center", gap: 8, fontWeight: 500 }}>
            <i
              style={{
                width: 9,
                height: 9,
                display: "inline-block",
                background: d.tone === "ok" ? "var(--ok)" : "var(--warn)",
              }}
              aria-hidden
            />
            <span>{scenario === "healthy" ? t("verdictPass") : t("verdictWarn")}</span>
          </p>
        </div>
      </div>

      <ul className="kv" style={{ marginTop: 4 }}>
        <li>
          <span className="k">{t("capacityLabel")}</span>
          <span className="val">{d.capacity}</span>
        </li>
        <li>
          <span className="k">{t("dcLabel")}</span>
          <span className="val">{d.dcShare}</span>
        </li>
        <li>
          <span className="k">{t("sleepLabel")}</span>
          <span className="val">{d.sleepDraw}</span>
        </li>
        <li>
          <span className="k">{t("faultsLabel")}</span>
          <span className="val">{scenario === "healthy" ? t("faultsZero") : t("faultsSome")}</span>
        </li>
      </ul>

      {showFrames ? (
        <div className="anim-land" style={{ marginTop: 28, background: "var(--studio)", padding: 20, borderLeft: "2px solid var(--live)" }}>
          <p className="small muted" style={{ marginBottom: 12 }}>{t("framesNote")}</p>
          <ul className="kv">
            {d.frames.map((f, idx) => (
              <li key={`${scenario}-${idx}`} className="anim-stagger" style={{ ["--k" as string]: idx }}>
                <span className="mono small">
                  {f.dir} {f.addr} · {f.hex}
                </span>
                <span className="small muted">{f.note}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <p className="small muted" style={{ marginTop: 18 }}>{t("sampleFoot")}</p>
    </div>
  );
}
