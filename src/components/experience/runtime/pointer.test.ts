import assert from "node:assert/strict";
import { test } from "node:test";

/** A device whose main pointer is precise (a mouse) or not, before the page reads it. */
async function device(precise: boolean) {
  const query = Object.assign(new EventTarget(), { matches: precise });
  const page = Object.assign(new EventTarget(), { matchMedia: () => query });
  Object.assign(globalThis, { window: page });
  const { pointerInUse, subscribePointer } = (await import(
    `./pointer.ts?${Math.random()}`
  )) as typeof import("./pointer");
  const use = (pointerType: string, type = "pointerdown") =>
    page.dispatchEvent(Object.assign(new Event(type), { pointerType }));
  return { pointerInUse, subscribePointer, use, query };
}

test("before any pointer is used, the device's main one decides", async () => {
  assert.equal((await device(true)).pointerInUse(), "mouse");
  assert.equal((await device(false)).pointerInUse(), "touch");
});

test("on a device with both, the last one used decides, and each listener hears it", async () => {
  const { pointerInUse, subscribePointer, use } = await device(true);
  const heard = [0, 0];
  const stops = [0, 1].map((i) => subscribePointer(() => heard[i]++));
  use("touch");
  assert.equal(pointerInUse(), "touch");
  use("touch", "pointermove");
  assert.deepEqual(heard, [1, 1], "only a change is told");
  use("mouse", "pointermove");
  assert.equal(pointerInUse(), "mouse");
  assert.deepEqual(heard, [2, 2]);
  use("pen");
  assert.equal(pointerInUse(), "touch", "a pen taps");
  use("");
  assert.equal(pointerInUse(), "touch", "an unknown pointer says nothing");
  stops.forEach((stop) => stop());
  use("mouse");
  assert.deepEqual(heard, [3, 3]);
});

test("a tablet that gets a mouse is told, until a pointer is used", async () => {
  const { pointerInUse, subscribePointer, use, query } = await device(false);
  let heard = 0;
  subscribePointer(() => heard++);
  query.matches = true;
  query.dispatchEvent(new Event("change"));
  assert.equal(pointerInUse(), "mouse");
  assert.equal(heard, 1);
  use("touch");
  assert.equal(pointerInUse(), "touch");
});
