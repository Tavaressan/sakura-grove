// One wind for the papers (Tanabata.tsx), the falling petals (Petals.tsx), the grass, the
// reeds and the far crowns (Environment.tsx), and the sakura and the ume (treeWind.ts).
// From the spike of #157:
// docs/investigations/wind-spike.md.
import { useFrame } from "@react-three/fiber";
import { MathUtils, Vector2 } from "three";
import { drawnJourney } from "../camera/drawnJourney";
import { WAYPOINTS, type Waypoint } from "../camera/waypoints";
import { motionPaused } from "../runtime/motion";
import { atTimeOfDay } from "./daytime";
import { skyTimeOfDay } from "./timeOfDay";

// Where the wind blows, on the XZ plane: almost +X. Along the path that is ahead of him
// and to his right, so it crosses the screen at the opening (camera behind him) and at
// the profile (camera at his right), and sideways at the papers and at Katawaredoki,
// which look toward −Z. A wind along the line of sight cannot be seen.
const DIRECTION = new Vector2(1, -0.05).normalize();
/** Meters per second at which a gust crosses the scene. */
const GUST_SPEED = 2.5;

/** The uniforms every wind shader reads; the papers read the same values in JS. */
export const WIND = {
  windTime: { value: 0 },
  windDir: { value: DIRECTION.clone() },
  windStrength: { value: 0 },
};

/**
 * A gust from 0 to 1 at (x, z), at a wind time: two slow sines that travel along the
 * wind, so a gust reaches what is upwind first.
 */
export function gustAt(time: number, x: number, z: number) {
  const t = time - (x * DIRECTION.x + z * DIRECTION.y) / GUST_SPEED;
  return (
    0.5 +
    0.3 * Math.sin(t * 0.37) +
    0.2 * Math.sin(t * 0.91 + 1.3) * Math.sin(t * 0.23)
  );
}

/** `gustAt` in GLSL, with the uniforms, for the shaders. */
export const GUST_GLSL = /* glsl */ `
uniform float windTime;
uniform vec2 windDir;
uniform float windStrength;
float gustAt(vec2 p) {
  float t = windTime - dot(p, windDir) / ${GUST_SPEED.toFixed(2)};
  return 0.5 + 0.3 * sin(t * 0.37) + 0.2 * sin(t * 0.91 + 1.3) * sin(t * 0.23);
}
`;

/**
 * Advances the wind's clock, before anything reads it. Paused (Pause motion, or reduced
 * motion) the clock holds and the strength is 0: the papers, the grass and the crowns
 * hang at rest, as today, and a held view always draws the same frame. Playing, the
 * strength follows the time of day the sky shows: a breeze in the afternoon, more present
 * at the golden hour and at the dawn, calm at night (docs/design/DESIGN_DIRECTION.md).
 */
export function advanceWind(delta: number, paused: boolean, time: number) {
  if (paused) {
    WIND.windStrength.value = 0;
    return;
  }
  WIND.windTime.value += Math.min(delta, 0.1);
  WIND.windStrength.value = atTimeOfDay(time, 0.6, 1, 0.35);
}

/** Runs the wind's clock before the frame callbacks that read it. */
export function WindClock() {
  useFrame((_, delta) => {
    advanceWind(delta, motionPaused(), skyTimeOfDay(drawnJourney()));
  }, -1);
  return null;
}

/**
 * A paper's pose in the wind, as shares (−1..1) of the most it swings on its cord
 * (`lean`) and turns around it (`turn`). The gust pushes it downwind as a steady lean and
 * a swing rides on it, in phase with the gust's arrival at the paper. The strength is at
 * most 1, so neither share ever passes 1.
 */
export function paperSway(time: number, x: number, z: number, index: number) {
  const strength = WIND.windStrength.value;
  const gust = gustAt(time, x, z);
  const lag = time - (x * DIRECTION.x + z * DIRECTION.y) / GUST_SPEED;
  return {
    lean: strength * (0.55 * gust + 0.45 * Math.sin(lag * 1.3 - index * 0.6)),
    turn: strength * gust * Math.sin(time * 0.7 + index * 2.3),
  };
}

/**
 * The share (0..1) of the falling petals drawn at a journey progress: all of them while he
 * is near the cherry (the opening, the grove, the profile, the papers and the bird), fewer
 * on the way from the bird to Katawaredoki, and none once he lies down there, to the end.
 * None while paused. Pure, as `timeOfDay`, so it is the same both ways along the journey.
 */
export function petalPresence(
  progress: number,
  paused: boolean,
  waypoints: readonly Waypoint[] = WAYPOINTS,
) {
  if (paused) return 0;
  const bird = waypoints.find((w) => w.id === "companion");
  const dusk = waypoints.find((w) => w.id === "katawaredoki");
  if (!bird || !dusk) throw new Error("No companion or katawaredoki waypoint");
  // He lies down halfway, where Katawaredoki becomes the nearest view (characterState).
  const liesDown = (bird.at + dusk.at) / 2;
  return 1 - MathUtils.smoothstep(progress, bird.at + bird.hold, liesDown);
}
