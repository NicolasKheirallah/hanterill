"use client";

import { useLocale, useTranslations } from "next-intl";
import { ReleaseNotes, releaseSummary } from "./ReleaseNotes";
import { useLiveReleases } from "./live-releases";
import { formatBytes, sameVersionRef, type Release } from "@/lib/github";
import { site } from "@/lib/site";

/** Anchors so `/changelog#v0.2.0` resolves, and so each entry is linkable. */
function anchor(version: string) {
  return version.replace(/[^\w.-]/g, "-");
}

function ReleaseRow({ release, first }: { release: Release; first?: boolean }) {
  const t = useTranslations("changelog");
  const locale = useLocale();
  const date = release.publishedAt
    ? new Intl.DateTimeFormat(locale === "sv" ? "sv-SE" : "en-GB", {
        year: "numeric",
        month: "short",
        day: "numeric",
        // A release date is a calendar fact in UTC. Pinning the zone keeps
        // the server-rendered markup identical to the browser's first render.
        timeZone: "UTC",
      }).format(new Date(release.publishedAt))
    : null;

  // A release whose name is just the version restated ("v0.2.2" under a
  // "v0.2.2" header) says nothing and renders as a stutter.
  const name =
    release.name && !sameVersionRef(release.name, release.version) && !/^changelog$/i.test(release.name)
      ? release.name
      : null;

  const totalSize = release.assets.reduce((n, a) => n + a.size, 0);
  const marks = (
    <>
      {first ? <span className="status ok"><i />{t("latest")}</span> : null}
      {release.prerelease ? <span className="status test"><i />{t("prerelease")}</span> : null}
    </>
  );
  const when =
    date && release.publishedAt ? <time dateTime={release.publishedAt}>{date}</time> : null;

  const body = (
    <div className="cl-body">
      {name ? <p className="cl-name">{name}</p> : null}
      {release.body.trim() ? (
        <ReleaseNotes
          body={release.body}
          limit={first ? 14 : 8}
          moreLabel={t("showFullNotes")}
          rest={first ? undefined : { href: release.url, label: t("showFullNotes") }}
        />
      ) : (
        <p className="muted">{t("noNotes")}</p>
      )}
      {release.assets.length > 0 ? (
        <details className="cl-assets">
          <summary>{t("installers", { count: release.assets.length, size: formatBytes(totalSize) })}</summary>
          <ul>
            {release.assets.map((a) => (
              <li key={a.downloadUrl}>
                <a href={a.downloadUrl} target="_blank" rel="noreferrer">{a.name}</a>
                <span>{formatBytes(a.size)}</span>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
      <a className="cl-gh" href={release.url} target="_blank" rel="noreferrer">
        {t("releaseOnGitHub")} <span aria-hidden>↗</span>
      </a>
    </div>
  );

  // The newest release is open; older ones fold to version, date and a
  // one-line summary so the history stays scannable.
  if (first) {
    return (
      <li id={anchor(release.version)} className="cl-row open">
        <div className="cl-head">
          <h2 className="cl-v"><a href={`#${anchor(release.version)}`}>{release.version}</a></h2>
          {when}
          <div className="cl-marks">{marks}</div>
        </div>
        {body}
      </li>
    );
  }

  const summary = releaseSummary(release.body);
  return (
    <li id={anchor(release.version)} className="cl-row">
      <details>
        <summary>
          <h2 className="cl-sh">
            <span className="cl-v">{release.version}</span>
            {when}
            <span className="cl-sum">{summary}</span>
            <span className="cl-tog" aria-hidden>+</span>
            <span className="sr-only">{t("showNotes")}</span>
          </h2>
        </summary>
        <div className="cl-fold">
          <div className="cl-marks">{marks}</div>
          {body}
        </div>
      </details>
    </li>
  );
}

export function ChangelogList({
  initialReleases,
  initialTags,
}: {
  initialReleases: Release[];
  initialTags: string[];
}) {
  const t = useTranslations("changelog");
  const releases = useLiveReleases(initialReleases);

  if (releases.length > 0) {
    return (
      <ol className="cl-list rv">
        {releases.map((r, i) => (
          <ReleaseRow key={r.version} release={r} first={i === 0} />
        ))}
      </ol>
    );
  }

  if (initialTags.length > 0) {
    return (
      <div className="rv">
        <p className="lede">{t("noReleasesYet")}</p>
        <ul className="cl-tags">
          {initialTags.map((tag) => (
            <li key={tag}>
              <a href={`${site.repoUrl}/releases/tag/${tag}`} target="_blank" rel="noreferrer">{tag}</a>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return <p className="lede rv">{t("unavailable")}</p>;
}

export function ChangelogTagline({ initialReleases }: { initialReleases: Release[] }) {
  const t = useTranslations("changelog");
  const releases = useLiveReleases(initialReleases);
  const latest = releases[0];
  return latest ? <>{t("fetchedAt", { version: latest.version })}</> : null;
}
