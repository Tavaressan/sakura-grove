import { Matrix4, Vector2, type MeshStandardMaterial } from "three";

/**
 * What the face needs each frame, written by Character.tsx and shared by his materials: where
 * the painted irises look (meters, to his left and up), how far the upper lids are down (0..1),
 * how much he smiles (0..1), and the way into the hat's own space, for the shade of its brim.
 */
export const FACE = {
  gaze: { value: new Vector2() },
  lids: { value: 0 },
  smile: { value: 0 },
  toHat: { value: new Matrix4() },
};

/** Radius (m) of the eyeball: a turn of the eye bone moves the iris by its sine times this. */
export const EYE_RADIUS = 0.019;
/** The turn (radians) of a lid bone that shuts the eye: LID_CLOSED in rig.py. */
export const LID_CLOSED = (46 * Math.PI) / 180;
/** The turn (radians) of a mouth bone at a full smile: Pose.express in animation.py. */
export const SMILE = (-2.6 * Math.PI) / 180;

const hash = (n: number) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};

/** Seconds between two chances of a small jump of the eyes, and how long a jump takes. */
const FIXATION = 0.85;
const JUMP = 0.055;

/**
 * The small jumps (radians, to his left and up) that eyes make even while they rest on one
 * thing: held for a moment, then quickly to a point close by. At time 0 there is none.
 */
export function eyeDrift(time: number, out: Vector2): Vector2 {
  const point = (i: number, axis: number, most: number) =>
    // Um terço das vezes fica onde estava.
    (hash((i > 0 && hash(i + 0.5) < 0.33 ? i - 1 : i) + axis) - 0.5) * 2 * most * Number(i > 0);
  const i = Math.floor(time / FIXATION);
  const u = Math.min(1, (time - i * FIXATION) / JUMP);
  const k = u * u * (3 - 2 * u);
  const at = (axis: number, most: number) => {
    const from = point(i - 1, axis, most);
    return from + (point(i, axis, most) - from) * k;
  };
  return out.set(at(0, 0.024), at(31, 0.012));
}

// Tudo é pintado pela posição de repouso (metros; y para cima, z para a frente), como o tecido
// em fabric.ts: sem textura, nítido de perto, e apagado antes de ficar mais fino que um pixel.
// As curvas da boca e do olho são as de build_character.py: mude nos dois.
const COMMON = /* glsl */ `
uniform vec2 gaze;
uniform float lids;
uniform float smile;
uniform mat4 toHat;
bool broad = false;
/** How much of the brim's shade a point takes (0..1). */
float brimShare = 1.0;
float hash1(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
float bell(float x, float s) { return exp(-(x * x) / (s * s)); }
/** Um ponto da vista, no espaço do chapéu. */
vec3 inHat(vec3 at) { return (toHat * vec4(((vec4(at, 1.0) - viewMatrix[3]) * viewMatrix).xyz, 1.0)).xyz; }
/** How much of the light from L (view space) the brim keeps from this point. */
float brimShade(vec3 L) {
  if (brimShare < 0.004) return 0.0;
  vec3 at = inHat(-vViewPosition);
  vec3 way = mat3(toHat) * (L * mat3(viewMatrix));
  if (way.y < 0.02) return 0.0;
  float t = max(-at.y / way.y, 0.0);
  float edge = length((at.xz + way.xz * t) / vec2(0.156, 0.174));
  // Under the crown it is always shade; far below the brim the edge gets softer. The fill
  // light (fillLight.ts) is a whole side of the sky: its shade has hardly an edge.
  float soft = broad ? 0.42 : 0.08 + 0.85 * t;
  return brimShare * (1.0 - smoothstep(1.0 - soft, 1.0 + soft, edge)) * (1.0 - smoothstep(0.35, 0.6, t));
}
`;

