"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useTexts } from "@/i18n/LocaleProvider";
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

  const { motion } = useTexts();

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
      {paused ? motion.play : motion.pause}
    </button>
  );
}
