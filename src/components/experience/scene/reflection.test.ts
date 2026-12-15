import assert from "node:assert/strict";
import { test } from "node:test";
import { QUALITY_PROFILES } from "../runtime/quality";
import { REFLECTION_DELAY, followStar, stillEcho, wobbles } from "./reflection";
import { setPointedTool, setSelectedTool } from "./selectedTool";

/** Steps an echo through `seconds` of frames at 60 fps; returns its last glow. */
function run(
  echo: ReturnType<typeof stillEcho>,
  slug: string,
  seconds: number,
) {
  let glow = echo.glow;
  for (let t = 0; t < seconds; t += 1 / 60)
    glow = followStar(echo, slug, 1 / 60);
  return glow;
}

test("a selected tool's reflection brightens a moment after its star", () => {
  setSelectedTool(null);
  setPointedTool(null);
  const rust = stillEcho();
  const java = stillEcho();
  run(rust, "rust", 1);
  assert.equal(rust.glow, 0);

  setSelectedTool("rust");
  // The star brightens at once; the reflection waits.
  assert.equal(run(rust, "rust", REFLECTION_DELAY * 0.8), 0);
  assert.ok(run(rust, "rust", 0.5) > 0, "brightens after the delay");
  assert.equal(run(rust, "rust", 2), 1);
  assert.equal(run(java, "java", 2), 0, "the others stay dim");

  // And it dims a moment after the panel closes.
  setSelectedTool(null);
  assert.equal(run(rust, "rust", REFLECTION_DELAY * 0.8), 1);
  assert.equal(run(rust, "rust", 2), 0);
});

test("a focused tool's reflection brightens too", () => {
  setSelectedTool(null);
  setPointedTool("java");
  const java = stillEcho();
  assert.equal(run(java, "java", 2), 1);
  setPointedTool(null);
});

test("a tool lit for less than the delay leaves its reflection dark", () => {
  setSelectedTool(null);
  setPointedTool(null);
  const kotlin = stillEcho();
  setPointedTool("kotlin");
  run(kotlin, "kotlin", REFLECTION_DELAY / 2);
  setPointedTool(null);
  assert.equal(run(kotlin, "kotlin", 2), 0);
});

test("the reflection is a quality setting; its wobble is still on a phone and with reduced motion", () => {
  const { desktop, mobile } = QUALITY_PROFILES;
  assert.notEqual(desktop.reflection, "off");
  assert.notEqual(
    mobile.reflection,
    "off",
    "a phone keeps the reflection (S5)",
  );
  assert.equal(wobbles(desktop, false), true);
  assert.equal(wobbles(desktop, true), false, "reduced motion");
  assert.equal(wobbles(mobile, false), false, "phone");
});
