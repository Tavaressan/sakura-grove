import type { MeshStandardMaterial } from "three";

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
    float twill = sin((p.y / 0.0044 + way * 2.0) * 6.2832);
    float stripe = clamp(sin(column * 3.1416) * 3.0, -1.0, 1.0);
    vec3 yarn = floor(vec3(p.x, p.y * 0.45, p.z) / 0.0016);
    float mix_ = fract(sin(dot(yarn, vec3(127.1, 311.7, 74.7))) * 43758.5453);
    float fleck = 0.10 * (mix_ - 0.5) + 0.08 * step(0.92, mix_) - 0.006;
    float mottle = sin(p.x * 210.0 + p.y * 130.0) * sin(p.y * 170.0 - p.z * 190.0);
    return 1.0 + 0.10 * twill * (1.0 - smoothstep(0.0014, 0.0030, px))
      + 0.012 * stripe * (1.0 - smoothstep(0.0025, 0.0055, px))
      + fleck * (1.0 - smoothstep(0.0012, 0.0026, px))
      + 0.03 * mottle * (1.0 - smoothstep(0.004, 0.010, px));`,
  // Ribbed silk: diagonals, the other way on the knot. The lips share the material, above it.
  "character-satin": `
    float knot = smoothstep(1.444, 1.448, p.y);
    float rib = sin((p.y + mix(p.x, -p.x, knot)) * 1900.0);
    return 1.0 + 0.22 * rib * step(p.y, 1.50) * (1.0 - smoothstep(0.0008, 0.0018, px));`,
  // Worsted wool on the trousers: a fine, steep twill in a mixed yarn. The shirt, white, stays plain.
  "character-cloth": `
    if (c.r > 0.5) return 1.0;
    float around = abs(p.x) + p.z;
    float twill = sin((p.y * 0.55 + around) / 0.0030 * 6.2832);
    vec2 yarn = floor(vec2(around / 0.0015, p.y / 0.0060));
    float mix_ = fract(sin(dot(yarn, vec2(127.1, 311.7))) * 43758.5453);
    return 1.0 + 0.07 * twill * (1.0 - smoothstep(0.0009, 0.0020, px))
      + 0.16 * (mix_ - 0.5) * (1.0 - smoothstep(0.0011, 0.0026, px));`,
  // Hair: strands that fall from the crown, a drawn band of light around it, and, where it is
  // cut short, single hairs that thin out into the skin.
  "character-hair": `
    vec3 q = p - vec3(0.0, 1.655, -0.012);
    float around = atan(q.x, q.z);
    float near = 1.0 - smoothstep(0.0009, 0.0024, px);
    float strand = fract(sin(floor(around * 70.0 + 1.2 * sin(p.y * 70.0)) * 12.9898) * 43758.5453);
    float band = (q.y / length(q) - 0.60 - 0.12 * strand) / 0.085;
    float grow = floor(around * 62.0);
    float hair = fract(sin(dot(vec2(grow, floor(p.y / 0.0036 + 7.0 * fract(sin(grow * 78.233) * 43758.5453))), vec2(127.1, 311.7))) * 43758.5453);
    float cut = smoothstep(1.700, 1.670, p.y);
    float thin = smoothstep(0.02, 0.14, c.r) * smoothstep(0.42, 0.22, c.r);
    return 1.0 + 3.0 * exp(-band * band) * (0.45 + 0.55 * strand) + 0.7 * (strand - 0.3) * near * (1.0 - cut)
      + cut * near * (1.3 * hair * hair * (1.0 - thin) + 0.9 * (hair - 0.5) * thin);`,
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
float weave(vec3 p, vec3 c, float px) {${pattern}
}
void main() {`,
      )
      .replace(
        "#include <color_fragment>",
        "#include <color_fragment>\n  diffuseColor.rgb *= weave(vRest, diffuseColor.rgb, length(fwidth(vRest)));",
      );
  };
  // The hook's source is the same for every pattern: without this they would share a program.
  material.customProgramCacheKey = () => `fabric-${material.name}`;
  material.needsUpdate = true;
}
