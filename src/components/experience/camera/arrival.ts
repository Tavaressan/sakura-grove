import { snapToWaypoint } from "./interpolate";
import { scrolled, WAYPOINTS } from "./waypoints";

/** The last share of the way in, where the eased camera is all but there. */
const LEAD = 0.1;

const CAPTIONED = ["grove", "profile"] as const;
export type Captioned = (typeof CAPTIONED)[number];

/** Where the camera counts as arrived at a waypoint, and where it leaves it. */
function stay(id: string) {
  const i = WAYPOINTS.findIndex((w) => w.id === id);
  const w = WAYPOINTS[i];
  const before = WAYPOINTS[i - 1];
  const approach = before ? w.at - (before.at + before.hold) : 0;
  return { from: w.at - LEAD * approach, to: w.at + w.hold };
}

/** The share of the way in and of the way out that still frames a view (the bird is
 * in frame from about a quarter of the way in to a quarter of the way out). */
const FRAMED = 0.25;

/**
 * Whether the camera frames a waypoint: the last quarter of the way in, the hold, and
 * the first quarter of the way out. Unlike `hasArrived`, it ends once the camera turns
 * toward the next view.
 */
export function restsAt(id: string, progress: number) {
  const i = WAYPOINTS.findIndex((w) => w.id === id);
  const w = WAYPOINTS[i];
  const before = WAYPOINTS[i - 1];
  const next = WAYPOINTS[i + 1];
  const approach = before ? w.at - (before.at + before.hold) : 0;
  const departure = next ? next.at - (w.at + w.hold) : 0;
  return (
    progress >= w.at - FRAMED * approach &&
    progress <= w.at + w.hold + FRAMED * departure
  );
}

/** Se a câmera está entre a parada antes de `id` e a depois dela. */
export function passes(id: string, progress: number) {
  const i = WAYPOINTS.findIndex((w) => w.id === id);
  return (
    progress >= (WAYPOINTS[i - 1]?.at ?? 0) && progress <= (WAYPOINTS[i + 1]?.at ?? 1)
  );
}

/** Whether the camera, drawn at `progress`, has reached a waypoint (and maybe gone on). */
export const hasArrived = (id: string, progress: number) =>
  progress >= stay(id).from;

/**
 * The view whose caption shows at a scroll progress: only while the camera rests on
 * it. With reduced motion the camera jumps, so pass the progress snapped as its is.
 */
export function captionAt(progress: number, snapped: boolean): Captioned | null {
  for (const id of CAPTIONED) {
    const { from, to } = stay(id);
    const at = WAYPOINTS.find((w) => w.id === id)?.at;
    if (snapped ? progress === at : progress >= from && progress <= to) return id;
  }
  return null;
}

/** How far the page scrolls before the opening's invitation to scroll leaves. */
const INVITED = scrolled(8);

/** Whether the way back shows: at every stop but the first, the last one included. */
export const previousStopShows = (progress: number, reduced: boolean) =>
  framedAt(progress, reduced).i > 0;

/** What the camera frames: with reduced motion it jumps to the nearest view. */
const framedAt = (progress: number, reduced: boolean) => {
  const p = reduced ? snapToWaypoint(progress) : progress;
  return { p, i: WAYPOINTS.findIndex((w) => restsAt(w.id, p)) };
};

/** The stop after the one on screen or, on the way, the one ahead; none at the last. */
export function nextStopAt(progress: number, reduced: boolean): string | null {
  const { p, i } = framedAt(progress, reduced);
  const next = i < 0 ? WAYPOINTS.find((w) => w.at > p) : WAYPOINTS[i + 1];
  return next?.id ?? null;
}

/** The stop before the one on screen or, on the way, the one behind; none at the first. */
export function previousStopAt(progress: number, reduced: boolean): string | null {
  const { p, i } = framedAt(progress, reduced);
  const before = i < 0 ? WAYPOINTS.findLast((w) => w.at < p) : WAYPOINTS[i - 1];
  return before?.id ?? null;
}

/**
 * Whether the way to the next stop shows (scroll/NextStop.tsx): while the camera frames
 * a stop that has one after it and, at the opening, until the visitor scrolls.
 */
export function nextStopShows(progress: number, reduced: boolean) {
  const { i } = framedAt(progress, reduced);
  if (i === 0) return progress <= INVITED;
  return i > 0 && i < WAYPOINTS.length - 1;
}
