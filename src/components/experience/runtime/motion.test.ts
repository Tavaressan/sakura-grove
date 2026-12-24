import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { TEXTS } from "../../../i18n/texts";
import {
  initialPaused,
  motionPaused,
  saveChoice,
  setMotionPaused,
  subscribeMotion,
} from "./motion";

const memory = (saved?: string) => {
  const items = new Map<string, string>();
  if (saved !== undefined) items.set("groveMotion", saved);
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  };
};

const read = (path: string) =>
  readFileSync(new URL(path, import.meta.url), "utf8");

test("a visit starts playing, or paused with reduced motion", () => {
  assert.equal(initialPaused({ storage: memory(), reduced: false }), false);
  assert.equal(initialPaused({ storage: memory(), reduced: true }), true);
  assert.equal(initialPaused({ storage: null, reduced: true }), true);
});

test("the visitor's choice is remembered for the visit, over the preference", () => {
  const storage = memory();
  saveChoice(storage, true);
  assert.equal(initialPaused({ storage, reduced: false }), true);
  saveChoice(storage, false);
  assert.equal(initialPaused({ storage, reduced: true }), false);
});

test("the store tells its listeners", () => {
  let calls = 0;
  const stop = subscribeMotion(() => calls++);
  setMotionPaused(true);
  assert.equal(motionPaused(), true);
  setMotionPaused(false);
  assert.equal(motionPaused(), false);
  stop();
  setMotionPaused(true);
  assert.equal(calls, 2);
});

test("one button, twice: near the opening and at the foot of the Horizon", () => {
  const page = read("../../../app/Home.tsx");
  const hero = page.match(/<section className="hero-copy"[\s\S]*?<\/section>/);
  assert.ok(hero);
  assert.match(hero[0], /<MotionToggle \/>/);
  const horizon = page.match(/<section[^>]*id="horizon"[\s\S]*?<\/section>/);
  assert.ok(horizon);
  assert.match(horizon[0], /<MotionToggle \/>/);
  const toggle = read("../../MotionToggle.tsx");
  assert.match(toggle, /paused \? motion\.play : motion\.pause/);
  assert.deepEqual(TEXTS.en.motion, {
    play: "Play motion",
    pause: "Pause motion",
  });
  // The label says what it does; a pressed state on top of it would say it twice.
  assert.doesNotMatch(toggle, /aria-pressed/);
});

test("the ambient motion follows it", () => {
  for (const file of [
    "../scene/Character.tsx",
    "../scene/Bird.tsx",
    "../scene/Tanabata.tsx",
    "../scene/StarReflection.tsx",
    "../scene/dusk.ts",
  ]) {
    assert.match(read(file), /motionPaused\(\)/, file);
  }
});

test("the camera and the length of the scroll do not", () => {
  assert.doesNotMatch(read("../camera/JourneyCamera.tsx"), /motion"/);
  assert.doesNotMatch(read("../camera/waypoints.ts"), /motion"/);
  const css = read("../../../app/globals.css");
  for (const rule of css.matchAll(/([^{}]*)\{[^{}]*--journey-length:\s*\d/g)) {
    assert.doesNotMatch(rule[1], /data-motion/);
  }
});

test("without the scene there is nothing to pause: no button", () => {
  const css = read("../../../app/globals.css");
  assert.match(
    css,
    /html\[data-scene="static"\] \.motion-toggle \{\s*display: none;/,
  );
  assert.match(
    css,
    /@media \(scripting: none\) \{\s*\.motion-toggle \{\s*display: none;/,
  );
});
