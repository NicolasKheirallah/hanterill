"use client";
import { useState } from "react";
import { useLocale } from "next-intl";
import { ChoiceRow } from "@/components/redesign/fx";

type Os = "macos" | "windows" | "linux";

const CMDS: Record<Os, string> = {
  macos: "shasum -a 256 Hanterill-*.dmg",
  windows: "Get-FileHash .\\Hanterill-*.exe -Algorithm SHA256",
  linux: "sha256sum Hanterill-*.AppImage",
};

export function VerifyCommand() {
  const locale = useLocale();
  const sv = locale === "sv";
  const [os, setOs] = useState<Os>("macos");
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(CMDS[os]);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div style={{ borderTop: "1px solid var(--ink)", paddingTop: 20, marginTop: 28 }}>
      <ChoiceRow<Os>
        label="SHA-256"
        value={os}
        onChange={(v) => { setOs(v); setCopied(false); }}
        options={[
          { id: "macos", label: "macOS" },
          { id: "windows", label: "Windows" },
          { id: "linux", label: "Linux" },
        ]}
      />
      <div
        style={{
          marginTop: 16,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
          padding: "14px 16px",
          background: "var(--studio)",
          borderLeft: `2px solid ${copied ? "var(--ok)" : "var(--hair-strong)"}`,
          transition: "border-color 140ms var(--ease)",
          flexWrap: "wrap",
        }}
      >
        <code key={os} className="mono small anim-land" style={{ color: "var(--ink)" }}>{CMDS[os]}</code>
        <button type="button" className="btn secondary" onClick={copy}>
          {copied ? (sv ? "Kopierat ✓" : "Copied ✓") : (sv ? "Kopiera kommando" : "Copy command")}
        </button>
      </div>
    </div>
  );
}
