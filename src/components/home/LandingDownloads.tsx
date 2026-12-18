"use client";

import { useTranslations } from "next-intl";
import { DownloadList, type DownloadRow } from "./LandingControls";
import { useLatestRelease } from "@/components/release/ReleaseProvider";
import { assetFormat, assetsForPlatform, type Release } from "@/lib/github";

const OS = [
  { os: "mac", id: "macos", name: "macOS" },
  { os: "win", id: "windows", name: "Windows" },
  { os: "linux", id: "linux", name: "Linux" },
] as const;

/**
 * The download section's rows name the formats the newest release actually
 * ships. `initialRelease` is the build-time snapshot so the static HTML is
 * complete without JavaScript; `useLatestRelease` swaps in live data when
 * GitHub has moved on.
 */
export function LandingDownloads({ initialRelease }: { initialRelease: Release | null }) {
  const t = useTranslations("landing.download");
  const live = useLatestRelease();
  const release = live ?? initialRelease;

  const rows: DownloadRow[] = OS.map(({ os, id, name }) => {
    const formats = release
      ? [
          ...new Set(
            assetsForPlatform(release.assets, id)
              .map((a) => assetFormat(a.name))
              .filter(Boolean),
          ),
        ].join(", ")
      : "";
    return { os, name, formats: formats || t("noRelease"), href: `/download#${id}` };
  });

  return (
    <>
      <DownloadList rows={rows} detected={t("detected")} />
      <p className="small muted" style={{ marginTop: 16 }}>
        {release ? t("note", { version: release.version }) : t("noteNoVersion")}
      </p>
    </>
  );
}
