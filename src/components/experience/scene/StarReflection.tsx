import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  ShaderMaterial,
  type Points,
  type Texture,
  type Vector3,
} from "three";
import { NARROW_ASPECT } from "../camera/waypoints";
import { motionPaused } from "../runtime/motion";
import type { QualityProfile } from "../runtime/quality";
import { drawnStars } from "./dusk";
import { LAKE_LEVEL } from "./layout";
import { followStar, stillEcho, wobbles } from "./reflection";
import { SKY_RADIUS } from "./starPlaces";
import { useCompiled } from "./useCompiled";

/**
 * How deep under the water a star is mirrored, as a share of how high above it the star
 * is. A true mirror (1) puts the tool stars' reflections behind the rise at
 * #constellations; squashed toward the surface they land on the open water. An upright
 * screen frames more sky over less water (camera/waypoints.ts, `narrow`).
 */
const SQUASH = { wide: 0.55, upright: 0.3 };
/** Brightness of a reflection at rest, against its lit tool's (1). */
const REST = 0.6;
/** Sideways sway of a reflection, as a share of half the screen's width. */
const WOBBLE = 0.004;
/** Just over the water, so the surface does not hide a reflection. */
const SURFACE = LAKE_LEVEL + 0.05;

export type ReflectedStar = {
  slug: string;
  /** Para onde a estrela fica no céu. */
  direction: Vector3;
  /** World size of its star's glow. */
  size: number;
  tint: Color;
};

/**
 * One point per star, drawn where the lake shows its mirror image: on the water, on the
 * way from the camera to the image. The ground, the trees and the rise hide what falls
 * behind them, so no mask is needed. Tool stars are sized like their glow; background
 * stars are dots of a fixed size in px.
 */
const vertexShader = /* glsl */ `
  uniform float level;
  uniform float squash;
  uniform float surface;
  uniform float time;
  uniform float wobble;
  uniform float pixels;
  uniform float dpr;
  uniform float rest;
  uniform vec3 bright;
  attribute vec3 tint;
  attribute float size;
  attribute float dot;
  attribute float glow;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    // Every star is above the water, so its image is below the camera. The sky goes with it.
    vec3 star = cameraPosition + position * ${SKY_RADIUS.toFixed(1)};
    vec3 image = vec3(star.x, level - (star.y - level) * squash, star.z);
    vec3 toImage = image - cameraPosition;
    vec3 onWater = cameraPosition
      + toImage * ((surface - cameraPosition.y) / toImage.y);
    gl_Position = projectionMatrix * viewMatrix * vec4(onWater, 1.0);
    // Each reflection sways on its own beat.
    float beat = time * 1.7 + position.x * 77.0 + position.y * 48.0;
    gl_Position.x += wobble * gl_Position.w * sin(beat);
    float grow = 1.0 + 0.6 * glow;
    gl_PointSize = max(
      dot * dpr,
      size * grow * projectionMatrix[1][1] * pixels / ${SKY_RADIUS.toFixed(1)}
    );
    vColor = mix(tint, bright, glow);
    vAlpha = mix(rest, 1.0, glow) * (0.85 + 0.15 * sin(beat * 1.3 + 1.0));
  }
`;

const fragmentShader = /* glsl */ `
  uniform sampler2D map;
  uniform float opacity;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    // Narrower than tall, as a light on rippled water is.
    vec2 uv = vec2(0.5 + (gl_PointCoord.x - 0.5) * 2.0, gl_PointCoord.y);
    gl_FragColor = vec4(vColor, texture2D(map, uv).a * vAlpha * opacity);
    #include <colorspace_fragment>
  }
`;

/** The tool stars first, then the background ones (their dots in px). */
function reflectionGeometry(
  stars: readonly ReflectedStar[],
  background: BufferGeometry,
  dotSize: number,
) {
  const directions = background.getAttribute("position");
  const colors = background.getAttribute("color");
  const count = stars.length + directions.count;
  const positions = new Float32Array(count * 3);
  const tints = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const dots = new Float32Array(count);
  stars.forEach((star, i) => {
    star.direction.toArray(positions, i * 3);
    star.tint.toArray(tints, i * 3);
    sizes[i] = star.size;
  });
  positions.set(directions.array, stars.length * 3);
  tints.set(colors.array, stars.length * 3);
  dots.fill(dotSize, stars.length);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("tint", new Float32BufferAttribute(tints, 3));
  geometry.setAttribute("size", new Float32BufferAttribute(sizes, 1));
  geometry.setAttribute("dot", new Float32BufferAttribute(dots, 1));
  geometry.setAttribute(
    "glow",
    new Float32BufferAttribute(new Float32Array(count), 1),
  );
  return geometry;
}

/**
 * The stars mirrored in the lake, an approximation of the stars only, never a
 * reflection of the scene (blueprint, Lake reflection). A tool's reflection brightens
 * a moment after its star (scene/reflection.ts). One draw call.
 */
export function StarReflection({
  stars,
  background,
  dotSize,
  bright,
  map,
  quality,
}: {
  stars: readonly ReflectedStar[];
  /** As outras estrelas: para onde ficam, e a cor de cada uma. */
  background: BufferGeometry;
  /** Size of a background star, px. */
  dotSize: number;
  /** Color of a lit tool's star. */
  bright: Color;
  /** The glow of a star. */
  map: Texture;
  quality: QualityProfile;
}) {
  const geometry = useMemo(
    () => reflectionGeometry(stars, background, dotSize),
    [stars, background, dotSize],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  const echoes = useMemo(() => stars.map(() => stillEcho()), [stars]);

  const material = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: {
          map: { value: map },
          level: { value: LAKE_LEVEL },
          squash: { value: SQUASH.wide },
          surface: { value: SURFACE },
          time: { value: 0 },
          wobble: { value: WOBBLE },
          pixels: { value: 1 },
          dpr: { value: 1 },
          rest: { value: REST },
          bright: { value: bright },
          opacity: { value: 0 },
        },
        vertexShader,
        fragmentShader,
        blending: AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
    [map, bright],
  );
  useEffect(() => () => material.dispose(), [material]);

  const points = useRef<Points>(null);
  useCompiled(points, material);
  useFrame(({ size, viewport }, delta) => {
    const drawn = points.current;
    if (!drawn) return;
    const out = drawnStars();
    drawn.visible = out > 0;
    const u = (drawn.material as ShaderMaterial).uniforms;
    u.opacity.value = out;
    u.pixels.value = (size.height * viewport.dpr) / 2;
    u.dpr.value = viewport.dpr;
    u.squash.value =
      size.width / size.height < NARROW_ASPECT ? SQUASH.upright : SQUASH.wide;
    // Still, each reflection keeps its place, slightly off the true one.
    if (wobbles(quality, motionPaused())) u.time.value += delta;

    const glow = drawn.geometry.getAttribute("glow");
    let changed = false;
    for (let i = 0; i < echoes.length; i++) {
      const before = echoes[i].glow;
      const now = followStar(echoes[i], stars[i].slug, delta);
      if (now === before) continue;
      glow.setX(i, now);
      changed = true;
    }
    if (changed) glow.needsUpdate = true;
  });

  return (
    <points
      ref={points}
      geometry={geometry}
      material={material}
      visible={false}
      // The shader moves each point from the sky onto the water.
      frustumCulled={false}
    />
  );
}
