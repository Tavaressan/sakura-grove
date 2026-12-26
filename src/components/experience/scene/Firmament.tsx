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
  type Mesh,
} from "three";
import { drawnTurn } from "./dusk";
import { aroundPole, POLE, TO_WEST, TO_ZENITH, TRAIL } from "./skyTurn";
import { catalogStars, prominence, starColor } from "./starCatalog";
import { SKY_RADIUS } from "./starPlaces";
import { useCompiled } from "./useCompiled";

/** Pieces of a trail: enough for an arc of `TRAIL` degrees to look round. */
const PIECES = 10;

/** Uma estrela do catálogo por instância: as `count` mais brilhantes. */
function starTrails(count: number) {
  /** Distance from the pole and angle around it (radians), light, half its width (px). */
  const star: number[] = [];
  const tint: number[] = [];
  for (const { ra, dec, magnitude, color } of catalogStars().slice(0, count)) {
    const shows = prominence(magnitude);
    star.push(
      (90 + dec) * MathUtils.DEG2RAD,
      aroundPole(ra),
      0.14 + 1.25 * shows ** 1.2,
      // Nunca menos de 3,6 px de ponta a ponta: menor que isso o ponto serrilha.
      1.8 + 2 * shows ** 1.3,
    );
    tint.push(...starColor(color));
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
      e1: { value: TO_ZENITH },
      e2: { value: TO_WEST },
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
        // A still star is a whole point, both its ends lit alike: only a trail longer than
        // the point tapers and fades.
        float moved = smoothstep(0.0, 0.008, trail * sin(star.x));
        float wide = star.w * dpr * mix(1.0, 0.7, position.x * moved);
        vec2 off = (vec2(-way.y, way.x) * position.y + way * position.z) * wide;
        gl_Position.xy += off / screen * 2.0 * gl_Position.w;
        vAcross = position.yz;
        // The trail is what the star was: it fades behind it. Low stars sink in the air.
        float tail = (1.0 - position.x) * (1.0 - position.x);
        float faded = mix(tail, 1.0, 0.12 * (1.0 - position.x));
        vLight = tint * star.z * light * mix(1.0, faded, moved)
          * smoothstep(0.02, 0.22, dir.y);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vAcross;
      varying vec3 vLight;
      void main() {
        // A round, soft point: a Gaussian that ends at the edge of the quad.
        float d = min(dot(vAcross, vAcross), 1.0);
        gl_FragColor = vec4(vLight * exp(-2.4 * d) * (1.0 - d), 1.0);
        #include <colorspace_fragment>
      }
    `,
  });

/**
 * O firmamento de São Paulo: as estrelas do Bright Star Catalogue onde estão no céu
 * (skyTurn.ts), com o brilho da sua magnitude e a sua cor. Paradas em #constellations, entre
 * a noite e o amanhecer elas giram em volta do polo sul celeste com o scroll, com rastros tão
 * longos quanto o céu é rápido, como numa fotografia da noite inteira.
 */
export function Firmament({ stars }: { stars: number }) {
  const geometry = useMemo(() => starTrails(stars), [stars]);
  const material = useMemo(() => trailMaterial(), []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);
  const mesh = useRef<Mesh>(null);
  useCompiled(mesh, material);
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
