import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Hero, MoreLinks, RedesignPage, Sec, stagger } from "@/components/redesign/Page";
import { Shot } from "@/components/ui/Shot";
import { otherProjects } from "@/lib/site";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return pageMeta({ locale, path: "/projects", id: "projects" });
}

export default async function ProjectsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("pages");
  const tp = await getTranslations("projects");

  return (
    <RedesignPage>
      <Hero
        title={t("projectsTitle")}
        lede={t("projectsLead")}
        tagline={[t("projectsSeparate"), `${otherProjects.length} MIT repositories`]}
      >
        {/* Quick ecosystem jump strip */}
        <ul className="kv" style={{ borderTop: "1px solid var(--ink)", maxWidth: 680 }}>
          {otherProjects.map((project, idx) => {
            const copy = tp.raw(project.slug) as { tagline: string };
            return (
              <li key={project.slug}>
                <a href={`#${project.slug}`} style={{ textDecoration: "none", display: "inline-flex", alignItems: "baseline", gap: 14 }}>
                  <span className="mono small muted">{String(idx + 1).padStart(2, "0")}</span>
                  <span style={{ fontSize: 18, fontWeight: 500 }}>{project.name}</span>
                  <span className="muted small">{copy.tagline}</span>
                </a>
                <span className="val mono small muted">{project.platform} · {project.license}</span>
              </li>
            );
          })}
        </ul>
      </Hero>

      {otherProjects.map((project, idx) => {
        const copy = tp.raw(project.slug) as {
          tagline: string;
          description: string;
          highlights: string[];
        };
        const isStudio = idx % 2 === 0;
        const flip = idx % 2 === 1;

        return (
          <section key={project.slug} id={project.slug} className={isStudio ? "band-studio" : undefined}>
            <div className="wrap">
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
                  gap: "40px 72px",
                  alignItems: "start",
                }}
              >
                <div className="rv" style={{ ...stagger(0), order: flip ? 2 : 1 }}>
                  <p className="mono small muted">
                    {String(idx + 1).padStart(2, "0")} · {project.repo}
                  </p>
                  <h2 className="sec" style={{ marginTop: 10 }}>{project.name}</h2>
                  <p className="lede" style={{ marginTop: 12 }}>{copy.tagline}</p>

                  <ul className="kv" style={{ marginTop: 28, borderTop: "1px solid var(--ink)" }}>
                    <li>
                      <span className="k">Platform</span>
                      <span className="val">{project.platform}</span>
                    </li>
                    <li>
                      <span className="k">Licence</span>
                      <span className="val mono">{project.license}</span>
                    </li>
                    <li>
                      <span className="k">Repository</span>
                      <span className="val mono">{project.repo}</span>
                    </li>
                  </ul>

                  <p className="muted" style={{ marginTop: 24, fontSize: 17, lineHeight: 1.55, maxWidth: "56ch" }}>
                    {copy.description}
                  </p>

                  <ol className="pg-list" style={{ marginTop: 28, gridTemplateColumns: "1fr" }}>
                    {copy.highlights.map((h) => (
                      <li key={h} style={{ gridTemplateColumns: "32px minmax(0, 1fr)" }}>
                        <span>{h}</span>
                      </li>
                    ))}
                  </ol>

                  <div style={{ marginTop: 32, display: "flex", flexWrap: "wrap", gap: 14 }}>
                    <a className="btn primary" href={project.repoUrl} target="_blank" rel="noopener">
                      {t("projectsViewRepo")} ↗
                    </a>
                    <Link className="btn secondary" href="/contributors">
                      Contributors
                    </Link>
                  </div>
                </div>

                <div className="rv" style={{ ...stagger(1), order: flip ? 1 : 2 }}>
                  <div className="proj-frame">
                    <Shot
                      root={project.image}
                      alt={`${project.name} - ${copy.tagline}`}
                      width={project.image.includes("polestar-mcp") ? 1182 : 591}
                      height={project.image.includes("polestar-mcp") ? 1514 : 757}
                      sizes="(min-width: 1024px) 480px, 100vw"
                      imgClassName="block h-auto w-full object-cover object-top"
                    />
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        paddingTop: 12,
                        marginTop: 12,
                        borderTop: "1px solid var(--hair)",
                        fontSize: 12.5,
                        color: "var(--muted)",
                      }}
                    >
                      <span>{project.name}</span>
                      <span className="mono">{project.platform}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        );
      })}

      <Sec id="ecosystem">
        <MoreLinks
          links={[
            { href: "/contributors", label: "Contributors" },
            { href: "/sandbox", label: "Web Workbench" },
            { href: "/download", label: "Download Hanterill" },
          ]}
        />
      </Sec>
    </RedesignPage>
  );
}
