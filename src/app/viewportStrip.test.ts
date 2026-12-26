import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const css = readFileSync(new URL("./globals.css", import.meta.url), "utf8");
const progress = readFileSync(
  new URL(
    "../components/experience/scroll/journeyProgress.ts",
    import.meta.url,
  ),
  "utf8",
);

// The rules of the large viewport, where the scene runs: one block (#141).
const block = css.match(
  /@media \(scripting: enabled\) \{\s*html:not\(\[data-scene="static"\]\) \{([^]*?)\n  \}\n([^]*?)\n\}/,
);

test("where the scene runs, its stage is as tall as the large viewport and takes the small one's room", () => {
  assert.ok(block, 'a block for html:not([data-scene="static"]), behind scripting');
  const hero = block[1].match(/\.hero \{([^}]*)\}/);
  assert.ok(hero, "the stage in it");
  assert.match(hero[1], /height:\s*100lvh/);
  assert.match(hero[1], /margin-bottom:\s*calc\(100svh - 100lvh\)/);
  assert.doesNotMatch(block[0], /dvh/, "no dynamic unit: the canvas would resize on scroll");
});

test("without the scene, the stage stays one small viewport tall", () => {
  const hero = css.match(/\n\.hero \{([^}]*)\}/);
  assert.ok(hero);
  assert.match(hero[1], /height:\s*100svh/);
  assert.doesNotMatch(hero[1], /lvh|margin/);
});

test("the scrim of the projects' list, which sticks over the scene, reaches the large viewport", () => {
  assert.ok(block);
  const stage = block[1].match(/\.wishes-stage \{([^}]*)\}/);
  assert.ok(stage);
  // Down, with no room taken: a shadow as dark as the scrim.
  assert.match(
    stage[1],
    /box-shadow:\s*0 calc\(100lvh - 100svh\) rgb\(23 26 23 \/ 0\.72\)/,
  );
  // Not over the hung papers, where the stage has no scrim.
  assert.match(
    block[2],
    /html\[data-papers="hung"\]:has\(\.scene-stage\[data-ready="true"\]\) \.wishes-stage \{\s*box-shadow:\s*none;?\s*\}/,
  );
  // The other screens' scrims end where the next one starts, or the page does.
  assert.doesNotMatch(block[0], /constellations-screen|horizon-screen/);
});

test("the journey's range is the track less the stage's footprint, the small viewport, as the anchors are", () => {
  assert.match(progress, /getComputedStyle\(sticky\)\.marginBottom/);
});

// Com a barra do celular recolhida, os textos que se abrem vão até o fim da tela visível.
test("the cards of the papers and the panels of the stars use the screen on view", () => {
  const lifts = [...css.matchAll(/--lift: min\(0px, (\d+\w+)/g)].map((m) => m[1]);
  assert.deepEqual(lifts, ["100dvh", "100dvh"]);
  const panels = [...css.matchAll(/max-height: calc\((\d+\w+) - [\d.]+rem - var\(--stars-bottom/g)].map((m) => m[1]);
  assert.deepEqual(panels, ["100dvh", "100dvh"]);
  // The stage that holds the cards is as tall as the scene, and takes the small one's room.
  assert.match(css, /--under: calc\(100lvh - 100dvh\);\s*display: block;\s*height: 100lvh;[^}]*margin-bottom: calc\(100svh - 100lvh\);/);
});

test("on an upright phone the stage, not the fixed copy, draws the end of the opening's scrim", () => {
  assert.match(css, /\.hero-copy::after \{\s*content: none;\s*\}\s*html:not\(\[data-scene="static"\]\) \.hero::after \{[^}]*inset: 100svh 0 auto;[^}]*animation: hero-copy-fade/);
});
