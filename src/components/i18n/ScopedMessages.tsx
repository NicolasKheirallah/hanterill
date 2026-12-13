import type { ReactNode } from "react";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";

type MsgObj = Record<string, unknown>;

/**
 * Pick only the specified top-level or dot-separated message paths from the
 * full locale catalog, so client components receive only the keys they read
 * instead of serializing the entire ~140 KB catalog into every page's HTML.
 */
export function pickMessages(all: MsgObj, paths: readonly string[]): MsgObj {
  const out: MsgObj = {};
  for (const p of paths) {
    const parts = p.split(".");
    let src: unknown = all;
    for (const part of parts) {
      if (src && typeof src === "object" && part in (src as MsgObj)) {
        src = (src as MsgObj)[part];
      } else {
        src = undefined;
        break;
      }
    }
    if (src === undefined) continue;
    let dst = out;
    for (let i = 0; i < parts.length - 1; i++) {
      const part = parts[i];
      if (!dst[part] || typeof dst[part] !== "object") dst[part] = {};
      dst = dst[part] as MsgObj;
    }
    dst[parts[parts.length - 1]] = src;
  }
  return out;
}

/** Namespaces needed by the global shell (Header, ThemeToggle, LocaleSwitcher, SiteCommand, CommandDialog, Docs chrome). */
export const GLOBAL_CLIENT_MESSAGES = [
  "command",
  "nav",
  "footer",
  "common",
  "docs",
  "features.hub",
  "features.batteryCta",
  "features.scanCta",
  "features.liveCta",
  "features.systemsCta",
  "features.reportsCta",
  "features.evidenceCta",
  "features.serviceCta",
  "platforms.status",
] as const;

/**
 * Wraps a route-specific client island with only the message namespaces it
 * actually reads, keeping the root NextIntlClientProvider tiny across all pages.
 */
export async function ScopedMessages({
  namespaces,
  children,
}: {
  namespaces: readonly string[];
  children: ReactNode;
}) {
  const all = (await getMessages()) as MsgObj;
  return (
    <NextIntlClientProvider messages={pickMessages(all, namespaces)}>
      {children}
    </NextIntlClientProvider>
  );
}
