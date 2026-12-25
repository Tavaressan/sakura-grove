"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useRef, type RefObject } from "react";
import { JourneyCamera } from "../camera/JourneyCamera";
import type { SkyDomain } from "../constellations/skyLayout";
import { SakuraGroveScene } from "../scene/SakuraGroveScene";
import type { HungPaper } from "../scene/paperBacks";
import type { QualityProfile } from "./quality";

type Props = {
  /** The projects that hang as papers, in order. */
  papers: readonly HungPaper[];
  /** The tools that shine as stars, by constellation, in order. */
  constellations: readonly SkyDomain[];
  /** Chosen once when the canvas is created (it is not reactive). */
  quality: QualityProfile;
  /** When false the render loop is suspended (off-screen, hidden tab or lost context). */
  running: boolean;
  /** Fires after the first frame with the models in it was actually rendered. */
  onReady: () => void;
  onError: () => void;
  onContextLost: () => void;
  onContextRestored: () => void;
};

/** Models the scene waits for: the environment, the sakura and the character. */
const MODELS = 3;

/** Reports readiness after a real frame and keeps the loop in sync with `running`. */
function FrameController({
  running,
  settled,
  onReady,
  onContextLost,
  onContextRestored,
}: Props & { settled: RefObject<Set<string>> }) {
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  const readyRef = useRef(false);

  useFrame(() => {
    if (readyRef.current || settled.current.size < MODELS) return;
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
  // Until those models have loaded or failed to, the page keeps its still instead of
  // fading in an empty scene.
  const settled = useRef(new Set<string>());
  const onModelSettled = useCallback((name: string) => {
    settled.current.add(name);
  }, []);

  return (
    <Canvas
      // "demand" renders only on invalidate: the first frame is still drawn on
      // mount (so readiness is real) while off-screen/hidden/lost stays idle.
      frameloop={props.running ? "always" : "demand"}
      dpr={props.quality.dpr}
      shadows={props.quality.shadows ? "percentage" : false}
      camera={{ position: [0, 1.6, 6], fov: 45 }}
      // The sky fills it: cleared opaque, which SOFT_EDGES (scene/backdrop/paint.ts) keeps.
      gl={{
        alpha: false,
        antialias: false, // the picture of PostEffects.tsx has its own samples
        powerPreference: "low-power",
      }}
    >
      <FrameController {...props} settled={settled} />
      <JourneyCamera />
      <SakuraGroveScene
        papers={props.papers}
        constellations={props.constellations}
        quality={props.quality}
        onModelSettled={onModelSettled}
        onError={props.onError}
      />
    </Canvas>
  );
}
