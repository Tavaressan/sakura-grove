"use client";

import type { MouseEvent, ReactNode } from "react";

/**
 * The way back from a project page. When the visitor came from there it is a step back in
 * the history: the browser gives the page back as it was left, scene and all, instead of
 * loading it again. Otherwise, or where the browser does not tell, a plain link.
 */
export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const { navigation } = window;
    const before = navigation?.entries()[(navigation.currentEntry?.index ?? 0) - 1];
    if (before?.url !== e.currentTarget.href) return;
    e.preventDefault();
    window.history.back();
  };

  return (
    <a className="back-link" href={href} onClick={onClick}>
      {children}
    </a>
  );
}
