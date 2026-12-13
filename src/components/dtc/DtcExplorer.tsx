"use client";
import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { ChoiceRow } from "@/components/redesign/fx";

type ModuleFilter = "ALL" | "BECM" | "CEM" | "BMS" | "TCAM" | "IHU" | "BCM" | "CCM" | "PSCM" | "OBC";

type DtcRow = {
  code: string;
  ecu: Exclude<ModuleFilter, "ALL">;
  addr: string;
  meaning: string;
  sev: "high" | "med" | "low";
  action: "freeze" | "clear";
};

const DTC_CATALOG: DtcRow[] = [
  // BECM (Battery Energy Control Module · 0x7E4)
  { code: "P0A80-00", ecu: "BECM", addr: "0x7E4", meaning: "High-voltage battery pack imbalance or cell-group threshold exceeded", sev: "high", action: "freeze" },
  { code: "P0AA6-00", ecu: "BECM", addr: "0x7E4", meaning: "High-voltage battery system isolation resistance fault", sev: "high", action: "freeze" },
  { code: "P0B3C-00", ecu: "BECM", addr: "0x7E4", meaning: "Cell voltage sensing circuit range or performance", sev: "med", action: "freeze" },
  { code: "P1A10-00", ecu: "BECM", addr: "0x7E4", meaning: "HV contactor pre-charge circuit timeout during startup", sev: "high", action: "freeze" },
  { code: "P0A7F-00", ecu: "BECM", addr: "0x7E4", meaning: "High-voltage battery pack deterioration threshold reached", sev: "high", action: "freeze" },
  { code: "P0A9B-00", ecu: "BECM", addr: "0x7E4", meaning: "Battery pack temperature sensor circuit range / performance", sev: "med", action: "freeze" },
  { code: "P0AFA-00", ecu: "BECM", addr: "0x7E4", meaning: "Hybrid / EV battery system voltage low under load", sev: "high", action: "freeze" },
  // OBC (On-Board Charger · 0x7E5)
  { code: "P0D3E-00", ecu: "OBC", addr: "0x7E5", meaning: "AC charging pilot signal (CP) frequency or duty-cycle fault", sev: "med", action: "freeze" },
  { code: "P0D57-00", ecu: "OBC", addr: "0x7E5", meaning: "Charge port lock actuator stuck or feedback mismatch", sev: "med", action: "clear" },
  { code: "P0E15-00", ecu: "OBC", addr: "0x7E5", meaning: "On-board charger internal coolant temperature over-limit", sev: "high", action: "freeze" },
  { code: "U0298-00", ecu: "OBC", addr: "0x7E5", meaning: "Lost communication with DC/DC converter control module", sev: "med", action: "clear" },
  // TCAM (Telematics & Connectivity Antenna Module · 0x761)
  { code: "U0140-00", ecu: "TCAM", addr: "0x761", meaning: "Lost communication with Central Electronic Module (CEM)", sev: "low", action: "clear" },
  { code: "B1252-13", ecu: "TCAM", addr: "0x761", meaning: "Backup battery or LTE antenna open circuit", sev: "med", action: "clear" },
  { code: "B1A69-87", ecu: "TCAM", addr: "0x761", meaning: "GNSS satellite receiver signal missing or antenna fault", sev: "low", action: "clear" },
  { code: "B15B0-00", ecu: "TCAM", addr: "0x761", meaning: "eCall backup battery voltage below service threshold", sev: "med", action: "freeze" },
  // IHU (Infotainment Head Unit · 0x7D0)
  { code: "U0253-00", ecu: "IHU", addr: "0x7D0", meaning: "Lost communication with Accessory Protocol Interface / Infotainment reboot", sev: "low", action: "clear" },
  { code: "B108E-87", ecu: "IHU", addr: "0x7D0", meaning: "Center display panel missing message on LVDS / Ethernet link", sev: "low", action: "clear" },
  { code: "B124F-04", ecu: "IHU", addr: "0x7D0", meaning: "Infotainment internal storage or partition checksum error", sev: "med", action: "clear" },
  { code: "U0155-00", ecu: "IHU", addr: "0x7D0", meaning: "Lost communication with Driver Information Module (DIM)", sev: "low", action: "clear" },
  // BMS (12 V Battery Monitoring Sensor · 0x7E2)
  { code: "B1A00-16", ecu: "BMS", addr: "0x7E2", meaning: "12 V battery state of charge low or resting voltage below threshold", sev: "med", action: "freeze" },
  { code: "B1A01-92", ecu: "BMS", addr: "0x7E2", meaning: "12 V parasitic sleep current above expected baseline (> 25 mA)", sev: "med", action: "freeze" },
  { code: "B1A02-00", ecu: "BMS", addr: "0x7E2", meaning: "12 V battery aging counter exceeded recommended replacement interval", sev: "low", action: "clear" },
  { code: "U012D-00", ecu: "BMS", addr: "0x7E2", meaning: "Lost communication with LIN battery monitoring sensor", sev: "med", action: "clear" },
  // CEM (Central Electronic Module · 0x726)
  { code: "U0100-00", ecu: "CEM", addr: "0x726", meaning: "Lost communication with drivetrain control module", sev: "high", action: "freeze" },
  { code: "B10A2-00", ecu: "CEM", addr: "0x726", meaning: "Crash input or high-voltage interlock loop (HVIL) open", sev: "high", action: "freeze" },
  { code: "U0422-00", ecu: "CEM", addr: "0x726", meaning: "Invalid data received from Body / Gateway domain", sev: "low", action: "clear" },
  { code: "B10D5-13", ecu: "CEM", addr: "0x726", meaning: "Passive entry / key fob antenna circuit open", sev: "low", action: "clear" },
  // BCM (Brake Control Module · 0x760)
  { code: "C0031-14", ecu: "BCM", addr: "0x760", meaning: "Left front wheel speed sensor circuit short to ground or open", sev: "med", action: "freeze" },
  { code: "C0034-14", ecu: "BCM", addr: "0x760", meaning: "Right front wheel speed sensor circuit short to ground or open", sev: "med", action: "freeze" },
  { code: "C1001-54", ecu: "BCM", addr: "0x760", meaning: "Electronic parking brake calibration missing after pad service", sev: "med", action: "clear" },
  { code: "U0415-00", ecu: "BCM", addr: "0x760", meaning: "Invalid data received from anti-lock brake / stability control", sev: "high", action: "freeze" },
  // CCM (Climate Control & Heat Pump Module · 0x733)
  { code: "B1A55-13", ecu: "CCM", addr: "0x733", meaning: "Cabin temperature sensor open circuit or intermittent signal", sev: "low", action: "clear" },
  { code: "B10B8-00", ecu: "CCM", addr: "0x733", meaning: "High-voltage PTC cabin heater performance reduced or disabled", sev: "med", action: "freeze" },
  { code: "P0534-00", ecu: "CCM", addr: "0x733", meaning: "Heat pump / A/C refrigerant pressure below operating threshold", sev: "med", action: "freeze" },
  // PSCM (Power Steering Control Module · 0x730)
  { code: "C0051-54", ecu: "PSCM", addr: "0x730", meaning: "Steering wheel position sensor calibration required", sev: "med", action: "clear" },
  { code: "U0131-00", ecu: "PSCM", addr: "0x730", meaning: "Lost communication with Power Steering Control Module", sev: "high", action: "freeze" },
];

