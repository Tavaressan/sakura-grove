import { MathUtils, Vector2, type MeshStandardMaterial, type Quaternion } from "three";

/** What the clothes need each frame, written by Character.tsx: how bent each elbow is (0..1, left and right). */
export const CLOTH = { elbows: { value: new Vector2() } };

/** 0 for a straight arm, 1 at a right angle or more: the turn of a forearm bone away from its upright rest. */
export const elbowBend = ({ x, z }: Pick<Quaternion, "x" | "z">) =>
  MathUtils.clamp(2 * (x * x + z * z), 0, 1);

// How each cloth answers a grazing light, as a share of the light it already gets: wool has a
// fuzz that glows at the edges, worsted a little, and silk goes dark there and keeps its light
// in a line along the fold. The shirt is plain cotton.
const EDGE: Record<string, string> = {
  "character-jacket": "0.85",
  "character-cloth": "diffuseColor.r > 0.5 ? 0.12 : 0.45",
  "character-satin": "-0.45",
};

// The pattern of each material, as a brightness around 1 at a point of the rest pose
// (meters), so it moves with the cloth. `c` is its color there, and `px` the size of a pixel:
// each pattern fades to flat before it gets finer than the screen, where it would shimmer.
const PATTERNS: Record<string, string> = {
  // Herringbone wool, after the owner's jacket: fine diagonals that turn every 9 mm, in a mixed
  // yarn with a few lighter threads. Twice the real size, or the close-up could not show it.
  "character-jacket": `
    float around = abs(p.x) > 0.5 * abs(p.z) + 0.02 ? p.z : p.x;
    float column = around / 0.009;
    float way = abs(fract(column * 0.5) * 2.0 - 1.0);
    // The rows go down the body and out along the shoulders and the collar, where the height alone
    // hardly changes and would draw contour lines.
    float along = p.y - 0.62 * length(p.xz);
    float twill = sin((along / 0.0044 + way * 2.0) * 6.2832);
    // An elbow that bends gathers the sleeve on its inner side and stretches it on the other.
    float bent = p.x > 0.0 ? elbows.x : elbows.y;
    float at = p.y - 1.138, arm = step(0.165, abs(p.x)) * exp(-at * at / 0.0042);
    float inner = smoothstep(-0.035, 0.030, p.z);
    float crease = 0.5 + 0.5 * sin(at * 255.0 + 1.5 * sin(p.y * 71.0) + 95.0 * (abs(p.x) - 0.208) + 1.2);
    float gather = bent * arm * (inner * (0.07 - 0.30 * crease * crease * crease) + 0.10 * (1.0 - inner));
    float stripe = clamp(sin(column * 3.1416) * 3.0, -1.0, 1.0);
    vec3 yarn = floor(vec3(p.x, p.y * 0.45, p.z) / 0.0016);
    float mix_ = fract(sin(dot(yarn, vec3(127.1, 311.7, 74.7))) * 43758.5453);
    float fleck = 0.10 * (mix_ - 0.5) + 0.08 * step(0.92, mix_) - 0.006;
    float mottle = sin(p.x * 210.0 + p.y * 130.0) * sin(p.y * 170.0 - p.z * 190.0);
    return 1.0 + gather + 0.10 * twill * (1.0 - smoothstep(0.0013, 0.0027, px))
      + 0.012 * stripe * (1.0 - smoothstep(0.0025, 0.0055, px))
      + fleck * (1.0 - smoothstep(0.0012, 0.0026, px))
      + 0.03 * mottle * (1.0 - smoothstep(0.004, 0.010, px));`,
  // Ribbed silk: diagonals, the other way on the knot.
  "character-satin": `
    float knot = smoothstep(1.444, 1.448, p.y);
    float rib = sin((p.y + mix(p.x, -p.x, knot)) * 1900.0);
    return 1.0 + 0.30 * rib * (1.0 - smoothstep(0.0008, 0.0018, px));`,
  // Worsted wool on the trousers: a fine, steep twill in a mixed yarn. The shirt, white,
  // is poplin: threads that only show up close.
  "character-cloth": `
    if (c.r > 0.5) return 1.0 + 0.035 * sin((abs(p.x) + p.z) * 5200.0) * sin(p.y * 4200.0) * (1.0 - smoothstep(0.0003, 0.0007, px));
    float around = atan(p.z, abs(p.x) - 0.088) * 0.080; // around each leg
    float twill = sin((p.y * 0.55 + around) / 0.0030 * 6.2832);
    vec2 yarn = floor(vec2(around / 0.0015, p.y / 0.0060));
    float mix_ = fract(sin(dot(yarn, vec2(127.1, 311.7))) * 43758.5453);
    return 1.0 + 0.07 * twill * (1.0 - smoothstep(0.0009, 0.0020, px))
      + 0.16 * (mix_ - 0.5) * (1.0 - smoothstep(0.0011, 0.0026, px));`,
  // Hair, off the clipped sides (face.ts): strands that fall from the crown and a drawn band
  // of light around it.
  "character-hair": `
    vec3 q = p - vec3(0.0, 1.655, -0.012);
    float around = atan(q.x, q.z) * 58.0 + 1.1 * sin(p.y * 70.0);
    float near = 1.0 - smoothstep(0.0009, 0.0024, px);
    float at = floor(around), way = smoothstep(0.15, 0.85, fract(around));
    float strand = mix(fract(sin(at * 12.9898) * 43758.5453), fract(sin((at + 1.0) * 12.9898) * 43758.5453), way);
    float band = (q.y / length(q) - 0.60 - 0.12 * strand) / 0.085;
    return 1.0 + 2.6 * exp(-band * band) * (0.45 + 0.55 * strand) + 0.8 * (strand - 0.4) * near;`,
  // Plaited straw: courses around the crown and along the brim, over and under.
  "character-straw": `
    float r = length(p.xz);
    float course = (p.y > 0.012 ? p.y : r) / 0.0062;
    float over = sin(atan(p.x, p.z) * 90.0 + 3.1416 * floor(course));
    float groove = abs(fract(course) - 0.5) * 2.0;
    return 1.0 + (0.07 * over - 0.16 * groove * groove + 0.053)
      * (1.0 - smoothstep(0.0012, 0.0032, px));`,
};

/** Gives the clothes and the hat their weave, and the hair its strands, in the shader: no textures, no UVs (#210). */
export function withFabric(material: MeshStandardMaterial) {
  const pattern = PATTERNS[material.name];
  if (!pattern) return;
  const before = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    Object.assign(shader.uniforms, CLOTH);
    shader.vertexShader = shader.vertexShader
      .replace("void main() {", "varying vec3 vRest;\nvoid main() {")
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n  vRest = position;",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "void main() {",
        `varying vec3 vRest;
uniform vec2 elbows;
float weave(vec3 p, vec3 c, float px) {${pattern}
}
void main() {`,
      )
      .replace(
        "#include <color_fragment>",
        "#include <color_fragment>\n  diffuseColor.rgb *= weave(vRest, diffuseColor.rgb, length(fwidth(vRest)));",
      );
    const edge = EDGE[material.name];
    if (edge)
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <lights_fragment_end>",
        `#include <lights_fragment_end>
  float graze = pow(1.0 - clamp(dot(normal, geometryViewDir), 0.0, 1.0), 3.0) * (${edge});
  reflectedLight.directDiffuse *= 1.0 + graze;
  reflectedLight.indirectDiffuse *= 1.0 + graze;`,
      );
  };
  // The hook's source is the same for every pattern: without this they would share a program.
  material.customProgramCacheKey = () => `fabric-${material.name}`;
  material.needsUpdate = true;
}
