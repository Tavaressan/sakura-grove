import { useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useRef } from "react";
import {
  Color,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  ShaderMaterial,
  Vector3,
  type Material,
  type Object3D,
} from "three";
import { snapToWaypoint } from "../camera/interpolate";
import { motionPaused } from "../runtime/motion";
import {
  readJourneyProgress,
  subscribeJourneyProgress,
} from "../scroll/journeyProgress";
import { dawnSunAt, duskShaders, sunAt, type Sun } from "./sunset";
import { dawnAt, GOLDEN_HOUR, skyStarlight, skyTimeOfDay } from "./timeOfDay";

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
const SKY_SHADER = {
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
};

const SKY = new ShaderMaterial(SKY_SHADER);

// The sky of the sunset (sunset.ts), drawn only at the dusk: today's shader, sharing its
// uniforms, with the sun's disc and the glow around it added before the tone mapping.
const SKY_SUNSET = new ShaderMaterial({
  ...SKY_SHADER,
  uniforms: {
    ...SKY_SHADER.uniforms,
    sunDir: { value: new Vector3(0, 1, 0) },
    sunDisc: { value: 0 },
    sunGlow: { value: 0 },
  },
  vertexShader: SKY_SHADER.vertexShader
    .replace(
      "varying float vHeight;",
      "varying float vHeight;\n    varying vec3 vDir;",
    )
    .replace(
      "gl_Position =",
      "vDir = (modelMatrix * vec4(position, 1.0)).xyz - cameraPosition;\n      gl_Position =",
    ),
  fragmentShader: SKY_SHADER.fragmentShader
    .replace(
      "varying float vHeight;",
      `varying float vHeight;
    varying vec3 vDir;
    uniform vec3 sunDir;
    uniform float sunDisc;
    uniform float sunGlow;`,
    )
    .replace(
      "gl_FragColor = vec4(sky, 1.0);",
      `vec3 d = normalize(vDir);
      float c = dot(d, sunDir);
      // A disc of 1.3 degrees, brighter than white before the tone mapping.
      float disc = smoothstep(0.99970, 0.99978, c);
      float g = max(c, 0.0);
      vec3 halo = vec3(1.0, 0.72, 0.42) * (pow(g, 900.0) * 0.8 + pow(g, 90.0) * 0.55)
        + vec3(1.0, 0.55, 0.3) * pow(g, 8.0) * 0.35;
      // Along the horizon on the sun's side, warmer and brighter.
      float side = pow(max(dot(normalize(d.xz + 1e-5), normalize(sunDir.xz + 1e-5)), 0.0), 3.0);
      halo += vec3(1.0, 0.5, 0.25) * side * exp(-max(d.y, 0.0) * 9.0) * 0.3;
      sky += halo * sunGlow + vec3(3.4, 2.2, 1.0) * disc * sunDisc;
      gl_FragColor = vec4(sky, 1.0);`,
    ),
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
  skyIntensity: [2.3, 1.9, 1.1],
  sunIntensity: [2.7, 2.4, 1.2],
} as const;

let drawnStarlight = 0;
let drawnDawnLight = 0;

const SUN: Sun = {
  x: 0,
  y: 1,
  z: 0,
  elevation: 90,
  toSun: 0,
  light: 1,
  disc: 0,
  glow: 0,
};

/** Where the sun was when the sky was last drawn (sunset.ts). */
export const drawnSun = (): Sun => SUN;

// The sun's path on the lake, for the copy of the water drawn at the dusk. Ripples tilt
// the surface, so the reflection breaks up into a column of glints under the sun.
const WATER_SUN = {
  sunDir: { value: new Vector3(0, 1, 0) },
  sunWater: { value: 0 },
  sunColor: { value: new Color("#ffb36b") },
  sunTime: { value: 0 },
  directSpecular: { value: 1 },
};

/** A copy of the lit water with the sun's path on it; the loaded material is left as it is. */
function withSunPath(water: MeshStandardMaterial) {
  const material = water.clone();
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, WATER_SUN);
    shader.vertexShader = shader.vertexShader
      .replace("void main() {", "varying vec3 vSunWorld;\nvoid main() {")
      .replace(
        "#include <project_vertex>",
        "#include <project_vertex>\n  vSunWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "void main() {",
        `varying vec3 vSunWorld;
uniform vec3 sunDir;
uniform float sunWater;
uniform vec3 sunColor;
uniform float sunTime;
uniform float directSpecular;
void main() {`,
      )
      .replace(
        "#include <aomap_fragment>",
        "#include <aomap_fragment>\n  reflectedLight.directSpecular *= directSpecular;",
      )
      .replace(
        "#include <opaque_fragment>",
        `{
    vec3 V = normalize(cameraPosition - vSunWorld);
    vec2 q = vSunWorld.xz;
    float t = sunTime;
    vec2 slope = vec2(
      sin(q.x * 1.7 + q.y * 0.4 + t * 1.1) * 0.5 + sin(q.x * 4.3 - q.y * 1.3 + t * 1.9) * 0.3
        + sin(q.x * 9.1 + q.y * 2.7 - t * 2.6) * 0.2,
      sin(q.y * 2.9 + q.x * 0.7 + t * 0.9) * 0.5 + sin(q.y * 6.1 - q.x * 1.9 - t * 1.7) * 0.3
        + sin(q.y * 12.3 + q.x * 3.1 + t * 2.3) * 0.2);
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

type Swapped = { mesh: Mesh; today: Material; sunset: Material };

/** Gives each mesh the sunset's material at the dusk, and today's outside it. */
function swap(meshes: readonly Swapped[], dusk: boolean) {
  for (const { mesh, today, sunset } of meshes)
    mesh.material = dusk ? sunset : today;
}

/** The time of day the sky was last drawn with. */
export const drawnTimeOfDay = (): number => SKY.uniforms.time.value;

/** How far the stars had come out when the sky was last drawn (0..1). */
export const drawnStars = (): number => drawnStarlight;

/** How far the dawn had come when the sky was last drawn (0..1, timeOfDay.ts). */
export const drawnDawn = (): number => drawnDawnLight;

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
  const tinted = useRef<{
    hills: Color | null;
    water: Color | null;
    sunWater: Color | null;
  }>({ hills: null, water: null, sunWater: null });
  // The meshes whose material is swapped for the sunset's at the dusk, and back.
  const swapped = useRef<Swapped[]>([]);

  useLayoutEffect(() => {
    const sky = scene.getObjectByName("Horizon_Sky");
    const painted = materialOf(scene, "Horizon_Sky", MeshBasicMaterial);
    // The hills share the painted material of the sky, which the sky leaves to them.
    const hills = materialOf(scene, "Horizon_Hills", MeshBasicMaterial);
    const lake = scene.getObjectByName("Lake_Water");
    const water = materialOf(scene, "Lake_Water", MeshStandardMaterial);
    const colors = { hills: hills?.color.clone(), water: water?.color.clone() };
    const sunPath = water ? withSunPath(water) : null;
    if (sky instanceof Mesh && painted) {
      SKY.uniforms.diffuse.value.copy(painted.color);
      sky.material = SKY;
      swapped.current.push({ mesh: sky, today: SKY, sunset: SKY_SUNSET });
    }
    if (lake instanceof Mesh && water && sunPath)
      swapped.current.push({ mesh: lake, today: water, sunset: sunPath });
    tinted.current = {
      hills: hills?.color ?? null,
      water: water?.color ?? null,
      sunWater: sunPath?.color ?? null,
    };
    // The model is cached: leave it as it was loaded.
    return () => {
      if (sky instanceof Mesh && painted) sky.material = painted;
      if (lake instanceof Mesh && water) lake.material = water;
      sunPath?.dispose();
      swapped.current = [];
      if (colors.hills) hills?.color.copy(colors.hills);
      if (colors.water) water?.color.copy(colors.water);
      tinted.current = { hills: null, water: null, sunWater: null };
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
  useFrame((_, delta) => {
    // Reduced motion: no change of light on the way, as the camera does not travel.
    const p = reduced.current
      ? snapToWaypoint(progress.current)
      : progress.current;
    const time = skyTimeOfDay(p);
    SKY.uniforms.time.value = time;
    drawnStarlight = skyStarlight(p);
    drawnDawnLight = dawnAt(p);
    const { hills, water, sunWater } = tinted.current;
    if (hills) mixDay(hills, HILLS, time);
    if (water) mixDay(water, WATER, time);
    if (sunWater) mixDay(sunWater, WATER, time);

    dawnSunAt(p, sunAt(p, SUN));
    // Only the dusk and the dawn draw the sun: every other view keeps today's shaders
    // and cost.
    const dusk = duskShaders(SUN);
    swap(swapped.current, dusk);
    if (!dusk) return;
    SKY_SUNSET.uniforms.sunDir.value.set(SUN.x, SUN.y, SUN.z);
    SKY_SUNSET.uniforms.sunDisc.value = SUN.disc;
    SKY_SUNSET.uniforms.sunGlow.value = SUN.glow;
    WATER_SUN.sunDir.value.set(SUN.x, SUN.y, SUN.z);
    WATER_SUN.sunWater.value = SUN.disc;
    // The light's own highlight on the water is a blot at this angle: the path replaces it.
    WATER_SUN.directSpecular.value = 1 - 0.9 * SUN.toSun;
    // Paused (MotionToggle, or reduced motion), the glitter holds where it is, so a held
    // view draws the same frame.
    if (!motionPaused()) WATER_SUN.sunTime.value += Math.min(delta, 0.1);
  }, -1);
}
