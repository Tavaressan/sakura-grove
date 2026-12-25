import { MathUtils, Vector2, type MeshStandardMaterial } from "three";

// The skirt of the jacket below its last button: it trails his hips and lifts a little
// downwind. In the shader and in the rest pose, so it costs no bone and no morph target.

/** Meters, on the ground plane of the model (x: his left, z: ahead of him). */
export const HEM = {
  /** Where the hem leans to: the gust, plus what the hips left behind. */
  hemLean: { value: new Vector2() },
};

/** The most the hem leaves the trousers: cloth of a tailored jacket, not a cape. */
const REACH = 0.012;
/** How fast the hem catches up with the hips (1/s). */
const CATCH_UP = 5;
const TRAIL = 0.5;

/** The hem's own memory of where the hips were. */
export type Trail = { x: number; z: number; started: boolean };

/**
 * One step of the hem. `wind` is the gust in the model's frame, 0..1 long, and `upright` goes
 * from 1 (standing) to 0 (lying down, where the grass holds the cloth). Still, it hangs.
 */
export function leanHem(
  out: Vector2,
  trail: Trail,
  hips: { x: number; z: number },
  wind: { x: number; y: number },
  upright: number,
  delta: number,
  still: boolean,
) {
  if (still || !trail.started) {
    trail.x = hips.x;
    trail.z = hips.z;
    trail.started = true;
  }
  if (still) return out.set(0, 0);
  trail.x = MathUtils.damp(trail.x, hips.x, CATCH_UP, delta);
  trail.z = MathUtils.damp(trail.z, hips.z, CATCH_UP, delta);
  return out
    .set(
      (trail.x - hips.x) * TRAIL + wind.x * REACH * 0.7,
      (trail.z - hips.z) * TRAIL + wind.y * REACH * 0.7,
    )
    .clampLength(0, REACH)
    .multiplyScalar(upright);
}

/** Lets the hem of the jacket lean. The other materials stay as they are. */
export function withHem(material: MeshStandardMaterial) {
  if (material.name !== "character-jacket") return;
  const before = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    shader.uniforms.hemLean = HEM.hemLean;
    // Só para fora do corpo (o lado de barlavento fica encostado na calça, sem a atravessar),
    // e só o tronco: as mangas, no repouso, começam a 18 cm do eixo.
    shader.vertexShader = shader.vertexShader
      .replace("void main() {", "uniform vec2 hemLean;\nvoid main() {")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
  float hang = clamp((0.94 - position.y) / 0.14, 0.0, 1.0) * step(abs(position.x), 0.180);
  transformed.xz += hemLean * hang * hang * max(0.0, dot(normalize(position.xz), normalize(hemLean + 1e-6)));`,
      );
  };
}