const SKIN = /* glsl */ `
/** How the clipped hairs vary, -1..1: long soft streaks, without the crisp ends of drawn dashes. */
float streaks(vec2 at) {
  vec2 cell = floor(at), f = at - cell;
  // Each column starts at its own height, so no two hairs end side by side.
  vec2 y = f.y + vec2(hash1(cell.x), hash1(cell.x + 1.0));
  vec2 row = cell.y + floor(y), u = fract(y);
  u = u * u * (3.0 - 2.0 * u);
  float left = mix(hash1(cell.x * 1.7 + row.x * 57.3), hash1(cell.x * 1.7 + (row.x + 1.0) * 57.3), u.x);
  float right = mix(hash1((cell.x + 1.0) * 1.7 + row.y * 57.3), hash1((cell.x + 1.0) * 1.7 + (row.y + 1.0) * 57.3), u.y);
  return mix(left, right, f.x * f.x * (3.0 - 2.0 * f.x)) * 2.0 - 1.0;
}
/** The skin at a point of the rest pose: x, height, forward. .a is how rough it is. */
vec4 paintSkin(vec3 p, vec3 c, float mark, float px) {
  // 1 is the upper lid, which at rest is behind the fold of the socket: nothing falls on it.
  if (mark > 0.95) return vec4(c, 1.0);
  float ax = abs(p.x), h = p.y;
  if (h < 1.484) return vec4(c, 1.0); // the hands and the neck
  float hair = mark / 0.9;
  float rough = 1.0;
  float head = smoothstep(1.484, 1.500, h);
  float front = head * smoothstep(0.030, 0.058, p.z);

  // The tones of a face: gold on the forehead, blood under the thin skin, cooler where he shaves.
  float blood = 0.28 * bell(ax - 0.043, 0.020) * bell(h - 1.594, 0.021)
    + 0.60 * bell(p.x, 0.013) * bell(h - 1.588, 0.010) + 0.35 * bell(p.x, 0.016) * bell(h - 1.522, 0.010);
  c *= mix(vec3(1.0), vec3(1.02, 0.86, 0.83), clamp(blood * front, 0.0, 1.0));
  // The forehead turns away: to the temples at the sides, and into the hat above.
  c *= mix(vec3(1.0), vec3(0.80, 0.72, 0.71), head * 0.62 * smoothstep(0.040, 0.066, ax) * smoothstep(1.628, 1.658, h) * smoothstep(-0.01, 0.03, p.z));
  c *= mix(vec3(1.0), vec3(0.74, 0.66, 0.66), head * 0.75 * smoothstep(1.658, 1.698, h));
  float shaved = head * smoothstep(1.592, 1.560, h + 0.10 * (0.06 - p.z)) * smoothstep(-0.012, 0.012, p.z);
  shaved *= 1.0 - 0.8 * bell(ax - 0.040, 0.013) * bell(h - 1.578, 0.012);
  c *= mix(vec3(1.0), vec3(0.88, 0.91, 0.94), 0.65 * shaved);
  // The socket under the brow, and the thin skin under the eye.
  c *= mix(vec3(1.0), vec3(0.80, 0.71, 0.70), front * 0.95 * bell(ax - 0.026, 0.019) * bell(h - 1.6400, 0.0042));
  c *= mix(vec3(1.0), vec3(0.80, 0.70, 0.71), front * 0.62 * bell(ax - 0.0165, 0.0052) * bell(h - 1.6345, 0.0085));
  c *= mix(vec3(1.0), vec3(0.88, 0.80, 0.82), front * 0.55 * bell(ax - 0.027, 0.014) * bell(h - 1.6150, 0.0042));
  // Under the nose and beside its wings.
  c *= mix(vec3(1.0), vec3(0.74, 0.60, 0.57), front * 0.50 * bell(ax, 0.0145) * bell(h - 1.5735 - 0.0028 * smoothstep(0.003, 0.0135, ax), 0.0042));
  c *= mix(vec3(1.0), vec3(0.80, 0.68, 0.66), front * 0.35 * bell(ax - 0.0208, 0.0026) * bell(h - 1.5830, 0.0060));

  // The fold from the nose to the corner of the mouth: hardly there, until he smiles.
  float fold = ax - 0.0325 + 0.36 * (h - 1.556);
  c *= mix(vec3(1.0), vec3(0.74, 0.60, 0.58), front * (0.03 + 0.50 * smile) * bell(fold, 0.0024) * smoothstep(1.552, 1.566, h) * smoothstep(1.591, 1.578, h));

  // Lips.
  float s = p.x / 0.0254, a = min(abs(s), 1.0);
  float mid = 1.5553 + 0.0025 * pow(a, 2.2) + 0.0007 * bell(s, 0.30);
  float top = mid + 0.0080 * (1.0 - pow(a, 1.7)) - 0.0017 * bell(s, 0.17);
  float low = mid - 0.0116 * (1.0 - pow(a, 2.3));
  float aa = max(0.7 * px, 0.00035);
  float ends = front * (1.0 - smoothstep(0.97, 1.02, abs(s)));
  float upper = smoothstep(mid - aa, mid + aa, h) * (1.0 - smoothstep(top - aa, top + aa, h));
  float lower = (1.0 - smoothstep(mid - aa, mid + aa, h)) * smoothstep(low - 2.5 * aa, low + 2.5 * aa, h);
  float ridges = 1.0 + 0.05 * sin(p.x * 5200.0 + 3.0 * sin(p.x * 900.0)) * (1.0 - smoothstep(0.0003, 0.0008, px));
  c *= mix(vec3(1.0), vec3(0.80, 0.58, 0.60) * ridges, upper * ends * 0.92);
  c *= mix(vec3(1.0), mix(vec3(0.95, 0.74, 0.76), vec3(0.88, 0.67, 0.70), smoothstep(low + 0.0035, low, h)) * ridges, lower * ends * 0.90);
  c *= 1.0 + 0.13 * ends * lower * bell(p.x, 0.0125) * bell(h - mix(mid, low, 0.48), 0.0026);
  rough *= 1.0 - 0.22 * (upper + lower) * ends;
  float line = bell(h - mid, 0.00072 * (1.0 - 0.55 * a) + 0.45 * px) * front * (1.0 - 0.50 * a * a) * (1.0 - smoothstep(0.94, 1.06, abs(s)));
  c *= mix(vec3(1.0), vec3(0.36, 0.22, 0.21), 0.85 * line);
  c *= mix(vec3(1.0), vec3(0.72, 0.58, 0.56), front * 0.60 * bell(ax - 0.0266, 0.0034) * bell(h - 1.5574, 0.0036));
  c *= mix(vec3(1.0), vec3(0.82, 0.73, 0.72), front * 0.80 * bell(p.x, 0.0185) * bell(h - low + 0.0034, 0.0032));

  // Brows: hairs that stand at the nose and lie down toward the temple.
  float u = (ax - 0.0120) / 0.0405;
  if (front > 0.0 && u > -0.08 && u < 1.05 && abs(h - 1.645) < 0.012) {
    float cu = clamp(u, 0.0, 1.0);
    float bz = 1.6432 + 0.0021 * smoothstep(0.0, 0.66, cu) - 0.0046 * pow(smoothstep(0.55, 1.0, cu), 1.2);
    float bt = 0.0053 * (1.0 - 0.74 * smoothstep(0.62, 1.0, cu)) * (0.76 + 0.24 * smoothstep(0.0, 0.42, cu)) * sqrt(clamp(cu / 0.10, 0.35, 1.0));
    vec2 q = vec2(ax - 0.0120, h - bz);
    float across = (q.x - q.y * mix(0.35, 2.2, smoothstep(-0.05, 0.95, u))) / 0.00075;
    float one = hash1(floor(across)), between = abs(fract(across) - 0.5) * 2.0;
    float near = 1.0 - smoothstep(0.00025, 0.0007, px);
    float reach = 1.0 + near * 0.60 * (one - 0.60);
    float v = abs(q.y) / bt;
    float ends_ = smoothstep(-0.05 + 0.05 * one * near, 0.10, u) * (1.0 - smoothstep(0.93, 1.04, u));
    float brow = (1.0 - smoothstep(reach - 0.30 - 0.4 * px / bt, reach + 0.22 + 0.4 * px / bt, v)) * ends_;
    brow *= 1.0 - near * 0.42 * smoothstep(0.55, 1.0, between) * smoothstep(0.15, 0.9, v);
    c = mix(c, vec3(0.030, 0.020, 0.015) * (0.75 + 0.7 * one * near), 0.94 * brow * mix(0.80, 1.0, smoothstep(0.0, 0.22, u)));
  }

  // Clipped hair: the skin darkens little by little, and in it, up close, the hairs: thin and
  // pale where they are few. Each size of hair fades out before it gets finer than a pixel.
  // A borda na têmpora: desce da testa, faz um canto e volta até uma costeleta curta.
  float brink = 0.0420 + 0.68 * clamp(h - 1.6580, 0.0, 0.0320) + 0.0600 * smoothstep(1.688, 1.702, h) + 0.0018 * bell(h - 1.6545, 0.0035);
  brink = mix(0.0285, brink, smoothstep(1.6455, 1.6535, h)) - 0.15 * clamp(1.6500 - h, 0.0, 0.0200);
  // De perto, os fios acabam um a um, e não numa linha.
  if (hair > 0.004) brink += 0.0011 * streaks(vec2(h / 0.0008, p.z / 0.0060)) * (1.0 - smoothstep(0.0003, 0.0008, px));
  float blur = mix(0.0032, 0.0012, smoothstep(1.632, 1.650, h)) + 0.5 * px;
  hair *= 1.0 - smoothstep(-blur, blur, p.z - brink);
  if (hair > 0.004) {
    float around = atan(p.x, p.z + 0.012) * 0.078 + 0.42 * h;
    float thin = streaks(vec2(around, h) / vec2(0.00055, 0.0026)) * (1.0 - smoothstep(0.00022, 0.00060, px));
    float tuft = streaks(vec2(around, h) / vec2(0.0024, 0.0060) + 0.31) * (1.0 - smoothstep(0.0008, 0.0021, px));
    float few = hair * (1.0 - hair) * 4.0;
    float cover = smoothstep(0.06, 0.90, hair + few * (0.13 * thin + 0.035 * tuft));
    vec3 dark = vec3(0.0165, 0.0122, 0.0100) * (1.0 + 0.40 * thin + 0.12 * tuft);
    // Between skin and hair the tone passes by the cool shade of a shaved scalp, not by brown.
    c = mix(c * mix(vec3(1.0), vec3(0.50, 0.50, 0.54), smoothstep(0.0, 0.55, hair)), dark, cover);
    rough = mix(rough, 1.0, cover);
  }
  return vec4(c, rough);
}
`;

