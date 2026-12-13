import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowLeft, ArrowRight, PencilLine } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Prose } from "@/components/ui/Prose";
import { TableOfContents } from "@/components/docs/TableOfContents";
import {
  docs,
  docSummary,
  docTitle,
  getDoc,
  getDocLiveLink,
  getDocSafetyClass,
  getDocStats,
  getDocToc,
  docsSlugs,
} from "@/lib/docs";
import { docIsTranslated, docLoaderFor } from "@/lib/docs-registry";
import { buildMeta } from "@/lib/seo";
import { site } from "@/lib/site";
import { cn } from "@/lib/cn";

export function generateStaticParams() {
  return docsSlugs().map((slug) => ({ slug: [slug] }));
}

export const dynamicParams = false;

type Params = { params: Promise<{ locale: string; slug: string[] }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale, slug } = await params;
  const doc = getDoc(slug.join("/"));
  if (!doc) return {};
  return buildMeta({
    locale,
    path: `/docs/${doc.slug}`,
    title: docTitle(doc, locale),
    description: docSummary(doc, locale),
  });
}

export default async function DocPage({ params }: Params) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const key = slug.join("/");
  const doc = getDoc(key);
  const loader = docLoaderFor(locale, key);
  if (!doc || !loader) notFound();
  const translated = docIsTranslated(locale, key);

  const [{ default: MDXContent }, toc, stats, t] = await Promise.all([
    loader(),
    getDocToc(doc.slug, locale),
    getDocStats(doc.slug, locale),
    getTranslations("docs"),
  ]);

  const idx = docs.findIndex((d) => d.slug === doc.slug);
  const prev = docs[idx - 1];
  const next = docs[idx + 1];
  const safety = getDocSafetyClass(doc.slug);
  const liveLink = getDocLiveLink(doc.slug);
  const altLocale = locale === "sv" ? "en" : "sv";

  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Hanterill", item: `${site.url}/${locale}/` },
      { "@type": "ListItem", position: 2, name: t("eyebrow"), item: `${site.url}/${locale}/docs/` },
      { "@type": "ListItem", position: 3, name: docTitle(doc, locale) },
    ],
  };

  return (
    <div className="hx-docs-article-grid">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb).replace(/</g, "\\u003c") }}
      />

      <article className="min-w-0">
        {/* Visible Spec Grammar breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[13px] text-text-muted">
          <Link href="/docs" className="transition-colors hover:text-text-primary">
            {t("eyebrow")}
          </Link>
          <span aria-hidden>/</span>
          <span>{t(`groups.${doc.group}`)}</span>
        </nav>

        {/* Spec-sheet title & lede */}
        <h1 className="hx-docs-h1 mt-4">{docTitle(doc, locale)}</h1>
        <p className="hx-docs-lede mt-3.5">{docSummary(doc, locale)}</p>

        {/* Ruled metadata strip */}
        <div className="hx-docs-meta">
          <span>{t("minRead", { minutes: stats.minutes })}</span>
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden
              className={cn(
                "h-1.5 w-1.5",
                safety === "writes"
                  ? "bg-status-warning"
                  : safety === "high-voltage"
                    ? "bg-status-error"
                    : "bg-status-ok",
              )}
            />
            <span
              className={cn(
                safety === "writes"
                  ? "text-status-warning"
                  : safety === "high-voltage"
                    ? "text-status-error"
                    : "text-text-secondary",
              )}
            >
              {safety === "writes"
                ? t("writesVehicle")
                : safety === "high-voltage"
                  ? t("highVoltage")
                  : t("readOnly")}
            </span>
          </span>

          <Link
            href={`/docs/${doc.slug}`}
            locale={altLocale}
            className="transition-colors hover:text-text-primary"
          >
            {t("switchLocale")}
          </Link>

          <a
            href={site.docEditUrl(doc.slug, translated ? locale : "en")}
            target="_blank"
            rel="noreferrer"
            className="no-print inline-flex items-center gap-1.5 transition-colors hover:text-text-primary"
          >
            <PencilLine className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
            {t("editPage")}
          </a>
        </div>

        {locale === "sv" && !translated ? (
          <p className="mt-5 border-l-2 border-status-warning bg-bg-secondary px-4 py-2.5 font-mono text-[12.5px] text-text-secondary">
            {t("englishOnly")}
          </p>
        ) : null}

        {/* Contextual bridge to matching live interactive instrument */}
        {liveLink ? (
          <div className="no-print mt-6 flex flex-wrap items-center justify-between gap-4 border border-line-strong bg-bg-secondary px-4 py-3.5">
            <div className="min-w-0">
              <p className="font-mono text-[11px] text-text-muted">{t("tryLiveLabel")}</p>
              <p className="mt-0.5 text-[14.5px] font-medium text-text-primary">
                {t(`liveLinks.${liveLink.key}.title`)}
              </p>
              <p className="mt-0.5 text-[13px] text-text-muted">
                {t(`liveLinks.${liveLink.key}.body`)}
              </p>
            </div>
            <Link
              href={liveLink.href}
              className="group inline-flex h-10 shrink-0 items-center gap-2 border border-text-primary bg-text-primary px-4 text-[13.5px] font-medium text-[var(--canvas)] transition-colors hover:opacity-90"
            >
              <span>{t("tryLiveCta")}</span>
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                strokeWidth={2}
                aria-hidden
              />
            </Link>
          </div>
        ) : null}

        <div className="mt-9">
          <Prose>
            <MDXContent />
          </Prose>
        </div>

        {/* Architectural prev/next pager */}
        <nav aria-label="Pagination" className="hx-docs-pager no-print">
          {prev ? (
            <Link
              href={`/docs/${prev.slug}`}
              className="group block py-5 pr-4 text-text-muted transition-colors hover:text-text-primary"
            >
              <span className="inline-flex items-center gap-1.5 text-[12.5px] text-text-muted">
                <ArrowLeft
                  className="h-3.5 w-3.5 transition-transform duration-150 group-hover:-translate-x-1"
                  strokeWidth={1.75}
                  aria-hidden
                />
                {t("previous")}
              </span>
              <span className="mt-1.5 block text-[20px] leading-tight tracking-[var(--track-display)] text-text-primary">
                {docTitle(prev, locale)}
              </span>
            </Link>
          ) : (
            <span />
          )}

          {next ? (
            <Link
              href={`/docs/${next.slug}`}
              className="group col-start-2 block py-5 pl-4 text-right text-text-muted transition-colors hover:text-text-primary"
            >
              <span className="inline-flex items-center justify-end gap-1.5 text-[12.5px] text-text-muted">
                {t("next")}
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-1"
                  strokeWidth={1.75}
                  aria-hidden
                />
              </span>
              <span className="mt-1.5 block text-[20px] leading-tight tracking-[var(--track-display)] text-text-primary">
                {docTitle(next, locale)}
              </span>
            </Link>
          ) : (
            <span />
          )}
        </nav>

        <div className="no-print mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4 text-[12.5px] text-text-muted">
          <a
            href={site.docEditUrl(doc.slug, translated ? locale : "en")}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 font-mono transition-colors hover:text-text-primary"
          >
            <PencilLine className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
            {t("editPage")}
          </a>
          <a
            href={`${site.repoUrl}/blob/${site.websiteBranch}/README.md`}
            target="_blank"
            rel="noreferrer"
            className="font-mono transition-colors hover:text-text-primary"
          >
            {t("repoDocs")}
          </a>
        </div>
      </article>

      <aside className="hx-docs-toc-rail no-print">
        <TableOfContents
          headings={toc}
          readMinutes={stats.minutes}
          markdownTitle={docTitle(doc, locale)}
          markdownSummary={docSummary(doc, locale)}
          markdownBody={stats.text}
        />
      </aside>
    </div>
  );
}
