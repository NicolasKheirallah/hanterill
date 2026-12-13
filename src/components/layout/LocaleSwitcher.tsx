"use client";

import { useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";
import { cn } from "@/lib/cn";

/**
 * English / Svenska. Switching keeps the current page and records the choice (next-intl
 * writes the locale cookie), so the site does not re-detect on the next visit.
 */
export function LocaleSwitcher() {
  const active = useLocale() as Locale;
  const pathname = usePathname();
  const router = useRouter();
  const t = useTranslations("common");
  const [pending, startTransition] = useTransition();

  function set(locale: Locale) {
    if (locale === active) return;
    startTransition(() => {
      router.replace(pathname, { locale });
    });
  }

  const other = routing.locales.find((l) => l !== active) ?? active;

  // One text control naming the other language in its own words, the way a
  // reader looks for it ("Svenska" on an English page).
  return (
    <button
      type="button"
      lang={other}
      onClick={() => set(other)}
      disabled={pending}
      aria-busy={pending}
      aria-label={t("otherLocaleAria")}
      data-pending={pending ? "" : undefined}
      className={cn(
        "press inline-flex h-11 items-center px-2 text-[length:var(--text-body)] font-medium text-text-muted transition-colors hover:text-text-primary",
        pending && "opacity-70",
      )}
    >
      {t("otherLocale")}
    </button>
  );
}
