import { getRequestConfig } from "next-intl/server";
import { hasLocale } from "next-intl";
import { routing } from "./routing";

const mergedCache = new Map<string, Record<string, unknown>>();

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;

  let merged = mergedCache.get(locale);
  if (!merged) {
    // Swedish falls back to English for any key it has not translated yet, so a
    // partially translated catalog never shows a raw key.
    const messages = (await import(`../messages/${locale}.json`)).default as Record<string, unknown>;
    if (locale === routing.defaultLocale) {
      merged = messages;
    } else {
      const fallback = (await import(`../messages/${routing.defaultLocale}.json`)).default as Record<string, unknown>;
      merged = deepMerge(fallback, messages);
    }
    mergedCache.set(locale, merged);
  }

  return {
    locale,
    messages: merged,
  };
});

function deepMerge<T>(base: T, over: Partial<T>): T {
  const out = { ...base } as Record<string, unknown>;
  for (const [k, v] of Object.entries(over as Record<string, unknown>)) {
    if (v && typeof v === "object" && !Array.isArray(v) && typeof out[k] === "object") {
      out[k] = deepMerge(out[k], v as Record<string, unknown>);
    } else {
      out[k] = v;
    }
  }
  return out as T;
}
