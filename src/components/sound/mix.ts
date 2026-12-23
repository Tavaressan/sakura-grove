// The ambience at a journey progress: how much of each time of day, and from that how
// loud each layer is. Pure, as scene/timeOfDay.ts, whose time of day it follows; the
// caller snaps the progress with reduced motion, as the camera does.
import { WAYPOINTS, type Waypoint } from "../experience/camera/waypoints";
import {
  dawnAt,
  GOLDEN_HOUR,
  skyStarlight,
  timeOfDay,
} from "../experience/scene/timeOfDay";

export type TimesOfDay = {
  afternoon: number;
  golden: number;
  night: number;
  dawn: number;
};

export type AmbienceLayers = {
  wind: number;
  leaves: number;
  birds: number;
  insects: number;
  water: number;
};

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Weights that add up to 1: the afternoon fades into the golden hour, that into the
 * night, and the dawn takes over from all three. */
export function timesOfDay(
  progress: number,
  waypoints: readonly Waypoint[] = WAYPOINTS,
): TimesOfDay {
  const t = timeOfDay(progress, waypoints);
  const d = dawnAt(progress, waypoints);
  const afternoon = clamp01(1 - t / GOLDEN_HOUR);
  const night = clamp01((t - GOLDEN_HOUR) / (1 - GOLDEN_HOUR));
  return {
    afternoon: afternoon * (1 - d),
    golden: (1 - afternoon - night) * (1 - d),
    night: night * (1 - d),
    dawn: d,
  };
}

// Each layer's level at each time of day. Afternoon: wind, leaves and birds; golden
// hour: the birds recede, the insects come in; night: insects and a little water;
// dawn: the birds return.
const LEVELS: Record<keyof AmbienceLayers, TimesOfDay> = {
  wind: { afternoon: 1, golden: 0.6, night: 0.25, dawn: 0.5 },
  leaves: { afternoon: 1, golden: 0.5, night: 0.1, dawn: 0.4 },
  birds: { afternoon: 1, golden: 0.35, night: 0, dawn: 1 },
  insects: { afternoon: 0, golden: 0.6, night: 1, dawn: 0.15 },
  water: { afternoon: 0.15, golden: 0.25, night: 0.8, dawn: 0.3 },
};

export function ambienceLayers(
  progress: number,
  waypoints: readonly Waypoint[] = WAYPOINTS,
): AmbienceLayers {
  const w = timesOfDay(progress, waypoints);
  const level = (l: TimesOfDay) =>
    clamp01(
      l.afternoon * w.afternoon +
        l.golden * w.golden +
        l.night * w.night +
        l.dawn * w.dawn,
    );
  return {
    wind: level(LEVELS.wind),
    leaves: level(LEVELS.leaves),
    birds: level(LEVELS.birds),
    insects: level(LEVELS.insects),
    water: level(LEVELS.water),
  };
}

/** Whether the stars came out between two progresses, going forward: the cue of the
 * constellations' reveal. Half their light is the moment. */
export const starsCameOut = (
  from: number,
  to: number,
  waypoints: readonly Waypoint[] = WAYPOINTS,
) => skyStarlight(from, waypoints) < 0.5 && skyStarlight(to, waypoints) >= 0.5;
