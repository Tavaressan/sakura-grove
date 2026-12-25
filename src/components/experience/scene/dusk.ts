import { useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useRef } from "react";
import {
  Color,
  Matrix3,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  ShaderMaterial,
  Vector3,
  type Material,
  type Object3D,
  type Texture,
} from "three";
import { snapToWaypoint } from "../camera/interpolate";
import { motionPaused } from "../runtime/motion";
import {
  readJourneyProgress,
  subscribeJourneyProgress,
} from "../scroll/journeyProgress";
import { AIR_UNIFORMS, paintAir } from "./backdrop/air";
import { mirroring, WATER } from "./backdrop/water";
import { dayColors, mixDay } from "./daytime";
import { WIND } from "./wind";
import { dawnSunAt, duskShaders, sunAt, type Sun } from "./sunset";
import { skyDirection, TURN, turned, turnSpeed, unturn } from "./skyTurn";
import {
  dawnAt,
  firmamentLight,
  GOLDEN_HOUR,
  skyStarlight,
  skyTimeOfDay,
  turningSky,
} from "./timeOfDay";

export { atTimeOfDay, dayColors, mixDay, type DayColors } from "./daytime";

// O que há de verdade no céu profundo do sul (J2000), antes do giro. O polo norte galáctico é
// perpendicular ao plano da Via Láctea, e o centro galáctico fica em Sagitário; o Saco de
// Carvão é a nebulosa escura ao lado do Cruzeiro; e as Nuvens de Magalhães, as duas galáxias
// vizinhas que se veem a olho nu do hemisfério sul.
const glsl = (v: Vector3) =>
  `vec3(${v.toArray().map((n) => n.toFixed(4)).join(", ")})`;
export const GALAXY = {
  pole: skyDirection(12.857, 27.13),
  center: skyDirection(17.761, -28.94),
};
const COALSACK = skyDirection(12.85, -63.3);
const LARGE_CLOUD = skyDirection(5.393, -69.76);
const SMALL_CLOUD = skyDirection(0.877, -72.8);

