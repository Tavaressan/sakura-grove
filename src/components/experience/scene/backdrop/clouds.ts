// The clouds, painted once into a texture when the scene starts: the whole sky, by bearing
// (across, all the way around) and height (up, squared, so the horizon gets most of it).
// Red is how much cloud, green how lit it is, blue the thin high veil. The sky's shader
// (dusk.ts) gives them the colors of the time of day.
import {
  BufferAttribute,
  type BufferGeometry,
  DoubleSide,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LinearFilter,
  Mesh,
  NormalBlending,
  OrthographicCamera,
  PlaneGeometry,
  RepeatWrapping,
  Scene,
  ShaderMaterial,
  WebGLRenderTarget,
  type WebGLRenderer,
} from "three";
import { seeded } from "./relief";

const veilShader = /* glsl */ `
varying vec2 vUv;
vec3 hash3(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.xxy + p.yxx) * p.zyx);
}
float vnoise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float n = 0.0;
  for (int k = 0; k < 8; k++) {
    vec3 o = vec3(k & 1, (k >> 1) & 1, (k >> 2) & 1);
    vec3 w = mix(1.0 - f, f, o);
    n += hash3(i + o).x * w.x * w.y * w.z;
  }
  return n;
}
float fbm(vec3 p, int octaves) {
  float s = 0.0, a = 0.5, t = 0.0;
  for (int o = 0; o < octaves; o++) {
    s += a * vnoise(p); t += a; a *= 0.5;
    p = p.yzx * 2.03 + vec3(11.7, 5.3, 19.1);
  }
  return s / t;
}
void main() {
  float az = vUv.x * 6.28318530718;
  float el = vUv.y * vUv.y * 1.5708;
  // A thin veil combed by the wind.
  vec3 dir = vec3(cos(az) * cos(el), sin(el), sin(az) * cos(el));
  vec2 roof = dir.xz / (dir.y + 0.16);
  float w = fbm(vec3(roof * 0.9, 3.0), 3);
  float veil = fbm(vec3(roof.x * 0.55 + roof.y * 0.3 + w * 0.8, roof.y * 2.6 - roof.x * 0.9 + w, 8.0), 5);
  veil = smoothstep(0.5, 0.82, veil) * smoothstep(0.1, 0.45, el) * (0.5 + 0.5 * w);
  gl_FragColor = vec4(0.0, 1.0, veil, 1.0);
}
`;

const vertexShader = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

/** A heap of cloud: the bearing and the elevation of its base, its width and height (degrees). */
type Heap = readonly [bearing: number, base: number, width: number, height: number];

// Beside the views, never over the sun: it sets at −171° and rises at −7° (sunset.ts).
export const HEAPS: readonly Heap[] = [
  // The lake: the opening and the dusk.
  [168, 4.5, 21, 9.5], [181, 3.6, 8, 2.6], [205, 4, 17, 8], [152, 8, 16, 7], [220, 3.5, 20, 11], [193, 14.5, 7, 1.5],
  // The Horizon.
  [33, 7, 15, 9.5], [44, 6, 16, 13], [4, 5.4, 10, 4.2], [8, 14.5, 6, 1.4], [-21, 4, 16, 8], [-38, 5, 20, 12], [-5, 13, 7, 1.5],
  // The rest of the sky.
  [62, 4, 24, 12], [90, 5, 18, 8], [118, 4, 22, 11], [136, 5, 12, 5], [245, 4, 24, 12], [272, 5, 18, 8], [300, 4, 22, 12],
];

const puffVertex = /* glsl */ `
attribute vec4 puff; // bearing and elevation of the middle, radius (degrees), seed
attribute float low; // how near the base of its heap (1 at the base)
varying vec2 vP;
varying vec2 vSeed;
void main() {
  vP = position.xy * 1.35;
  vSeed = vec2(puff.w, low);
  vec2 deg = puff.xy + vec2(position.x * 1.12, position.y) * 1.35 * puff.z;
  // The azimuth of the texture runs from +X toward +Z: the other way round.
  float u = fract((90.0 - puff.x) / 360.0) + (puff.x - deg.x) / 360.0 + shift;
  float v = sqrt(max(deg.y, 0.0) / 90.0);
  gl_Position = vec4(u * 2.0 - 1.0, v * 2.0 - 1.0, 0.0, 1.0);
}
`;