const EYE = /* glsl */ `
/** The eyeball: matte white, a banded iris, the shade of the lid. .a is the painted light on it. */
vec4 paintEye(vec3 p, vec3 c, float px) {
  float side = sign(p.x), ax = abs(p.x);
  float s = clamp((ax - 0.0155) / 0.0331, 0.0, 1.0);
  float base = 1.6271 + 0.0014 * s;
  float up = base + 0.0074 * pow(sin(3.14159 * pow(s, 0.86)), 0.82);
  float low = base - 0.0052 * pow(sin(3.14159 * pow(s, 1.10)), 0.9);
  float under = mix(up, low, lids) - p.y;
  float shade = 1.0 - smoothstep(0.0002, 0.0050, under);

  c *= mix(vec3(1.0), vec3(0.72, 0.66, 0.66), smoothstep(0.50, 1.0, abs(s - 0.47) * 2.0));
  c = mix(c, vec3(0.42, 0.20, 0.16), 1.0 - smoothstep(0.02, 0.085, s));

  vec2 d = (p.xy - vec2(side * 0.0315, 1.6290) - gaze) / 0.0089;
  float r = length(d), soft = px / 0.0089;
  float inside = 1.0 - smoothstep(0.96 - soft, 1.02 + soft, r);
  float around = atan(d.y, d.x);
  float fine = 1.0 - smoothstep(0.0002, 0.0007, px);
  float ray = sin(around * 23.0 + 2.0 * sin(around * 7.0)) * 0.6 + sin(around * 41.0) * 0.4;
  float glow = smoothstep(0.55, -0.85, d.y);
  vec3 iris = mix(vec3(0.070, 0.032, 0.017), vec3(0.235, 0.115, 0.055), glow);
  iris *= 1.0 + fine * 0.20 * ray * smoothstep(0.40, 0.70, r);
  iris = mix(iris, vec3(0.30, 0.165, 0.080), 0.40 * bell(r - 0.55, 0.09) * (0.35 + 0.65 * glow));
  iris *= mix(1.0, 0.20, smoothstep(0.74, 1.0, r));
  iris = mix(iris, vec3(0.008, 0.005, 0.004), 1.0 - smoothstep(0.40 - soft, 0.47 + soft, r));
  c = mix(c, iris, inside);
  c *= mix(vec3(1.0), vec3(0.46, 0.40, 0.42), shade);

  // One soft point of light above, and its answer below: paint, so they stay in any light.
  vec2 at = p.xy - vec2(side * 0.0315 - 0.0029, 1.6322) - gaze * 0.6;
  float light = 1.0 - smoothstep(0.0009 - 0.4 * px, 0.0015 + 0.4 * px, length(at * vec2(1.0, 0.9)));
  at = p.xy - vec2(side * 0.0315 + 0.0032, 1.6258) - gaze * 0.6;
  light = max(0.85 * light, 0.20 * (1.0 - smoothstep(0.0004, 0.0016 + 0.5 * px, length(at))));
  return vec4(c, light * smoothstep(0.0004, 0.0022, under));
}
`;

