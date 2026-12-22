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

/**
 * Whether the camera rests at a waypoint: the last tenth of the way in, the hold, and
 * the first tenth of the way out. Unlike `hasArrived`, it ends once the camera turns
 * toward the next view.
 */
export function restsAt(id: string, progress: number) {
  const i = WAYPOINTS.findIndex((w) => w.id === id);
  const next = WAYPOINTS[i + 1];
  const { from, to } = stay(id);
  const departure = next ? next.at - to : 0;
  return progress >= from && progress <= to + LEAD * departure;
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
