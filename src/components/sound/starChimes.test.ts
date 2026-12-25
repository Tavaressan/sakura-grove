import assert from "node:assert/strict";
import { test } from "node:test";
import { FIGURES } from "../experience/constellations/skyMap";
import { SIDEREAL_TIME, skyDirection } from "../experience/scene/skyTurn";
import { heightInSky, SCALE, STAR_NOTES } from "./starChimes";

test("every tool's star has a note of the scale, and no two in a constellation share one", () => {
  for (const { constellation, tools } of Object.values(FIGURES)) {
    const notes = Object.keys(tools).map((slug) => STAR_NOTES.get(slug));
    for (const n of notes) assert.ok(SCALE.some((s) => s === n), constellation);
    assert.equal(new Set(notes).size, notes.length, constellation);
  }
});

test("the higher the star, the higher the note: the whole scale, from end to end", () => {
  const heights = Object.values(FIGURES).flatMap((f) =>
    Object.entries(f.tools).map(([slug, letter]) => ({
      note: STAR_NOTES.get(slug)!,
      height: heightInSky(...f.stars[letter]),
    })),
  );
  heights.sort((a, b) => a.height - b.height);
  assert.equal(heights[0].note, SCALE[0]);
  const third = Math.floor(heights.length / 3);
  const mean = (list: typeof heights) => list.reduce((sum, h) => sum + h.note, 0) / list.length;
  assert.ok(mean(heights.slice(0, third)) * 1.5 < mean(heights.slice(-third)));
  assert.equal(new Set(heights.map((h) => h.note)).size, SCALE.length);
});

test("the height is the one the scene draws", () => {
  for (const [ra, dec] of [[9.22, -69.72], [14.66, -60.84], [SIDEREAL_TIME, -23.5]])
    assert.ok(Math.abs(heightInSky(ra, dec) - skyDirection(ra, dec).y) < 1e-9);
});
