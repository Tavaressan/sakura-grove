// The visitor's sound settings for the page: read once from localStorage, written back
// on every change. SoundControl.tsx renders from it; the engine follows it.
import {
  DEFAULT_SOUND,
  readSound,
  type SoundSettings,
  writeSound,
} from "./settings";

const local = () => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};

let current: SoundSettings | undefined;
const listeners = new Set<() => void>();

export function soundSettings(): SoundSettings {
  if (current) return current;
  if (typeof window === "undefined") return DEFAULT_SOUND;
  current = readSound(local());
  return current;
}

export function setSoundSettings(next: SoundSettings) {
  current = next;
  writeSound(local(), next);
  listeners.forEach((listener) => listener());
}

export function subscribeSound(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
