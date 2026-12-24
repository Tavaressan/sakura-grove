import type { ReactNode } from "react";
import { Shell, siteMetadata, siteViewport } from "@/app/Shell";

export const metadata = siteMetadata("pt");
export const viewport = siteViewport;

export default function RootLayout({ children }: { children: ReactNode }) {
  return <Shell locale="pt">{children}</Shell>;
}
