"use client";

import dynamic from "next/dynamic";
import { Component, useEffect, useRef, useState, type ReactNode } from "react";

// Client-only boundary: the WebGL modules (three, @react-three/fiber) are loaded
// through a dynamic import that never runs on the server or during the build.
const SceneCanvas = dynamic(() => import("./SceneCanvas"), { ssr: false });

type Phase = "idle" | "active" | "failed";

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

class SceneErrorBoundary extends Component<
  { onError: () => void; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * Decorative 3D layer behind the hero. The server-rendered HTML and the CSS
 * fallback background underneath it are always present; this component only
 * adds the scene on top when it is safe to do so.
 */
export function SceneStage() {
  const ref = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [inView, setInView] = useState(false);
  const [tabVisible, setTabVisible] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    // Defer Canvas creation until the stage is near the viewport.
    const near = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        near.disconnect();
        setPhase(hasWebGL() ? "active" : "failed");
      },
      { rootMargin: "200px" },
    );
    // Track actual visibility to suspend rendering when scrolled away.
    const visible = new IntersectionObserver((entries) => {
      const last = entries[entries.length - 1];
      if (last) setInView(last.isIntersecting);
    });
    near.observe(el);
    visible.observe(el);

    const onVisibility = () => setTabVisible(document.visibilityState === "visible");
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      near.disconnect();
      visible.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const fail = () => setPhase("failed");

  return (
    <div ref={ref} className="scene-stage" aria-hidden="true" data-ready={ready}>
      {phase === "active" && (
        <SceneErrorBoundary onError={fail}>
          <SceneCanvas
            running={inView && tabVisible}
            onReady={() => setReady(true)}
            onContextLost={fail}
          />
        </SceneErrorBoundary>
      )}
    </div>
  );
}
