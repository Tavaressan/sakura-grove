"use client";

import { useEffect, useSyncExternalStore } from "react";
import {
  motionPaused,
  setMotionPaused,
  subscribeMotion,
} from "./experience/runtime/motion";

// The server does not know the visitor's choice: it renders the button as playing.
const playingOnServer = () => false;

/** Pauses and plays the ambient motion of the scene. Hidden without it (globals.css). */
export function MotionToggle() {
  const paused = useSyncExternalStore(
    subscribeMotion,
    motionPaused,
    playingOnServer,
  );

  // For the CSS animations (the flower of the loading screen).
  useEffect(() => {
    document.documentElement.dataset.motion = paused ? "paused" : "playing";
  }, [paused]);

  return (
    <button
      type="button"
      className="motion-toggle"
      onClick={() => setMotionPaused(!paused)}
    >
      {paused ? "Play motion" : "Pause motion"}
    </button>
  );
}