export function DtcExplorer() {
  const t = useTranslations("dtcPage");
  const [query, setQuery] = useState("");
  const [mod, setMod] = useState<ModuleFilter>("ALL");
  const [expanded, setExpanded] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DTC_CATALOG.filter((r) => {
      if (mod !== "ALL" && r.ecu !== mod) return false;
      if (!q) return true;
      return (
        r.code.toLowerCase().includes(q) ||
        r.ecu.toLowerCase().includes(q) ||
        r.addr.toLowerCase().includes(q) ||
        r.meaning.toLowerCase().includes(q)
      );
    });
  }, [query, mod]);

  const sevTone = (s: DtcRow["sev"]) =>
    s === "high" ? "var(--fault)" : s === "med" ? "var(--warn)" : "var(--muted)";
  const sevLabel = (s: DtcRow["sev"]) =>
    s === "high" ? t("sevHigh") : s === "med" ? t("sevMed") : t("sevLow");

  return (
    <div style={{ borderTop: "1px solid var(--ink)", paddingTop: 28 }}>
      <div style={{ display: "grid", gap: 20 }}>
        <div>
          <label htmlFor="dtc-search" className="label" style={{ display: "block", marginBottom: 8 }}>
            {t("searchLabel")}
          </label>
          <input
            id="dtc-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("searchPlaceholder")}
            style={{
              width: "100%",
              maxWidth: 460,
              height: 44,
              padding: "0 14px",
              border: "1px solid var(--hair-strong)",
              background: "var(--canvas)",
              color: "var(--ink)",
              font: "inherit",
            }}
          />
        </div>

        <ChoiceRow<ModuleFilter>
          label={t("moduleLabel")}
          value={mod}
          onChange={setMod}
          options={[
            { id: "ALL", label: t("allModules") },
            { id: "BECM", label: "BECM" },
            { id: "OBC", label: "OBC" },
            { id: "CEM", label: "CEM" },
            { id: "BMS", label: "BMS" },
            { id: "TCAM", label: "TCAM" },
            { id: "IHU", label: "IHU" },
            { id: "BCM", label: "BCM" },
            { id: "CCM", label: "CCM" },
            { id: "PSCM", label: "PSCM" },
          ]}
        />
      </div>

      <p className="small muted" aria-live="polite" style={{ marginTop: 20, marginBottom: 14 }}>
        {t("count", { n: filtered.length })}
      </p>

      {filtered.length === 0 ? (
        <p className="muted" style={{ padding: "24px 0", borderTop: "1px solid var(--hair)" }}>{t("empty")}</p>
      ) : (
        <div className="pg-table-wrap">
          <table className="pg-table">
            <thead>
              <tr>
                <th>{t("thCode")}</th>
                <th>{t("thModule")}</th>
                <th>{t("thMeaning")}</th>
                <th>{t("thSeverity")}</th>
                <th>{t("thAction")}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r, idx) => {
                const isOpen = expanded === r.code;
                return (
                  <tr
                    key={`${mod}-${r.code}`}
                    className="anim-stagger"
                    style={{ ["--k" as string]: Math.min(idx, 8), cursor: "pointer" }}
                    onClick={() => setExpanded(isOpen ? null : r.code)}
                  >
                    <td className="mono" style={{ color: "var(--ink)" }}>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={(e) => { e.stopPropagation(); setExpanded(isOpen ? null : r.code); }}
                        className="mono"
                        style={{ textAlign: "left", color: "var(--ink)" }}
                      >
                        {isOpen ? "− " : "+ "}{r.code}
                      </button>
                    </td>
                    <td className="mono">{r.ecu} · {r.addr}</td>
                    <td>
                      <span>{r.meaning}</span>
                      {isOpen ? (
                        <div className="anim-land" style={{ marginTop: 10, padding: "10px 14px", background: "var(--studio)", borderLeft: "2px solid var(--live)" }}>
                          <p className="mono small" style={{ color: "var(--ink)" }}>
                            TX {r.addr} · 03 19 04 {r.code.replace("-", " ")} FF
                          </p>
                          <p className="small muted" style={{ marginTop: 4 }}>
                            UDS ReadDTCInformation (0x19) · Freeze-frame snapshot &amp; occurrence counter · Read-only
                          </p>
                        </div>
                      ) : null}
                    </td>
                    <td>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 8, whiteSpace: "nowrap" }}>
                        <i style={{ width: 8, height: 8, background: sevTone(r.sev), display: "inline-block" }} aria-hidden />
                        <span>{sevLabel(r.sev)}</span>
                      </span>
                    </td>
                    <td className="muted">
                      {r.action === "freeze" ? t("actReadFreeze") : t("actReadClear")}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
