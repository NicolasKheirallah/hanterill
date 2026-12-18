"use client";

import { useTranslations } from "next-intl";
import { useLatestRelease } from "@/components/release/ReleaseProvider";

/**
 * The sidebar stamp starts as the build-time release so it is present in the
 * exported HTML, then follows the shared live release refresh.
 */
export function DocsVersionStamp({ initialVersion }: { initialVersion: string | null }) {
  const t = useTranslations("docs");
  const live = useLatestRelease();
  const version = live?.version ?? initialVersion;
  return (
    <p className="ds-stamp">
      {t("versionStamp")} {version ?? t("versionUnknown")}
    </p>
  );
}
