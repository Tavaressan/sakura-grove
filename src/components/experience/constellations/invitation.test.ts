import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { TEXTS } from "../../../i18n/texts";
import { setLoading } from "../runtime/loading";
import {
  setPointedTool,
  setSelectedTool,
  starCue,
} from "../scene/selectedTool";

// The scene is on screen, and the loading screen closed.
setLoading({ open: false, ready: true });

const read = (path: string) =>
  readFileSync(new URL(path, import.meta.url), "utf8");
const css = read("../../../app/globals.css");
const list = read("./Constellations.tsx");
const stars = read("../scene/Stars.tsx");

const LIT = '\nhtml[data-stars="lit"]:has(.scene-stage[data-ready="true"]) {';
const lit = css.split(LIT)[1].split("\n}\n")[0];

test("over the stars, the text says what to do by the pointer; without them, nothing to tap", () => {
  assert.match(list, /<Invitation text=\{stars\.invitation\} \/>/);
  assert.deepEqual(TEXTS.en.stars.invitation, {
    plain: "Each star is a tool I have used in my projects.",
    touch: "Each circled star is a tool. Tap one to see where I used it.",
    mouse: "Each circled star is a tool. Click one to see where I used it.",
  });
  assert.match(lit, /\.constellations \.without-scene \{\s*display: none;/);
  assert.match(lit, /\.constellations \.over-scene \{\s*display: inline;/);
});

test("the pulse is only for the main stars, once, around the drawn star", () => {
  assert.match(list, /data-main=\{main\}/);
  const rule = lit.match(
    /\n {2}\.constellations\[data-cue="pulse"\]\s+\.tool\[data-main="true"\]\s+\.tool-star::before \{([^}]*)\}/,
  );
  assert.ok(rule);
  // One run, and nothing that moves the ring's centre (its place is `translate`).
  assert.match(rule[1], /animation: star-pulse 1400ms [a-z-]+;/);
  const frames = css.match(/@keyframes star-pulse \{([^]*?)\n\}/);
  assert.ok(frames);
  assert.doesNotMatch(frames[1], /translate|transform|inset/);
});

test("with motion paused, or reduced, the ring shows still", () => {
  const rule = lit.match(
    /\n {2}\.constellations\[data-cue="still"\]\s+\.tool\[data-main="true"\]\s+\.tool-star::before \{([^}]*)\}/,
  );
  assert.ok(rule);
  assert.doesNotMatch(rule[1], /animation/);
  assert.match(rule[1], /border-color: /);
});

test("pausing in the middle of the pulse holds it, and playing goes on: it does not start again", () => {
  const rule = lit.match(
    /&\[data-motion="paused"\]\s+\.constellations\[data-cue="pulse"\]\s+\.tool\[data-main="true"\]\s+\.tool-star::before \{([^}]*)\}/,
  );
  assert.ok(rule);
  assert.match(rule[1], /^\s*animation-play-state: paused;\s*$/);
});

test("opening a panel ends the pulse for the visit; a finger passing over a star does not", () => {
  const shows = () => {
    for (let t = 0; t < 30; t += 0.1) if (starCue.step(true, 0.1)) return true;
    return false;
  };
  setSelectedTool(null); // on mount: not the visitor
  setPointedTool("rust");
  setPointedTool(null);
  assert.equal(shows(), true);
  setSelectedTool("rust");
  assert.equal(starCue.step(true, 0.1), false);
  setSelectedTool(null);
  assert.equal(shows(), false);
});

test("the pulse waits for the stars to be out", () => {
  assert.match(stars, /starCue\.step\(inView && drawn > STARS_OUT, delta\)/);
});
