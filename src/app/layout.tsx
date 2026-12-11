import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Vitor Tavares · Sakura Grove",
  description:
    "Portfolio of Vitor Tavares: a continuous journey through a grove, built around engineering work and verifiable evidence.",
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
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
