"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * Spec Grammar copy button with vertical spring swap between Copy and Copied.
 */
export function CopyButton({ text, className }: { text: string; className?: string }) {
  const t = useTranslations("docs");
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => clearTimeout(timer.current ?? undefined), []);

  function copy() {
    navigator.clipboard
      ?.writeText(text)
      .then(() => {
        setCopied(true);
        clearTimeout(timer.current ?? undefined);
        timer.current = setTimeout(() => setCopied(false), 1600);
      })
      .catch(() => {
        // clipboard unavailable, no-op
      });
  }

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={copied ? t("copied") : t("copy")}
      className={cn(
        "relative inline-flex h-9 min-w-[76px] items-center justify-center overflow-hidden border border-line bg-surface px-2.5 text-[length:var(--text-meta)] font-medium text-text-muted transition-colors hover:border-text-primary hover:text-text-primary",
        className,
      )}
    >
      <span
        className={cn(
          "inline-flex items-center gap-1.5 transition-all duration-200 motion-reduce:transition-none",
          copied ? "-translate-y-full opacity-0" : "translate-y-0 opacity-100",
        )}
      >
        <Copy className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
        <span>{t("copy")}</span>
      </span>
      <span
        aria-hidden={!copied}
        className={cn(
          "absolute inset-0 inline-flex items-center justify-center gap-1.5 text-status-ok transition-all duration-200 motion-reduce:transition-none",
          copied ? "translate-y-0 opacity-100" : "translate-y-full opacity-0",
        )}
      >
        <Check className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
        <span>{t("copied")}</span>
      </span>
    </button>
  );
}
