import assert from "node:assert/strict";
import { test } from "node:test";
import { WAYPOINTS } from "../experience/camera/waypoints";
import { ambienceLayers, starsCameOut, timesOfDay } from "./mix";

const at = (id: string) => {
  const w = WAYPOINTS.find((w) => w.id === id);
  assert.ok(w, id);
  return w.at;
};

test("the four times of day share the whole mix at every progress", () => {
  for (let i = 0; i <= 1000; i++) {
    const t = timesOfDay(i / 1000);
    const sum = t.afternoon + t.golden + t.night + t.dawn;
    assert.ok(Math.abs(sum - 1) < 1e-9, `${i / 1000}: ${sum}`);
  }
});

test("the afternoon at the start, the golden hour at Katawaredoki, the night at the stars, the dawn at the horizon", () => {
  assert.equal(timesOfDay(0).afternoon, 1);
  assert.equal(timesOfDay(at("katawaredoki")).golden, 1);
  assert.equal(timesOfDay(at("constellations")).night, 1);
  assert.equal(timesOfDay(at("horizon")).dawn, 1);
});

test("birds in the afternoon and at dawn, insects and water at night", () => {
  const afternoon = ambienceLayers(0);
  const golden = ambienceLayers(at("katawaredoki"));
  const night = ambienceLayers(at("constellations"));
  const dawn = ambienceLayers(at("horizon"));
  assert.equal(afternoon.insects, 0);
  assert.ok(
    afternoon.birds > golden.birds,
    "the birds recede at the golden hour",
  );
  assert.ok(golden.insects > afternoon.insects, "the insects come in");
  assert.equal(night.birds, 0);
  assert.ok(night.insects > golden.insects);
  assert.ok(night.water > afternoon.water && night.water > dawn.water);
  assert.ok(dawn.birds > night.birds, "the birds return at dawn");
});

test("the layers crossfade: no jump between two near progresses", () => {
  let last = ambienceLayers(0);
  for (let i = 1; i <= 2000; i++) {
    const next = ambienceLayers(i / 2000);
    for (const k of Object.keys(next) as (keyof typeof next)[]) {
      assert.ok(Math.abs(next[k] - last[k]) < 0.05, `${k} at ${i / 2000}`);
      assert.ok(next[k] >= 0 && next[k] <= 1, `${k} in range`);
    }
    last = next;
  }
});

test("the constellations' cue sounds once, when the stars come out on the way there", () => {
  const night = at("constellations");
  assert.equal(starsCameOut(at("katawaredoki"), night), true);
  assert.equal(starsCameOut(night, night + 0.001), false, "already out");
  assert.equal(starsCameOut(night, at("katawaredoki")), false, "going back");
  assert.equal(starsCameOut(0, at("companion")), false);
  let count = 0;
  for (let i = 1; i <= 1000; i++)
    if (starsCameOut((i - 1) / 1000, i / 1000)) count++;
  assert.equal(count, 1);
});
