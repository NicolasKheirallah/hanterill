import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { footerNav } from "@/lib/site";
import { FooterYear } from "./FooterYear";
import { AppearanceChoice } from "./ThemeToggle";

/**
 * Site footer (design.md, Web shell): one closing line at section-heading
 * scale, the route index as four plain columns under muted headings, then
 * the independence disclaimer in muted small print. No boxes, no mono plate.
 */
export function Footer() {
  const t = useTranslations("footer");

  return (
    <footer data-statement-footer className="border-t border-line bg-bg-primary">
      <div className="mx-auto max-w-[var(--page-max)] px-5 pb-12 pt-16 xl:px-8">
        <p className="max-w-[22ch] text-[clamp(2rem,1.2rem+2.6vw,3.25rem)] leading-[1.04] tracking-[var(--track-display)]">
          {t("tagline")}
        </p>

        <nav
          aria-label={t("navLabel")}
          className="mt-14 grid grid-cols-2 gap-x-8 gap-y-10 border-t border-line pt-6 md:grid-cols-4"
        >
          {footerNav.map((col) => (
            <div key={col.heading}>
              <h2 className="text-[length:var(--text-ui)] tracking-[var(--track-text)] text-text-muted">
                {t(col.heading)}
              </h2>
              <ul className="mt-3 space-y-0.5">
                {col.links.map((l) => (
                  <li key={l.key}>
                    {"external" in l && l.external ? (
                      <a
                        href={l.href}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-9 items-center text-[length:var(--text-body)] text-text-primary underline-offset-4 hover:underline"
                      >
                        {t(`links.${l.key}`)}
                      </a>
                    ) : (
                      <Link
                        href={l.href}
                        className="inline-flex min-h-9 items-center text-[length:var(--text-body)] text-text-primary underline-offset-4 hover:underline"
                      >
                        {t(`links.${l.key}`)}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div>
            <h2 className="text-[length:var(--text-ui)] tracking-[var(--track-text)] text-text-muted">
              {t("appearance")}
            </h2>
            <div className="mt-3">
              <AppearanceChoice label={t("appearance")} />
            </div>
          </div>
        </nav>

        <div className="mt-14 flex flex-col gap-3 border-t border-line pt-6 text-[length:var(--text-meta)] text-text-muted md:flex-row md:justify-between">
          <p className="max-w-[78ch]">{t("disclaimer")}</p>
          <p className="shrink-0">
            Hanterill · <FooterYear />
          </p>
        </div>
      </div>
    </footer>
  );
}
