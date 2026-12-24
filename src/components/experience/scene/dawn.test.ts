import assert from "node:assert/strict";
import { test } from "node:test";
import {
  MeshStandardMaterial,
  PerspectiveCamera,
  Vector3,
  type WebGLProgramParametersWithUniforms,
  type WebGLRenderer,
} from "three";
import { headerInkIsDark } from "../../headerRule";
import {
  cameraFov,
  sampleJourney,
  snapToWaypoint,
  type CameraPose,
} from "../camera/interpolate";
import { scrolled, WAYPOINTS, waypointsFor } from "../camera/waypoints";
import { starsHaveLeft } from "../constellations/leaving";
import { RISE_POSITION } from "./layout";
import { RIM, withRim } from "./rimLight";
import { dawnSunAt, duskShaders, sunAt, type Sun } from "./sunset";
import {
  DAWN_MARGIN,
  DAWN_TIME,
  dawnAt,
  FIRST_LIGHT,
  firmamentLight,
  GOLDEN_HOUR,
  skyStarlight,
  skyTimeOfDay,
  starlight,
  timeOfDay,
  turningSky,
} from "./timeOfDay";

// The dawn at the end of the journey (#165): from the sky that turns, the light turns back
// toward the golden hour by the horizon, the stars go out and the sun rises behind him.

const waypoint = (id: string) => {
  const w = WAYPOINTS.find((w) => w.id === id);
  assert.ok(w, `waypoint "${id}"`);
  return w;
};

const NIGHT = waypoint("constellations");
const SKY = waypoint("night-sky");
const HORIZON = waypoint("horizon");
const FROM = SKY.at + scrolled(FIRST_LIGHT);
const TO = HORIZON.at - scrolled(DAWN_MARGIN);

const sun = (): Sun => ({
  x: 0,
  y: 1,
  z: 0,
  elevation: 90,
  toSun: 0,
  light: 1,
  disc: 0,
  glow: 0,
});

/** The sun as dusk.ts draws it: the sunset's path, then the sunrise's. */
const drawnSunAt = (p: number) => dawnSunAt(p, sunAt(p, sun()));

const STEPS = 2000;
const along = () => Array.from({ length: STEPS + 1 }, (_, i) => i / STEPS);

test("no dawn until the sky has turned for a while, all of it a little before the end", () => {
  for (const p of along()) if (p <= FROM) assert.equal(dawnAt(p), 0, `${p}`);
  assert.ok(FROM > SKY.at && TO < HORIZON.at && FROM < TO);
  assert.equal(dawnAt(NIGHT.at), 0);
  assert.equal(dawnAt(TO), 1);
  assert.equal(dawnAt(HORIZON.at), 1);
  assert.equal(dawnAt(2), 1);
});

test("the sky's time of day: today's up to the dawn, back near the golden hour at the end", () => {
  for (const p of along()) {
    if (p <= FROM) assert.equal(skyTimeOfDay(p), timeOfDay(p), `time at ${p}`);
    if (p <= NIGHT.at)
      assert.equal(skyStarlight(p), starlight(p), `stars at ${p}`);
  }
  assert.equal(skyTimeOfDay(NIGHT.at), 1);
  assert.equal(skyStarlight(NIGHT.at), 1);
  // A little past the golden hour, short of the night.
  assert.ok(DAWN_TIME > GOLDEN_HOUR && DAWN_TIME < 1);
  assert.equal(skyTimeOfDay(HORIZON.at), DAWN_TIME);
  assert.equal(skyStarlight(HORIZON.at), 0);
});

test("over the dawn the light only comes back and the stars only fade", () => {
  let last = { time: 1, stars: 1 };
  for (let i = 0; i <= 400; i++) {
    const p = NIGHT.at + ((HORIZON.at - NIGHT.at) * i) / 400;
    const now = { time: skyTimeOfDay(p), stars: skyStarlight(p) };
    assert.ok(now.time <= last.time, `the night came back at ${p}`);
    assert.ok(now.stars <= last.stars, `a star came back at ${p}`);
    assert.ok(now.time >= DAWN_TIME && now.time <= 1, `${now.time} at ${p}`);
    last = now;
  }
});

test("reduced motion: the dawn is whole at the horizon and none at the constellations", () => {
  const seen = new Set<number>();
  for (const p of along()) seen.add(skyTimeOfDay(snapToWaypoint(p)));
  assert.deepEqual([...seen].sort(), [0, GOLDEN_HOUR, DAWN_TIME, 1]);
  const half = (SKY.at + HORIZON.at) / 2;
  assert.equal(skyTimeOfDay(snapToWaypoint(half - 1e-6)), 1);
  assert.equal(skyTimeOfDay(snapToWaypoint(half + 1e-6)), DAWN_TIME);
});

