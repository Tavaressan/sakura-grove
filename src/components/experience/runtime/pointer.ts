// What the visitor points with, for the texts that say "Tap" or "Click": the last
// pointer used, or, before any, the main one of the device.
import { useSyncExternalStore } from "react";

export type PointerInUse = "touch" | "mouse";

/** A mouse or another precise pointer that can hover. */
export const PRECISE_POINTER = "(hover: hover) and (pointer: fine)";

let used: PointerInUse | undefined;
const listeners = new Set<() => void>();
let listening = false;

export const pointerInUse = (): PointerInUse =>
  used ?? (window.matchMedia(PRECISE_POINTER).matches ? "mouse" : "touch");

const tell = () => listeners.forEach((listener) => listener());

const onPointer = ({ pointerType }: PointerEvent) => {
  // The type may be empty, when the browser cannot tell.
  if (!pointerType) return;
  const now = pointerType === "mouse" ? "mouse" : "touch"; // a pen taps too
  if (now === used) return;
  used = now;
  tell();
};

export function subscribePointer(listener: () => void) {
  if (!listening) {
    listening = true;
    window.addEventListener("pointerdown", onPointer, { passive: true });
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.matchMedia(PRECISE_POINTER).addEventListener("change", tell);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const onServer = (): PointerInUse => "touch";

export const usePointerInUse = () =>
  useSyncExternalStore(subscribePointer, pointerInUse, onServer);
