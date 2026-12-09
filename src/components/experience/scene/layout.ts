// Key positions of the blockout, in world units (1 unit = 1 m, +Y up).
// The journey camera aims at these constants instead of hard-coding coordinates.
//
// Hero framing: HTML copy lives bottom-left, so the foreground-left stays low
// grass only; the sakura anchors the right third, the character the center.
export type Vec3 = readonly [number, number, number];

export const CHARACTER_POSITION: Vec3 = [0.6, 0, 0.5];
/** Character faces +Z (toward the default camera) for the frontal view. */
export const CHARACTER_FACING_Y = 0;
export const CHARACTER_HEIGHT = 1.75;
/** Served from public/; the base path is set for GitHub Pages (next.config.ts). */
export const CHARACTER_MODEL_URL = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/models/character/vitor-character.glb`;

export const SAKURA_POSITION: Vec3 = [3.4, 0, -2.6];
export const SAKURA_CANOPY_CENTER: Vec3 = [3.4, 4.2, -2.6];

export const PATH_START: Vec3 = [-0.4, 0, 9];
export const PATH_END: Vec3 = [1.6, 0, -16];

/**
 * Frontal framing, used by the arrival waypoint (the camera owner applies it).
 * Wide: the character stands right of the copy. Narrow: there is no room beside
 * the copy, so the camera looks lower and the character stands above it.
 */
export const SUGGESTED_FRONTAL_CAMERA = {
  position: [0, 1.6, 5.6] as Vec3,
  lookAt: [0.6, 1.75, -0.5] as Vec3,
  lookAtNarrow: [0.93, 0.67, -0.5] as Vec3,
};

/** Path centerline x as a function of z (gentle S-curve between start and end). */
export function pathCenterX(z: number): number {
  const t = (PATH_START[2] - z) / (PATH_START[2] - PATH_END[2]);
  return (
    PATH_START[0] +
    (PATH_END[0] - PATH_START[0]) * t +
    Math.sin(t * Math.PI * 2) * 0.9
  );
}
