import assert from "node:assert/strict";
import { test } from "node:test";
import { readJourneyProgress } from "./journeyProgress";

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
