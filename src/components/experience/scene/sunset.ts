// The sun setting in view at #katawaredoki (#130, from the spike of #124): low over the
// gap in the far trees as the camera arrives, sinking while the view holds, and behind
// the far hills before the night. And the sun rising behind him at the end (#165).
import { easeInOutCubic } from "../camera/interpolate";
import { scrolled, WAYPOINTS, type Waypoint } from "../camera/waypoints";
import { dawnAt, QUIET_PAUSE, STARRISE } from "./timeOfDay";

/** Down the lake from the rise, toward the gap in the far trees (build_grove.py). */
const AZIMUTH = Math.atan2(-0.16, -0.99);

/** Elevation of the sun (degrees) at the views and turns of its path. */
const ELEVATION = {
  /** At the companion, out of every view so far. */
  afternoon: 16,
  /** Arriving at #katawaredoki: a little over the far trees. */
  dusk: 5.2,
  /** Leaving it: it has sunk while the view held. */
  duskEnd: 4.2,
  /** Gone behind the far hills. */
  set: -2.5,
};

/** Scroll distance (svh) from the end of the hold at #katawaredoki to the sunset. */
const SETTING = 90;

const ease = (p: number, from: number, to: number) =>
  p <= from ? 0 : p >= to ? 1 : easeInOutCubic((p - from) / (to - from));

const find = (waypoints: readonly Waypoint[], id: string) => {
  const w = waypoints.find((w) => w.id === id);
  if (!w) throw new Error(`No "${id}" waypoint`);
  return w;
};

export type Sun = {
  /** Unit vector toward the sun. */
  x: number;
  y: number;
  z: number;
  elevation: number;
  /** How far the light has moved from today's over the path to the sun's (0..1). */
  toSun: number;
  /** Share of the light's intensity (0..1): it dims as the sun sets, the moon rises after. */
  light: number;
  /** The disc and the glow around it in the sky, and the path on the lake (0..1). */
  disc: number;
  glow: number;
};

/**
 * Where the sun is at a journey progress. Pure, as `timeOfDay`: the caller passes the
 * progress, snapped with reduced motion. Before the companion and from the nightfall
 * on, nothing differs from today (toSun, disc and glow are 0, light is 1).
 */
export function sunAt(
  progress: number,
  out: Sun,
  waypoints: readonly Waypoint[] = WAYPOINTS,
): Sun {
  const companion = find(waypoints, "companion");
  const dusk = find(waypoints, "katawaredoki");
  const night = find(waypoints, "constellations");
  const holdEnd = dusk.at + dusk.hold;
  const set = holdEnd + scrolled(SETTING);
  const nightfall = night.at - scrolled(STARRISE + QUIET_PAUSE);
  const p = progress;
  const warm = ease(p, companion.at + companion.hold, dusk.at);
  let elevation: number;
  if (p < dusk.at) {
    elevation =
      ELEVATION.afternoon + (ELEVATION.dusk - ELEVATION.afternoon) * warm;
  } else if (p < holdEnd) {
    elevation =
      ELEVATION.dusk +
      ((ELEVATION.duskEnd - ELEVATION.dusk) * (p - dusk.at)) /
        (holdEnd - dusk.at);
  } else {
    const t = Math.min(1, (p - holdEnd) / (set - holdEnd));
    elevation = ELEVATION.duskEnd + (ELEVATION.set - ELEVATION.duskEnd) * t;
  }
  const el = (elevation * Math.PI) / 180;
  out.x = Math.cos(el) * Math.sin(AZIMUTH);
  out.y = Math.sin(el);
  out.z = Math.cos(el) * Math.cos(AZIMUTH);
  out.elevation = elevation;
  const setting = ease(p, holdEnd, set);
  const sunUp = p < set;
  out.toSun = sunUp ? warm : 0;
  // The sun's light fades as it sets; the moon's (today's) comes up after it.
  out.light = sunUp ? 1 - setting : ease(p, set, nightfall);
  out.disc = warm * (1 - ease(p, set - scrolled(10), set));
  out.glow = warm * (1 - ease(p, holdEnd, nightfall));
  return out;
}

/**
 * Whether the sky and the lake need the sunset's shaders (dusk.ts): at the dusk, and
 * again at the dawn. Elsewhere they draw today's, so the other views cost and look as
 * before.
 */
export const duskShaders = (sun: Sun) =>
  sun.disc > 0 || sun.glow > 0 || sun.toSun > 0;

/**
 * The sunrise at the end of the journey (#165): over the far hills behind the field, a
 * little off the opposite of the sunset, from below them to just clear of them by the
 * horizon.
 */
const DAWN = {
  /**
   * Degrees from +Z toward +X: the spike's 8, turned with the camera at the horizon
   * (camera/waypoints.ts), so the open tree leaves the header's corner.
   */
  azimuth: -7,
  /** Elevation (degrees) as the dawn starts and once it is whole. */
  from: -3,
  to: 4.5,
};

/**
 * Where the rising sun is at a journey progress, written into `out` from the start of
 * the dawn on (dawnAt in timeOfDay.ts); elsewhere `out` is left as `sunAt` wrote it.
 * Its disc and glow come up with the dawn, and the light turns toward it. Pure, as
 * `sunAt`.
 */
export function dawnSunAt(
  progress: number,
  out: Sun,
  waypoints: readonly Waypoint[] = WAYPOINTS,
): Sun {
  const dawn = dawnAt(progress, waypoints);
  if (dawn === 0) return out;
  const elevation = DAWN.from + (DAWN.to - DAWN.from) * dawn;
  const el = (elevation * Math.PI) / 180;
  const az = (DAWN.azimuth * Math.PI) / 180;
  out.x = Math.cos(el) * Math.sin(az);
  out.y = Math.sin(el);
  out.z = Math.cos(el) * Math.cos(az);
  out.elevation = elevation;
  out.toSun = dawn;
  // The night's light (the moon's) turns into the sun's, with no dark spell between.
  out.light = 1;
  out.disc = dawn;
  out.glow = dawn;
  return out;
}
