import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Shot } from "@/components/ui/Shot";
import { ScopedMessages } from "@/components/i18n/ScopedMessages";
import { Screens, type ScreenItem } from "@/components/home/Screens";
import { Hero, RedesignPage, Sec, ShotStrip } from "@/components/redesign/Page";
import { allShots } from "@/lib/shots";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return pageMeta({ locale, path: "/screenshots", id: "screenshots" });
}

export default async function ScreenshotsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const ts = await getTranslations("shots");
  const tp = await getTranslations("pages");
  const tl = await getTranslations("landing.screens");
  const tg = await getTranslations("gallery");
  // One list, shared with the feature pages that show the same captures.
  const items: ScreenItem[] = allShots.map((s, idx) => ({
    src: `${BASE}${s.root}`,
    root: s.root,
    title: ts(s.labelKey),
    detail: ts(s.detailKey),
    picture: (
      <Shot
        root={s.root}
        alt={tl("alt", { title: ts(s.labelKey) })}
        width={3456}
        height={2088}
        sizes="(min-width: 1100px) 900px, 88vw"
        priority={idx === 0}
      />
    ),
  }));
  return (
    <RedesignPage className="sg">
      <Hero title={tp("screenshotsTitle")} lede={tp("screenshotsLead")} tagline={[tg("count", { n: allShots.length })]} solo />
      <Sec id="screens">
        <ScopedMessages namespaces={["landing.screens"]}>
          <Screens items={items} note={tl("captured")} />
        </ScopedMessages>
      </Sec>
      <Sec id="all" title={tg("allTitle")}>
        <ShotStrip entries={allShots} />
      </Sec>
    </RedesignPage>
  );
}
