import { WAYPOINTS } from "./waypoints";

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
