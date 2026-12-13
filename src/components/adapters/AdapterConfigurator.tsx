"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { ChoiceRow } from "@/components/redesign/fx";

type OsId = "macos" | "windows" | "linux";
type PortId = "usbc" | "rj45";
type PlatformId = "cma" | "spa" | "sea";

export function AdapterConfigurator() {
  const t = useTranslations("adaptersPage");
  const [os, setOs] = useState<OsId>("macos");
  const [port, setPort] = useState<PortId>("usbc");
  const [platform, setPlatform] = useState<PlatformId>("cma");

  const gatewayMap: Record<PlatformId, string> = {
    cma: t("gatewayCma"),
    spa: t("gatewaySpa"),
    sea: t("gatewaySea"),
  };

  return (
    <div style={{ borderTop: "1px solid var(--ink)", paddingTop: 28 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "24px 40px" }}>
        <div>
          <p className="label" style={{ marginBottom: 8 }}>{t("osLabel")}</p>
          <ChoiceRow<OsId>
            label={t("osLabel")}
            value={os}
            onChange={setOs}
            options={[
              { id: "macos", label: "macOS" },
              { id: "windows", label: "Windows" },
              { id: "linux", label: "Linux" },
            ]}
          />
        </div>
        <div>
          <p className="label" style={{ marginBottom: 8 }}>{t("portLabel")}</p>
          <ChoiceRow<PortId>
            label={t("portLabel")}
            value={port}
            onChange={setPort}
            options={[
              { id: "usbc", label: t("portUsbc") },
              { id: "rj45", label: t("portRj45") },
            ]}
          />
        </div>
        <div>
          <p className="label" style={{ marginBottom: 8 }}>{t("platformLabel")}</p>
          <ChoiceRow<PlatformId>
            label={t("platformLabel")}
            value={platform}
            onChange={setPlatform}
            options={[
              { id: "cma", label: "CMA" },
              { id: "spa", label: "SPA" },
              { id: "sea", label: "SEA1" },
            ]}
          />
        </div>
      </div>

      <div aria-live="polite" style={{ marginTop: 36 }}>
        {/* Live visual hardware path: USB-C adapter node collapses smoothly on RJ45 */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: "10px 14px",
            padding: "18px 0",
            borderTop: "1px solid var(--ink)",
            borderBottom: "1px solid var(--hair)",
            marginBottom: 24,
            fontSize: 13.5,
          }}
        >
          <span className="mono">OBD-II</span>
          <span className="muted" aria-hidden>──</span>
          <span>ENET (RJ45)</span>
          <span className="muted" aria-hidden>──</span>
          <span className={`hw-node${port === "rj45" ? " collapsed" : ""}`}>USB-C Ethernet</span>
          <span className="muted" aria-hidden>──</span>
          <span style={{ fontWeight: 500 }}>{os === "macos" ? "macOS" : os === "windows" ? "Windows" : "Linux"}</span>
        </div>

        <p className="label" style={{ marginBottom: 12 }}>{t("specTitle")}</p>
        <ul className="kv" style={{ borderTop: "1px solid var(--ink)" }}>
          <li>
            <span className="k">{t("cableKey")}</span>
            <span className="val">{t("cableVal")}</span>
          </li>
          <li key={`port-${port}`} className="anim-flash">
            <span className="k">{t("adapterKey")}</span>
            <span className="val">{port === "usbc" ? t("adapterUsbc") : t("adapterRj45")}</span>
          </li>
          <li>
            <span className="k">{t("ipKey")}</span>
            <span className="val mono">{t("ipVal")}</span>
          </li>
          <li key={`plat-${platform}`} className="anim-flash">
            <span className="k">{t("gatewayKey")}</span>
            <span className="val">{gatewayMap[platform]}</span>
          </li>
        </ul>

        <div key={`os-${os}`} className="notice anim-land" style={{ marginTop: 28 }}>
          <span className="tag">{t("osNoteTitle")}</span>
          <span>{t(`osNotes.${os}`)}</span>
        </div>

        <div className="notice fault" style={{ marginTop: 16 }}>
          <span className="tag">{t("notSupportedTitle")}</span>
          <span>{t("notSupportedBody")}</span>
        </div>
      </div>
    </div>
  );
}
