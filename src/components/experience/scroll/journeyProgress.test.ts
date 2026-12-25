import assert from "node:assert/strict";
import { test } from "node:test";
import { readJourneyProgress, subscribeJourneyProgress } from "./journeyProgress";

test("without the scene there is no journey: the progress stays 0 wherever the page is (#220)", () => {
  const dataset: Record<string, string> = {};
  const track = {
    offsetHeight: 10980,
    top: -5040,
    querySelector: () => ({ offsetHeight: 900 }),
    getBoundingClientRect: () => ({ top: track.top }),
  };
  Object.assign(globalThis, {
    document: { documentElement: { dataset }, getElementById: () => track },
    getComputedStyle: () => ({ marginBottom: "0px" }),
  });
  assert.equal(readJourneyProgress(), 0.5);

  // WebGL is missing, or the scene failed: the track is one screen tall from now on, and
  // no resize says so (SceneStage.tsx, globals.css).
  dataset.scene = "static";
  track.offsetHeight = 900;
  for (const top of [-1400, -1200, -300]) {
    track.top = top;
    assert.equal(readJourneyProgress(), 0);
  }
});

test("when the screen changes size the page goes to the same view, not to the same scroll", () => {
  const listeners: Record<string, () => void> = {};
  const track = {
    offsetHeight: 12660,
    y: 0,
    querySelector: () => ({ offsetHeight: 844 }),
    getBoundingClientRect: () => ({ top: -track.y }),
  };
  const scrolls: number[] = [];
  Object.assign(globalThis, {
    document: { documentElement: { dataset: {} }, getElementById: () => track },
    window: {
      addEventListener: (name: string, listener: () => void) => (listeners[name] = listener),
      removeEventListener: () => {},
      matchMedia: () => ({ addEventListener: () => {}, removeEventListener: () => {} }),
      scrollTo: ({ top }: { top: number }) => scrolls.push((track.y = top)),
    },
  });
  const unsubscribe = subscribeJourneyProgress(() => {});
  track.y = 0.3 * (12660 - 844);
  listeners.scroll();

  // Nothing changed for the track (a toolbar that hides): the page is left alone.
  listeners.resize();
  assert.deepEqual(scrolls, []);

  track.offsetHeight = 5850;
  track.querySelector = () => ({ offsetHeight: 390 });
  listeners.resize();
  assert.equal(Math.round(track.y), 0.3 * (5850 - 390));
  assert.ok(Math.abs(readJourneyProgress() - 0.3) < 1e-9);
  unsubscribe();
});
