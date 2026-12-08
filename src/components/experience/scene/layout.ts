// Key positions of the blockout, in world units (1 unit = 1 m, +Y up).
// The default camera sits at [0, 1.6, 6] looking toward -Z. The journey camera
// (issue #4) can aim at these constants instead of hard-coding coordinates.
//
// Hero framing: HTML copy lives bottom-left, so the foreground-left stays low
// grass only; the sakura anchors the right third, the character the center.
export type Vec3 = readonly [number, number, number];

export const CHARACTER_POSITION: Vec3 = [0.6, 0, 0.5];
/** Character faces +Z (toward the default camera) for the frontal view. */
export const CHARACTER_FACING_Y = 0;
export const CHARACTER_HEIGHT = 1.75;

export const SAKURA_POSITION: Vec3 = [3.4, 0, -2.6];
export const SAKURA_CANOPY_CENTER: Vec3 = [3.4, 4.2, -2.6];

export const PATH_START: Vec3 = [-0.4, 0, 9];
export const PATH_END: Vec3 = [1.6, 0, -16];

/**
 * Suggested frontal waypoint for #4 (the camera owner decides):
 * position [0, 1.6, 6], looking at [1.4, 1.9, -0.5].
 */
export const SUGGESTED_FRONTAL_CAMERA = {
  position: [0, 1.6, 6] as Vec3,
  lookAt: [1.4, 1.9, -0.5] as Vec3,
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
