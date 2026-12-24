import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  BufferAttribute,
  DoubleSide,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  ShaderMaterial,
  type Mesh,
} from "three";
import { drawnTimeOfDay } from "../dusk";
import { WIND } from "../wind";
import { AIR_GLSL, AIR_UNIFORMS } from "./air";
import { seeded } from "./relief";

/** Where each flock turns, over the far land: x, y, z, and the radius of its round (m). */
const FLOCKS = [
  { at: [34, 27, -118], round: 26, birds: 9 },
  { at: [22, 30, 108], round: 24, birds: 8 },
] as const;

function birds() {
  const next = seeded(61);
  const at: number[] = [];
  const seed: number[] = [];
  for (const { at: middle, round, birds } of FLOCKS)
    for (let i = 0; i < birds; i++) {
      at.push(...middle, round);
      // Behind the first, to each side; how high; and its own beat.
      const rank = Math.ceil(i / 2);
      seed.push(rank + next() * 0.5, (i % 2 ? 1 : -1) * rank * (0.8 + 0.3 * next()), next() * 2 - 1, next());
    }
  const geometry = new InstancedBufferGeometry();
  // Two bent wings; z is along the flight, x across, y tells how far out on the wing.
  geometry.setAttribute(
    "position",
    new BufferAttribute(
      new Float32Array([
        0, 0, 0.28, 0, 0, -0.3, 0.5, 0.5, 0.12, 1, 1, -0.22,
        -0.5, 0.5, 0.12, -1, 1, -0.22,
      ]),
      3,
    ),
  );
  geometry.setIndex([0, 1, 2, 2, 1, 3, 0, 4, 1, 4, 5, 1]);
  geometry.setAttribute("middle", new InstancedBufferAttribute(Float32Array.from(at), 4));
  geometry.setAttribute("seed", new InstancedBufferAttribute(Float32Array.from(seed), 4));
  geometry.instanceCount = at.length / 4;
  return geometry;
}

/** Birds far off, going round slowly over the woods by day. They hold when the wind does. */
export function Flock() {
  const geometry = useMemo(() => birds(), []);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: { ...AIR_UNIFORMS, windTime: WIND.windTime },
        side: DoubleSide,
        vertexShader: /* glsl */ `
          attribute vec4 middle;
          attribute vec4 seed;
          uniform float windTime;
          varying vec3 vPlace;
          void main() {
            float a = windTime * 0.055 + middle.x;
            vec3 ahead = vec3(-sin(a), 0.0, cos(a) * 0.55);
            vec3 p = middle.xyz + vec3(cos(a), 0.0, sin(a) * 0.55) * middle.w;
            ahead = normalize(ahead);
            vec3 side = vec3(ahead.z, 0.0, -ahead.x);
            p += -ahead * seed.x * 2.3 + side * seed.y * 2.1;
            p.y += seed.z * 1.1 + sin(windTime * 0.4 + seed.w * 6.28) * 0.5;
            // A few beats, then a glide.
            float glide = smoothstep(-0.2, 0.5, sin(windTime * 0.5 + seed.w * 6.28 + seed.x * 0.3));
            float beat = sin(windTime * 8.0 + seed.w * 6.28) * glide + 0.25 * (1.0 - glide);
            float out_ = position.y;
            p += side * position.x * 0.95 + ahead * position.z * 1.1;
            p.y += beat * out_ * (0.35 + 0.35 * out_);
            vPlace = p;
            gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          varying vec3 vPlace;
          ${AIR_GLSL}
          void main() {
            gl_FragColor = vec4(air(shadeColor * 0.16, vPlace, 0.22, 0.0), 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }
        `,
      }),
    [],
  );
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  // They roost at night.
  const flock = useRef<Mesh>(null);
  useFrame(() => {
    if (flock.current) flock.current.visible = drawnTimeOfDay() < 0.75;
  });
  return (
    <mesh
      ref={flock}
      name="Backdrop_Flock"
      geometry={geometry}
      material={material}
      frustumCulled={false}
    />
  );
}
