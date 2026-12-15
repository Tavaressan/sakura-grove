import { easeInOutCubic } from "../camera/interpolate";
import { scrolled, WAYPOINTS, type Waypoint } from "../camera/waypoints";

/** The time of day of the golden hour, between the afternoon (0) and the night (1). */
export const GOLDEN_HOUR = 0.5;

/**
 * The quiet pause before the stars, in scroll distance (svh): the night has fallen
 * and no star shows yet.
 */
export const QUIET_PAUSE = 40;

/** Scroll distance (svh) over which the stars come out, up to the constellations. */
export const STARRISE = 30;

/** 0 up to `from`, 1 from `to`, eased in between. */
const ease = (p: number, from: number, to: number) =>
  p <= from ? 0 : p >= to ? 1 : easeInOutCubic((p - from) / (to - from));

const find = (waypoints: readonly Waypoint[], id: string) => {
  const w = waypoints.find((w) => w.id === id);
  if (!w) throw new Error(`No "${id}" waypoint`);
  return w;
};

/** Where the stars start to come out: the end of the quiet pause. */
const starsFrom = (waypoints: readonly Waypoint[]) =>
  find(waypoints, "constellations").at - scrolled(STARRISE);

/**
 * The time of day at a journey progress: 0 is the afternoon, 1 the night. It warms to
 * the golden hour on the way from the companion to #katawaredoki, holds it there, and
 * falls to the night before the quiet pause. Pure: it never reads the scroll or keeps a
 * clock. The caller passes the progress, snapped as the camera's is with reduced motion.
 */
export function timeOfDay(
  progress: number,
  waypoints: readonly Waypoint[] = WAYPOINTS,
): number {
  const companion = find(waypoints, "companion");
  const dusk = find(waypoints, "katawaredoki");
  if (progress < dusk.at) {
    return GOLDEN_HOUR * ease(progress, companion.at + companion.hold, dusk.at);
  }
  const nightfall = starsFrom(waypoints) - scrolled(QUIET_PAUSE);
  return (
    GOLDEN_HOUR +
    (1 - GOLDEN_HOUR) * ease(progress, dusk.at + dusk.hold, nightfall)
  );
}

/** How far the stars have come out at a journey progress (0..1). Pure, as `timeOfDay`. */
export function starlight(
  progress: number,
  waypoints: readonly Waypoint[] = WAYPOINTS,
): number {
  return ease(
    progress,
    starsFrom(waypoints),
    find(waypoints, "constellations").at,
  );
}
