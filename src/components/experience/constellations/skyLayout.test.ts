import assert from "node:assert/strict";
import { test } from "node:test";
import {
  largestTarget,
  layTargets,
  POINTER_TARGET,
  TARGET_MIN,
  TOUCH_TARGET,
  type Spot,
  type Target,
} from "./skyLayout";

const SCREEN = { left: 0, top: 0, right: 400, bottom: 400 };
const at = (x: number, y: number, i: number): Spot => ({
  slug: `s${i}`,
  domain: "d",
  x,
  y,
});
const lay = (points: [number, number][], largest = TOUCH_TARGET) =>
  layTargets(
    points.map(([x, y], i) => at(x, y, i)),
    SCREEN,
    largest,
  );

function clear(targets: readonly Target[]) {
  for (const [i, a] of targets.entries())
    for (const b of targets.slice(i + 1))
      assert.ok(
        Math.abs(a.x - b.x) >= (a.size + b.size) / 2 - 1e-9 ||
          Math.abs(a.y - b.y) >= (a.size + b.size) / 2 - 1e-9,
        `${a.slug} ${b.slug}`,
      );
}

test("a star alone gets the largest target, around it", () => {
  const [t] = lay([[200, 200]])!;
  assert.deepEqual([t.x, t.y, t.size], [200, 200, TOUCH_TARGET]);
  assert.deepEqual([t.sx, t.sy], [200, 200]);
});

test("stars too close push their targets apart, and stay well inside them", () => {
  // O Cruzeiro num celular de 360 px: as estrelas a 17 px umas das outras.
  const targets = lay([
    [103, 218],
    [78, 206],
    [80, 184],
    [97, 188],
  ])!;
  assert.ok(targets);
  clear(targets);
  for (const t of targets) {
    assert.ok(t.size >= TARGET_MIN, t.slug);
    assert.ok(Math.abs(t.sx - t.x) <= t.size / 2 - 4 + 1e-9, t.slug);
    assert.ok(Math.abs(t.sy - t.y) <= t.size / 2 - 4 + 1e-9, t.slug);
  }
});

test("a target grows until it meets another", () => {
  const targets = lay([
    [100, 100],
    [130, 100],
    [300, 300],
  ])!;
  clear(targets);
  assert.ok(targets[0].size + targets[1].size <= 60);
  assert.ok(targets[0].size > TARGET_MIN);
  assert.equal(targets[2].size, TOUCH_TARGET);
});

test("no layout where two stars are drawn as one, or one is off the screen", () => {
  assert.equal(
    lay([
      [100, 100],
      [102, 101],
      [101, 103],
    ]),
    null,
  );
  assert.equal(lay([[430, 100]]), null);
});

test("a mouse gets smaller targets than a finger, never under the WCAG minimum", () => {
  assert.equal(TARGET_MIN, 24);
  assert.equal(largestTarget(true), POINTER_TARGET);
  assert.equal(largestTarget(false), TOUCH_TARGET);
  assert.ok(POINTER_TARGET >= TARGET_MIN && POINTER_TARGET < TOUCH_TARGET);
});
