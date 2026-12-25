// Which portfolio the visitor asked for in this visit: the scene or the simple version,
// the same page without it. The inline script (loadingScript.ts) reads the choice before
// the first paint; from there on it lives here.
import { useSyncExternalStore } from "react";
import { setLoading } from "./loading";
import { SIMPLE, VERSION_KEY } from "./loadingScript";
import { session } from "./motion";

const save = (value: string) => {
  try {
    session()?.setItem(VERSION_KEY, value);
  } catch {}
};

export const savedSimple = () => {
  try {
    return session()?.getItem(VERSION_KEY) === SIMPLE;
  } catch {
    return false;
  }
};

const leaving = new AbortController();
/** Aborted when the visitor leaves the scene: its downloads stop (scene/ModelLoader.ts). */
export const sceneLeft = leaving.signal;

let simple: boolean | undefined;
const listeners = new Set<() => void>();

export function simpleChosen(): boolean {
  if (typeof window === "undefined") return false;
  return (simple ??= document.documentElement.dataset.scene === "static");
}

/** The scene stops where it is (SceneStage.tsx), and the page takes its simple layout. */
export function chooseSimple() {
  simple = true;
  save(SIMPLE);
  leaving.abort();
  setLoading({ open: false, ready: false });
  listeners.forEach((listener) => listener());
}

/** From the start, as a first visit: loading the page again also retries a failed scene. */
export function chooseFull() {
  save("full");
  window.history.replaceState(null, "", window.location.pathname);
  window.scrollTo({ top: 0, behavior: "instant" });
  window.location.reload();
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export const useSimpleChosen = () =>
  useSyncExternalStore(subscribe, simpleChosen, () => false);
