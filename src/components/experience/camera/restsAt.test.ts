import assert from "node:assert/strict";
import { test } from "node:test";
import { restsAt } from "./arrival";
import { snapToWaypoint } from "./interpolate";
import { WAYPOINTS } from "./waypoints";

const i = WAYPOINTS.findIndex((w) => w.id === "companion");
const BIRD = WAYPOINTS[i];
const before = WAYPOINTS[i - 1];
const after = WAYPOINTS[i + 1];
const approach = BIRD.at - (before.at + before.hold);
const departure = after.at - (BIRD.at + BIRD.hold);

test("the camera rests at the bird only in the last stretch of the way in and the first of the way out", () => {
  assert.equal(restsAt("companion", BIRD.at), true);
  assert.equal(restsAt("companion", BIRD.at - 0.05 * approach), true);
  assert.equal(restsAt("companion", BIRD.at + 0.05 * departure), true);
  for (const share of [0.5, 0.8]) {
    assert.equal(
      restsAt("companion", BIRD.at - share * approach),
      false,
      `in ${share}`,
    );
    assert.equal(
      restsAt("companion", BIRD.at + BIRD.hold + share * departure),
      false,
      `out ${share}`,
    );
  }
});

test("on the way to the lake, the camera has left her", () => {
  // Where the nearest-waypoint rule still said she was there.
  const p = BIRD.at + 0.35 * departure;
  assert.equal(snapToWaypoint(p), BIRD.at);
  assert.equal(restsAt("companion", p), false);
});

test("reduced motion: the camera jumps to the bird, and the card shows", () => {
  assert.equal(restsAt("companion", snapToWaypoint(BIRD.at + 0.01)), true);
});