/** O chapéu amassa o cabelo: o que ficaria dentro da copa não é desenhado, ou passaria pela palha. */
const UNDER_HAT = /* glsl */ `
  vec3 inCrown = inHat(-vViewPosition);
  if (inCrown.y > 0.004 && inCrown.y < 0.130 && length(inCrown.xz / vec2(0.084, 0.108)) < 1.05) discard;`;

/** Skin lets the light in: past the edge of the shade it stays warm for a while. */
const LIGHTS = (skin: boolean) => /* glsl */ `
void RE_Direct_Face(const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
  IncidentLight light = directLight;
  float shade = 0.58 * brimShade(light.direction);
  light.color *= pow(vec3(1.0 - shade), vec3(${skin ? "0.92, 1.0, 1.03" : "1.0"}));
  RE_Direct_Physical(light, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
${
  skin
    ? `  float facing = dot(geometryNormal, light.direction);
  float around = smoothstep(-0.45, 0.35, facing) * 0.34 - max(facing, 0.0) * 0.34;
  reflectedLight.directDiffuse += max(around, 0.0) * light.color * vec3(1.0, 0.70, 0.60) * BRDF_Lambert(material.diffuseContribution);`
    : ""
}
}
#undef RE_Direct
#define RE_Direct RE_Direct_Face
`;

