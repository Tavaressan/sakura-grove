import assert from "node:assert/strict";
import { test } from "node:test";
import { sampleJourney, type CameraPose } from "./interpolate";
import { waypointsFor } from "./waypoints";

// The trees around the rise (SMALL_SAKURAS and OPEN_TREES in build_grove.py): x, z and
// how far from the trunk their canopy reaches, with some room.
const NEAR_TREES = [
  [7.6, -4.4, 1.7],
  [9.6, 5.2, 2.1],
  [15.5, -2.2, 2],
  [15.2, -11.6, 4.5],
] as const;

for (const [name, aspect] of [
  ["wide", 1440 / 900],
  ["narrow", 390 / 844],
] as const) {
  test(`the travel to #horizon keeps over the rise and out of the trees (${name})`, () => {
    const waypoints = waypointsFor(aspect);
    const night = waypoints.find((w) => w.id === "constellations");
    assert.ok(night);
    const pose: CameraPose = {
      position: [0, 0, 0],
      target: [0, 0, 0],
      fov: 0,
      minHfov: 0,
    };
    let height = 0;
    for (let i = 0; i <= 200; i++) {
      const p: number = night.at + ((1 - night.at) * i) / 200;
      const [x, y, z] = sampleJourney(p, pose, waypoints).position;
      // Never down, and always well over the crown of the rise (2.2 m).
      assert.ok(y >= height && y > 3.5, `${y} m high at ${p}`);
      height = y;
      for (const [tx, tz, reach] of NEAR_TREES) {
        const d = Math.hypot(x - tx, z - tz);
        assert.ok(d >= reach, `${d.toFixed(2)} m from ${tx}, ${tz} at ${p}`);
      }
    }
  });
}