test("one sky from the constellations to the dawn: its stars stay, and are out before the sunrise", () => {
  assert.equal(firmamentLight(NIGHT.at), 1);
  assert.equal(firmamentLight(SKY.at), 1);
  assert.equal(firmamentLight(HORIZON.at), 0);
  for (const p of along()) {
    // The marks of the tools go as the night opens over the camera; the stars do not.
    if (p <= NIGHT.at) assert.equal(turningSky(p), 0, `${p}`);
    else if (p <= FROM) {
      assert.ok(Math.abs(skyStarlight(p) + turningSky(p) - 1) < 1e-9, `${p}`);
      assert.equal(firmamentLight(p), 1, `${p}`);
    }
    // None over the sky of the day.
    if (skyTimeOfDay(p) < 0.8 && p > NIGHT.at)
      assert.equal(firmamentLight(p), 0, `${p}`);
  }
});

test("the star buttons leave halfway to the turning sky, where their stars are going out", () => {
  const half = (NIGHT.at + SKY.at) / 2;
  assert.equal(starsHaveLeft(half - 1e-6), false);
  assert.equal(starsHaveLeft(half + 1e-6), true);
  assert.ok(skyStarlight(half) < 0.05);
});

test("the header's ink turns dark over the dawn, and is light at night", () => {
  assert.equal(headerInkIsDark(skyTimeOfDay(NIGHT.at)), false);
  assert.equal(headerInkIsDark(skyTimeOfDay(HORIZON.at)), true);
  assert.equal(headerInkIsDark(skyTimeOfDay(snapToWaypoint(HORIZON.at))), true);
});

test("the sun rises in the east over the dawn, and only then", () => {
  let last = -Infinity;
  for (const p of along()) {
    const s = drawnSunAt(p);
    if (p <= FROM) {
      // Untouched: the sunset's, set by then.
      assert.deepEqual(s, sunAt(p, sun()), `${p}`);
      continue;
    }
    assert.ok(s.elevation >= last, `sank at ${p}`);
    last = s.elevation;
    assert.ok(s.z > 0.95, `toward +Z at ${p}`);
    assert.ok(Math.abs(Math.hypot(s.x, s.y, s.z) - 1) < 1e-9, `unit at ${p}`);
    assert.ok(duskShaders(s), `drawn at ${p}`);
    // The moon's light turns into the sun's: no dark spell before the dawn.
    assert.equal(s.light, 1, `light at ${p}`);
  }
  const end = drawnSunAt(HORIZON.at);
  assert.ok(end.elevation > 3 && end.elevation < 6, `${end.elevation}°`);
  assert.equal(end.disc, 1);
  assert.equal(end.glow, 1);
  assert.equal(end.toSun, 1);
  assert.equal(end.light, 1);
  // Still under the far hills as the dawn starts.
  assert.ok(drawnSunAt(FROM + 1e-6).elevation < 0);
});

const VIEWPORTS = [
  ["desktop", 1440, 900],
  ["phone", 390, 844],
  ["small phone", 360, 640],
] as const;

function cameraAt(progress: number, width: number, height: number) {
  const aspect = width / height;
  const pose: CameraPose = {
    position: [0, 0, 0],
    target: [0, 0, 0],
    fov: 45,
    minHfov: 0,
  };
  sampleJourney(progress, pose, waypointsFor(aspect));
  const camera = new PerspectiveCamera(cameraFov(pose, aspect), aspect);
  camera.position.set(...pose.position);
  camera.lookAt(new Vector3(...pose.target));
  camera.updateMatrixWorld();
  return camera;
}

for (const [name, width, height] of VIEWPORTS) {
  test(`at the horizon the sun rises just beside his head, behind him (${name})`, () => {
    const camera = cameraAt(HORIZON.at, width, height);
    const s = drawnSunAt(HORIZON.at);
    const toSun = new Vector3(s.x, s.y, s.z);
    const disc = camera.position
      .clone()
      .addScaledVector(toSun, 500)
      .project(camera);
    assert.ok(
      disc.z < 1 && Math.abs(disc.x) < 1 && Math.abs(disc.y) < 1,
      "on screen",
    );
    const eyes = new Vector3(
      RISE_POSITION[0],
      RISE_POSITION[1] + 1.65,
      RISE_POSITION[2],
    );
    const head = eyes.clone().project(camera);
    // Apart on screen by less than a fifth of its height.
    const apart =
      Math.hypot(((disc.x - head.x) * width) / height, disc.y - head.y) / 2;
    assert.ok(apart < 0.2, `${apart} of the height apart`);
    // Behind him as the camera sees him: the light comes from beyond him.
    const toHim = eyes.clone().sub(camera.position).normalize();
    assert.ok(toHim.dot(toSun) > Math.cos((12 * Math.PI) / 180), "behind him");
  });
}

test("the rim light is added to his materials, and keeps a hook they already have", () => {
  const material = new MeshStandardMaterial();
  let before = 0;
  material.onBeforeCompile = () => {
    before++;
  };
  withRim(material);
  const shader = {
    uniforms: {},
    fragmentShader: "void main() {\n#include <opaque_fragment>\n}",
  } as unknown as WebGLProgramParametersWithUniforms;
  material.onBeforeCompile(shader, {} as WebGLRenderer);
  assert.equal(before, 1);
  assert.equal(shader.uniforms.rimStrength, RIM.rimStrength);
  assert.match(
    shader.fragmentShader,
    /uniform float rimStrength;[^{]*void main/,
  );
  assert.match(
    shader.fragmentShader,
    /rimStrength;\s*\}\s*#include <opaque_fragment>/,
  );
});
