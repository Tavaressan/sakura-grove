// Values and colors keyed at the afternoon, the golden hour and the night.
import { Color } from "three";
import { GOLDEN_HOUR } from "./timeOfDay";

/** A color at the afternoon, at the golden hour and at night. */
export type DayColors = readonly [Color, Color, Color];

export const dayColors = (afternoon: string, golden: string, night: string) =>
  [new Color(afternoon), new Color(golden), new Color(night)] as const;

/** A value keyed at the afternoon, the golden hour and the night, at a time of day. */
export const atTimeOfDay = (
  time: number,
  afternoon: number,
  golden: number,
  night: number,
) =>
  time <= GOLDEN_HOUR
    ? afternoon + (golden - afternoon) * (time / GOLDEN_HOUR)
    : golden + (night - golden) * ((time - GOLDEN_HOUR) / (1 - GOLDEN_HOUR));

/** Writes into `out` the color of `colors` at a time of day. */
export function mixDay(out: Color, colors: DayColors, time: number) {
  const [a, g, n] = colors;
  return out.setRGB(
    atTimeOfDay(time, a.r, g.r, n.r),
    atTimeOfDay(time, a.g, g.g, n.g),
    atTimeOfDay(time, a.b, g.b, n.b),
  );
}
