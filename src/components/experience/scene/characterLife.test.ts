import assert from "node:assert/strict";
import { test } from "node:test";
import { Euler, Quaternion, Vector2 } from "three";
import { elbowBend } from "./fabric";
import { eyeDrift } from "./face";
import { leanHem, type Trail } from "./hem";

const CALM = { x: 0, y: 0 };
const trail = (): Trail => ({ x: 0, z: 0, started: false });

test("the eyes hold a point, jump to the next one quickly, and rest at time 0", () => {
  const at = (t: number) => eyeDrift(t, new Vector2());
  assert.equal(at(0).length(), 0);
  let moving = 0;
  for (let i = 1; i < 6000; i++) {
    const [a, b] = [at((i - 1) / 100), at(i / 100)];
    assert.ok(Math.abs(b.x) <= 0.024 && Math.abs(b.y) <= 0.012);
    if (a.distanceTo(b) > 1e-6) moving++;
  }
  assert.ok(moving > 0 && moving < 6000 * 0.1, String(moving));
  assert.deepEqual(at(12.3), at(12.3));
});

test("the sleeve creases with the bend of the elbow, not with the turn of the wrist", () => {
  const forearm = (x: number, y = 0) =>
    new Quaternion().setFromEuler(new Euler((x * Math.PI) / 180, (y * Math.PI) / 180, 0));
  assert.equal(elbowBend(forearm(0)), 0);
  assert.ok(elbowBend(forearm(0, 80)) < 1e-9);
  assert.ok(Math.abs(elbowBend(forearm(-60)) - 0.5) < 1e-9);
  assert.equal(elbowBend(forearm(-120)), 1);
});

test("the hem trails the hips, comes back to rest, and never leaves by more than its reach", () => {
  const lean = new Vector2();
  const memory = trail();
  leanHem(lean, memory, { x: 0.3, z: 0 }, CALM, 1, 0.016, false);
  assert.equal(lean.length(), 0); // the first frame has no past
  leanHem(lean, memory, { x: 0.31, z: 0 }, CALM, 1, 0.016, false);
  assert.ok(lean.x < 0);
  leanHem(lean, memory, { x: 2, z: 2 }, { x: 1, y: 1 }, 1, 0.016, false);
  assert.ok(lean.length() <= 0.012 + 1e-9);
  for (let i = 0; i < 300; i++)
    leanHem(lean, memory, { x: 2, z: 2 }, CALM, 1, 0.016, false);
  assert.ok(lean.length() < 1e-5);
});

test("the hem leans downwind when he stands, and hangs when he lies down or is still", () => {
  const lean = new Vector2();
  leanHem(lean, trail(), CALM_HIPS, { x: 0.8, y: 0 }, 1, 0.016, false);
  assert.ok(lean.x > 0.005 && lean.y === 0);
  leanHem(lean, trail(), CALM_HIPS, { x: 0.8, y: 0 }, 0, 0.016, false);
  assert.equal(lean.length(), 0);
  leanHem(lean, trail(), CALM_HIPS, { x: 0.8, y: 0 }, 1, 0.016, true);
  assert.equal(lean.length(), 0);
});

const CALM_HIPS = { x: 0, z: 0 };