// The sky: a gradient for each time of day, and the clouds (backdrop/clouds.ts) in the
// light of that time. The low colors meet the air of the far land (backdrop/air.ts).
const SKY_SHADER = {
  uniforms: {
    time: { value: 0 },
    golden: { value: GOLDEN_HOUR },
    dawn: { value: 0 },
    clouds: { value: null as Texture | null },
    drift: { value: 0 },
    unturn: { value: new Matrix3() },
    turning: { value: 0 },
    river: { value: 0 },
    airClose: AIR_UNIFORMS.airClose,
    airColor: AIR_UNIFORMS.airColor,
  },
  vertexShader: /* glsl */ `
    varying vec3 vDir;
    void main() {
      vDir = (modelMatrix * vec4(position, 1.0)).xyz - cameraPosition;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform float time;
    uniform float golden;
    uniform float dawn;
    uniform sampler2D clouds;
    uniform float drift;
    uniform mat3 unturn;
    uniform float turning;
    uniform float river;
    uniform float airClose;
    uniform vec3 airColor;
    varying vec3 vDir;
    // Three colors up the sky: at the horizon, a third of the way up, overhead.
    vec3 ramp(vec3 low, vec3 mid, vec3 high, float h) {
      return mix(mix(low, mid, smoothstep(0.0, 0.2, h)), high, smoothstep(0.14, 0.72, h));
    }
    float milkHash(vec2 p) {
      p = fract(p * vec2(0.1031, 0.1030));
      p += dot(p, p.yx + 33.33);
      return fract((p.x + p.y) * p.x * 7.13);
    }
    float milk(vec2 p) {
      p += 40.0;
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(milkHash(i), milkHash(i + vec2(1.0, 0.0)), f.x),
                 mix(milkHash(i + vec2(0.0, 1.0)), milkHash(i + vec2(1.0, 1.0)), f.x), f.y);
    }
    void main() {
      vec3 d = normalize(vDir);
      float h = clamp(d.y, 0.0, 1.0);
      vec3 day = ramp(vec3(0.80, 0.90, 0.93), vec3(0.36, 0.63, 0.86), vec3(0.075, 0.27, 0.66), h);
      vec3 dusk = ramp(vec3(0.86, 0.36, 0.12), vec3(0.60, 0.27, 0.22), vec3(0.11, 0.12, 0.33), h);
      vec3 sunrise = ramp(vec3(0.84, 0.40, 0.19), vec3(0.52, 0.33, 0.33), vec3(0.13, 0.22, 0.44), h);
      vec3 night = ramp(vec3(0.016, 0.028, 0.075), vec3(0.006, 0.012, 0.038), vec3(0.0012, 0.0024, 0.009), h);
      // Over the turning sky the night is deep blue, not black.
      night += vec3(0.0014, 0.0036, 0.0125) * turning * smoothstep(0.1, 0.6, h);
      dusk = mix(dusk, sunrise, dawn);
      float toGolden = clamp(time / golden, 0.0, 1.0);
      float toNight = clamp((time - golden) / (1.0 - golden), 0.0, 1.0) * (1.0 - dawn);
      vec3 sky = mix(mix(day, dusk, toGolden), night, toNight);
      // A Via Láctea, tênue, e as Nuvens de Magalhães, onde estão de verdade. Giram com as
      // estrelas, e o olho se acostuma ao escuro: no céu que gira, ela é mais clara.
      if (toNight > 0.0) {
        vec3 s = unturn * d;
        float across = dot(s, ${glsl(GALAXY.pole)});
        float inward = dot(s, ${glsl(GALAXY.center)});
        float along = atan(dot(s, ${glsl(GALAXY.pole.clone().cross(GALAXY.center))}), inward);
        vec2 m = vec2(along * 5.0, across * 9.0);
        float dust = milk(m) * 0.55 + milk(m * 2.3 + 7.0) * 0.3 + milk(m * 5.1) * 0.15;
        // Mais larga e clara para o centro da galáxia, em Sagitário.
        float bulge = smoothstep(-0.2, 1.0, inward);
        float band = exp(-across * across * mix(46.0, 22.0, bulge)) * (0.35 + 1.1 * dust) * mix(0.8, 1.35, bulge);
        band *= 1.0 - 0.7 * exp(-pow((across + 0.03 + 0.12 * (dust - 0.5)) * 16.0, 2.0)) * smoothstep(0.1, 0.7, inward + 0.35);
        band *= 1.0 - 0.75 * exp(-(1.0 - dot(s, ${glsl(COALSACK)})) * 900.0);
        float lent = 1.1 * river * band; // by the petals, to the band alone
        band += 0.8 * exp(-(1.0 - dot(s, ${glsl(LARGE_CLOUD)})) * 640.0) * (0.55 + 0.7 * dust);
        band += 0.5 * exp(-(1.0 - dot(s, ${glsl(SMALL_CLOUD)})) * 1700.0) * (0.6 + 0.6 * dust);
        sky += vec3(0.0085, 0.0095, 0.0165) * ((1.5 + 2.7 * turning) * band + lent) * toNight * toNight * smoothstep(0.02, 0.35, h);
      }
      float az = atan(d.z, d.x) * 0.15915494 + drift;
      vec2 at = vec2(az, sqrt(asin(h) / 1.5707963));
      vec4 cloud = textureLod(clouds, at, 0.0);
      vec3 litTint = mix(mix(vec3(1.0, 0.985, 0.95), mix(vec3(1.0, 0.66, 0.38), vec3(1.0, 0.76, 0.58), dawn), toGolden), vec3(0.035, 0.05, 0.10), toNight);
      vec3 darkTint = mix(mix(vec3(0.50, 0.64, 0.80), mix(vec3(0.52, 0.27, 0.33), vec3(0.56, 0.45, 0.57), dawn), toGolden), vec3(0.010, 0.016, 0.040), toNight);
      //SUN
      vec3 heap = mix(darkTint, litTint, cloud.g);
      // Far clouds sink into the air of the horizon.
      float sunk = smoothstep(0.0, 0.16, h);
      sky = mix(sky, mix(sky, litTint, 0.75), cloud.b * 0.5 * (1.0 - 0.85 * toNight));
      sky = mix(sky, heap, cloud.r * mix(0.35, 0.96, sunk) * (1.0 - 0.85 * toNight));
      sky = mix(sky, mix(sky, airColor, 0.45), airClose * (1.0 - smoothstep(0.0, 0.5, h)));
      gl_FragColor = vec4(sky, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
};

const SKY = new ShaderMaterial(SKY_SHADER);

// The sky of the sunset (sunset.ts), drawn only at the dusk and the dawn: the same
// shader, sharing its uniforms, with the sun's disc, the glow around it and its light on
// the clouds, added before the tone mapping.
const SKY_SUNSET = new ShaderMaterial({
  ...SKY_SHADER,
  uniforms: {
    ...SKY_SHADER.uniforms,
    sunDir: { value: new Vector3(0, 1, 0) },
    sunDisc: { value: 0 },
    sunGlow: { value: 0 },
  },
  fragmentShader: SKY_SHADER.fragmentShader
    .replace(
      "varying vec3 vDir;",
      `varying vec3 vDir;
    uniform vec3 sunDir;
    uniform float sunDisc;
    uniform float sunGlow;`,
    )
    .replace(
      "//SUN",
      `float c = dot(d, sunDir);
      float g = max(c, 0.0);
      // The clouds near the sun burn at their edges.
      litTint += vec3(0.9, 0.42, 0.14) * pow(g, 10.0) * sunGlow;
      darkTint += vec3(0.42, 0.16, 0.05) * pow(g, 5.0) * sunGlow;`,
    )
    .replace(
      "gl_FragColor = vec4(sky, 1.0);",
      `// A disc of 1.3 degrees, brighter than white before the tone mapping.
      float disc = smoothstep(0.99970, 0.99978, c) * (1.0 - 0.8 * cloud.r);
      vec3 halo = vec3(1.0, 0.72, 0.42) * (pow(g, 900.0) * 0.8 + pow(g, 90.0) * 0.55)
        + vec3(1.0, 0.55, 0.3) * pow(g, 8.0) * 0.35;
      // Along the horizon on the sun's side, warmer and brighter.
      float side = pow(max(dot(normalize(d.xz + 1e-5), normalize(sunDir.xz + 1e-5)), 0.0), 3.0);
      halo += vec3(1.0, 0.5, 0.25) * side * exp(-max(d.y, 0.0) * 9.0) * 0.3;
      sky += halo * sunGlow + vec3(3.4, 2.2, 1.0) * disc * sunDisc;
      gl_FragColor = vec4(sky, 1.0);`,
    ),
});

/** The clouds the sky draws (backdrop/Backdrop.tsx paints them). */
export function setClouds(texture: Texture | null) {
  SKY_SHADER.uniforms.clouds.value = texture;
}

/** The light the petals lend the Milky Way as they join it (0..1, PetalRiver.tsx). */
export function lightMilkyWay(light: number) {
  SKY_SHADER.uniforms.river.value = light;
}

// The lake is lit, and takes the color of the sky over it.
const WATER_TINT = dayColors("#ffffff", "#d8c4e0", "#2c3c6a");

/** The light of the grove (Daylight.tsx): afternoon (ENV-003), golden hour and moonlight. */
export const LIGHT = {
  sky: dayColors("#e4edf5", "#ffcf9e", "#5a6c9e"),
  ground: dayColors("#c4ac7c", "#8c5a44", "#141a2a"),
  sun: dayColors("#ffe6bd", "#ffa45c", "#a9bce8"),
  skyIntensity: [2.3, 1.9, 1.1],
  sunIntensity: [2.7, 2.4, 1.2],
} as const;

/** Turns of the sky per second the clouds drift, with the wind. */
const CLOUD_DRIFT = 0.00003;

let drawnStarlight = 0;
let drawnDawnLight = 0;

/** Radians per second the sky goes on turning, at its full speed, while nobody scrolls. */
const IDLE_TURN = 0.008;
const TURNING = { angle: 0, speed: 0, light: 0 };
/** What the sky has turned by itself, on top of the scroll. */
let idled = 0;

/** The firmament as last drawn: how far it turned (radians), its speed and its light (0..1). */
export const drawnTurn = (): Readonly<typeof TURNING> => TURNING;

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
 * it is the afternoon.
 */
export function useDusk(scene: Object3D) {
  const progress = useRef(0);
  const reduced = useRef(false);
  const water = useRef<Color | null>(null);
  // The meshes whose material is swapped for the sunset's at the dusk, and back.
  const swapped = useRef<Swapped[]>([]);

  useLayoutEffect(() => {
    const sky = scene.getObjectByName("Horizon_Sky");
    const painted = materialOf(scene, "Horizon_Sky", MeshBasicMaterial);
    // The land beyond the grove is drawn apart (backdrop/Backdrop.tsx).
    const hills = scene.getObjectByName("Horizon_Hills");
    if (hills) hills.visible = false;
    const lake = scene.getObjectByName("Lake_Water");
    const still = materialOf(scene, "Lake_Water", MeshStandardMaterial);
    const mirror = still ? mirroring(still) : null;
    if (sky instanceof Mesh && painted) {
      sky.material = SKY;
      swapped.current.push({ mesh: sky, today: SKY, sunset: SKY_SUNSET });
    }
    if (lake instanceof Mesh && mirror) {
      lake.material = mirror;
      water.current = mirror.color;
    }
    // The model is cached: leave it as it was loaded.
    return () => {
      if (sky instanceof Mesh && painted) sky.material = painted;
      if (lake instanceof Mesh && still) lake.material = still;
      mirror?.dispose();
      water.current = null;
      swapped.current = [];
      if (hills) hills.visible = true;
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
    SKY.uniforms.dawn.value = dawnAt(p);
    TURNING.speed = turnSpeed(p);
    TURNING.light = firmamentLight(p);
    if (!motionPaused())
      idled += Math.min(delta, 0.1) * IDLE_TURN * TURNING.speed;
    const share = turned(p);
    if (share === 0) idled = 0;
    // De volta às constelações, o céu retorna ao lugar: as marcas das ferramentas estão nele.
    TURNING.angle =
      share * TURN * (Math.PI / 180) + idled * Math.min(1, share * 8);
    unturn(SKY.uniforms.unturn.value, TURNING.angle);
    SKY.uniforms.turning.value = turningSky(p);
    // The clouds go once around in the time-lapse, so the sun rises where none covers it.
    SKY.uniforms.drift.value =
      WIND.windTime.value * CLOUD_DRIFT + share;
    drawnStarlight = skyStarlight(p);
    drawnDawnLight = dawnAt(p);
    if (water.current) mixDay(water.current, WATER_TINT, time);

    dawnSunAt(p, sunAt(p, SUN));
    paintAir(time, dawnAt(p), SUN);
    // Only the dusk and the dawn draw the sun: every other view keeps today's shaders
    // and cost.
    const dusk = duskShaders(SUN);
    swap(swapped.current, dusk);
    WATER.sunWater.value = SUN.disc;
    WATER.directSpecular.value = 1 - 0.9 * SUN.toSun;
    if (!dusk) return;
    SKY_SUNSET.uniforms.sunDir.value.set(SUN.x, SUN.y, SUN.z);
    SKY_SUNSET.uniforms.sunDisc.value = SUN.disc;
    SKY_SUNSET.uniforms.sunGlow.value = SUN.glow;
    WATER.sunDir.value.set(SUN.x, SUN.y, SUN.z);
    // Paused (MotionToggle, or reduced motion), the glitter holds where it is, so a held
    // view draws the same frame.
    if (!motionPaused()) WATER.sunTime.value += Math.min(delta, 0.1);
  }, -1);
}