const puffFragment = /* glsl */ `
varying vec2 vP;
varying vec2 vSeed;
NOISE
// Smaller billows on a billow: round tops with creases between them.
float curls(vec3 p) {
  float n = 0.0, a = 0.55;
  for (int o = 0; o < 4; o++) {
    n += a * (1.0 - abs(2.0 * vnoise(p) - 1.0));
    a *= 0.5; p = p * 2.1 + 5.7;
  }
  return n;
}
void main() {
  vec3 at = vec3(vP * 1.7, vSeed.x * 37.0);
  float c = curls(at);
  float r = length(vP) + (0.5 - c) * 0.42;
  float a = smoothstep(1.0, 0.90, r);
  // The base dissolves instead of ending in a line.
  a *= mix(1.0, smoothstep(-1.0, 0.25, vP.y), vSeed.y);
  if (a < 0.004) discard;
  // Lit as a ball with curls on it, from the upper left.
  float e = 0.09;
  vec2 bump = vec2(curls(at + vec3(e, 0.0, 0.0)) - c, curls(at + vec3(0.0, e, 0.0)) - c) / e;
  vec3 n = normalize(vec3(vP - bump * 0.30, sqrt(max(1.0 - r * r, 0.0)) + 0.35));
  float light = dot(n, normalize(vec3(-0.50, 0.78, 0.36)));
  light = smoothstep(-0.25, 0.95, light);
  light *= mix(1.0, 0.45, vSeed.y);
  gl_FragColor = vec4(1.0, light, 0.0, a);
}
`;

/** The billows the heaps are piled from, those behind first. */
function pile() {
  const next = seeded(91);
  const puffs: number[] = [];
  const low: number[] = [];
  for (const [bearing, base, width, height] of HEAPS) {
    const count = Math.round(16 + width * height * 0.22);
    // Two or three towers of uneven height.
    const lean = next() * 0.5 - 0.25;
    const second = lean + (lean > 0 ? -1 : 1) * (0.4 + 0.3 * next());
    const top = (s: number) =>
      Math.max(
        Math.exp(-(((s - lean) / 0.3) ** 2)),
        0.62 * Math.exp(-(((s - second) / 0.28) ** 2)),
        0.3 * (1 - s * s),
      );
    const list = Array.from({ length: count }, () => {
      const s = next() * 2 - 1;
      const up = next() ** 0.8 * top(s);
      const big = (0.34 - 0.16 * up) * (0.7 + 0.6 * next()) * (1 - 0.45 * s * s);
      return { s, up, r: Math.max(0.6, big * Math.min(height, width * 0.45)) };
    }).sort((a, b) => b.up - a.up);
    for (const { s, up, r } of list) {
      puffs.push(bearing + (s * width) / 2, base + up * height + r * 0.25, r, next());
      low.push(Math.max(0, 1 - up * 2.6));
    }
  }
  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute(
    "position",
    new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3),
  );
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  geometry.setAttribute("puff", new InstancedBufferAttribute(Float32Array.from(puffs), 4));
  geometry.setAttribute("low", new InstancedBufferAttribute(Float32Array.from(low), 1));
  geometry.instanceCount = low.length;
  return geometry;
}

/** Paints the clouds. Call again if the context was lost: a target does not come back. */
export function paintClouds(
  gl: WebGLRenderer,
  target: WebGLRenderTarget,
): void {
  const veil = new ShaderMaterial({
    vertexShader,
    fragmentShader: veilShader,
    depthTest: false,
    depthWrite: false,
  });
  const noise = veilShader.slice(veilShader.indexOf("vec3 hash3"), veilShader.indexOf("float fbm"));
  const heaps = new ShaderMaterial({
    vertexShader: `uniform float shift;\n${puffVertex}`,
    fragmentShader: puffFragment.replace("NOISE", noise),
    uniforms: { shift: { value: 0 } },
    // Covers what is behind: the light and the veil too.
    transparent: true,
    blending: NormalBlending,
    side: DoubleSide,
    depthTest: false,
    depthWrite: false,
  });
  const plane = new PlaneGeometry(2, 2);
  const puffs = pile();
  const scene = new Scene();
  const camera = new OrthographicCamera();
  const quad = new Mesh<BufferGeometry, ShaderMaterial>(plane, veil);
  quad.frustumCulled = false;
  scene.add(quad);
  const before = gl.getRenderTarget();
  const autoClear = gl.autoClear;
  gl.autoClear = false;
  gl.setRenderTarget(target);
  gl.render(scene, camera);
  quad.geometry = puffs;
  quad.material = heaps;
  // Again on each side, for the heaps across the seam.
  for (const shift of [0, 1, -1]) {
    heaps.uniforms.shift.value = shift;
    gl.render(scene, camera);
  }
  gl.setRenderTarget(before);
  gl.autoClear = autoClear;
  for (const made of [plane, puffs, veil, heaps]) made.dispose();
}

export const cloudTarget = (width: number) => {
  const target = new WebGLRenderTarget(width, width / 4, {
    depthBuffer: false,
    generateMipmaps: false,
    minFilter: LinearFilter,
    magFilter: LinearFilter,
  });
  target.texture.wrapS = RepeatWrapping;
  return target;
};
