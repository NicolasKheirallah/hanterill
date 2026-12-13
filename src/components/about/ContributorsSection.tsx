import { getTranslations } from "next-intl/server";
import { getContributors } from "@/lib/github";

/**
 * Spec Grammar Contributors Roster: square avatars, IBM Plex Mono handles,
 * Maintainer / Contributor status tags, and tabular commit counts fetched
 * statically from GitHub with an offline fallback.
 */
export async function ContributorsSection() {
  const [t, contributors] = await Promise.all([
    getTranslations("contributorsPage"),
    getContributors(),
  ]);

  return (
    <div style={{ borderTop: "1px solid var(--ink)", paddingTop: 28 }}>
      <div style={{ marginBottom: 32 }}>
        <div style={{ fontSize: "clamp(48px, 6vw, 72px)", lineHeight: 1, letterSpacing: "var(--track-display)", fontVariantNumeric: "tabular-nums" }}>
          {contributors.length}
        </div>
        <p className="label" style={{ marginTop: 8 }}>{t("countLabel")}</p>
      </div>

      <ul
        style={{
          listStyle: "none",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
          gap: 20,
        }}
      >
        {contributors.map((c) => {
          const isMaintainer = c.login.toLowerCase() === "nicolaskheirallah";
          return (
            <li key={c.login} className="contrib-card">
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={c.avatarUrl}
                  alt={c.login}
                  width={48}
                  height={48}
                  loading="lazy"
                  decoding="async"
                  style={{
                    width: 48,
                    height: 48,
                    objectFit: "cover",
                    border: "1px solid var(--hair-strong)",
                    filter: "grayscale(25%)",
                  }}
                />
                <div style={{ minWidth: 0 }}>
                  <p className="mono" style={{ fontSize: 14, color: "var(--ink)", overflow: "hidden", textOverflow: "ellipsis" }}>
                    @{c.login}
                  </p>
                  <p className="small muted" style={{ display: "inline-flex", alignItems: "center", gap: 6, marginTop: 4 }}>
                    <i
                      style={{
                        width: 7,
                        height: 7,
                        display: "inline-block",
                        background: isMaintainer ? "var(--ink)" : "var(--ok)",
                      }}
                      aria-hidden
                    />
                    <span>{isMaintainer ? t("maintainer") : t("contributor")}</span>
                  </p>
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "baseline",
                  paddingTop: 12,
                  borderTop: "1px solid var(--hair)",
                  fontSize: 13.5,
                }}
              >
                <span className="muted" style={{ fontVariantNumeric: "tabular-nums" }}>
                  {c.contributions > 0 ? t("commits", { n: c.contributions }) : "–"}
                </span>
                <a
                  href={c.profileUrl}
                  target="_blank"
                  rel="noopener"
                  style={{ fontWeight: 500, textDecoration: "none" }}
                >
                  {t("profile")} <span className="ext-arrow" aria-hidden>↗</span>
                </a>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
