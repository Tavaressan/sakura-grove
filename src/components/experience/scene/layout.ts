// Key positions of the scene, in world units (1 unit = 1 m, +Y up). The ground,
// the trees and the lake come from the environment model, which is generated
// around these same positions (assets/blender/environment/build_grove.py;
// the hero sakura, build_sakura.py): change both. The journey camera aims at these constants.
export type Vec3 = readonly [number, number, number];

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Served from public/; the base path is set for GitHub Pages (next.config.ts). */
export const CHARACTER_MODEL_URL = `${BASE_PATH}/models/character/vitor-character.glb`;
export const ENVIRONMENT_MODEL_URL = `${BASE_PATH}/models/environment/grove-environment.glb`;
export const SAKURA_MODEL_URL = `${BASE_PATH}/models/environment/sakura.glb`;
export const TANABATA_MODEL_URL = `${BASE_PATH}/models/environment/tanabata.glb`;
export const UME_MODEL_URL = `${BASE_PATH}/models/environment/ume.glb`;
export const BIRD_MODEL_URL = `${BASE_PATH}/models/companion/bird.glb`;

/** Height of the lake's surface (`LAKE_LEVEL` in build_grove.py). */
export const LAKE_LEVEL = -0.4;

/** Beside the path, with the soles on the ground (it is 2 cm above zero there). */
export const CHARACTER_POSITION: Vec3 = [1.45, 0.02, -0.45];
/**
 * Turned from +Z to face the sakura, 2.9 m ahead of him. The low branch ends at
 * the finger he raises, so a new place or angle means a new `BLOSSOM_FACE` in
 * the generator.
 */
export const CHARACTER_FACING_Y = 2.4;

/**
 * On the crown of the rise, facing the lake (−Z). LyingDown lays him back from here, so
 * his body ends up across the level spot the generator keeps for it (`LYING`).
 */
export const RISE_POSITION: Vec3 = [10.6, 2.2, -7.5];
export const RISE_FACING_Y = Math.PI;

/** On top of the Tanabata branch, past the papers: build_tanabata.py prints it. */
export const BIRD_POSITION: Vec3 = [5.5755, 2.4053, -4.3239];
/** Almost square to the branch, so that both feet hold it, and toward the conversation. */
export const BIRD_FACING_Y = 0.225;

/**
 * The ume over him on the rise (#196): where its foot stands (5 cm into the ground),
 * its scale and its turn around +Y. The flowers near the camera's path are chosen for
 * this place: X, Z, SCALE, YAW and GROUND in assets/blender/environment/build_ume.py.
 */
export const UME_PLACE = {
  position: [9.2, 2.1537, -7.6] as Vec3,
  scale: 1.6,
  yaw: (210 * Math.PI) / 180,
};
