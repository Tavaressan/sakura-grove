import assert from "node:assert/strict";
import { test } from "node:test";
import { easeTravel, travelTime } from "./glide";
import { createStopGate, restingPlace, stopPast } from "./stopGate";

const STOPS = [0, 1360, 2720, 3780, 5040];
type Gate = ReturnType<typeof createStopGate>;

/** Pushes `deltas` one every `every` ms, with the page following at once. */
function gesture(gate: Gate, deltas: number[], from: { y: number; time: number }, every = 16) {
  let { y, time } = from;
  for (const delta of deltas) {
    time += every;
    y = gate.push({ time, delta, y }, STOPS);
  }
  return { y, time };
}
const later = (at: { y: number; time: number }, ms: number) => ({ ...at, time: at.time + ms });
/** A flick on a trackpad: strong, then the momentum dies out, as macOS sends it. */
const flick = Array.from({ length: 90 }, (_, i) => Math.max(1, 180 * Math.exp((-i * 16) / 325)));

test("a flick that would cross the whole journey ends at the next stop", () => {
  assert.ok(flick.reduce((a, b) => a + b) > 3000, "it is that strong");
  const end = gesture(createStopGate(), flick, { y: 0, time: 0 });
  assert.equal(end.y, STOPS[1]);
});

test("and another one goes on from there, one stop at a time, both ways", () => {
  const gate = createStopGate();
  let at = { y: 0, time: 0 };
  for (const stop of STOPS.slice(1)) {
    at = later(gesture(gate, flick, at), 300);
    assert.equal(at.y, stop);
  }
  for (const stop of STOPS.slice(0, -1).reverse()) {
    at = later(gesture(gate, flick.map((d) => -d), at), 300);
    assert.equal(at.y, stop);
  }
});

test("a new flick over the momentum of the last one goes on", () => {
  const gate = createStopGate();
  const held = gesture(gate, flick.slice(0, 60), { y: 0, time: 0 });
  assert.equal(held.y, STOPS[1]);
  assert.equal(gesture(gate, flick, held).y, STOPS[2]);
});

test("a page that falls behind does not take one flick for two", () => {
  for (const late of [50, 80, 120, 160])
    for (const at of [300, 400, 500, 600, 700]) {
      const gate = createStopGate();
      let y = 0;
      let owed = 0;
      for (const [i, delta] of flick.entries()) {
        const time = i * 16;
        owed += delta;
        // O navegador soma num evento só os que não conseguiu entregar.
        if (time >= at && time < at + late) continue;
        y = gate.push({ time, delta: owed, y }, STOPS);
        owed = 0;
      }
      assert.equal(y, STOPS[1], `${late} ms late at ${at} ms`);
    }
});

test("a wheel that never stops turning is held a moment, then goes on", () => {
  const gate = createStopGate();
  const notches = (n: number) => Array<number>(n).fill(120);
  const held = gesture(gate, notches(17), { y: 0, time: 0 }, 60);
  assert.equal(held.y, STOPS[1]);
  assert.equal(gesture(gate, notches(8), held, 60).y, STOPS[1]);
  assert.ok(gesture(gate, notches(12), later(held, 480), 60).y > STOPS[1]);
});

test("a scroll again while the page still arrives at the stop goes past it", () => {
  const gate = createStopGate();
  gesture(gate, flick, { y: 0, time: 0 });
  // A página ainda vem 80 px atrás da parada.
  assert.equal(gate.push({ time: 5000, delta: 120, y: STOPS[1] - 80 }, STOPS), STOPS[1] + 120);
});

test("a key held down stops at the next view until it is pressed again", () => {
  const gate = createStopGate();
  let y = 0;
  let time = 0;
  const press = (starts: boolean) => (y = gate.push({ time: (time += 33), delta: 787, y, starts }, STOPS));
  press(true);
  for (let i = 0; i < 60; i++) press(false);
  assert.equal(y, STOPS[1]);
  press(true);
  assert.equal(y, STOPS[1] + 787);
});

test("past the last stop, or before the first, nothing holds the scroll", () => {
  assert.equal(stopPast(STOPS, STOPS[4], 1), null);
  assert.equal(stopPast(STOPS, 0, -1), null);
  assert.equal(stopPast(STOPS, 1359.4, 1), 2720, "a rounded position is the stop itself");
});

test("let go between two stops, the page rests at the one ahead", () => {
  assert.equal(restingPlace(STOPS, 700, 1, 900), 1360);
  assert.equal(restingPlace(STOPS, 700, -1, 900), 0);
  assert.equal(restingPlace(STOPS, 1360, 1, 900), null, "at a stop it stays");
  assert.equal(restingPlace(STOPS, 100, 1, 900), 1360, "one notch of the wheel goes on");
  assert.equal(restingPlace(STOPS, 20, 1, 900), 0, "a brush of the trackpad: back");
  assert.equal(restingPlace(STOPS, 20, 1, 900, 0), 1360, "a key always goes on");
});

test("a walk starts at the page's speed and never passes its end", () => {
  for (const speed of [0, 1, 2, 3, 9]) {
    let last = 0;
    for (let t = 0; t <= 1.0001; t += 0.01) {
      const v = easeTravel(Math.min(1, t), speed);
      assert.ok(v >= last - 1e-9 && v <= 1 + 1e-9, `${speed} at ${t}`);
      last = v;
    }
    assert.ok(Math.abs(last - 1) < 1e-9);
  }
  assert.ok(travelTime(1.4) < travelTime(2.8) && travelTime(20) <= 7000);
});
