import type { ReactNode } from "react";
import { Shell, siteMetadata, siteViewport } from "@/app/Shell";

export const metadata = siteMetadata("en");
export const viewport = siteViewport;

export default function RootLayout({ children }: { children: ReactNode }) {
  return <Shell locale="en">{children}</Shell>;
}
