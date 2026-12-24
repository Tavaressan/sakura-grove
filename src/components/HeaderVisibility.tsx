"use client";

import { useEffect } from "react";

import { snapToWaypoint } from "./experience/camera/interpolate";
import {
  readJourneyProgress,
  subscribeJourneyProgress,
} from "./experience/scroll/journeyProgress";
import { skyTimeOfDay } from "./experience/scene/timeOfDay";
import { headerHalo } from "./headerHalo";
import {
  HEADER_THRESHOLD,
  headerInkIsDark,
  nextHeaderHidden,
} from "./headerRule";

// Sets data-header on the root ("hidden" or absent), data-header-ink ("dark" or absent)
// and data-header-halo (the parts the ume stands behind, or absent); the CSS does the rest. No state: a scroll event only writes an attribute
// when it changes. Without script neither exists, so the header stays visible and light.
export function HeaderVisibility() {
  useEffect(() => {
    const root = document.documentElement;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let lastY = window.scrollY;
    let hidden = false;
    let dark = false;
    let halo = "";

    const updateInk = () => {
      const raw = readJourneyProgress();
      const p = reduced.matches ? snapToWaypoint(raw) : raw;
      const nextHalo = headerHalo(
        p,
        window.innerWidth / window.innerHeight,
      ).join(" ");
      if (nextHalo !== halo) {
        halo = nextHalo;
        if (halo) root.dataset.headerHalo = halo;
        else delete root.dataset.headerHalo;
      }
      const next = headerInkIsDark(skyTimeOfDay(p));
      if (next === dark) return;
      dark = next;
      if (dark) root.dataset.headerInk = "dark";
      else delete root.dataset.headerInk;
    };

    const onScroll = () => {
      const y = window.scrollY;
      const atEnd =
        y + window.innerHeight >= document.documentElement.scrollHeight - 2;
      if (Math.abs(y - lastY) < HEADER_THRESHOLD && y > 0 && !atEnd) return;
      const next = nextHeaderHidden({ hidden, y, lastY, atEnd });
      lastY = y;
      if (next === hidden) return;
      hidden = next;
      if (hidden) root.dataset.header = "hidden";
      else delete root.dataset.header;
    };

    updateInk();
    window.addEventListener("scroll", onScroll, { passive: true });
    // Mede o trilho antes de avisar: um listener de resize próprio leria a medida antiga.
    const unsubscribe = subscribeJourneyProgress(updateInk);
    return () => {
      window.removeEventListener("scroll", onScroll);
      unsubscribe();
      delete root.dataset.header;
      delete root.dataset.headerInk;
      delete root.dataset.headerHalo;
    };
  }, []);

  return null;
}
