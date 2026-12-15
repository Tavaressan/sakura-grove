import { easeInOutCubic } from "../camera/interpolate";
import { WAYPOINTS, type Waypoint } from "../camera/waypoints";

/**
 * The time of day at a journey progress: 0 is the afternoon, 1 the night. Pure: it
 * never reads the scroll or keeps a clock. The caller passes the progress, snapped
 * as the camera's is with reduced motion.
 *
 * VETOR-PLACEHOLDER(#79) the night falls over the whole way from the view before the
 * constellations to them; the dusk and its pause come with the #katawaredoki view.
 */
export function timeOfDay(
  progress: number,
  waypoints: readonly Waypoint[] = WAYPOINTS,
): number {
  const i = waypoints.findIndex((w) => w.id === "constellations");
  if (i < 1) return 0;
  const before = waypoints[i - 1];
  const start = before.at + before.hold;
  const end = waypoints[i].at;
  if (progress <= start) return 0;
  if (progress >= end) return 1;
  return easeInOutCubic((progress - start) / (end - start));
}
