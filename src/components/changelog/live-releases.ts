"use client";

import { useEffect, useState } from "react";
import { releasesFromApi, type Release } from "@/lib/github";
import { site } from "@/lib/site";

/**
 * The changelog list is larger than the single latest release, so only the
 * changelog fetches it in the browser. The server-rendered list is the
 * build-time snapshot; after hydration both the list and its tagline share
 * one request for the current set (newest first).
 */

const LIST_SIZE = 10;
const REFRESH_INTERVAL_MS = 60_000;
const REQUEST_TIMEOUT_MS = 10_000;

let cachedList: Release[] | null = null;
let lastAttemptAt = 0;
let pendingList: Promise<Release[]> | null = null;

function fetchReleaseList(force: boolean): Promise<Release[]> {
  if (!force && Date.now() - lastAttemptAt < REFRESH_INTERVAL_MS) {
    return Promise.resolve(cachedList ?? []);
  }
  if (pendingList) return pendingList;
  lastAttemptAt = Date.now();
  pendingList = (async () => {
    try {
      const res = await fetch(
        `https://api.github.com/repos/${site.repo}/releases?per_page=${LIST_SIZE}`,
        {
          headers: { Accept: "application/vnd.github+json" },
          cache: "no-cache",
          signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        },
      );
      if (!res.ok) return cachedList ?? [];
      const next = releasesFromApi(await res.json());
      if (next.length) cachedList = next;
      return cachedList ?? [];
    } catch {
      // Offline or rate limited: the build-time list stays in place.
      return cachedList ?? [];
    } finally {
      pendingList = null;
    }
  })();
  return pendingList;
}

export function useLiveReleases(initial: Release[]): Release[] {
  const [releases, setReleases] = useState(initial);

  useEffect(() => {
    let alive = true;
    const refresh = (force: boolean) => {
      void fetchReleaseList(force).then((next) => {
        if (alive && next.length) setReleases(next);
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

  return releases.length ? releases : initial;
}
