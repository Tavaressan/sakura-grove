import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import type { ReactNode } from "react";
import { SITE_URL } from "@/basePath";
import { LocaleProvider } from "@/i18n/LocaleProvider";
import { LANG, LOCALES, localePath, TEXTS, type Locale } from "@/i18n/texts";
import "./globals.css";

// Downloaded at build time and served by the site itself, with fallbacks sized to
// match, so the text does not move when they arrive (--font-* in globals.css).
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--font-cormorant",
});
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

// The case studies set their own title and description; the previews take them, and
// keep this image (made from the Katawaredoki view, docs/review/m06-1/REVIEW.md).
export function siteMetadata(locale: Locale): Metadata {
  const { title, description, imageAlt } = TEXTS[locale].site;
  return {
    // A prévia dos links precisa de endereços absolutos.
    metadataBase: new URL(SITE_URL),
    title,
    description,
    alternates: languagesOf("/"),
    openGraph: {
      type: "website",
      siteName: "Vitor Tavares",
      locale: { en: "en_US", pt: "pt_BR" }[locale],
      images: [
        { url: "/og-image.png", width: 1200, height: 630, alt: imageAlt },
      ],
    },
    twitter: { card: "summary_large_image" },
  };
}

/** Tells a search engine where the page is in each language. The base path is in SITE_URL. */
export const languagesOf = (path: string): Metadata["alternates"] => ({
  languages: Object.fromEntries(
    LOCALES.map((l) => [LANG[l], localePath(l, path)]),
  ),
});

export const siteViewport: Viewport = {
  themeColor: "#171A17",
};

/** The document of each language (app/(en)/layout.tsx, app/pt/layout.tsx). */
export function Shell({
  locale,
  children,
}: {
  locale: Locale;
  children: ReactNode;
}) {
  return (
    // The inline script of the home page sets attributes on it before React does.
    <html
      lang={LANG[locale]}
      className={`${cormorant.variable} ${inter.variable}`}
      data-scene="static"
      suppressHydrationWarning
    >
      <body>
        <LocaleProvider locale={locale}>{children}</LocaleProvider>
      </body>
    </html>
  );
}
