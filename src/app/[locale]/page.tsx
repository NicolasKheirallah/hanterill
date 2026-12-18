import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Landing } from "@/components/home/Landing";
import { StatusLine } from "@/components/home/StatusLine";
import { ScopedMessages } from "@/components/i18n/ScopedMessages";
import { FaqJsonLd, type QA } from "@/components/sections/Faq";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return pageMeta({ locale, path: "", id: "home", absoluteTitle: true });
}

// The homepage is the redesign prototype, ported 1:1: design/redesign/index.html.
export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("landing");
  return (
    <ScopedMessages
      namespaces={["landing.safety", "landing.bench", "landing.battery", "landing.download", "landing.screens", "sampleSession"]}
    >
      <FaqJsonLd items={t.raw("faq.items") as QA[]} />
      <Landing />
      <StatusLine />
    </ScopedMessages>
  );
}
