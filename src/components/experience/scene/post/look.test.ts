import assert from "node:assert/strict";
import { test } from "node:test";
import { WAYPOINTS } from "../../camera/waypoints";
import { createGovernor, LEVELS } from "./governor";
import { apertureAt, glowAt, gradeAt } from "./look";

const at = (id: string) => WAYPOINTS.find((w) => w.id === id)!;

test("the lens opens at the close views, whole while they hold, and is shut at the others", () => {
  for (const { id, at: from, hold } of WAYPOINTS) {
    const open = ["profile", "wishes", "companion"].includes(id);
    for (const p of [from, from + hold])
      assert.equal(apertureAt(p) > 0.5, open, `${id} ${apertureAt(p)}`);
    if (!open) assert.equal(apertureAt(from), 0, id);
  }
});

test("the focus is pulled, not switched", () => {
  let last = apertureAt(0);
  for (let p = 0; p <= 1; p += 0.0005) {
    const now = apertureAt(p);
    assert.ok(Math.abs(now - last) < 0.06, `${p}: ${last} to ${now}`);
    last = now;
  }
  assert.ok(apertureAt((at("profile").at + at("grove").at) / 2) < 0.05);
});

test("the colors and the glow change little by little along the day, and stay light", () => {
  const grade = () => ({
    shade: [0, 0, 0] as [number, number, number],
    light: [0, 0, 0] as [number, number, number],
    contrast: 0,
    saturation: 0,
    vignette: 0,
  });
  for (const dawn of [0, 0.5, 1])
    for (let time = 0; time <= 1; time += 0.05) {
      const g = gradeAt(time, dawn, grade());
      for (const v of [...g.shade, ...g.light]) assert.ok(Math.abs(v) <= 0.03);
      assert.ok(g.contrast <= 0.15 && g.vignette <= 0.3 && g.saturation <= 1.1);
      const { strength, threshold } = glowAt(time, dawn);
      assert.ok(strength > 0 && strength < 0.6 && threshold > 0.1);
    }
});

/** Frames of a machine that takes `cost[level]` seconds for each. */
const run = (cost: number[], frames = 1000) => {
  const govern = createGovernor(cost.length);
  let level = 0;
  for (let i = 0; i < frames; i++) level = govern(cost[level]);
  return level;
};

test("a fluid device keeps every effect", () => {
  assert.equal(run([1 / 60, 1 / 60, 1 / 60]), 0);
  assert.equal(run([1 / 56, 1 / 60, 1 / 60]), 0);
});

test("a slow one gives up what it needs to, and no more", () => {
  assert.equal(run([1 / 30, 1 / 55, 1 / 60]), 1);
  assert.equal(run([1 / 20, 1 / 30, 1 / 40]), 2);
});

test("a level that brings nothing gives way to the next, and to none if that fails too", () => {
  assert.equal(run([1 / 40, 1 / 40, 1 / 55]), 2);
  assert.equal(run([1 / 20, 1 / 30, 1 / 30]), 1);
});

test("where the screen itself is slow, giving up helps nothing, and it all stays", () => {
  assert.equal(run([1 / 30, 1 / 30, 1 / 30]), 0);
});

test("a phone that is slow at the opening, where the lens is shut, still gets the soft distance", () => {
  // O tempo de um quadro (s) da abertura: uma parte fixa, e os pixels. A lente não pesa nela.
  for (const [fixed, pixels] of [[0.005, 0.0142], [0.008, 0.0205], [0.012, 0.028], [0.024, 0.001]])
    assert.equal(LEVELS[run(LEVELS.map(({ share }) => fixed + pixels * share ** 2), 3000)].lens, 1);
});

test("a pause in the frames is not slowness", () => {
  const govern = createGovernor(3);
  for (let i = 0; i < 500; i++) assert.equal(govern(i % 2 ? 1 / 60 : 0.4), 0);
});

test("a few hitches do not cost an effect", () => {
  const govern = createGovernor(3);
  for (let i = 0; i < 160; i++) assert.equal(govern(i < 12 ? 0.2 : 1 / 60), 0);
});
