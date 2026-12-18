import { useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useRef } from "react";
import {
  Color,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  ShaderMaterial,
  type Object3D,
} from "three";
import { snapToWaypoint } from "../camera/interpolate";
import {
  readJourneyProgress,
  subscribeJourneyProgress,
} from "../scroll/journeyProgress";
import { GOLDEN_HOUR, starlight, timeOfDay } from "./timeOfDay";

/** A color at the afternoon, at the golden hour and at night. */
export type DayColors = readonly [Color, Color, Color];

export const dayColors = (afternoon: string, golden: string, night: string) =>
  [new Color(afternoon), new Color(golden), new Color(night)] as const;

/** A value keyed at the afternoon, the golden hour and the night, at a time of day. */
export const atTimeOfDay = (
  time: number,
  afternoon: number,
  golden: number,
  night: number,
) =>
  time <= GOLDEN_HOUR
    ? afternoon + (golden - afternoon) * (time / GOLDEN_HOUR)
    : golden + (night - golden) * ((time - GOLDEN_HOUR) / (1 - GOLDEN_HOUR));

/** Writes into `out` the color of `colors` at a time of day. */
export function mixDay(out: Color, colors: DayColors, time: number) {
  const [a, g, n] = colors;
  return out.setRGB(
    atTimeOfDay(time, a.r, g.r, n.r),
    atTimeOfDay(time, a.g, g.g, n.g),
    atTimeOfDay(time, a.b, g.b, n.b),
  );
}

// The sky: as painted in the afternoon (its vertex colors); a warm gradient at the
// golden hour, with the painted clouds still in it; a dark gradient at night. The
// low colors meet the haze (Haze.tsx), so the far trees blend into the sky.
const SKY = new ShaderMaterial({
  vertexColors: true,
  uniforms: {
    diffuse: { value: new Color(1, 1, 1) },
    time: { value: 0 },
    golden: { value: GOLDEN_HOUR },
    goldenLow: { value: new Color("#f4a46c") },
    goldenHigh: { value: new Color("#7a7aa8") },
    nightLow: { value: new Color("#18213a") },
    nightHigh: { value: new Color("#03060f") },
  },
  vertexShader: /* glsl */ `
    varying vec3 vColor;
    varying float vHeight;
    void main() {
      vColor = vec3(color);
      vHeight = normalize(position).y;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform vec3 diffuse;
    uniform float time;
    uniform float golden;
    uniform vec3 goldenLow;
    uniform vec3 goldenHigh;
    uniform vec3 nightLow;
    uniform vec3 nightHigh;
    varying vec3 vColor;
    varying float vHeight;
    void main() {
      float h = clamp(vHeight, 0.0, 1.0);
      vec3 painted = diffuse * vColor;
      // The clouds are the bright parts of the painted sky: they keep their light.
      float cloud = smoothstep(0.35, 0.8, dot(painted, vec3(0.2126, 0.7152, 0.0722)));
      vec3 warm = mix(goldenLow, goldenHigh, smoothstep(0.0, 0.5, h));
      warm = mix(warm, goldenLow * 1.15, cloud * 0.6);
      vec3 dark = mix(nightLow, nightHigh, smoothstep(0.0, 0.45, h));
      vec3 sky = time < golden
        ? mix(painted, warm, time / golden)
        : mix(warm, dark, (time - golden) / (1.0 - golden));
      gl_FragColor = vec4(sky, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
});

// The far hills are painted with their own haze; the lake is lit, and takes the color
// of the sky over it.
const HILLS = dayColors("#ffffff", "#e9a988", "#1f2944");
const WATER = dayColors("#ffffff", "#d8c4e0", "#2c3c6a");

/** The light of the grove (Daylight.tsx): afternoon (ENV-003), golden hour and moonlight. */
export const LIGHT = {
  sky: dayColors("#e4edf5", "#ffcf9e", "#5a6c9e"),
  ground: dayColors("#c4ac7c", "#8c5a44", "#141a2a"),
  sun: dayColors("#ffe6bd", "#ffa45c", "#a9bce8"),
  skyIntensity: [2.3, 1.9, 0.55],
  sunIntensity: [2.7, 2.4, 0.4],
} as const;

let drawnStarlight = 0;

/** The time of day the sky was last drawn with. */
export const drawnTimeOfDay = (): number => SKY.uniforms.time.value;

/** How far the stars had come out when the sky was last drawn (0..1). */
export const drawnStars = (): number => drawnStarlight;

/** The material of a named mesh of the model, if it is of the given kind. */
function materialOf<T>(
  scene: Object3D,
  name: string,
  kind: abstract new (...args: never[]) => T,
): T | null {
  const mesh = scene.getObjectByName(name);
  return mesh instanceof Mesh && mesh.material instanceof kind
    ? mesh.material
    : null;
}

/**
 * Gives the environment the time of day of the journey: the sky, the far hills and the
 * lake. Lights and haze read it from `drawnTimeOfDay` (Daylight.tsx, Haze.tsx). At 0
 * everything looks as painted.
 */
export function useDusk(scene: Object3D) {
  const progress = useRef(0);
  const reduced = useRef(false);
  const tinted = useRef<{ hills: Color | null; water: Color | null }>({
    hills: null,
    water: null,
  });

  useLayoutEffect(() => {
    const sky = scene.getObjectByName("Horizon_Sky");
    const painted = materialOf(scene, "Horizon_Sky", MeshBasicMaterial);
    // The hills share the painted material of the sky, which the sky leaves to them.
    const hills = materialOf(scene, "Horizon_Hills", MeshBasicMaterial);
    const water = materialOf(scene, "Lake_Water", MeshStandardMaterial);
    const colors = { hills: hills?.color.clone(), water: water?.color.clone() };
    if (sky instanceof Mesh && painted) {
      SKY.uniforms.diffuse.value.copy(painted.color);
      sky.material = SKY;
    }
    tinted.current = { hills: hills?.color ?? null, water: water?.color ?? null };
    // The model is cached: leave it as it was loaded.
    return () => {
      if (sky instanceof Mesh && painted) sky.material = painted;
      if (colors.hills) hills?.color.copy(colors.hills);
      if (colors.water) water?.color.copy(colors.water);
      tinted.current = { hills: null, water: null };
    };
  }, [scene]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => {
      reduced.current = mq.matches;
    };
    onChange();
    mq.addEventListener("change", onChange);
    progress.current = readJourneyProgress();
    const unsubscribe = subscribeJourneyProgress((p) => {
      progress.current = p;
    });
    return () => {
      mq.removeEventListener("change", onChange);
      unsubscribe();
    };
  }, []);

  // Before the other frame callbacks (a negative priority does not take over the
  // render), so the lights and the haze read this frame's time.
  useFrame(() => {
    // Reduced motion: no change of light on the way, as the camera does not travel.
    const p = reduced.current
      ? snapToWaypoint(progress.current)
      : progress.current;
    const time = timeOfDay(p);
    SKY.uniforms.time.value = time;
    drawnStarlight = starlight(p);
    const { hills, water } = tinted.current;
    if (hills) mixDay(hills, HILLS, time);
    if (water) mixDay(water, WATER, time);
  }, -1);
}
