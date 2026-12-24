import assert from "node:assert/strict";
import { test } from "node:test";
import { Matrix3, Vector3 } from "three";
import { WAYPOINTS } from "../camera/waypoints";
import { POLE, turned, turnSpeed, unturn } from "./skyTurn";
import { dawnSunAt, sunAt } from "./sunset";

const at = (id: string) => WAYPOINTS.find((w) => w.id === id)!.at;
const sky = WAYPOINTS.find((w) => w.id === "night-sky")!;
const sun = () => ({ x: 0, y: 1, z: 0, elevation: 90, toSun: 0, light: 1, disc: 0, glow: 0 });

test("the sky stands still at the constellations and at the horizon, and turns between", () => {
  for (const [id, share] of [["constellations", 0], ["horizon", 1]] as const) {
    assert.ok(Math.abs(turned(at(id)) - share) < 1e-9, id);
    assert.equal(turnSpeed(at(id)), 0);
  }
  assert.equal(turnSpeed(sky.at + sky.hold / 2), 1);
});

test("it only goes forward, by the sum of its speed", () => {
  const steps = 4000;
  let sum = 0;
  let last = 0;
  const speeds: number[] = [];
  const places: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const now = turned(i / steps);
    assert.ok(now >= last - 1e-12, `back at ${i / steps}`);
    last = now;
    sum += turnSpeed(i / steps);
    speeds.push(sum);
    places.push(now);
  }
  places.forEach((p, i) => assert.ok(Math.abs(p - speeds[i] / sum) < 2e-3, `${i / steps}`));
});

test("the stars go around the pole, up from the sunrise and down to the sunset", () => {
  const dawn = dawnSunAt(1, sunAt(1, sun()));
  const dusk = sunAt(at("katawaredoki"), sun());
  // The turn itself: what `unturn` undoes.
  const turn = unturn(new Matrix3(), Math.PI / 2).transpose();
  const pole = POLE.clone().applyMatrix3(turn);
  assert.ok(pole.distanceTo(POLE) < 1e-12);
  const risen = new Vector3(dawn.x, 0, dawn.z).normalize().applyMatrix3(turn);
  assert.ok(risen.y > 0.5, "a star in the east goes up");
  const over = new Vector3(0, 1, 0).applyMatrix3(turn);
  assert.ok(over.dot(new Vector3(dusk.x, 0, dusk.z).normalize()) > 0.5, "and down to the west");
});
