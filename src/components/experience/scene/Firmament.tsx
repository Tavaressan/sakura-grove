import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  AdditiveBlending,
  BufferAttribute,
  DoubleSide,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  MathUtils,
  ShaderMaterial,
  Vector2,
  Vector3,
  type Mesh,
} from "three";
import { seeded } from "./backdrop/relief";
import { drawnTurn } from "./dusk";
import { POLE, TRAIL } from "./skyTurn";
import { SKY_RADIUS } from "./starPlaces";

/** Pieces of a trail: enough for an arc of `TRAIL` degrees to look round. */
const PIECES = 10;

// The brightest stars around the south pole, by right ascension (hours), declination
// (degrees) and magnitude (J2000): the Southern Cross, its pointers and their neighbors.
// All the others are scattered.
const KNOWN = [
  [12.443, -63.1, 0.8], // Acrux
  [12.795, -59.69, 1.25], // Mimosa
  [12.519, -57.11, 1.6], // Gacrux
  [12.252, -58.75, 2.8], // Imai
  [12.356, -60.4, 3.6], // Ginan
  [14.66, -60.83, -0.3], // Alpha Centauri
  [14.064, -60.37, 0.6], // Hadar
  [6.399, -52.7, -0.7], // Canopus
  [1.629, -57.24, 0.5], // Achernar
  [9.22, -69.72, 1.7], // Miaplacidus
  [16.811, -69.03, 1.9], // Atria
  [20.427, -56.74, 1.9], // Peacock
  [22.137, -46.96, 1.7], // Alnair
] as const;
/** Right ascension (hours) that stands over the pole before the sky turns. */
const OVER_POLE = 7.4;

// Two axes around the pole: over it (toward the zenith), and to its west. `E1 x E2` is
// the pole, so the stars turn toward growing angles (skyTurn.ts).
const E1 = new Vector3(0, 1, 0)
  .addScaledVector(POLE, -POLE.y)
  .normalize();
const E2 = POLE.clone().cross(E1);

/** The middle plane of the Milky Way the sky paints (dusk.ts), before the turn. */
const MILKY = new Vector3(0.7, -0.42, 0.58).normalize();
const TINTS = [
  [0.80, 0.88, 1.0],
  [0.92, 0.95, 1.0],
  [1.0, 0.97, 0.90],
  [1.0, 0.86, 0.70],
] as const;

function starTrails(count: number) {
  const next = seeded(47);
  /** Distance from the pole and angle around it (radians), light (0..1), width. */
  const star: number[] = [];
  const tint: number[] = [];
  for (const [ascension, declination, magnitude] of KNOWN) {
    // Seen from the south, the right ascension grows against the turn.
    const around = -((ascension - OVER_POLE) / 24) * Math.PI * 2;
    const light = MathUtils.clamp(1.05 - 0.13 * magnitude, 0.55, 1);
    star.push((90 + declination) * MathUtils.DEG2RAD, around, light, 1.5 + light);
    tint.push(...TINTS[1]);
  }
  const at = new Vector3();
  while (star.length < count * 4) {
    const up = next() * 2 - 1;
    const a = next() * Math.PI * 2;
    const r = Math.sqrt(1 - up * up);
    at.set(Math.cos(a) * r, up, Math.sin(a) * r);
    // Denser toward the Milky Way.
    if (next() > 0.35 + 0.65 * Math.exp(-((at.dot(MILKY) * 4) ** 2))) continue;
    // Many faint ones, few bright ones.
    const light = 0.2 + 0.7 * next() ** 5;
    star.push(
      Math.acos(MathUtils.clamp(at.dot(POLE), -1, 1)),
      Math.atan2(at.dot(E2), at.dot(E1)),
      light,
      0.75 + 1.1 * light,
    );
    tint.push(...TINTS[Math.floor(next() * TINTS.length)]);
  }
  const geometry = new InstancedBufferGeometry();
  // x: along the trail, from the star back; y: the side; z: the round ends.
  const corners: number[] = [];
  const stops = [[0, 1], ...Array.from({ length: PIECES + 1 }, (_, i) => [i / PIECES, 0]), [1, -1]];
  for (const [along, end] of stops) corners.push(along, -1, end, along, 1, end);
  const index: number[] = [];
  for (let i = 0; i < stops.length - 1; i++)
    index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  geometry.setAttribute("position", new BufferAttribute(Float32Array.from(corners), 3));
  geometry.setIndex(index);
  geometry.setAttribute("star", new InstancedBufferAttribute(Float32Array.from(star), 4));
  geometry.setAttribute("tint", new InstancedBufferAttribute(Float32Array.from(tint), 3));
  geometry.instanceCount = star.length / 4;
  return geometry;
}

