import assert from "node:assert/strict";
import { test } from "node:test";
import { waypointsFor, WAYPOINTS } from "../camera/waypoints";
import { characterState } from "./characterPlace";
import { advanceWind, paperSway, petalPresence, WIND } from "./wind";

const at = (id: string) => {
  const w = WAYPOINTS.find((w) => w.id === id);
  assert.ok(w, id);
  return w;
};
const BIRD = at("companion");
const DUSK = at("katawaredoki");
const leaving = BIRD.at + BIRD.hold;

test("petals fall while he is near the cherry: the opening, the grove, the profile, the papers and the bird", () => {
  for (const id of ["arrival", "grove", "profile", "wishes", "companion"]) {
    const w = at(id);
    assert.equal(petalPresence(w.at, false), 1, id);
    assert.equal(petalPresence(w.at + w.hold, false), 1, `${id} hold`);
  }
  assert.equal(
    petalPresence(0.5 * (at("profile").at + at("wishes").at), false),
    1,
  );
});

test("they fade on the way from the bird to Katawaredoki, and are gone from there to the end", () => {
  let last = 1;
  // The first half of the way, while he still stands.
  for (let k = 1; k < 10; k++) {
    const p = leaving + (k / 20) * (DUSK.at - leaving);
    assert.notEqual(characterState(p), "LyingDown");
    const shown = petalPresence(p, false);
    assert.ok(shown > 0 && shown < 1, `${p}: ${shown}`);
    assert.ok(shown <= last, `fades, never returns, at ${p}`);
    last = shown;
  }
  for (let p = leaving; p <= 1; p += 0.001)
    if (characterState(p) === "LyingDown")
      assert.equal(petalPresence(p, false), 0, `lying at ${p}`);
  for (let p = DUSK.at; p <= 1; p += 0.005)
    assert.equal(petalPresence(p, false), 0, `${p}`);
  for (const id of ["katawaredoki", "constellations", "horizon"])
    assert.equal(petalPresence(at(id).at, false), 0, id);
  assert.equal(petalPresence(1, false), 0);
});

test("the same places on an upright screen, whose waypoints share the progress", () => {
  const narrow = waypointsFor(0.5);
  for (let p = 0; p <= 1; p += 0.01)
    assert.equal(petalPresence(p, false, narrow), petalPresence(p, false));
});

test("paused, no petal falls anywhere on the journey", () => {
  for (let p = 0; p <= 1; p += 0.01) assert.equal(petalPresence(p, true), 0);
});

test("the wind stops on pause: its clock holds and nothing is pushed", () => {
  advanceWind(1 / 60, false, 0);
  const time = WIND.windTime.value;
  assert.ok(WIND.windStrength.value > 0);
  for (const timeOfDay of [0, 0.5, 1]) {
    advanceWind(0.5, true, timeOfDay);
    assert.equal(WIND.windTime.value, time, "the clock holds");
    assert.equal(WIND.windStrength.value, 0, "foliage at rest");
  }
  advanceWind(1 / 60, false, 0);
  assert.ok(WIND.windTime.value > time, "and runs again on play");
  assert.ok(WIND.windStrength.value > 0);
});

test("a paper never swings or turns past today's limits", () => {
  for (const timeOfDay of [0, 0.25, 0.5, 0.75, 1]) {
    advanceWind(0, false, timeOfDay);
    for (let t = 0; t < 600; t += 0.05)
      for (let i = 0; i < 6; i++) {
        const { lean, turn } = paperSway(t, 4.9 + 0.1 * i, -4.4, i);
        assert.ok(Math.abs(lean) <= 1, `lean ${lean}`);
        assert.ok(Math.abs(turn) <= 1, `turn ${turn}`);
      }
  }
});
