import assert from "node:assert/strict";
import { test } from "node:test";
import { WAYPOINTS } from "../camera/waypoints";
import { timeOfDay } from "./timeOfDay";

const at = (id: string) => {
  const waypoint = WAYPOINTS.find((w) => w.id === id);
  assert.ok(waypoint, `waypoint "${id}"`);
  return waypoint.at;
};

test("afternoon at every view before the constellations", () => {
  for (const w of WAYPOINTS.filter((w) => w.id !== "constellations")) {
    assert.equal(timeOfDay(w.at), 0, w.id);
  }
});

test("night at the constellations and at the end of the journey", () => {
  assert.equal(timeOfDay(at("constellations")), 1);
  assert.equal(timeOfDay(1), 1);
});

test("falls monotonically, within 0..1", () => {
  let last = 0;
  for (let i = 0; i <= 1000; i++) {
    const t = timeOfDay(i / 1000);
    assert.ok(t >= 0 && t <= 1, `${t} at ${i / 1000}`);
    assert.ok(t >= last, `went back to ${t} at ${i / 1000}`);
    last = t;
  }
});

test("depends on the progress it is given only", () => {
  const p = (at("companion") + at("constellations")) / 2;
  assert.ok(timeOfDay(p) > 0 && timeOfDay(p) < 1);
  assert.equal(timeOfDay(p), timeOfDay(p));
  assert.equal(timeOfDay(-1), 0);
  assert.equal(timeOfDay(2), 1);
});
