import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { loadOnce } from "./loadOnce";

const tsx = readFileSync(
  new URL("./SoundControl.tsx", import.meta.url),
  "utf8",
);

test("a failed load is told and forgotten, and the next turn tries again (#220)", async () => {
  const slot: { current: Promise<string | null> | null } = { current: null };
  const failures: unknown[] = [];
  const failed = (error: unknown) => void failures.push(error);
  const offline: unknown = new Error("offline");
  loadOnce(slot, (): Promise<string> => Promise.reject(offline), failed);
  // What waits for the engine gets none, instead of a rejection nobody handles.
  assert.equal(await slot.current, null);
  assert.deepEqual(failures, [offline]);
  assert.equal(slot.current, null);

  loadOnce(slot, () => Promise.resolve("engine"), failed);
  assert.equal(await slot.current, "engine");
  assert.equal(failures.length, 1);
});

test("the engine loads only once", async () => {
  const slot: { current: Promise<number | null> | null } = { current: null };
  let loads = 0;
  const load = () => Promise.resolve(++loads);
  const failed = () => assert.fail("the load did not fail");
  loadOnce(slot, load, failed);
  loadOnce(slot, load, failed);
  assert.equal(await slot.current, 1);
  assert.equal(loads, 1);
});

test("the button loads the engine that way, and goes back to Off when it fails", () => {
  assert.match(tsx, /loadOnce\(\s*engine,/);
  assert.match(
    tsx,
    /setSoundSettings\(\{ \.\.\.soundSettings\(\), on: false \}\)/,
  );
});
