"use client";
import { useState } from "react";
import { useLocale } from "next-intl";
import { liveChannels } from "@/lib/demo-data";

export function LiveCsvExport() {
  const locale = useLocale();
  const sv = locale === "sv";
  const [exported, setExported] = useState(false);

  const download = () => {
    const header = "sample_time_s,channel_id,value,unit";
    const rows = liveChannels.map((c, idx) => `${(idx * 0.25).toFixed(2)},${c.id},${c.value},${c.unit}`);
    const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "hanterill-sample-telemetry.csv";
    a.click();
    URL.revokeObjectURL(url);
    setExported(true);
  };

  return (
    <div style={{ marginTop: 24, display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
      <button type="button" className="btn secondary" onClick={download}>
        {sv ? "Ladda ner exempel-CSV" : "Download sample CSV"}
      </button>
      {exported ? (
        <span className="small muted" aria-live="polite">
          {sv ? "hanterill-sample-telemetry.csv sparad lokalt." : "hanterill-sample-telemetry.csv saved locally."}
        </span>
      ) : null}
    </div>
  );
}
