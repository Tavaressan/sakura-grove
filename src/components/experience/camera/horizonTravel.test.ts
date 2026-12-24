import assert from "node:assert/strict";
import { test } from "node:test";
import { sampleJourney, type CameraPose } from "./interpolate";
import { RISE_POSITION } from "../scene/layout";
import { waypointsFor } from "./waypoints";

// The trees around the rise (SMALL_SAKURAS and OPEN_TREES in build_grove.py): x, z and
// how far from the trunk their canopy reaches, with some room.
const NEAR_TREES = [
  [7.6, -4.4, 1.7],
  [9.6, 5.2, 2.1],
  [15.5, -2.2, 2],
  [19.2, -11.6, 4.5],
] as const;

for (const [name, aspect] of [
  ["wide", 1440 / 900],
  ["narrow", 390 / 844],
] as const) {
  test(`the travel to #horizon goes around him, over the rise and out of the trees (${name})`, () => {
    const waypoints = waypointsFor(aspect);
    const night = waypoints.find((w) => w.id === "constellations");
    assert.ok(night);
    const pose: CameraPose = {
      position: [0, 0, 0],
      target: [0, 0, 0],
      fov: 0,
      minHfov: 0,
    };
    let yaw: number | null = null;
    for (let i = 0; i <= 200; i++) {
      const p: number = night.at + ((1 - night.at) * i) / 200;
      const { position, target } = sampleJourney(p, pose, waypoints);
      const [x, y, z] = position;
      // Well over the crown of the rise (2.2 m); a little under his eyes at the end.
      assert.ok(y > 3.4, `${y} m high at ${p}`);
      // Clear of him, lying or standing up (RISE_POSITION in scene/layout.ts).
      const him = Math.hypot(x - RISE_POSITION[0], z - RISE_POSITION[2]);
      assert.ok(him > 1.8, `${him.toFixed(2)} m from him at ${p}`);
      for (const [tx, tz, reach] of NEAR_TREES) {
        const d = Math.hypot(x - tx, z - tz);
        assert.ok(d >= reach, `${d.toFixed(2)} m from ${tx}, ${tz} at ${p}`);
      }
      // From the lake around to him: the turn is spread over the way, never a swing.
      const now = Math.atan2(target[0] - x, target[2] - z);
      if (yaw !== null) {
        const step = Math.abs(
          Math.atan2(Math.sin(now - yaw), Math.cos(now - yaw)),
        );
        assert.ok(step < (2.5 * Math.PI) / 180, `turned ${step} at ${p}`);
      }
      yaw = now;
    }
  });
}
