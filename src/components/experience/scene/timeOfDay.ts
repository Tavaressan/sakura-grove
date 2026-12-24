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
 * The dawn after the constellations is apart (`dawnAt`, `skyTimeOfDay`).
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

/**
 * The time of day the dawn turns back to (#165): a little past the golden hour, so the
 * sky, the hills and the lights take its colors with some of the night's.
 */
export const DAWN_TIME = 0.56;

/** Scroll distance (svh) from the end of the dawn to the horizon. */
export const DAWN_MARGIN = 20;

/** Scroll distance (svh) from the camera reaching the turning sky to the first light. */
export const FIRST_LIGHT = 70;

/** Scroll distances (svh) from the constellations over which the tool stars go out. */
export const TOOLS_LEAVE = { from: 8, to: 62 };

/**
 * How far the dawn has come at a journey progress (0..1): none until the stars have turned
 * for a while over the camera, whole a little before the horizon. Pure, as `timeOfDay`.
 */
export function dawnAt(
  progress: number,
  waypoints: readonly Waypoint[] = WAYPOINTS,
): number {
  return ease(
    progress,
    find(waypoints, "night-sky").at + scrolled(FIRST_LIGHT),
    find(waypoints, "horizon").at - scrolled(DAWN_MARGIN),
  );
}

/**
 * The time of day the sky shows: `timeOfDay`, turned back from the night toward the
 * golden hour by the dawn after the constellations. What the scene and the header draw.
 */
export const skyTimeOfDay = (
  progress: number,
  waypoints: readonly Waypoint[] = WAYPOINTS,
) =>
  timeOfDay(progress, waypoints) +
  (DAWN_TIME - 1) * dawnAt(progress, waypoints);

/** How far the camera has left the constellations for the sky above (0..1). */
const leftTools = (progress: number, waypoints: readonly Waypoint[]) => {
  const { at } = find(waypoints, "constellations");
  return ease(progress, at + scrolled(TOOLS_LEAVE.from), at + scrolled(TOOLS_LEAVE.to));
};

/** The marks of the tools on their stars: `starlight`, going out as the camera leaves. */
export const skyStarlight = (
  progress: number,
  waypoints: readonly Waypoint[] = WAYPOINTS,
) => starlight(progress, waypoints) * (1 - leftTools(progress, waypoints));

/**
 * As estrelas do firmamento (Firmament.tsx): saem à noite, são as mesmas das constelações ao
 * céu que gira, e se apagam no primeiro terço do amanhecer.
 */
export const firmamentLight = (
  progress: number,
  waypoints: readonly Waypoint[] = WAYPOINTS,
) =>
  starlight(progress, waypoints) *
  Math.max(0, 1 - dawnAt(progress, waypoints) / 0.34);

/** O quanto o céu já se voltou para o giro (0..1): a noite clareia para o olho acostumado. */
export const turningSky = (
  progress: number,
  waypoints: readonly Waypoint[] = WAYPOINTS,
) =>
  leftTools(progress, waypoints) *
  Math.max(0, 1 - dawnAt(progress, waypoints) / 0.34);

/**
 * How far the birds have gone to roost (0..1), at a time of day and a dawn (Flock.tsx):
 * from the end of the golden hour to the dark, and back up in the second half of the dawn.
 * The root undoes the slow start of the nightfall, which would keep them all for its
 * fastest stretch.
 */
export function roostAt(time: number, dawn: number): number {
  if (dawn > 0) {
    const t = Math.max(0, (dawn - 0.45) / 0.55);
    return 1 - t * t * (3 - 2 * t);
  }
  const dark = (time - GOLDEN_HOUR) / (0.92 - GOLDEN_HOUR);
  return Math.sqrt(Math.min(1, Math.max(0, dark)));
}
