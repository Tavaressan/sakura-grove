"use client";

import { useEffect } from "react";
import { captionAt } from "../camera/arrival";
import { snapToWaypoint } from "../camera/interpolate";
import { readJourneyProgress, subscribeJourneyProgress } from "./journeyProgress";

/**
 * Names, on the root, the view whose caption shows (`.journey-caption` in globals.css):
 * while the camera rests on the grove or the profile. The captions are in the page.
 */
export function JourneyCaptions() {
  useEffect(() => {
    const root = document.documentElement;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const show = (progress: number) => {
      // Reduced motion: the camera jumps to the nearest view, and so do the captions.
      const p = mq.matches ? snapToWaypoint(progress) : progress;
      const id = captionAt(p, mq.matches);
      if (id) root.dataset.caption = id;
      else delete root.dataset.caption;
    };
    show(readJourneyProgress());
    const unsubscribe = subscribeJourneyProgress(show);
    return () => {
      unsubscribe();
      delete root.dataset.caption;
    };
  }, []);

  return null;
}
