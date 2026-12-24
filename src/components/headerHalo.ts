import { NARROW_ASPECT } from "./experience/camera/waypoints";

export type HaloPart = "name" | "sound" | "menu";
type Windows = Record<HaloPart, readonly (readonly [number, number])[]>;

/**
 * The stretches of the journey (progress, 0..1) in which the ume stands behind each part
 * of the header, with today's cameras (#196): docs/review/m06-22/headerwin2.ts projects
 * the tree's faces into each part's box. Runs a few points touch are left out, gaps under
 * 0.015 closed, and each stretch padded by 0.003, so the fade ends before the crown
 * comes. The opening is left out, as the owner asked: its stills show no halo. Upright,
 * the phone's and the small phone's stretches together.
 * Those up to the constellations were kept when the turning sky made the track longer;
 * those of the dawn were measured again. At night the ink is light, and shows none.
 */
const WINDOWS: { wide: Windows; narrow: Windows } = {
  wide: {
    name: [[0.457, 0.7]],
    sound: [
      [0.08, 0.175],
      [0.259, 0.28],
      [0.432, 0.463],
      [0.947, 0.984],
    ],
    menu: [
      [0.149, 0.177],
      [0.258, 0.282],
      [0.44, 0.461],
      [0.947, 0.986],
    ],
  },
  narrow: {
    name: [
      [0.439, 0.605],
      [0.958, 0.998],
    ],
    sound: [
      [0.267, 0.277],
      [0.431, 0.484],
      [0.965, 1],
    ],
    menu: [
      [0.262, 0.282],
      [0.429, 0.48],
      [0.967, 1],
    ],
  },
};

/** The parts of the header that get a halo at this progress: those the ume stands behind.
 * The CSS shows it only under the dark ink (globals.css). */
export function headerHalo(progress: number, aspect: number): HaloPart[] {
  const windows = WINDOWS[aspect < NARROW_ASPECT ? "narrow" : "wide"];
  return (Object.keys(windows) as HaloPart[]).filter((part) =>
    windows[part].some(([from, to]) => progress >= from && progress <= to),
  );
}
