import { useSyncExternalStore } from "react";

/** What the loading screen shows. The scene writes here as it loads. */
type Loading = {
  /** Null until the screen knows if it was asked to show (loadingScript.ts). */
  open: boolean | null;
  /** The code of the scene has loaded. */
  code: boolean;
  /** Bytes of each model the scene waits for. */
  environment: number;
  character: number;
  /** The scene has drawn its first frame. */
  ready: boolean;
  /** The scene gave up. */
  failed: boolean;
};

const INITIAL: Loading = {
  open: null,
  code: false,
  environment: 0,
  character: 0,
  ready: false,
  failed: false,
};

let loading = INITIAL;
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export const readLoading = () => loading;

export function setLoading(change: Partial<Loading>) {
  loading = { ...loading, ...change };
  listeners.forEach((listener) => listener());
}

/** Never goes back, even when a download starts again. */
export const reportBytes =
  (model: "environment" | "character") => (event: { loaded: number }) =>
    setLoading({ [model]: Math.max(loading[model], event.loaded) });

export const useLoading = () =>
  useSyncExternalStore(subscribe, readLoading, () => INITIAL);
