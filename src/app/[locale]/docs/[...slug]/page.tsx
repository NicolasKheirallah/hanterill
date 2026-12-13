import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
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

export function generateStaticParams() {
  return docsSlugs().map((slug) => ({ slug: [slug] }));
}

export const dynamicParams = false;

type Params = { params: Promise<{ locale: string; slug: string[] }> };

// A short summary reads well on the docs index but is thin in search results,
// so the meta description adds one sentence about what the guides are.
function metaDescription(summary: string, locale: string) {
  if (summary.length >= 70) return summary;
  const more =
    locale === "sv"
      ? "En guide från Hanterill om att läsa Volvo och Polestar via OBD-II-kabeln."
      : "A Hanterill guide to reading Volvo and Polestar cars over the OBD-II cable.";
  return `${summary} ${more}`;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale, slug } = await params;
  const doc = getDoc(slug.join("/"));
  if (!doc) return {};
  return buildMeta({
    locale,
    path: `/docs/${doc.slug}`,
    title: docTitle(doc, locale),
    description: metaDescription(docSummary(doc, locale), locale),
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

      <article className="da">
        {/* the header takes the redesign base (.hx) for its marks and button;
            the MDX body below keeps its own styles */}
        <div className="hx da-head">
        <nav aria-label="Breadcrumb" className="da-crumb">
          <Link href="/docs">{t("eyebrow")}</Link>
          <span aria-hidden>/</span>
          <span>{t(`groups.${doc.group}`)}</span>
        </nav>

        <h1 className="hx-docs-h1">{docTitle(doc, locale)}</h1>
        <p className="hx-docs-lede">{docSummary(doc, locale)}</p>

        <div className="hx-docs-meta">
          <span>{t("minRead", { minutes: stats.minutes })}</span>
          <span className={`status ${safety === "writes" ? "test" : safety === "high-voltage" ? "fault" : "ok"}`}>
            <i aria-hidden />
            {safety === "writes" ? t("writesVehicle") : safety === "high-voltage" ? t("highVoltage") : t("readOnly")}
          </span>
          <Link href={`/docs/${doc.slug}`} locale={altLocale}>
            {t("switchLocale")}
          </Link>
          <a href={site.docEditUrl(doc.slug, translated ? locale : "en")} target="_blank" rel="noreferrer" className="no-print">
            {t("editPage")} <span aria-hidden>↗</span>
          </a>
        </div>

        {locale === "sv" && !translated ? <p className="da-note">{t("englishOnly")}</p> : null}

        {liveLink ? (
          <div className="da-live no-print">
            <div>
              <p className="label">{t("tryLiveLabel")}</p>
              <p className="t">{t(`liveLinks.${liveLink.key}.title`)}</p>
              <p className="d">{t(`liveLinks.${liveLink.key}.body`)}</p>
            </div>
            <Link href={liveLink.href} className="btn primary">
              {t("tryLiveCta")} <span aria-hidden>→</span>
            </Link>
          </div>
        ) : null}
        </div>

        <div className="da-body">
          <Prose>
            <MDXContent />
          </Prose>
        </div>

        <nav aria-label="Pagination" className="hx-docs-pager no-print">
          {prev ? (
            <Link href={`/docs/${prev.slug}`} className="prev">
              <span className="k"><span aria-hidden>← </span>{t("previous")}</span>
              <span className="t">{docTitle(prev, locale)}</span>
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link href={`/docs/${next.slug}`} className="next">
              <span className="k">{t("next")}<span aria-hidden> →</span></span>
              <span className="t">{docTitle(next, locale)}</span>
            </Link>
          ) : (
            <span />
          )}
        </nav>

        <div className="da-foot no-print">
          <a href={site.docEditUrl(doc.slug, translated ? locale : "en")} target="_blank" rel="noreferrer">
            {t("editPage")} <span aria-hidden>↗</span>
          </a>
          <a href={`${site.repoUrl}/blob/${site.websiteBranch}/README.md`} target="_blank" rel="noreferrer">
            {t("repoDocs")} <span aria-hidden>↗</span>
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
