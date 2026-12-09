// Key positions of the scene, in world units (1 unit = 1 m, +Y up). The ground,
// the trees and the lake come from the environment model, which is generated
// around these same positions (assets/blender/environment/build_grove.py):
// change both. The journey camera aims at these constants.
export type Vec3 = readonly [number, number, number];

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Served from public/; the base path is set for GitHub Pages (next.config.ts). */
export const CHARACTER_MODEL_URL = `${BASE_PATH}/models/character/vitor-character.glb`;
export const ENVIRONMENT_MODEL_URL = `${BASE_PATH}/models/environment/grove-environment.glb`;

/** On the path, with the soles on the ground (it is 2 cm above zero there). */
export const CHARACTER_POSITION: Vec3 = [0.6, 0.02, 0.5];
/**
 * Turned from +Z toward the sakura: three-quarter for the hero camera and, from
 * his right side, in front of the tree. The low branch ends at the finger he
 * raises, so a new angle means a new `BLOSSOM_FACE` in the generator.
 */
export const CHARACTER_FACING_Y = 0.6;

/** Foot of the trunk. The tree is about 6.3 m tall. */
export const SAKURA_POSITION: Vec3 = [3.4, 0, -2.6];
