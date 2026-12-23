import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_SOUND, readSound, SOUND_KEY, writeSound } from "./settings";

const memory = (saved?: string) => {
  const items = new Map<string, string>();
  if (saved !== undefined) items.set(SOUND_KEY, saved);
  return {
    items,
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  };
};

test("a first visit starts with the sound off", () => {
  assert.equal(DEFAULT_SOUND.on, false);
  assert.equal(readSound(memory()).on, false);
  assert.equal(readSound(null).on, false);
});

test("a visit never starts with the sound on, even after one that left it on", () => {
  const storage = memory();
  writeSound(storage, { ...DEFAULT_SOUND, on: true });
  assert.equal(readSound(storage).on, false);
  assert.equal(readSound(memory(JSON.stringify({ on: true }))).on, false);
});

test("the volumes are kept across visits", () => {
  const storage = memory();
  writeSound(storage, { on: true, ambience: 0.2, effects: 0, music: 0.9 });
  assert.deepEqual(readSound(storage), {
    on: false,
    ambience: 0.2,
    effects: 0,
    music: 0.9,
  });
});

test("a broken or foreign value falls back to the defaults, volume by volume", () => {
  assert.deepEqual(readSound(memory("not json")), DEFAULT_SOUND);
  assert.deepEqual(readSound(memory("null")), DEFAULT_SOUND);
  assert.deepEqual(
    readSound(
      memory(JSON.stringify({ ambience: 3, effects: "x", music: 0.3 })),
    ),
    { ...DEFAULT_SOUND, ambience: 1, music: 0.3 },
  );
});

test("storage that throws leaves the defaults and does not throw", () => {
  const broken = {
    getItem: () => {
      throw new Error("denied");
    },
    setItem: () => {
      throw new Error("denied");
    },
  };
  assert.deepEqual(readSound(broken), DEFAULT_SOUND);
  assert.doesNotThrow(() => writeSound(broken, DEFAULT_SOUND));
});
