import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { site } from "@/lib/site";

/**
 * One place that builds per-page SEO metadata so canonical, hreflang and og
 * values can never drift between pages. Paths are absolute route paths
 * without the locale prefix; every URL is emitted with a trailing slash to
 * match the static export (`out/<path>/index.html`).
 */

const OG_IMAGE = "/assets/og.png";
const OG_ALT = "Hanterill: vehicle diagnostics for Volvo and Polestar";
const ROUTE_OG_MAP: Record<string, string> = {
  "battery-health": "/assets/og/battery-health.png",
  network: "/assets/og/network.png",
  inspect: "/assets/og/inspect.png",
  adapters: "/assets/og/adapters.png",
  sandbox: "/assets/og/sandbox.png",
  dtc: "/assets/og/dtc.png",
  compare: "/assets/og/compare.png",
  roadmap: "/assets/og/roadmap.png",
};

function ogImageFor(path: string) {
  const seg = path.replace(/^\/+|\/+$/g, "").split("/").pop() ?? "";
  return ROUTE_OG_MAP[seg] ?? OG_IMAGE;
}

function trailing(p: string) {
  return p.endsWith("/") ? p : `${p}/`;
}

export function buildMeta(args: {
  locale: string;
  path: string;
  title: string;
  description: string;
  /** Use the title verbatim, bypassing the layout's `%s | Hanterill` template. */
  absoluteTitle?: boolean;
}): Metadata {
  const { locale, path, title, description, absoluteTitle } = args;
  const canonical = `/${locale}${trailing(path)}`;
  const languages = {
    en: `/en${trailing(path)}`,
    sv: `/sv${trailing(path)}`,
    "x-default": `/en${trailing(path)}`,
  };
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: {
      canonical,
      languages,
      // The release feed is site-wide discovery: whatever page a reader is
      // on, their feed reader can find /rss.xml.
      types: { "application/rss+xml": `${site.url}/rss.xml` },
    },
    // Next merges metadata shallowly: defining `openGraph` here REPLACES the
    // one in `[locale]/layout.tsx` wholesale, so every property the layout set
    // and this object omits is dropped from the page. That is how `og:type`,
    // `og:site_name` and `og:locale` went missing from all 80 built pages
    // while still being declared in the layout - the declaration looked correct
    // and never applied. Everything the layout owns is repeated here, and
    // `check-out.mjs` now asserts all three.
    openGraph: {
      type: "website",
      siteName: "Hanterill",
      locale: locale === "sv" ? "sv_SE" : "en",
      url: canonical,
      title,
      description,
      images: [{ url: ogImageFor(path), width: 1200, height: 630, alt: OG_ALT }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageFor(path)],
    },
  };
}

/** Reads the page's localized title/description from `seo.<id>` in the catalog. */
export async function pageMeta(args: {
  locale: string;
  path: string;
  id: string;
  absoluteTitle?: boolean;
}): Promise<Metadata> {
  const { locale, path, id, absoluteTitle } = args;
  const t = await getTranslations({ locale, namespace: "seo" });
  return buildMeta({
    locale,
    path,
    title: t(`${id}.title`),
    description: t(`${id}.desc`),
    absoluteTitle,
  });
}

export const siteUrl = site.url;
