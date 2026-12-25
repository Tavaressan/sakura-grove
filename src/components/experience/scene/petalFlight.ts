// When the petals of the ume rise to the sky, between Katawaredoki and the constellations
// (PetalRiver.tsx). Pure, as timeOfDay.ts.
import { scrolled, WAYPOINTS, type Waypoint } from "../camera/waypoints";

/** Scroll distance (svh) past Katawaredoki at which the first petals let go. */
const LET_GO = 20;
/** Scroll distances (svh) past the constellations over which what is left of them goes. */
const LEAVE = { from: 6, to: 40 };
/** The shortest (s) the whole flight takes, however fast the page scrolls. */
export const FLIGHT = 11;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const find = (waypoints: readonly Waypoint[], id: string) =>
  waypoints.find((w) => w.id === id)!;

/**
 * How far the flight should be at a journey progress: 0 on the tree, 1 all in the sky. He
 * lies down under a still tree; the petals let go once the camera is on its way to the stars,
 * and it goes by them.
 */
export function flightAt(
  progress: number,
  waypoints: readonly Waypoint[] = WAYPOINTS,
): number {
  const dusk = find(waypoints, "katawaredoki");
  const start = dusk.at + dusk.hold + scrolled(LET_GO);
  return clamp01((progress - start) / (find(waypoints, "constellations").at - start));
}

/** Whether the flight can be seen from there (0..1): not past the constellations. */
export function flightShows(
  progress: number,
  waypoints: readonly Waypoint[] = WAYPOINTS,
): number {
  if (progress < find(waypoints, "companion").at) return 0;
  const past = progress - find(waypoints, "constellations").at;
  return 1 - clamp01((past - scrolled(LEAVE.from)) / scrolled(LEAVE.to - LEAVE.from));
}

/**
 * The flight a moment later: it goes where the scroll asks at the pace of a breeze, so a
 * quick walk to the constellations still sees it end there. Out of sight it is just there.
 */
export function flyOn(flight: number, progress: number, seconds: number): number {
  const goal = flightAt(progress);
  if (flightShows(progress) === 0) return goal;
  const most = Math.min(seconds, 0.1) / FLIGHT;
  return flight + Math.min(most, Math.max(-most * 2, goal - flight));
}

/** The light the river lends the Milky Way while it dissolves into it (0..1). */
export function riverLight(flight: number): number {
  const smooth = (t: number) => t * t * (3 - 2 * t);
  return smooth(clamp01((flight - 0.35) / 0.4)) * (1 - smooth(clamp01((flight - 0.86) / 0.14)));
}
