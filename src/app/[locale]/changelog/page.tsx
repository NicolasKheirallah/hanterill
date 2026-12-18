import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { pageMeta } from "@/lib/seo";
import { Hero, MoreLinks, RedesignPage, Sec } from "@/components/redesign/Page";
import { ChangelogList, ChangelogTagline } from "@/components/changelog/ChangelogList";
import { ScopedMessages } from "@/components/i18n/ScopedMessages";
import { getReleases, getTags } from "@/lib/github";
import { site } from "@/lib/site";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return pageMeta({ locale, path: "/changelog", id: "changelog" });
}

export default async function ChangelogPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("changelog");
  const [releases, tags] = await Promise.all([getReleases(10), getTags()]);

  const tp = await getTranslations("pages");
  return (
    <ScopedMessages namespaces={["changelog"]}>
      <RedesignPage className="cl">
        <Hero
          title={tp("changelogTitle")}
          lede={tp("changelogLead")}
          tagline={[<ChangelogTagline key="tagline" initialReleases={releases} />]}
          solo
        />
        <Sec id="releases">
          {locale !== "en" ? <div className="notice rv" style={{ marginBottom: 32, maxWidth: 720 }}><span>{t("notesEnglish")}</span></div> : null}
          <ChangelogList initialReleases={releases} initialTags={tags} />
          <MoreLinks
            links={[
              { href: site.releasesUrl, label: t("viewAll"), external: true },
              { href: `${site.repoUrl}/blob/${site.websiteBranch}/CHANGELOG.md`, label: t("changelogFile"), external: true },
              { href: `${site.url}/rss.xml`, label: t("rssFeed"), external: true },
              { href: "/docs/releases", label: t("howReleasesWork") },
            ]}
          />
        </Sec>
      </RedesignPage>
    </ScopedMessages>
  );
}
