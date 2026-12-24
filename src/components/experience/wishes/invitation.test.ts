import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { TEXTS } from "../../../i18n/texts";
import { setLoading } from "../runtime/loading";
import {
  paperCue,
  revealedPaper,
  setRevealedPaper,
} from "../scene/revealedPaper";

// The scene is on screen, and the loading screen closed.
setLoading({ open: false, ready: true });

const read = (path: string) =>
  readFileSync(new URL(path, import.meta.url), "utf8");
const css = read("../../../app/globals.css");
const wishes = read("./Wishes.tsx");
const tanabata = read("../scene/Tanabata.tsx");

/** The rules that hold only while the papers hang in the scene, and the ones before. */
const HUNG =
  '\nhtml[data-papers="hung"]:has(.scene-stage[data-ready="true"]) {';
const [before, after] = css.split(HUNG);

test("over the papers, the text says what to do by the pointer; without them, nothing to tap", () => {
  const { touch, mouse } = TEXTS.en.wishes.invitation;
  assert.match(wishes, /<Invitation text=\{texts\.invitation\} \/>/);
  assert.equal(touch, "Tap a paper to see how it was built.");
  assert.equal(mouse, "Click a paper to see how it was built.");
  assert.match(before, /\n\.over-scene \{\s*display: none;/);
  const hung = after.slice(0, after.indexOf("\n}\n"));
  assert.match(hung, /\.wishes \.without-scene \{\s*display: none;/);
  assert.match(hung, /\.wishes \.over-scene \{\s*display: inline;/);
});

test("a paper pointed at, focused or tapped ends the paper's own turn for the visit", () => {
  // Long enough to have it turning, whatever the wait.
  const turning = () => {
    for (let t = 0; t < 30; t += 0.1) if (paperCue.step(true, 0.1)) return true;
    return false;
  };
  setRevealedPaper(null); // on mount: not the visitor
  assert.equal(turning(), true);
  assert.equal(revealedPaper(), null, "its turn is not a selection");
  setRevealedPaper("grove");
  assert.equal(turning(), false);
  setRevealedPaper(null);
  assert.equal(turning(), false);
});

test("the turn waits for the papers to be in view, and for motion to be allowed", () => {
  assert.match(
    tanabata,
    /paperCue\.step\(lowest\.current > 0 && !still, delta\)/,
  );
});

test("after the first tap, the card's link is a button at least 44 px tall", () => {
  assert.match(wishes, /className="wish-open"/);
  const open = after.match(/\n {2}\.wish-open \{([^}]*)\}/);
  assert.ok(open);
  assert.match(open[1], /min-height: 2\.75rem/);
  assert.match(open[1], /border-radius: 999px/);
});
