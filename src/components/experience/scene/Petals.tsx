import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  BufferAttribute,
  DoubleSide,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  MeshStandardMaterial,
  Vector3,
} from "three";
import { drawnJourney } from "../camera/drawnJourney";
import { motionPaused } from "../runtime/motion";
import type { QualityProfile } from "../runtime/quality";
import { GUST_GLSL, petalPresence, WIND } from "./wind";

// The petals live in a box that follows the camera, so the density is the same in every
// view. Its center is AHEAD meters in front of the camera.
const BOX = new Vector3(10, 6, 10);
const AHEAD = 3.5;

const PETAL_GLSL = /* glsl */ `
attribute vec4 seed;
uniform vec3 boxCenter;
uniform vec3 boxSize;
uniform float presence;
uniform float petalSize;
mat3 aroundAxis(vec3 a, float r) {
  float s = sin(r), c = cos(r), k = 1.0 - c;
  return mat3(
    c + a.x * a.x * k, a.y * a.x * k + a.z * s, a.z * a.x * k - a.y * s,
    a.x * a.y * k - a.z * s, c + a.y * a.y * k, a.z * a.y * k + a.x * s,
    a.x * a.z * k + a.y * s, a.y * a.z * k - a.x * s, c + a.z * a.z * k);
}
`;

// Everything is a function of the wind's clock and the seed: when the clock holds, the
// petals hold.
const PLACE_GLSL = /* glsl */ `
  float t = windTime;
  vec3 start = seed.xyz * boxSize;
  // Drift: the integral of the slow part of gustAt, in phase with the starting point.
  float tp = t - dot(start.xz, windDir) / 2.5;
  float push = windStrength * (0.9 * t + 1.4 * (0.5 * tp - 0.81 * cos(tp * 0.37)));
  float fall = mix(0.32, 0.55, seed.w);
  vec3 p = start + vec3(windDir.x * push, -fall * t, windDir.y * push);
  p += vec3(sin(t * 1.7 + seed.x * 40.0), 0.0, cos(t * 1.3 + seed.y * 40.0)) * 0.12;
  // A petal that leaves the box comes back in on the other side, faded at the walls.
  vec3 lo = boxCenter - 0.5 * boxSize;
  p = lo + mod(p - lo, boxSize);
  vec3 edge = min(p - lo, lo + boxSize - p) / boxSize;
  float fade = smoothstep(0.0, 0.08, min(edge.x, min(edge.y, edge.z)));
  // Too close to the camera a petal would fill the screen: it shrinks to nothing first.
  float near = smoothstep(0.35, 0.9, distance(p, cameraPosition));
  float shown = step(fract(seed.w * 7.31), presence);
  float size = petalSize * (0.7 + 0.6 * fract(seed.z * 13.7)) * fade * near * shown;
  mat3 spin = aroundAxis(normalize(seed.xyz - 0.5 + 0.001), t * (1.5 + 2.0 * seed.w) + seed.x * 6.28);
`;

const uniforms = {
  ...WIND,
  boxCenter: { value: new Vector3() },
  boxSize: { value: BOX.clone() },
  presence: { value: 0 },
  petalSize: { value: 0.014 },
};

function petalMesh(count: number) {
  const geometry = new InstancedBufferGeometry();
  // The diamond of the fallen petals (petal() in build_grove.py), 2 long: at 0.014 it is
  // 2.8 cm, twice a real petal, which at real size is a speck at 4 m.
  geometry.setAttribute(
    "position",
    new BufferAttribute(
      new Float32Array([-1, 0, 0, 0, 0.2, -0.6, 1, 0, 0, 0, 0.12, 0.6]),
      3,
    ),
  );
  geometry.setAttribute(
    "normal",
    new BufferAttribute(
      new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]),
      3,
    ),
  );
  geometry.setIndex([0, 3, 2, 0, 2, 1]);
  const seeds = new Float32Array(count * 4);
  // Fixed seeds: every visit draws the same petals.
  let s = 157;
  const next = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  for (let i = 0; i < seeds.length; i++) seeds[i] = next();
  geometry.setAttribute("seed", new InstancedBufferAttribute(seeds, 4));
  geometry.instanceCount = count;

  const material = new MeshStandardMaterial({
    color: "#f6d3dd",
    roughness: 0.8,
    side: DoubleSide,
  });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("void main() {", `${GUST_GLSL}${PETAL_GLSL}\nvoid main() {`)
      .replace(
        "#include <beginnormal_vertex>",
        `${PLACE_GLSL}\n  vec3 objectNormal = spin * normal;`,
      )
      .replace(
        "#include <begin_vertex>",
        "vec3 transformed = p + spin * (position * size);",
      );
  };
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false; // the shader places them
  mesh.visible = false;
  return mesh;
}

const forward = new Vector3();

/**
 * Petals falling around the camera while he is near the cherry, carried by the wind
 * (wind.ts). One draw call, and none where there are no petals or motion is paused.
 */
export function Petals({ quality }: { quality: QualityProfile }) {
  const mesh = useMemo(() => petalMesh(quality.petals), [quality]);
  useEffect(
    () => () => {
      mesh.geometry.dispose();
      (mesh.material as MeshStandardMaterial).dispose();
    },
    [mesh],
  );
  const drawn = useRef<Mesh>(null);
  useFrame(({ camera }) => {
    if (!drawn.current) return;
    const presence = petalPresence(drawnJourney(), motionPaused());
    drawn.current.visible = presence > 0;
    if (presence === 0) return;
    uniforms.presence.value = presence;
    camera.getWorldDirection(forward);
    uniforms.boxCenter.value
      .copy(camera.position)
      .addScaledVector(forward, AHEAD);
  });
  return <primitive ref={drawn} object={mesh} />;
}
