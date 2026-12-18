import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { Instrument_Sans, IBM_Plex_Mono } from "next/font/google";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ScrollSentinel } from "@/components/layout/ScrollSentinel";
import { CommandProvider } from "@/components/command/SiteCommand";
import { GLOBAL_CLIENT_MESSAGES, pickMessages } from "@/components/i18n/ScopedMessages";
import { ReleaseProvider } from "@/components/release/ReleaseProvider";
import { getLatestRelease } from "@/lib/github";
import { site } from "@/lib/site";

// Spec Grammar: one face, Instrument Sans (variable, wght 400-700, wdth
// 75-100), self-hosted by next/font at build time. Plex Mono is kept for
// plate-like values only (VIN, DTC codes, DIDs, addresses).
const instrument = Instrument_Sans({
  variable: "--font-instrument",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});
const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
  preload: false,
});

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return {
    metadataBase: new URL(site.url),
    title: { default: t("title"), template: `%s | Hanterill` },
    description: t("description"),
    applicationName: "Hanterill",
    authors: [{ name: "Hanterill contributors" }],
    keywords: [
      "Volvo diagnostics",
      "Polestar diagnostics",
      "DoIP",
      "UDS",
      "ISO 13400",
      "ISO 14229",
      "BECM",
      "ENET cable",
      "offline vehicle diagnostics",
    ],
    openGraph: {
      type: "website",
      url: `${site.url}/${locale}`,
      siteName: "Hanterill",
      title: t("title"),
      description: t("description"),
      locale: locale === "sv" ? "sv_SE" : "en",
    },
    twitter: { card: "summary_large_image", title: t("title"), description: t("description") },
    robots: { index: true, follow: true },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#171717" },
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
  ],
};

// Runs before paint to stamp the stored theme on <html>, so there is no
// flash of the wrong palette. next/script beforeInteractive hoists this into
// <head> in the SSR HTML and does not re-run it on client navigation - a
// plain <script> in the JSX tree is not executed on the client (React 19).
const themeScript = `
(function () {
  try {
    var s = localStorage.getItem('hanterill-theme');
    if (s === 'dark' || s === 'light') document.documentElement.setAttribute('data-theme', s);
  } catch (e) {}
})();
`;

const ldJson = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareApplication",
      name: "Hanterill",
      applicationCategory: "DeveloperApplication",
      applicationSubCategory: "Vehicle diagnostics",
      operatingSystem: "Windows, macOS, Linux",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      description: site.description,
      url: site.url,
      isAccessibleForFree: true,
      license: "https://creativecommons.org/licenses/by-nc-nd/4.0/",
    },
  ],
};

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const [t, allMessages, release] = await Promise.all([
    getTranslations({ locale, namespace: "common" }),
    getMessages(),
    getLatestRelease(),
  ]);
  const shellMessages = pickMessages(
    allMessages as Record<string, unknown>,
    GLOBAL_CLIENT_MESSAGES,
  );

  return (
    <html
      lang={locale}
      className={`${instrument.variable} ${plexMono.variable} h-full`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(ldJson).replace(/</g, "\\u003c") }}
        />
      </head>
      <body className="flex min-h-full flex-col bg-bg-primary text-text-primary antialiased">
        <NextIntlClientProvider messages={shellMessages}>
          <ReleaseProvider initialRelease={release}>
            <CommandProvider>
              <ScrollSentinel />
              <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:focus:bg-text-primary focus:px-4 focus:py-2 focus:text-bg-primary"
              >
                {t("skipToContent")}
              </a>
              <Header />
              <main id="main-content" className="flex-1">
                {children}
              </main>
              <Footer />
            </CommandProvider>
          </ReleaseProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
