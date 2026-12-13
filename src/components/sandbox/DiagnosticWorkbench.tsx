"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { ChoiceRow } from "@/components/redesign/fx";
import { HoldConfirm } from "@/components/home/LandingControls";
import { ChassisPackMap } from "@/components/battery/ChassisPackMap";

type VehicleId = "ps2" | "xc40" | "zeekr";
type ViewId = "overview" | "pack" | "faults" | "live" | "safety";

const VEHICLES: Record<
  VehicleId,
  {
    name: string;
    platform: string;
    vin: string;
    answered: string;
    primaryVal: string;
    primaryUnit: string;
    primaryLabel: string;
    kv: [string, string][];
    faults: { code: string; ecu: string; addr: string; status: string; desc: string }[];
    live: [string, string][];
    frames: { dir: "TX" | "RX"; addr: string; hex: string; note: string }[];
  }
> = {
  ps2: {
    name: "2023 Polestar 2 LRDM",
    platform: "CMA · Electric · 108 cell groups",
    vin: "YS3ED49E0P1000000",
    answered: "36 / 49",
    primaryVal: "94.2",
    primaryUnit: "%",
    primaryLabel: "State of health (BECM)",
    kv: [
      ["Pack voltage", "401.8 V"],
      ["Cell spread", "11 mV"],
      ["12 V battery", "12.8 V · 14 mA sleep"],
      ["Gateway", "CEM · DoIP 13400"],
    ],
    faults: [
      { code: "U0140-00", ecu: "TCAM", addr: "0x761", status: "Stored", desc: "Lost communication with CEM during sleep transition" },
      { code: "B1A55-13", ecu: "CCM", addr: "0x733", status: "Stored", desc: "Cabin temperature sensor open circuit (intermittent)" },
    ],
    live: [
      ["HV Pack Voltage", "401.8 V"],
      ["HV Pack Current", "-18.4 A"],
      ["Front Inverter Temp", "38.0 °C"],
      ["Rear Inverter Temp", "41.5 °C"],
      ["Coolant Flow", "7.2 L/min"],
    ],
    frames: [
      { dir: "TX", addr: "0x7E4", hex: "02 22 DD 02", note: "BECM ReadDataByIdentifier · SoH" },
      { dir: "RX", addr: "0x7EC", hex: "05 62 DD 02 24 CC", note: "94.2 %" },
      { dir: "TX", addr: "0x7DF", hex: "03 19 02 FF", note: "ReadDTCInformation · Functional" },
      { dir: "RX", addr: "0x7E8", hex: "06 59 02 FF C1 40 00", note: "TCAM U0140-00 stored" },
    ],
  },
  xc40: {
    name: "2018 Volvo XC40",
    platform: "CMA · Combustion",
    vin: "YV1XZ10A0J2000000",
    answered: "31 / 44",
    primaryVal: "12.7",
    primaryUnit: "V",
    primaryLabel: "12 V battery (BMS)",
    kv: [
      ["Engine coolant", "89.0 °C"],
      ["Intake air", "24.5 °C"],
      ["Alternator load", "42 %"],
      ["Gateway", "CEM · DoIP 13400"],
    ],
    faults: [
      { code: "P0171-00", ecu: "ECM", addr: "0x7E0", status: "Pending", desc: "System too lean (Bank 1)" },
    ],
    live: [
      ["Engine RPM", "780 rpm"],
      ["Coolant Temp", "89.0 °C"],
      ["Manifold Pressure", "34 kPa"],
      ["Battery Voltage", "14.1 V"],
    ],
    frames: [
      { dir: "TX", addr: "0x7E0", hex: "02 22 F4 05", note: "ECM ReadDataByIdentifier · Coolant" },
      { dir: "RX", addr: "0x7E8", hex: "04 62 F4 05 81", note: "89.0 °C" },
      { dir: "TX", addr: "0x7E0", hex: "03 19 02 08", note: "ReadDTCInformation · Confirmed" },
      { dir: "RX", addr: "0x7E8", hex: "06 59 02 08 01 71 00", note: "ECM P0171-00 pending" },
    ],
  },
  zeekr: {
    name: "2024 Zeekr 001",
    platform: "SEA1 · Direct gateway · Testing",
    vin: "L6T79T2E0R0000000",
    answered: "28 / 46",
    primaryVal: "97.8",
    primaryUnit: "%",
    primaryLabel: "State of health (sample)",
    kv: [
      ["Pack voltage", "418.2 V"],
      ["Cell spread", "9 mV"],
      ["12 V battery", "13.1 V"],
      ["Gateway", "Direct DoIP · Testing"],
    ],
    faults: [],
    live: [
      ["HV Pack Voltage", "418.2 V"],
      ["HV Pack Current", "-4.2 A"],
      ["Pack Temp Min / Max", "21.0 / 22.5 °C"],
      ["12 V Auxiliary", "13.1 V"],
    ],
    frames: [
      { dir: "TX", addr: "0x7E4", hex: "02 22 F1 90", note: "ReadDataByIdentifier · VIN" },
      { dir: "RX", addr: "0x7EC", hex: "14 62 F1 90 4C 36 ...", note: "Positive response · SEA1 gateway" },
    ],
  },
};

