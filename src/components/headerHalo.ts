import { NARROW_ASPECT } from "./experience/camera/waypoints";

export type HaloPart = "name" | "sound" | "menu";
type Windows = Record<HaloPart, readonly (readonly [number, number])[]>;

/**
 * The stretches of the journey (progress, 0..1) in which the ume stands behind each part
 * of the header, with today's cameras (#196): docs/review/m06-22/headerwin2.ts projects
 * the tree's faces into each part's box. Runs a few points touch are left out, gaps under
 * 0.015 closed, and each stretch padded by 0.003, so the fade ends before the crown
 * comes. The opening is left out, as the owner asked: its stills show no halo. Upright,
 * the phone's and the small phone's stretches together. Measured again on 2026-12-24 for the
 * ume in full bloom. On the desktop the sound icon rests at the horizon just clear of it.
 */
const WINDOWS: { wide: Windows; narrow: Windows } = {
  wide: {
    name: [[0.571, 0.973]],
    sound: [
      [0.1, 0.218],
      [0.324, 0.35],
      [0.455, 0.579],
      [0.958, 0.99],
    ],
    menu: [
      [0.183, 0.221],
      [0.322, 0.352],
      [0.451, 0.576],
      [0.958, 0.987],
    ],
  },
  narrow: {
    name: [
      [0.549, 0.756],
      [0.941, 1],
    ],
    sound: [
      [0.334, 0.346],
      [0.539, 0.605],
      [0.938, 1],
    ],
    menu: [
      [0.328, 0.354],
      [0.536, 0.6],
      [0.936, 1],
    ],
  },
};

/** The parts of the header that get a halo at this progress: those the ume stands behind.
 * The CSS makes it pale under the dark ink and dark under the light one (globals.css). */
export function headerHalo(progress: number, aspect: number): HaloPart[] {
  const windows = WINDOWS[aspect < NARROW_ASPECT ? "narrow" : "wide"];
  return (Object.keys(windows) as HaloPart[]).filter((part) =>
    windows[part].some(([from, to]) => progress >= from && progress <= to),
  );
}
