"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { releaseFromApi, type Release } from "@/lib/github";
import { site } from "@/lib/site";

/**
 * The GitHub release data baked into the exported HTML is a snapshot from
 * build time. That snapshot is what a visitor without JavaScript or an
 * offline build sees, and it is also the fallback if GitHub cannot be
 * reached. Once the page is interactive this provider asks the same public
 * endpoint for the newest release, so a release published after the last
 * deploy shows up without waiting for a rebuild.
 *
 * One request per full page load is shared by every consumer under the
 * locale layout. A tab that is left open rechecks when the visitor comes
 * back to it (or regains connectivity), at most once a minute. `no-cache`
 * lets the browser revalidate with GitHub's ETag, so an unchanged release
 * does not burn the 60-request hourly anonymous allowance.
 */

const REFRESH_INTERVAL_MS = 60_000;
const REQUEST_TIMEOUT_MS = 10_000;

let cachedLatest: Release | null = null;
let lastAttemptAt = 0;
let pendingLatest: Promise<Release | null> | null = null;

function fetchLatestRelease(force: boolean): Promise<Release | null> {
  if (!force && Date.now() - lastAttemptAt < REFRESH_INTERVAL_MS) {
    return Promise.resolve(cachedLatest);
  }
  if (pendingLatest) return pendingLatest;
  lastAttemptAt = Date.now();
  pendingLatest = (async () => {
    try {
      const res = await fetch(`https://api.github.com/repos/${site.repo}/releases/latest`, {
        headers: { Accept: "application/vnd.github+json" },
        cache: "no-cache",
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      if (!res.ok) return cachedLatest;
      const release = releaseFromApi(await res.json());
      if (!release) return cachedLatest;
      cachedLatest = release;
      return release;
    } catch {
      // Offline, rate limited or an unexpected payload: keep the build-time
      // snapshot on screen rather than inventing an error state.
      return cachedLatest;
    } finally {
      pendingLatest = null;
    }
  })();
  return pendingLatest;
}

type ReleaseContextValue = { latest: Release | null };

const ReleaseContext = createContext<ReleaseContextValue | null>(null);

export function ReleaseProvider({
  initialRelease,
  children,
}: {
  initialRelease: Release | null;
  children: ReactNode;
}) {
  const [latest, setLatest] = useState<Release | null>(initialRelease);

  useEffect(() => {
    let alive = true;
    const refresh = (force: boolean) => {
      void fetchLatestRelease(force).then((next) => {
        if (alive && next) setLatest(next);
      });
    };
    refresh(true);

    const onWake = () => {
      if (document.visibilityState === "visible") refresh(false);
    };
    document.addEventListener("visibilitychange", onWake);
    window.addEventListener("focus", onWake);
    window.addEventListener("online", onWake);
    return () => {
      alive = false;
      document.removeEventListener("visibilitychange", onWake);
      window.removeEventListener("focus", onWake);
      window.removeEventListener("online", onWake);
    };
  }, []);

  const value = useMemo(() => ({ latest }), [latest]);
  return <ReleaseContext.Provider value={value}>{children}</ReleaseContext.Provider>;
}

/** Newest release from the live GitHub refresh, seeded with the build snapshot. */
export function useLatestRelease(): Release | null {
  return useContext(ReleaseContext)?.latest ?? null;
}
