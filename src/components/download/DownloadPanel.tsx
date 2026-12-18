"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { platforms, site } from "@/lib/site";
import { detectPlatform } from "@/lib/platform";
import { useLatestRelease } from "@/components/release/ReleaseProvider";
import {
  archMatches,
  assetArchLabel,
  assetFormat,
  assetsForPlatform,
  detectArch,
  formatBytes,
  type Release,
} from "@/lib/github";
import { platformMeta, type SupportStatus } from "@/lib/vehicles";

const TONE: Record<SupportStatus, string> = { supported: "ok", partial: "part", testing: "test", wip: "prog", research: "out", detection: "out", planned: "out" };

const noop = () => () => {};

export function DownloadPanel({ release: initialRelease }: { release: Release | null }) {
  const live = useLatestRelease();
  const release = live ?? initialRelease;
  const detected = useSyncExternalStore(noop, detectPlatform, () => null);
  const t = useTranslations("download");
  const tp = useTranslations("pricing");
  const tpl = useTranslations("platforms");
  const locale = useLocale();
  // Where the browser names a CPU family, the matching build says so. Null
  // (Safari, older Chrome) simply renders no hint and the arch labels alone
  // carry the choice.
  const [arch, setArch] = useState<"arm" | "x86" | null>(null);
  useEffect(() => {
    let live = true;
    detectArch().then((a) => {
      if (live) setArch(a);
    });
    return () => {
      live = false;
    };
  }, []);

  return (
    <div className="dl-panel">
      <div className="dl-head">
        <span className="dl-title">{t("heading")}</span>
        <span className="label">
          {release ? (
            <>
              {release.version}
              {release.publishedAt
                ? ` · ${new Intl.DateTimeFormat(locale, { year: "numeric", month: "short", day: "numeric" }).format(new Date(release.publishedAt))}`
                : ""}
            </>
          ) : (
            t("latestRelease")
          )}
        </span>
      </div>

      <ul className="dl-os">
        {platforms.map((p) => {
          const builds = release ? assetsForPlatform(release.assets, p.id) : [];
          const isDetected = detected === p.id;
          return (
            <li key={p.id} className={isDetected ? "here" : undefined}>
              <p className="dl-os-name">
                {p.label}
                <span className="label">{p.note}</span>
                {isDetected ? <span className="dl-here">{t("detected")}</span> : null}
              </p>

              {builds.length > 0 ? (
                // One row per released build, labelled with the architecture
                // the filename names: the panel shows what the release ships,
                // never a wish list of platforms.
                <ul className="dl-builds">
                  {builds.map((asset) => {
                    const archLabel = assetArchLabel(asset.name, p.id);
                    const likely = arch != null && archMatches(asset.name, arch);
                    return (
                      <li key={asset.name}>
                        <div>
                          <p className="dl-arch">
                            {archLabel ?? asset.name}
                            {likely ? (
                              <span className="status ok"><i aria-hidden />{t("forThisMachine")}</span>
                            ) : null}
                          </p>
                          <p className="dl-file">
                            {asset.name}
                            {asset?.size ? ` · ${formatBytes(asset.size)}` : ""}
                          </p>
                        </div>
                        <a className="btn secondary" href={asset.downloadUrl} target="_blank" rel="noreferrer">
                          {t("downloadFormat", { format: assetFormat(asset.name) })}
                          <span aria-hidden>↓</span>
                        </a>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                // No asset matched (offline, or the release ships nothing for
                // this OS): one honest row pointing at the releases page.
                <div className="dl-builds dl-none">
                  <p className="dl-file">{p.note}</p>
                  <a className="btn secondary" href={site.releasesUrl} target="_blank" rel="noreferrer">
                    {t("releases")} <span aria-hidden>↗</span>
                  </a>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {/* The compatibility decision sits beside the download decision: the
          platform statuses in plain words, and the route to the per-car
          detail. Status text comes from the platforms catalog so the panel and
          the vehicles page say the same thing. */}
      <div className="dl-row">
        <p className="dl-sub">{t("compatTitle")}</p>
        <p className="dl-marks">
          {Object.entries(platformMeta).map(([id, pm]) => (
            <span key={id} className={`status ${TONE[pm.status]}`}>
              <i aria-hidden />
              {`${pm.label} · ${tpl(`status.${pm.status}`)}`}
            </span>
          ))}
        </p>
        <p className="muted">
          {t("compatBody")} <Link href="/vehicles">{t("checkVehicle")}</Link>
        </p>
      </div>

      <div className="dl-row">
        <p>
          <span className="dl-sub">{tp("promise")}</span> <span className="muted">{tp("detail")}</span>
        </p>
      </div>

      <div className="dl-row dl-src">
        <span className="muted">{t("sourceLine")}</span>
        <a href={site.repoUrl} target="_blank" rel="noreferrer">
          {t("viewSourceOnGitHub")} <span aria-hidden>↗</span>
        </a>
      </div>

      {!release ? <p className="dl-row muted">{t("unavailable")}</p> : null}
    </div>
  );
}