const HEAD = new Set(["character-skin", "character-eye", "character-hair"]);

const PAINT: Record<string, { source: string; use: string }> = {
  "character-skin": {
    source: SKIN,
    use: `vec4 painted = paintSkin(vRest, diffuseColor.rgb, vColor.a, length(fwidth(vRest)));
  diffuseColor.rgb = painted.rgb;
  // The shade of the brim ends in a curve over the cheekbone: lower at the nose, higher by the ear.
  float shadeEnd = mix(1.638, 1.604, smoothstep(-0.010, 0.085, vRest.z));
  brimShare = smoothstep(shadeEnd - 0.014, shadeEnd + 0.028, vRest.y);
  // The outline of the dawn is on the edge of the head: the nose and the lids get little.
  rimShare = 1.0 - 0.85 * smoothstep(1.500, 1.515, vRest.y) * smoothstep(0.030, 0.050, vRest.z) * smoothstep(0.064, 0.050, abs(vRest.x));`,
  },
  "character-eye": {
    source: EYE,
    use: `vec4 painted = vec4(diffuseColor.rgb, 0.0);
  if (vColor.a > 0.5) painted = paintEye(vRest, diffuseColor.rgb, length(fwidth(vRest)));
  diffuseColor.rgb = mix(painted.rgb, vec3(1.0), painted.a);
  rimShare = 0.0;`,
  },
};

/**
 * Paints the face on its bare model (skin tones, lips, brows, clipped hair, irises), softens
 * the light on the skin, and lets the brim shade whatever is under it. After the other hooks.
 */
export function withFace(material: MeshStandardMaterial) {
  const { name } = material;
  // Only what is on his head: on the clothes the shade of the brim does not show, and it has a cost.
  if (!HEAD.has(name)) return;
  const paint = PAINT[name];
  const before = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    Object.assign(shader.uniforms, FACE);
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <lights_physical_pars_fragment>",
      `#include <lights_physical_pars_fragment>\n${COMMON}${paint ? `varying vec3 vRest;\n${paint.source}` : ""}${LIGHTS(name === "character-skin")}`,
    ).replace("RE_Direct(fill,", "broad = true;\n    RE_Direct(fill,");
    if (name === "character-hair")
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <color_fragment>",
        `${UNDER_HAT}\n  #include <color_fragment>`,
      );
    if (!paint) return;
    shader.vertexShader = shader.vertexShader
      .replace("void main() {", "varying vec3 vRest;\nvoid main() {")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n  vRest = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <color_fragment>", `#include <color_fragment>\n  ${paint.use}`)
      .replace(
        "#include <roughnessmap_fragment>",
        name === "character-skin"
          ? "#include <roughnessmap_fragment>\n  roughnessFactor *= painted.a;"
          : "#include <roughnessmap_fragment>",
      )
      .replace(
        "#include <emissivemap_fragment>",
        name === "character-eye"
          ? "#include <emissivemap_fragment>\n  totalEmissiveRadiance += 0.12 * painted.a;"
          : "#include <emissivemap_fragment>",
      );
  };
  material.customProgramCacheKey = () => `face-${name}`;
  material.needsUpdate = true;
}
