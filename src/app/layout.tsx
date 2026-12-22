import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import "./globals.css";

// Downloaded at build time and served by the site itself, with fallbacks sized to
// match, so the text does not move when they arrive (--font-* in globals.css).
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--font-cormorant",
});
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

const TITLE = "Vitor Tavares · Software developer";
const DESCRIPTION =
  "I build backend services, connected devices and applied AI. Software developer in São Paulo.";

// The published site (GitHub Pages, under the base path of next.config.ts): link
// previews need absolute addresses.
const SITE = `https://tavaressan.github.io${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/`;

// The case studies set their own title and description; the previews take them, and
// keep this image (made from the Katawaredoki view, docs/review/m06-1/REVIEW.md).
export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    type: "website",
    siteName: "Vitor Tavares",
    locale: "en",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Vitor Tavares, software developer: a figure on a grassy rise by a lake at sunset.",
      },
    ],
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#171A17",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // The inline script of the home page sets attributes on it before React does.
    <html
      lang="en"
      className={`${cormorant.variable} ${inter.variable}`}
      suppressHydrationWarning
    >
      <body>{children}</body>
    </html>
  );
}
