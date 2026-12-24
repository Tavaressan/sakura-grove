import assert from "node:assert/strict";
import { test } from "node:test";
import { createCue } from "./cue";
import { setLoading } from "./loading";

// The scene is on screen, and the loading screen closed, but where a test says otherwise.
setLoading({ open: false, ready: true });

const memory = () => {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  };
};

const FRAME = 1 / 60;

/** Runs a cue for some seconds of frames; returns for how many of them it showed. */
function run(
  cue: ReturnType<typeof createCue>,
  ready: boolean,
  seconds: number,
) {
  let shown = 0;
  for (let t = 0; t < seconds; t += FRAME)
    if (cue.step(ready, FRAME)) shown += FRAME;
  return shown;
}

const make = (storage: ReturnType<typeof memory> | null = memory()) =>
  createCue("groveTest", { wait: 4, length: 2 }, () => storage);

test("it waits, shows once, and never again", () => {
  const cue = make();
  assert.equal(run(cue, true, 3.9), 0);
  const shown = run(cue, true, 10);
  assert.ok(Math.abs(shown - 2) < 0.1, `showed for ${shown} s`);
  assert.equal(run(cue, true, 60), 0);
});

test("the wait counts only what is on screen without a break", () => {
  const cue = make();
  run(cue, true, 3);
  run(cue, false, 1);
  assert.equal(run(cue, true, 3), 0);
  assert.ok(run(cue, true, 4) > 0);
});

test("what it points at leaves the screen: it stops, and does not come back", () => {
  const cue = make();
  run(cue, true, 5);
  assert.equal(cue.step(false, FRAME), false);
  assert.equal(run(cue, true, 60), 0);
});

test("the visitor gets there first, or in the middle of it: no cue after that", () => {
  const first = make();
  run(first, true, 2);
  first.end();
  assert.equal(run(first, true, 60), 0);

  const middle = make();
  run(middle, true, 5);
  assert.equal(middle.step(true, FRAME), true);
  middle.end();
  assert.equal(middle.step(true, FRAME), false);
});

test("once per visit: a page opened later in the visit does not repeat it", () => {
  const storage = memory();
  const cue = make(storage);
  run(cue, true, 4.5); // reloaded in the middle of it
  assert.equal(run(make(storage), true, 60), 0);

  const other = memory();
  make(other).end();
  assert.equal(run(make(other), true, 60), 0);
});

test("without storage it still shows once per page", () => {
  const cue = make(null);
  assert.ok(run(cue, true, 10) > 0);
  assert.equal(run(cue, true, 60), 0);
});

test("while the scene cannot be seen, the wait does not count and nothing is spent", () => {
  const unseen = [
    ["the loading screen covers the page", { open: true, ready: false }],
    ["the loading screen fades out", { open: true, ready: true }],
    ["the visitor went on without waiting", { open: false, ready: false }],
    ["a visitor who saw the scene before", { open: null, ready: false }],
  ] as const;
  for (const [when, loading] of unseen) {
    const storage = memory();
    const cue = make(storage);
    setLoading(loading);
    assert.equal(run(cue, true, 20), 0, when);
    assert.equal(storage.getItem("groveTest"), null, when);
    // The scene shows: the whole wait, and then the cue.
    setLoading({ open: false, ready: true });
    assert.equal(run(cue, true, 3.9), 0, when);
    assert.ok(run(cue, true, 4) > 0, when);
  }
});

test("a scene that comes before the loading screen would open shows its cue", () => {
  setLoading({ open: null, ready: true });
  assert.ok(run(make(), true, 10) > 0);
  setLoading({ open: false, ready: true });
});

test("a long frame, as after a hidden tab, does not spend the wait", () => {
  const cue = make();
  assert.equal(cue.step(true, 30), false);
  assert.equal(run(cue, true, 3), 0);
});