export function DiagnosticWorkbench() {
  const t = useTranslations("sandboxPage");
  const [veh, setVeh] = useState<VehicleId>("ps2");
  const [view, setView] = useState<ViewId>("overview");
  const [linkState, setLinkState] = useState<"connected" | "connecting" | "disconnected">("connected");
  const [frames, setFrames] = useState(true);

  const connected = linkState === "connected";
  const connecting = linkState === "connecting";
  const toggleConnect = () => {
    if (connected) {
      setLinkState("disconnected");
    } else if (!connecting) {
      setLinkState("connecting");
      window.setTimeout(() => setLinkState("connected"), 420);
    }
  };

  const v = VEHICLES[veh];

  return (
    <div style={{ border: "1px solid var(--hair-strong)", background: "var(--canvas)" }}>
      {/* Top Desktop App Bar */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 16,
          padding: "14px 24px",
          borderBottom: "1px solid var(--hair)",
          background: "var(--studio)",
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 20 }}>
          <span style={{ fontSize: 18, letterSpacing: "var(--track-display)" }}>Hanterill</span>
          <ChoiceRow<VehicleId>
            label={t("vehicleLabel")}
            value={veh}
            onChange={setVeh}
            options={[
              { id: "ps2", label: "Polestar 2" },
              { id: "xc40", label: "Volvo XC40" },
              { id: "zeekr", label: "Zeekr 001" },
            ]}
          />
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button
            type="button"
            className="btn secondary"
            aria-pressed={frames}
            onClick={() => setFrames((x) => !x)}
          >
            {frames ? t("framesHide") : t("framesShow")}
          </button>
          <button
            type="button"
            className={connected ? "btn secondary" : "btn primary"}
            disabled={connecting}
            onClick={toggleConnect}
          >
            {connecting ? "Handshaking CEM…" : connected ? "Disconnect ENET" : "Connect ENET"}
          </button>
        </div>
      </div>

      {/* Main Split Workspace: Left App Rail + Center Instrument */}
      <div className="wb-shell">
        <aside className="wb-rail" aria-label={t("viewLabel")}>
          {(
            [
              ["overview", t("views.overview"), "01"],
              ["pack", "27-Module Pack", "02"],
              ["faults", t("views.faults"), "03"],
              ["live", t("views.live"), "04"],
              ["safety", t("views.safety"), "05"],
            ] as [ViewId, string, string][]
          ).map(([id, label, num]) => (
            <button
              key={id}
              type="button"
              aria-pressed={view === id}
              onClick={() => setView(id)}
              className={`wb-nav${view === id ? " active" : ""}`}
            >
              <span className="mono small muted">{num}</span>
              <span>{label}</span>
            </button>
          ))}
        </aside>

        <div key={`${veh}-${view}-${linkState}`} className="wb-main anim-land" aria-live="polite">
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              gap: 12,
              paddingBottom: 20,
              borderBottom: "1px solid var(--hair)",
            }}
          >
            <div>
              <p style={{ fontSize: 28, letterSpacing: "var(--track-display)" }}>{v.name}</p>
              <p className="label">{v.platform}</p>
            </div>
            <div style={{ textAlign: "right" }}>
              <p className="mono small muted">{connected ? v.vin : "–"}</p>
              <p className="small" style={{ display: "inline-flex", alignItems: "center", gap: 8, marginTop: 4 }}>
                <i style={{ width: 8, height: 8, background: connected ? "var(--ok)" : "var(--warn)", display: "inline-block" }} aria-hidden />
                <span>{connected ? t("statusReady") : "ENET unplugged · stale"}</span>
              </p>
            </div>
          </div>

          {view === "overview" ? (
            <div style={{ paddingTop: 28 }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 32, paddingBottom: 28 }}>
                <div>
                  <div style={{ fontSize: "clamp(52px, 6vw, 76px)", lineHeight: 1, letterSpacing: "var(--track-display)", fontVariantNumeric: "tabular-nums", color: connected ? "var(--ink)" : "var(--muted)" }}>
                    {connected ? v.primaryVal : "–"}
                    {connected ? <small style={{ fontSize: "0.42em", marginLeft: 4 }}>{v.primaryUnit}</small> : null}
                  </div>
                  <p className="label" style={{ marginTop: 8 }}>{v.primaryLabel}</p>
                </div>
                <div>
                  <div style={{ fontSize: "clamp(52px, 6vw, 76px)", lineHeight: 1, letterSpacing: "var(--track-display)", fontVariantNumeric: "tabular-nums", color: connected ? "var(--ink)" : "var(--muted)" }}>
                    {connected ? v.answered : "–"}
                  </div>
                  <p className="label" style={{ marginTop: 8 }}>{t("ecusAnswered")}</p>
                </div>
              </div>
              <ul className="kv">
                {v.kv.map(([k, val]) => (
                  <li key={k}>
                    <span className="k">{k}</span>
                    <span className="val">{connected ? val : "–"}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {view === "pack" ? (
            <div style={{ paddingTop: 24 }}>
              <ChassisPackMap />
            </div>
          ) : null}

          {view === "faults" ? (
            <div style={{ paddingTop: 24 }}>
              {v.faults.length === 0 ? (
                <p className="muted">{t("faultsEmpty")}</p>
              ) : (
                <ul className="kv">
                  {v.faults.map((f) => (
                    <li key={f.code} style={{ alignItems: "flex-start" }}>
                      <span>
                        <span className="mono" style={{ marginRight: 12 }}>{f.code}</span>
                        <span className="mono muted small">{f.ecu} · {f.addr}</span>
                        <span style={{ display: "block", marginTop: 4, color: "var(--muted)" }}>{f.desc}</span>
                      </span>
                      <span className="val small">{f.status}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : null}

          {view === "live" ? (
            <div style={{ paddingTop: 24 }}>
              <ul className="kv">
                {v.live.map(([k, val]) => (
                  <li key={k}>
                    <span className="k">{k}</span>
                    <span className="val">{connected ? val : "–"}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {view === "safety" ? (
            <div style={{ paddingTop: 8 }}>
              <HoldConfirm />
            </div>
          ) : null}

          {frames ? (
            <div className="anim-land" style={{ marginTop: 28, background: "var(--studio)", padding: 20, borderLeft: "2px solid var(--live)" }}>
              <p className="small muted" style={{ marginBottom: 10 }}>{t("framesLabel")}</p>
              <ul className="kv">
                {v.frames.map((f, idx) => (
                  <li key={`${veh}-${idx}`} className="anim-stagger" style={{ ["--k" as string]: idx }}>
                    <span className="mono small">{f.dir} {f.addr} · {f.hex}</span>
                    <span className="small muted">{f.note}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </div>

      {/* Fixed App Status Strip */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          gap: 12,
          padding: "12px 24px",
          borderTop: "1px solid var(--hair)",
          background: "var(--studio)",
          fontSize: 12.5,
          color: "var(--muted)",
        }}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
          <i style={{ width: 8, height: 8, background: connected ? "var(--ok)" : "var(--warn)", display: "inline-block" }} aria-hidden />
          <span style={{ color: "var(--ink)", fontWeight: 500 }}>{connected ? "Connected (Mock)" : "Disconnected"}</span>
          <span>· {v.name}</span>
        </span>
        <span>{t("sampleFoot")}</span>
      </div>
    </div>
  );
}
