// The passes of PostEffects.tsx. The picture comes as the screen would show it (tone mapped,
// sRGB), so with every effect at 0 the last pass gives it back untouched; light is added in
// linear, as light adds.

const COLOR = /* glsl */ `
vec3 toLinear(vec3 c) { return pow(max(c, 0.0), vec3(2.2)); }
vec3 toScreen(vec3 c) { return pow(max(c, 0.0), vec3(1.0 / 2.2)); }
float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
float speckle(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
`;

export const VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

/** Half size: only what is brighter than the threshold, with the light the screen cut back. */
export const BRIGHT = /* glsl */ `
varying vec2 vUv;
uniform sampler2D source;
uniform vec2 texel;
uniform float threshold;
${COLOR}
vec3 bright(vec2 at) {
  vec3 c = toLinear(texture2D(source, at).rgb);
  float l = luma(c);
  // The tone mapping pressed the sun and the glints under white: they get some back.
  c *= 1.0 + 3.0 * smoothstep(0.82, 1.0, l);
  float over = clamp((l - threshold * 0.7) / (threshold * 0.6), 0.0, 1.0);
  return c * over * over;
}
void main() {
  // Weighted by their light, or a single bright pixel would flicker as it moves.
  vec3 sum = vec3(0.0);
  float total = 0.0;
  for (int i = 0; i < 4; i++) {
    vec2 o = vec2(i < 2 ? -1.0 : 1.0, (i == 0 || i == 2) ? -1.0 : 1.0);
    vec3 c = bright(vUv + o * texel);
    float w = 1.0 / (1.0 + luma(c));
    sum += c * w;
    total += w;
  }
  gl_FragColor = vec4(sum / total, 1.0);
}
`;

/** Down a size (Bjørge, "Bandwidth-efficient rendering", SIGGRAPH 2015: the dual filter). */
export const DOWN = /* glsl */ `
varying vec2 vUv;
uniform sampler2D source;
uniform vec2 texel;
void main() {
  vec3 sum = texture2D(source, vUv).rgb * 4.0;
  sum += texture2D(source, vUv + texel).rgb;
  sum += texture2D(source, vUv - texel).rgb;
  sum += texture2D(source, vUv + vec2(texel.x, -texel.y)).rgb;
  sum += texture2D(source, vUv + vec2(-texel.x, texel.y)).rgb;
  gl_FragColor = vec4(sum / 8.0, 1.0);
}
`;

/** And back up, added to the size it goes to. */
export const UP = /* glsl */ `
varying vec2 vUv;
uniform sampler2D source;
uniform vec2 texel;
uniform float share;
void main() {
  vec3 sum = texture2D(source, vUv + vec2(-texel.x * 2.0, 0.0)).rgb;
  sum += texture2D(source, vUv + vec2(texel.x * 2.0, 0.0)).rgb;
  sum += texture2D(source, vUv + vec2(0.0, -texel.y * 2.0)).rgb;
  sum += texture2D(source, vUv + vec2(0.0, texel.y * 2.0)).rgb;
  sum += texture2D(source, vUv + texel).rgb * 2.0;
  sum += texture2D(source, vUv - texel).rgb * 2.0;
  sum += texture2D(source, vUv + vec2(texel.x, -texel.y)).rgb * 2.0;
  sum += texture2D(source, vUv + vec2(-texel.x, texel.y)).rgb * 2.0;
  gl_FragColor = vec4(sum / 12.0 * share, 1.0);
}
`;

/**
 * The sun's shafts: the bright sky around it, drawn out away from it, so that whatever
 * stands in front leaves its shade in the air. Two passes of 8 steps make 64.
 */
export const SHAFTS = /* glsl */ `
varying vec2 vUv;
uniform sampler2D source;
uniform vec2 sun;
uniform float aspect;
uniform float reach;
uniform bool first;
${COLOR}
vec3 lit(vec2 at) {
  vec3 c = texture2D(source, at).rgb;
  if (!first) return c;
  c = toLinear(c);
  vec2 away = (at - sun) * vec2(aspect, 1.0);
  // Only the light close to the sun: pale blossoms elsewhere are not a lamp.
  float near = exp(-dot(away, away) * 20.0);
  return c * smoothstep(0.45, 0.95, luma(c)) * near;
}
void main() {
  vec2 stride = (sun - vUv) * reach / 8.0;
  vec3 sum = vec3(0.0);
  float weight = 1.0, total = 0.0;
  vec2 at = vUv;
  for (int i = 0; i < 8; i++) {
    sum += lit(at) * weight;
    total += weight;
    weight *= first ? 0.86 : 0.98;
    at += stride;
  }
  gl_FragColor = vec4(sum / total, 1.0);
}
`;

const LENS = /* glsl */ `
uniform sampler2D depth;
uniform vec2 range;
uniform float focus;
uniform float aperture;
float metersAt(vec2 at) {
  float d = texture2D(depth, at).x;
  return range.x * range.y / (range.y - d * (range.y - range.x));
}
/** How out of focus (0..1) what stands at a distance is; what is near is negative. */
float blurAt(vec2 at) {
  float off = 1.0 - focus / metersAt(at);
  // The subject has a depth of its own, which stays sharp.
  return aperture * clamp(sign(off) * max(abs(off) - 0.2, 0.0) / 0.7, -1.0, 1.0);
}
`;

