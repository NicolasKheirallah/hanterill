import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { setRequestLocale } from "next-intl/server";
import { BatteryPage } from "@/components/battery/BatteryPage";
import { ScopedMessages } from "@/components/i18n/ScopedMessages";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return pageMeta({ locale, path: "/features/battery-health", id: "batteryHealth" });
}

// Ported 1:1 from design/redesign/battery-health.html; the feature-page template.
export default async function BatteryHealthPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <ScopedMessages namespaces={["batteryPage"]}>
      <BatteryPage />
    </ScopedMessages>
  );
}
