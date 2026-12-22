"use client";

import { useEffect } from "react";

import { HEADER_THRESHOLD, nextHeaderHidden } from "./headerRule";

// Sets data-header on the root ("hidden" or absent); the CSS does the rest. No state:
// a scroll event only writes the attribute when it changes. Without script it never runs,
// so the header stays visible.
export function HeaderVisibility() {
  useEffect(() => {
    const root = document.documentElement;
    let lastY = window.scrollY;
    let hidden = false;

    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - lastY) < HEADER_THRESHOLD && y > 0) return;
      const atEnd =
        y + window.innerHeight >= document.documentElement.scrollHeight - 2;
      const next = nextHeaderHidden({ hidden, y, lastY, atEnd });
      lastY = y;
      if (next === hidden) return;
      hidden = next;
      if (hidden) root.dataset.header = "hidden";
      else delete root.dataset.header;
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      delete root.dataset.header;
    };
  }, []);

  return null;
}
