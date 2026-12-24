// The lake as a mirror: the sky, the mountains, the woods and the banks upside down, broken
// by small ripples, over the painted color of the water. LakeMirror.tsx draws what it
// reflects. The sun's path (#130) lies on it at the dusk.
import {
  Color,
  Matrix4,
  Vector3,
  type MeshStandardMaterial,
  type Texture,
} from "three";
import { WIND } from "../wind";

export const WATER = {
  mirror: { value: null as Texture | null },
  /** World to the mirror's texture. */
  mirrorAt: { value: new Matrix4() },
  /** 0 until the mirror has been drawn. */
  mirrored: { value: 0 },
  sunDir: { value: new Vector3(0, 1, 0) },
  sunWater: { value: 0 },
  sunColor: { value: new Color("#ffb36b") },
  sunTime: { value: 0 },
  directSpecular: { value: 1 },
  windTime: WIND.windTime,
};

/** A copy of the lit water that mirrors the view; the loaded material is left as it is. */
export function mirroring(water: MeshStandardMaterial) {
  const material = water.clone();
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, WATER);
    shader.vertexShader = shader.vertexShader
      .replace(
        "void main() {",
        "varying vec3 vWater;\nvarying vec4 vMirror;\nuniform mat4 mirrorAt;\nvoid main() {",
      )
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
  vWater = (modelMatrix * vec4(transformed, 1.0)).xyz;
  vMirror = mirrorAt * vec4(vWater, 1.0);`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "void main() {",
        `varying vec3 vWater;
varying vec4 vMirror;
uniform sampler2D mirror;
uniform float mirrored;
uniform vec3 sunDir;
uniform float sunWater;
uniform vec3 sunColor;
uniform float sunTime;
uniform float directSpecular;
uniform float windTime;
float wHash(vec2 p) {
  p = fract(p * vec2(0.1031, 0.1030));
  p += dot(p, p.yx + 33.33);
  return fract((p.x + p.y) * p.x * 7.13);
}
float wNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(wHash(i), wHash(i + vec2(1.0, 0.0)), f.x),
             mix(wHash(i + vec2(0.0, 1.0)), wHash(i + vec2(1.0, 1.0)), f.x), f.y) - 0.5;
}
void main() {`,
      )
      .replace(
        "#include <aomap_fragment>",
        "#include <aomap_fragment>\n  reflectedLight.directSpecular *= directSpecular;",
      )
      .replace(
        "#include <opaque_fragment>",
        `{
    vec3 toEye = cameraPosition - vWater;
    float away = length(toEye);
    vec3 V = toEye / away;
    vec2 q = vWater.xz;
    // The breeze ruffles the water in long lanes, and leaves it still between them.
    float lanes = smoothstep(-0.12, 0.3, wNoise(vec2(q.x * 0.035 + windTime * 0.02, q.y * 0.16)) + 0.5 * wNoise(vec2(q.x * 0.09, q.y * 0.4 - windTime * 0.03)));
    float t = windTime * 0.5;
    float r1 = wNoise(vec2(q.x * 0.9 + t * 0.5, q.y * 2.6 - t)) + 0.6 * wNoise(vec2(q.x * 2.2 - t, q.y * 6.0 + t * 1.4));
    float r2 = wNoise(vec2(q.x * 1.3 - t * 0.6 + 40.0, q.y * 3.1 + t * 0.8));
    float rough = (0.35 + 0.95 * lanes);
    // Farther ripples are smaller on the screen.
    vec2 shift = vec2(r2 * 0.010, r1 * 0.028) * rough / (1.0 + away * 0.035);
    vec2 at = vMirror.xy / vMirror.w + shift;
    float smear = 0.0045 * rough;
    vec3 seen = texture2D(mirror, at).rgb * 0.4
      + texture2D(mirror, at + vec2(0.0, smear)).rgb * 0.3
      + texture2D(mirror, at - vec2(0.0, smear)).rgb * 0.3;
    float graze = pow(1.0 - max(V.y, 0.0), 4.0);
    float share = mix(0.30, 0.90, graze) * mix(1.0, 0.80, lanes);
    outgoingLight = mix(outgoingLight, mix(outgoingLight * 0.6, seen, share), mirrored);

    float s1 = sunTime;
    vec2 slope = vec2(
      sin(q.x * 1.7 + q.y * 0.4 + s1 * 1.1) * 0.5 + sin(q.x * 4.3 - q.y * 1.3 + s1 * 1.9) * 0.3
        + sin(q.x * 9.1 + q.y * 2.7 - s1 * 2.6) * 0.2,
      sin(q.y * 2.9 + q.x * 0.7 + s1 * 0.9) * 0.5 + sin(q.y * 6.1 - q.x * 1.9 - s1 * 1.7) * 0.3
        + sin(q.y * 12.3 + q.x * 3.1 + s1 * 2.3) * 0.2);
    vec3 n = normalize(vec3(slope.x * 0.07, 1.0, slope.y * 0.07));
    float s = max(dot(reflect(-V, n), sunDir), 0.0);
    float level = max(dot(reflect(-V, vec3(0.0, 1.0, 0.0)), sunDir), 0.0);
    float glints = pow(s, 700.0) * 2.2 + pow(s, 90.0) * 0.25;
    float column = pow(level, 40.0) * 0.18;
    outgoingLight += sunColor * (glints + column) * sunWater;
  }
  #include <opaque_fragment>`,
      );
  };
  return material;
}
