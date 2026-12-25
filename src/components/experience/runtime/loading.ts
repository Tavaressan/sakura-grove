import { useSyncExternalStore } from "react";

/** What the loading screen shows. The scene writes here as it loads. */
type Loading = {
  /** Null until the screen knows if it was asked to show (loadingScript.ts). */
  open: boolean | null;
  /** The code of the scene has loaded. */
  code: boolean;
  /** Bytes of each model the scene waits for. */
  environment: number;
  sakura: number;
  character: number;
  /** The scene has drawn its first frame. */
  ready: boolean;
  /** The scene gave up. */
  failed: boolean;
  /** The browser cannot draw the scene at all. */
  impossible: boolean;
};

const INITIAL: Loading = {
  open: null,
  code: false,
  environment: 0,
  sakura: 0,
  character: 0,
  ready: false,
  failed: false,
  impossible: false,
};

let loading = INITIAL;
const listeners = new Set<() => void>();

export const subscribeLoading = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export const readLoading = () => loading;

/**
 * Whether the visitor sees the scene: it has drawn its first frame, and the loading
 * screen is not over it (`open` is null while that screen may still never show). It does
 * not know a lost context, but no frame runs during one (SceneStage.tsx).
 */
export const sceneShows = () => loading.ready && !loading.open;

export function setLoading(change: Partial<Loading>) {
  loading = { ...loading, ...change };
  listeners.forEach((listener) => listener());
}

/** Never goes back, even when a download starts again. */
export const reportBytes =
  (model: "environment" | "sakura" | "character") => (event: { loaded: number }) =>
    setLoading({ [model]: Math.max(loading[model], event.loaded) });

export const useLoading = () =>
  useSyncExternalStore(subscribeLoading, readLoading, () => INITIAL);
