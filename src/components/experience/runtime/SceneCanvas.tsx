"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { JourneyCamera } from "../camera/JourneyCamera";
import { SakuraGroveScene } from "../scene/SakuraGroveScene";
import type { QualityProfile } from "./quality";

type Props = {
  /** Chosen once when the canvas is created (it is not reactive). */
  quality: QualityProfile;
  /** When false the render loop is suspended (off-screen, hidden tab or lost context). */
  running: boolean;
  /** Fires after the first frame was actually rendered. */
  onReady: () => void;
  onContextLost: () => void;
  onContextRestored: () => void;
};

/** Reports readiness after a real frame and keeps the loop in sync with `running`. */
function FrameController({
  running,
  onReady,
  onContextLost,
  onContextRestored,
}: Props) {
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  const readyRef = useRef(false);

  useFrame(() => {
    if (readyRef.current) return;
    readyRef.current = true;
    onReady();
  });

  // Make sure a frame is rendered on mount and whenever rendering resumes.
  useEffect(() => {
    if (running) invalidate();
  }, [running, invalidate]);

  useEffect(() => {
    const el = gl.domElement;
    const lost = (event: Event) => {
      event.preventDefault(); // allows the browser to restore the context
      onContextLost();
    };
    el.addEventListener("webglcontextlost", lost);
    el.addEventListener("webglcontextrestored", onContextRestored);
    invalidate();
    return () => {
      el.removeEventListener("webglcontextlost", lost);
      el.removeEventListener("webglcontextrestored", onContextRestored);
    };
  }, [gl, invalidate, onContextLost, onContextRestored]);

  return null;
}

export default function SceneCanvas(props: Props) {
  return (
    <Canvas
      // "demand" renders only on invalidate: the first frame is still drawn on
      // mount (so readiness is real) while off-screen/hidden/lost stays idle.
      frameloop={props.running ? "always" : "demand"}
      dpr={props.quality.dpr}
      camera={{ position: [0, 1.6, 6], fov: 45 }}
      gl={{ antialias: props.quality.antialias, powerPreference: "low-power" }}
    >
      <FrameController {...props} />
      <JourneyCamera />
      <SakuraGroveScene quality={props.quality} />
    </Canvas>
  );
}
