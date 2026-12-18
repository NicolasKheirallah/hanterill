"use client";
import { useMemo, useState } from "react";
import { useLocale } from "next-intl";

const YEAR_MAP: Record<string, number> = {
  G: 2016, H: 2017, J: 2018, K: 2019, L: 2020, M: 2021, N: 2022, P: 2023, R: 2024, S: 2025, T: 2026,
};

function decodeVin(raw: string) {
  const v = raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (v.length < 3) return null;
  const wmi = v.slice(0, 3);
  const year = v.length >= 10 ? YEAR_MAP[v[9]] ?? null : null;

  if (["LPS", "YSM", "YS3"].includes(wmi)) {
    return { make: "Polestar", platform: "CMA / SEA1 / SPA2", status: "Polestar 2 supported · Polestar 3 SPA2 battery and fault codes · Polestar 4 SEA1 partial", year };
  }
  if (["YV1", "YV4", "7JR", "LVY"].includes(wmi)) {
    return { make: "Volvo", platform: "CMA / SPA / SEA2 / SPA2", status: "Polestar 2 is the verified reference · check the model row above", year };
  }
  if (wmi === "L6T") {
    return { make: "Zeekr / Geely", platform: "SEA1 / SEA2 / PMA2+", status: "Recognition only · no diagnostics verified yet", year };
  }
  return { make: "Unknown WMI", platform: "Unverified", status: "Not in the supported Volvo / Polestar / Zeekr WMI list", year };
}

export function VinChecker() {
  const locale = useLocale();
  const sv = locale === "sv";
  const [vin, setVin] = useState("");
  const decoded = useMemo(() => decodeVin(vin), [vin]);

  return (
    <div style={{ borderTop: "1px solid var(--ink)", paddingTop: 24, maxWidth: 680 }}>
      <label htmlFor="vin-check" className="label" style={{ display: "block", marginBottom: 8 }}>
        {sv ? "Lokal VIN-kontroll (lämnar aldrig webbläsaren)" : "Local VIN check (never leaves your browser)"}
      </label>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <input
          id="vin-check"
          type="text"
          maxLength={17}
          value={vin}
          onChange={(e) => setVin(e.target.value)}
          placeholder="LPSVSEDEEML000000"
          className="mono"
          style={{
            flex: "1 1 260px",
            height: 44,
            padding: "0 14px",
            border: "1px solid var(--hair-strong)",
            background: "var(--canvas)",
            color: "var(--ink)",
            fontSize: 14,
          }}
        />
        {vin ? (
          <button type="button" className="btn secondary" onClick={() => setVin("")}>
            {sv ? "Rensa" : "Clear"}
          </button>
        ) : null}
      </div>

      {decoded ? (
        <ul key={`${decoded.make}-${decoded.year ?? "x"}`} className="kv anim-land" aria-live="polite" style={{ marginTop: 18 }}>
          <li>
            <span className="k">{sv ? "Tillverkare" : "Make"}</span>
            <span className="val">{decoded.make}</span>
          </li>
          <li>
            <span className="k">{sv ? "Årsmodell" : "Model year"}</span>
            <span className="val">{decoded.year ?? "–"}</span>
          </li>
          <li>
            <span className="k">{sv ? "Plattform" : "Platform"}</span>
            <span className="val">{decoded.platform}</span>
          </li>
          <li>
            <span className="k">{sv ? "Status" : "Status"}</span>
            <span className="val">{decoded.status}</span>
          </li>
        </ul>
      ) : null}
    </div>
  );
}
