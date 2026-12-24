// Whether the ambient motion of the scene (his idle, the water, the papers, the bird,
// the reflections) is paused. The buttons (MotionToggle.tsx) write it; the scene reads
// it every frame. The camera and the length of the scroll never depend on it.

export type Store = Pick<Storage, "getItem" | "setItem">;
export type MotionEnv = { storage: Store | null; reduced: boolean };

const KEY = "groveMotion";
const REDUCED = "(prefers-reduced-motion: reduce)";

const choiceIn = (storage: Store | null) => {
  try {
    return storage?.getItem(KEY) ?? null;
  } catch {
    return null;
  }
};

/** Where a visit starts: the visitor's choice in this visit, else their preference. */
export function initialPaused({ storage, reduced }: MotionEnv) {
  const saved = choiceIn(storage);
  return saved === null ? reduced : saved === "paused";
}

export function saveChoice(storage: Store | null, paused: boolean) {
  try {
    storage?.setItem(KEY, paused ? "paused" : "playing");
  } catch {}
}

/** The storage of this visit, where the browser allows it. */
export const session = (): Store | null => {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
};

let paused: boolean | undefined;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((listener) => listener());

export function motionPaused(): boolean {
  if (paused !== undefined) return paused;
  if (typeof window === "undefined") return false;
  const mq = window.matchMedia(REDUCED);
  paused = initialPaused({ storage: session(), reduced: mq.matches });
  // Until the visitor chooses, the preference may still change.
  mq.addEventListener("change", () => {
    if (choiceIn(session()) !== null) return;
    paused = mq.matches;
    tell();
  });
  return paused;
}

export function setMotionPaused(value: boolean) {
  paused = value;
  if (typeof window !== "undefined") saveChoice(session(), value);
  tell();
}

export function subscribeMotion(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