const trailMaterial = () =>
  new ShaderMaterial({
    uniforms: {
      pole: { value: POLE },
      e1: { value: E1 },
      e2: { value: E2 },
      angle: { value: 0 },
      trail: { value: 0 },
      light: { value: 0 },
      screen: { value: new Vector2(1, 1) },
      dpr: { value: 1 },
    },
    side: DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute vec4 star;
      attribute vec3 tint;
      uniform vec3 pole, e1, e2;
      uniform float angle, trail, light, dpr;
      uniform vec2 screen;
      varying vec2 vAcross;
      varying vec3 vLight;
      void main() {
        float a = star.y + angle - trail * position.x;
        float c = cos(a), s = sin(a);
        vec3 dir = cos(star.x) * pole + sin(star.x) * (c * e1 + s * e2);
        vec3 on = sin(star.x) * (c * e2 - s * e1);
        mat4 toClip = projectionMatrix * viewMatrix;
        gl_Position = toClip * vec4(cameraPosition + dir * ${(SKY_RADIUS * 1.04).toFixed(1)}, 1.0);
        // Which way it goes on the screen, for its width in pixels.
        vec4 step_ = toClip * vec4(on, 0.0);
        vec2 way = (step_.xy * gl_Position.w - gl_Position.xy * step_.w) * screen;
        way = length(way) > 1e-6 ? normalize(way) : vec2(1.0, 0.0);
        float wide = star.w * dpr * mix(1.0, 0.7, position.x);
        vec2 off = (vec2(-way.y, way.x) * position.y + way * position.z) * wide;
        gl_Position.xy += off / screen * 2.0 * gl_Position.w;
        vAcross = position.yz;
        // The trail is what the star was: it fades behind it. Low stars sink in the air.
        float tail = (1.0 - position.x) * (1.0 - position.x);
        vLight = tint * star.z * light * mix(tail, 1.0, 0.12 * (1.0 - position.x))
          * smoothstep(0.02, 0.22, dir.y);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vAcross;
      varying vec3 vLight;
      void main() {
        float d = length(vAcross);
        gl_FragColor = vec4(vLight * smoothstep(1.0, 0.25, d), 1.0);
        #include <colorspace_fragment>
      }
    `,
  });

/**
 * The stars of the time-lapse between the constellations and the sunrise: they turn
 * around the south celestial pole with the scroll (skyTurn.ts), drawing trails as long
 * as the sky is fast, as in a photograph of the whole night.
 */
export function Firmament({ stars }: { stars: number }) {
  const geometry = useMemo(() => starTrails(stars), [stars]);
  const material = useMemo(() => trailMaterial(), []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);
  const mesh = useRef<Mesh>(null);
  useFrame(({ gl }) => {
    if (!mesh.current) return;
    const { angle, speed, light } = drawnTurn();
    mesh.current.visible = light > 0;
    if (light === 0) return;
    const u = (mesh.current.material as ShaderMaterial).uniforms;
    u.angle.value = angle;
    // Squared: points while the camera climbs, trails once the sky is fast.
    u.trail.value = speed * speed * TRAIL * MathUtils.DEG2RAD;
    u.light.value = light;
    gl.getDrawingBufferSize(u.screen.value);
    u.dpr.value = gl.getPixelRatio();
  });
  return (
    <mesh
      ref={mesh}
      name="Firmament"
      geometry={geometry}
      material={material}
      visible={false}
      frustumCulled={false}
    />
  );
}
