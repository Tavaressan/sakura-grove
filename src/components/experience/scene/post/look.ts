// What the lens and the film do at each moment of the journey. Pure, as timeOfDay.ts: the
// light decides the glow, the shafts and the colors; the view decides the focus.
import { easeInOutCubic } from "../../camera/interpolate";
import { WAYPOINTS, type Waypoint } from "../../camera/waypoints";
import { atTimeOfDay } from "../daytime";

type Rgb = readonly [number, number, number];

/** A grade: a tint for the shades and one for the lights, added; contrast; saturation. */
export type Grade = {
  shade: [number, number, number];
  light: [number, number, number];
  contrast: number;
  saturation: number;
  vignette: number;
};
type Key = Readonly<{
  shade: Rgb;
  light: Rgb;
  contrast: number;
  saturation: number;
  vignette: number;
}>;

// Leves de propósito: a pintura já tem a sua cor (daytime.ts, air.ts), e o texto e o
// cabeçalho foram medidos sobre ela.
const AFTERNOON: Key = {
  shade: [-0.004, 0.004, 0.016],
  light: [0.016, 0.007, -0.012],
  contrast: 0.12,
  saturation: 1.06,
  vignette: 0.13,
};
const GOLDEN: Key = {
  shade: [0.016, 0.004, 0],
  light: [0.03, 0.01, -0.022],
  contrast: 0.12,
  saturation: 1.08,
  vignette: 0.24,
};
const NIGHT: Key = {
  shade: [-0.004, 0.003, 0.014],
  light: [-0.004, 0.002, 0.012],
  contrast: 0.06,
  saturation: 1.06,
  vignette: 0.26,
};
const DAWN: Key = {
  shade: [0.012, 0.004, 0.004],
  light: [0.026, 0.008, -0.01],
  contrast: 0.08,
  saturation: 1.05,
  vignette: 0.18,
};

/** Writes into `out` the grade at a time of day (dusk.ts) and a dawn (0..1). */
export function gradeAt(time: number, dawn: number, out: Grade): Grade {
  const at = (pick: (k: Key) => number) => {
    const day = atTimeOfDay(time, pick(AFTERNOON), pick(GOLDEN), pick(NIGHT));
    return day + (pick(DAWN) - day) * dawn;
  };
  for (let i = 0; i < 3; i++) {
    out.shade[i] = at((k) => k.shade[i]);
    out.light[i] = at((k) => k.light[i]);
  }
  out.contrast = at((k) => k.contrast);
  out.saturation = at((k) => k.saturation);
  out.vignette = at((k) => k.vignette);
  return out;
}

/**
 * The glow around what is bright (0..1), and from which light it starts: by day only the
 * blossoms in the sun give a little, at the golden hour the sky and the water, and at
 * night the stars, which are small and need more.
 */
export const glowAt = (time: number, dawn: number) => {
  const mix = (a: number, g: number, n: number, d: number) => {
    const day = atTimeOfDay(time, a, g, n);
    return day + (d - day) * dawn;
  };
  return {
    strength: mix(0.14, 0.17, 0.46, 0.13),
    threshold: mix(0.66, 0.68, 0.12, 0.74),
  };
};

/** Views seen as through a long lens: the subject sharp, what is far from it soft. */
const APERTURE: Readonly<Record<string, number>> = {
  profile: 0.85,
  wishes: 0.7,
  companion: 1,
};
/** The share of the way in, and of the way out, over which the focus is pulled. */
const PULL = 0.4;

/** How open the lens is (0..1) at a journey progress; 0 is all in focus. */
export function apertureAt(
  progress: number,
  waypoints: readonly Waypoint[] = WAYPOINTS,
): number {
  let open = 0;
  waypoints.forEach((w, i) => {
    const most = APERTURE[w.id];
    if (!most) return;
    const before = waypoints[i - 1];
    const next = waypoints[i + 1];
    const end = w.at + w.hold;
    const into = before ? (w.at - before.at - before.hold) * PULL : 1;
    const out = next ? (next.at - end) * PULL : 1;
    const away =
      progress < w.at ? (w.at - progress) / into : Math.max(0, progress - end) / out;
    open = Math.max(open, most * easeInOutCubic(Math.max(0, 1 - away)));
  });
  return open;
}