/** Half size: the picture out of focus, gathered over a disc. */
export const SOFT = /* glsl */ `
varying vec2 vUv;
uniform sampler2D source;
uniform vec2 radius;
${COLOR}
${LENS}
void main() {
  float here = blurAt(vUv);
  // What is near spreads over what is behind it: look as far as it could reach.
  float size = max(abs(here), 0.35 * aperture);
  vec3 sum = toLinear(texture2D(source, vUv).rgb);
  float total = 1.0;
  float turn = 0.0;
  for (int i = 1; i <= 24; i++) {
    turn += 2.39996323;
    float r = sqrt(float(i) / 24.0);
    vec2 at = vUv + vec2(cos(turn), sin(turn)) * r * size * radius;
    float there = blurAt(at);
    // A sharp thing does not bleed into the blur around it.
    float w = there < 0.0 || here > 0.0 ? smoothstep(0.0, 0.25, abs(there)) : 0.0;
    vec3 c = toLinear(texture2D(source, at).rgb);
    // Points of light open into discs.
    w *= 1.0 + 2.0 * smoothstep(0.6, 1.0, luma(c));
    sum += c * w;
    total += w;
  }
  gl_FragColor = vec4(toScreen(sum / total), 1.0);
}
`;

/** All of it together, and the film: colors, edges, grain. */
export const FINAL = /* glsl */ `
varying vec2 vUv;
uniform sampler2D source;
uniform sampler2D glow;
uniform float glowing;
uniform sampler2D shafts;
uniform vec3 shafting;
uniform vec3 shade;
uniform vec3 light;
uniform float contrast;
uniform float saturation;
uniform float vignette;
uniform float aspect;
uniform float grain;
uniform float seed;
${COLOR}
#ifdef USE_LENS
uniform sampler2D soft;
uniform mat4 toBefore;
uniform float shutter;
${LENS}
/** The path of a point across the frame while the shutter was open, as the camera moved. */
vec3 exposed() {
  vec3 c = texture2D(source, vUv).rgb;
  if (shutter <= 0.0) return c;
  vec4 clip = vec4(vec3(vUv, texture2D(depth, vUv).x) * 2.0 - 1.0, 1.0);
  vec4 was = toBefore * clip;
  vec2 path = (vUv - (was.xy / was.w * 0.5 + 0.5)) * shutter;
  path *= min(1.0, 0.022 / max(length(path), 1e-5));
  if (dot(path, path) < 4e-7) return c;
  float start = speckle(gl_FragCoord.xy + seed) - 0.5;
  for (int i = 1; i < 8; i++)
    c += texture2D(source, vUv + path * ((float(i) + start) / 8.0 - 0.5)).rgb;
  return c / 8.0;
}
#endif
void main() {
  #ifdef USE_LENS
  vec3 c = exposed();
  if (aperture > 0.0) {
    // Halfway to the sharpest of the neighbors: the edge of a sharp thing stays smooth.
    vec2 px = 1.0 / vec2(textureSize(depth, 0));
    float here = abs(blurAt(vUv));
    float sharpest = min(
      min(abs(blurAt(vUv + px * vec2(1.0, 0.0))), abs(blurAt(vUv - px * vec2(1.0, 0.0)))),
      min(abs(blurAt(vUv + px * vec2(0.0, 1.0))), abs(blurAt(vUv - px * vec2(0.0, 1.0)))));
    float share = smoothstep(0.04, 0.3, here) + smoothstep(0.04, 0.3, min(here, sharpest));
    c = mix(c, texture2D(soft, vUv).rgb, share * 0.5);
  }
  #else
  vec3 c = texture2D(source, vUv).rgb;
  #endif

  vec3 l = toLinear(c);
  vec3 added = texture2D(glow, vUv).rgb * glowing + texture2D(shafts, vUv).rgb * shafting;
  // Light over light tends to white and never passes it.
  c = toScreen(l + added * (1.0 - min(l, 1.0)));

  float y = clamp(luma(c), 0.0, 1.0);
  c += shade * (1.0 - y) * (1.0 - y) * smoothstep(0.0, 0.12, y) + light * y * y;
  c = mix(vec3(luma(c)), c, saturation);
  c = clamp(c, 0.0, 1.0);
  c = mix(c, c * c * (3.0 - 2.0 * c), contrast);

  vec2 off = (vUv - 0.5) * vec2(mix(1.0, aspect, 0.35), 1.0);
  c *= 1.0 - vignette * smoothstep(0.32, 0.95, length(off));

  // The grain also hides the steps of an 8 bit night sky.
  float n = speckle(gl_FragCoord.xy + seed) + speckle(gl_FragCoord.yx + seed * 1.7 + 19.0) - 1.0;
  c += n * (1.0 / 255.0 + grain * (1.0 - abs(2.0 * y - 1.0)));
  gl_FragColor = vec4(c, 1.0);
}
`;
