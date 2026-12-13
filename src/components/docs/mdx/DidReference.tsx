"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Check, Copy } from "lucide-react";

/**
 * Data-identifier reference with one-click copy on each hex identifier.
 */
const COMMON: Record<string, string> = {
  "0xF190": "VIN",
  "0xF18C": "ECU serial number",
  "0xF191": "Vehicle hardware number",
  "0xF193": "Supplier hardware version",
  "0xF194": "Supplier software number",
  "0xF195": "Supplier software version",
  "0xF1A0": "Diagnostic specification version",
  "0x496D": "Battery state of health, BECM vendor identifier",
};

export function DidReference({
  ids,
  rows,
  title = "Data identifiers",
}: {
  ids?: string[];
  rows?: [string, string][];
  title?: string;
}) {
  const t = useTranslations("docs");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const data: [string, string][] =
    rows ?? (ids ? ids.map((id) => [id, COMMON[id] ?? "vendor-specific"]) : Object.entries(COMMON));

  function copyId(id: string) {
    navigator.clipboard
      ?.writeText(id)
      .then(() => {
        setCopiedId(id);
        window.setTimeout(() => setCopiedId(null), 1500);
      })
      .catch(() => {
        // clipboard unavailable
      });
  }

  return (
    <div className="my-6">
      <p className="mb-2 text-[12px] font-medium text-text-muted">
        {title}, read with ReadDataByIdentifier
      </p>
      <dl className="divide-y divide-line border-t border-text-primary border-b border-b-line">
        {data.map(([id, name]) => (
          <div
            key={id}
            className="grid grid-cols-[minmax(7rem,max-content)_1fr_auto] items-center gap-4 py-2.5"
          >
            <dt className="font-mono text-[13.5px] font-medium text-text-primary">{id}</dt>
            <dd className="text-[13.5px] text-text-secondary">{name}</dd>
            <button
              type="button"
              onClick={() => copyId(id)}
              aria-label={`${t("didCopy")} ${id}`}
              className="no-print inline-flex h-7 items-center gap-1 border border-line px-2 font-mono text-[11px] text-text-muted transition-colors hover:border-text-primary hover:text-text-primary"
            >
              {copiedId === id ? (
                <Check className="h-3 w-3 text-status-ok" strokeWidth={2} aria-hidden />
              ) : (
                <Copy className="h-3 w-3" strokeWidth={1.75} aria-hidden />
              )}
              <span>{copiedId === id ? t("copied") : t("copy")}</span>
            </button>
          </div>
        ))}
      </dl>
    </div>
  );
}
