import assert from "node:assert/strict";
import { test } from "node:test";
import { PerspectiveCamera, Vector3 } from "three";
import {
  cameraFov,
  sampleJourney,
  snapToWaypoint,
  type CameraPose,
} from "../camera/interpolate";
import { scrolled, WAYPOINTS, waypointsFor } from "../camera/waypoints";
import { RISE_POSITION } from "./layout";
import { duskShaders, sunAt, type Sun } from "./sunset";
import { QUIET_PAUSE, STARRISE } from "./timeOfDay";

const waypoint = (id: string) => {
  const w = WAYPOINTS.find((w) => w.id === id);
  assert.ok(w, `waypoint "${id}"`);
  return w;
};

const COMPANION = waypoint("companion");
const DUSK = waypoint("katawaredoki");
const NIGHT = waypoint("constellations");
/** Where the night is whole (timeOfDay.ts). */
const NIGHTFALL = NIGHT.at - scrolled(QUIET_PAUSE + STARRISE);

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

const STEPS = 4000;
const along = () => Array.from({ length: STEPS + 1 }, (_, i) => i / STEPS);

test("the sky and the water draw today's shaders outside the dusk", () => {
  const s = sun();
  for (const p of along()) {
    sunAt(p, s);
    const dusk = p > COMPANION.at + COMPANION.hold && p < NIGHTFALL;
    assert.equal(duskShaders(s), dusk, `at ${p}`);
    if (!dusk) {
      // Nothing of the sunset is left for today's shaders to miss.
      assert.equal(s.disc, 0, `disc at ${p}`);
      assert.equal(s.glow, 0, `glow at ${p}`);
      assert.equal(s.toSun, 0, `toSun at ${p}`);
      assert.equal(s.light, 1, `light at ${p}`);
    }
  }
});

test("the sun is up and whole all through #katawaredoki", () => {
  for (const p of [DUSK.at, DUSK.at + DUSK.hold / 2, DUSK.at + DUSK.hold]) {
    const s = sunAt(p, sun());
    assert.ok(duskShaders(s));
    assert.equal(s.disc, 1, `disc at ${p}`);
    assert.equal(s.glow, 1, `glow at ${p}`);
    assert.equal(s.toSun, 1, `toSun at ${p}`);
    assert.ok(s.elevation > 3 && s.elevation < 6, `${s.elevation}° at ${p}`);
  }
  // Reduced motion snaps to the view: the sun holds there.
  assert.equal(sunAt(snapToWaypoint(DUSK.at + DUSK.hold / 2), sun()).disc, 1);
});

test("the sun only sinks, and has set before #constellations", () => {
  const s = sun();
  let last = Infinity;
  for (const p of along()) {
    sunAt(p, s);
    assert.ok(s.elevation <= last + 1e-12, `rose at ${p}`);
    last = s.elevation;
    assert.ok(Math.abs(Math.hypot(s.x, s.y, s.z) - 1) < 1e-9, `unit at ${p}`);
  }
  const night = sunAt(NIGHT.at, sun());
  assert.ok(night.elevation < 0, `${night.elevation}° at the constellations`);
  assert.equal(night.disc, 0);
  // Set, and its disc gone, by the nightfall.
  const fallen = sunAt(NIGHTFALL, sun());
  assert.ok(fallen.elevation < 0);
  assert.equal(fallen.disc, 0);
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

/** Screen position (0..1 from the top left), if in front of the camera. */
function onScreen(point: Vector3, camera: PerspectiveCamera) {
  const p = point.clone().project(camera);
  return { x: (p.x + 1) / 2, y: (1 - p.y) / 2, ahead: p.z < 1 && p.z > -1 };
}

for (const [name, width, height] of VIEWPORTS) {
  // The camera turns toward it: the sun is the subject, not a corner of the frame.
  test(`the sun is in the middle of the frame at #katawaredoki, over him (${name})`, () => {
    for (const p of [DUSK.at, DUSK.at + DUSK.hold]) {
      const camera = cameraAt(p, width, height);
      const s = sunAt(p, sun());
      const disc = onScreen(
        camera.position
          .clone()
          .addScaledVector(new Vector3(s.x, s.y, s.z), 500),
        camera,
      );
      assert.ok(disc.ahead, `ahead at ${p}`);
      assert.ok(disc.x > 0.25 && disc.x < 0.75, `x ${disc.x} at ${p}`);
      assert.ok(disc.y > 0.25 && disc.y < 0.75, `y ${disc.y} at ${p}`);
      const him = onScreen(new Vector3(...RISE_POSITION), camera);
      assert.ok(disc.y < him.y, `over him at ${p}`);
    }
  });
}
