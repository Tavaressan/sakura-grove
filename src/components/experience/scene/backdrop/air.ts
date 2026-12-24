// The light and the air of everything far away, by the time of day: one set of uniforms
// for the mountains, the hills and their woods, written once a frame (`paintAir`).
import { Color, Vector3 } from "three";
import { atTimeOfDay, dayColors, mixDay } from "../daytime";
import type { Sun } from "../sunset";

/** Color of the air between here and the far land: what distance fades to. */
const AIR = dayColors("#b4d0e2", "#d98e63", "#0e1528");
/** The mist lying in the valleys. */
const MIST = dayColors("#dfeaea", "#eeb07a", "#141c33");
/** What the sun, or the moon, gives to a far slope, and what the sky gives to its shade. */
const LIT = dayColors("#fff3dc", "#ffa468", "#39466a");
const SHADE = dayColors("#7f9fc8", "#5f5488", "#10172a");

/** The dawn is clearer and cooler than the dusk (#165): rose light on blue shade. */
const DAWN = {
  air: new Color("#d99a86"),
  mist: new Color("#f3c39c"),
  lit: new Color("#ffb184"),
  shade: new Color("#5f6aa0"),
};

/**
 * Where the light falls from on the far slopes, for the painter's eye and not from the
 * sun itself, which stands behind them at the dusk and at the dawn and would leave them
 * flat: from the sun's side, a little toward the visitor.
 */
const FROM = {
  afternoon: new Vector3(0.62, 0.6, 0.5).normalize(),
  dusk: new Vector3(-0.85, 0.32, 0.42).normalize(),
  dawn: new Vector3(-0.86, 0.34, -0.38).normalize(),
};

export const AIR_UNIFORMS = {
  airColor: { value: new Color() },
  mistColor: { value: new Color() },
  litColor: { value: new Color() },
  shadeColor: { value: new Color() },
  lightFrom: { value: new Vector3(0, 1, 0) },
  /** How much closer the air is (0..1): beside the Tanabata branch, as the haze there. */
  airClose: { value: 0 },
  sunGlow: { value: 0 },
  sunDir: { value: new Vector3(0, 1, 0) },
};

/** Sets the air of a time of day (dusk.ts), with the dawn (0..1) and the sun. */
export function paintAir(time: number, dawn: number, sun: Sun) {
  const u = AIR_UNIFORMS;
  mixDay(u.airColor.value, AIR, time).lerp(DAWN.air, dawn);
  mixDay(u.mistColor.value, MIST, time).lerp(DAWN.mist, dawn);
  mixDay(u.litColor.value, LIT, time).lerp(DAWN.lit, dawn);
  mixDay(u.shadeColor.value, SHADE, time).lerp(DAWN.shade, dawn);
  u.lightFrom.value
    .copy(FROM.afternoon)
    .lerp(FROM.dusk, atTimeOfDay(time, 0, 1, 0.3))
    .lerp(FROM.dawn, dawn)
    .normalize();
  u.sunDir.value.set(sun.x, sun.y, sun.z);
  u.sunGlow.value = sun.glow;
}

/** `air(color, place, far, low)`: a color seen through the air, in GLSL. */
export const AIR_GLSL = /* glsl */ `
uniform vec3 airColor;
uniform vec3 mistColor;
uniform vec3 litColor;
uniform vec3 shadeColor;
uniform vec3 lightFrom;
uniform float airClose;
uniform float sunGlow;
uniform vec3 sunDir;
float hash(vec2 p) {
  p = fract(p * vec2(0.1031, 0.1030));
  p += dot(p, p.yx + 33.33);
  return fract((p.x + p.y) * p.x * 7.13);
}
float grain(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
// far: the share the distance takes (0..1). low: how deep in the valley mist (0..1).
vec3 air(vec3 color, vec3 place, float far, float low) {
  vec3 d = normalize(place - cameraPosition);
  // Toward the sun the air itself is lit.
  float side = pow(max(dot(normalize(d.xz), normalize(sunDir.xz + 1e-5)), 0.0), 6.0) * sunGlow;
  vec3 veil = airColor + vec3(0.30, 0.13, 0.03) * side;
  vec3 mist = mistColor + vec3(0.34, 0.16, 0.04) * side;
  color = mix(color, veil, clamp(far + 0.12 * side, 0.0, 1.0));
  color = mix(color, mist, low);
  return mix(color, mix(veil, mist, 0.5), airClose);
}
`;
