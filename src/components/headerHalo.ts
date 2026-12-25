import { NARROW_ASPECT } from "./experience/camera/waypoints";

export type HaloPart = "name" | "language" | "sound" | "menu";
type Windows = Record<HaloPart, readonly (readonly [number, number])[]>;

/**
 * The stretches of the journey (progress, 0..1) in which what stands behind each part of the
 * header is too close to its ink: the ume (#196, docs/review/m06-22/headerwin2.ts), and the
 * dark leaves of the trees by the lake. Measured on 2026-12-24 with the header hidden, every
 * 0.01 of the journey: where over a fifth of the pixels under a part have less than 3:1
 * against its ink. Gaps under 0.02 are closed and each stretch padded by 0.003, so the fade
 * ends before the crown comes. The opening is left out, as the owner asked: its stills show
 * no halo. The language has the halo whenever another part does (globals.css); its own
 * stretch is the horizon, where on a wide screen it alone is over a bough of the ume.
 */
const WINDOWS: { wide: Windows; narrow: Windows } = {
  wide: {
    name: [
      [0.065, 0.158],
      [0.183, 0.288],
      [0.425, 0.597],
    ],
    language: [[0.988, 1]],
    sound: [
      [0.08, 0.188],
      [0.257, 0.288],
      [0.361, 0.588],
      [0.947, 0.988],
    ],
    menu: [
      [0.146, 0.188],
      [0.257, 0.288],
      [0.361, 0.588],
      [0.947, 0.988],
    ],
  },
  narrow: {
    name: [
      [0.193, 0.248],
      [0.267, 0.288],
      [0.422, 0.606],
      [0.958, 0.998],
    ],
    language: [],
    sound: [
      [0.183, 0.197],
      [0.267, 0.277],
      [0.431, 0.484],
      [0.562, 0.588],
      [0.965, 1],
    ],
    menu: [
      [0.262, 0.288],
      [0.429, 0.48],
      [0.562, 0.588],
      [0.967, 1],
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
