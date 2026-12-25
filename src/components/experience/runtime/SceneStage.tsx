"use client";

import dynamic from "next/dynamic";
import {
  Component,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { NamedDomain } from "../constellations/skyNames";
import type { HungPaper } from "../scene/paperBacks";
import { readLoading, setLoading } from "./loading";
import { cutTransitions } from "./cutTransitions";
import { detectQuality, type QualityProfile } from "./quality";
import { savedSimple, simpleChosen, useSimpleChosen } from "./version";

/**
 * Tries again when the download fails. A page from before a deployment asks for code
 * that is gone: reloading it, once, gets the new one.
 */
async function loadSceneCanvas(): Promise<typeof import("./SceneCanvas")> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      const canvas = await import("./SceneCanvas");
      setLoading({ code: true });
      return canvas;
    } catch (error) {
      if (attempt < 3) {
        await new Promise((resolve) => setTimeout(resolve, attempt * 1_000));
        continue;
      }
      // Not while the visitor is reading the page.
      if (readLoading().open) {
        try {
          if (!sessionStorage.groveReloaded) {
            sessionStorage.groveReloaded = "1";
            window.location.reload();
            return await new Promise<never>(() => {});
          }
        } catch {}
      }
      throw error;
    }
  }
}

// Client-only boundary: the WebGL modules (three, @react-three/fiber) are loaded
// through a dynamic import that never runs on the server or during the build.
const SceneCanvas = dynamic(loadSceneCanvas, { ssr: false });

type Phase = "idle" | "active" | "failed";

// Context losses tolerated before giving up on the scene for this page view.
const MAX_CONTEXT_LOSSES = 3;

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    const gl = (canvas.getContext("webgl2") ?? canvas.getContext("webgl")) as
      WebGL2RenderingContext | WebGLRenderingContext | null;
    // Release the probe context right away so it does not count against the
    // browser's limit of live WebGL contexts.
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return Boolean(gl);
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

  componentDidCatch(error: unknown) {
    console.error(
      "[SceneStage] scene failed, falling back to the still",
      error,
    );
    this.props.onError();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * Decorative 3D layer behind the hero. The server-rendered HTML and the still
 * underneath it (globals.css) are always present; this component only
 * adds the scene on top when it is safe to do so.
 */
export function SceneStage({
  papers,
  constellations,
}: {
  /** The projects that hang as papers, in order. */
  papers: readonly HungPaper[];
  /** The tools that shine as stars, by constellation, in order. */
  constellations: readonly NamedDomain[];
}) {
  const ref = useRef<HTMLDivElement>(null);
  // Without IntersectionObserver the scene can never start: begin in the static
  // fallback so the CSS state (data-scene="static") is applied from the first effect.
  const [phase, setPhase] = useState<Phase>(() =>
    typeof IntersectionObserver === "undefined" ? "failed" : "idle",
  );
  const [inView, setInView] = useState(false);
  const [tabVisible, setTabVisible] = useState(true);
  const [ready, setReady] = useState(false);
  const [lost, setLost] = useState(false);
  const [quality, setQuality] = useState<QualityProfile | null>(null);
  const lossCount = useRef(0);
  const simple = useSimpleChosen();
  const shows = phase === "active" && !simple && ready && !lost;

  useEffect(() => {
    const el = ref.current;
    if (!el || simple || typeof IntersectionObserver === "undefined") return;

    // Defer Canvas creation until the stage is near the viewport.
    const near = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        near.disconnect();
        if (hasWebGL()) {
          setQuality(detectQuality());
          setPhase("active");
        } else {
          setPhase("failed");
        }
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

    const onVisibility = () =>
      setTabVisible(document.visibilityState === "visible");
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      near.disconnect();
      visible.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [simple]);

  // Back to a page the browser had kept, after choosing the other version elsewhere.
  useEffect(() => {
    const onShow = ({ persisted }: PageTransitionEvent) => {
      if (persisted && savedSimple() !== simpleChosen()) window.location.reload();
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  // Expose the static-fallback state to CSS (e.g. a shorter scroll track, since
  // there is no camera journey to scroll through).
  useLayoutEffect(() => {
    const root = document.documentElement;
    if (phase !== "failed" && !simpleChosen()) {
      delete root.dataset.scene;
      return;
    }
    // With no WebGL there is nothing to wait for, or to say.
    if (phase === "failed" && !readLoading().failed)
      setLoading({ open: false, impossible: true });
    if (root.dataset.scene === "static") return;
    root.dataset.scene = "static";
    // The track just got shorter: return to where the address points.
    document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ behavior: "instant" });
  }, [phase, simple]);
  // What lies over the scene changes places with what the page alone shows.
  useLayoutEffect(cutTransitions, [shows]);

  const fail = useCallback(() => {
    setLoading({ failed: true, ready: false });
    setPhase("failed");
  }, []);
  const onReady = useCallback(() => {
    setReady(true);
    setLoading({ ready: true });
    try {
      sessionStorage.groveSeen = "1";
    } catch {}
  }, []);
  // A lost context is transient: hide the canvas (the still shows through),
  // stop rendering, and come back on `webglcontextrestored`. Give up after a few losses.
  const onContextLost = useCallback(() => {
    lossCount.current += 1;
    if (lossCount.current > MAX_CONTEXT_LOSSES) fail();
    else setLost(true);
  }, [fail]);
  const onContextRestored = useCallback(() => setLost(false), []);

  return (
    <div
      ref={ref}
      className="scene-stage"
      aria-hidden="true"
      data-ready={shows}
    >
      {phase === "active" && !simple && quality && (
        <SceneErrorBoundary onError={fail}>
          <SceneCanvas
            papers={papers}
            constellations={constellations}
            quality={quality}
            running={inView && tabVisible && !lost}
            onReady={onReady}
            onError={fail}
            onContextLost={onContextLost}
            onContextRestored={onContextRestored}
          />
        </SceneErrorBoundary>
      )}
    </div>
  );
}
