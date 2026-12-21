import assert from "node:assert/strict";
import { test } from "node:test";
import { snapToWaypoint } from "../camera/interpolate";
import { scrolled, WAYPOINTS } from "../camera/waypoints";
import {
  GOLDEN_HOUR,
  QUIET_PAUSE,
  STARRISE,
  starlight,
  timeOfDay,
} from "./timeOfDay";

const waypoint = (id: string) => {
  const w = WAYPOINTS.find((w) => w.id === id);
  assert.ok(w, `waypoint "${id}"`);
  return w;
};

const DUSK = waypoint("katawaredoki");
const NIGHT = waypoint("constellations");
/** Where the night is whole: the pause and the rise of the stars follow it. */
const NIGHTFALL = NIGHT.at - scrolled(QUIET_PAUSE + STARRISE);

test("afternoon at every view up to the companion", () => {
  for (const w of WAYPOINTS.slice(0, WAYPOINTS.indexOf(DUSK))) {
    assert.equal(timeOfDay(w.at), 0, w.id);
    assert.equal(timeOfDay(w.at + w.hold), 0, w.id);
  }
});

test("golden hour all through the rest at #katawaredoki", () => {
  assert.ok(GOLDEN_HOUR > 0 && GOLDEN_HOUR < 1);
  assert.equal(timeOfDay(DUSK.at), GOLDEN_HOUR);
  assert.equal(timeOfDay(DUSK.at + DUSK.hold / 2), GOLDEN_HOUR);
  assert.equal(timeOfDay(DUSK.at + DUSK.hold), GOLDEN_HOUR);
});

test("night at the constellations and at the end of the journey", () => {
  assert.equal(timeOfDay(NIGHT.at), 1);
  assert.equal(timeOfDay(1), 1);
  assert.equal(starlight(NIGHT.at), 1);
});

test("a quiet pause of QUIET_PAUSE svh: night, and no star yet", () => {
  assert.ok(QUIET_PAUSE > 0 && STARRISE > 0);
  assert.ok(NIGHTFALL > DUSK.at + DUSK.hold, "the twilight has room");
  const pauseEnd = NIGHTFALL + scrolled(QUIET_PAUSE);
  // Inside it by a hair at both ends: the bounds are sums of floating-point spans.
  for (let i = 0; i <= 20; i++) {
    const p = NIGHTFALL + 1e-9 + ((pauseEnd - NIGHTFALL - 2e-9) * i) / 20;
    assert.equal(timeOfDay(p), 1, `night at ${p}`);
    assert.equal(starlight(p), 0, `no star at ${p}`);
  }
  assert.ok(timeOfDay(NIGHTFALL - 1e-6) < 1, "the night falls up to the pause");
  assert.ok(starlight(pauseEnd + 1e-6) > 0, "the stars come after it");
});

test("no star before the night", () => {
  for (let i = 0; i <= 1000; i++) {
    const p = i / 1000;
    if (timeOfDay(p) < 1) assert.equal(starlight(p), 0, `star at ${p}`);
  }
});

test("both rise monotonically, within 0..1", () => {
  let last = { time: 0, stars: 0 };
  for (let i = 0; i <= 1000; i++) {
    const p = i / 1000;
    const now = { time: timeOfDay(p), stars: starlight(p) };
    for (const k of ["time", "stars"] as const) {
      assert.ok(now[k] >= 0 && now[k] <= 1, `${k} ${now[k]} at ${p}`);
      assert.ok(now[k] >= last[k], `${k} went back to ${now[k]} at ${p}`);
    }
    last = now;
  }
});

test("depends on the progress it is given only", () => {
  const companion = waypoint("companion");
  const p = (companion.at + DUSK.at) / 2;
  assert.ok(timeOfDay(p) > 0 && timeOfDay(p) < GOLDEN_HOUR);
  assert.equal(timeOfDay(p), timeOfDay(p));
  assert.equal(timeOfDay(-1), 0);
  assert.equal(timeOfDay(2), 1);
  assert.equal(starlight(-1), 0);
  assert.equal(starlight(2), 1);
});

test("reduced motion: the time cuts between the views, as the camera snaps", () => {
  const seen = new Set<number>();
  for (let i = 0; i <= 1000; i++) seen.add(timeOfDay(snapToWaypoint(i / 1000)));
  assert.deepEqual([...seen].sort(), [0, GOLDEN_HOUR, 1]);
});

test("night and full stars from the constellations to the end, through the horizon", () => {
  const horizon = waypoint("horizon");
  assert.ok(horizon.at > NIGHT.at);
  for (let i = 0; i <= 200; i++) {
    const p = NIGHT.at + ((1.5 - NIGHT.at) * i) / 200;
    assert.equal(timeOfDay(p), 1, `night at ${p}`);
    assert.equal(starlight(p), 1, `stars at ${p}`);
  }
  assert.equal(timeOfDay(horizon.at), 1);
  assert.equal(starlight(horizon.at), 1);
});
