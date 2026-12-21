import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { WAYPOINTS } from "../camera/waypoints";
import { starsHaveLeft } from "./leaving";

const at = (id: string) => {
  const w = WAYPOINTS.find((w) => w.id === id);
  assert.ok(w, id);
  return w.at;
};
const NIGHT = at("constellations");
const HORIZON = at("horizon");

const css = readFileSync(
  new URL("../../../app/globals.css", import.meta.url),
  "utf8",
);

test("the star buttons are there up to the constellations, and gone at the horizon", () => {
  for (const w of WAYPOINTS)
    assert.equal(starsHaveLeft(w.at), w.id === "horizon", w.id);
});

test("they leave halfway, where the reduced-motion camera jumps to the horizon", () => {
  const half = (NIGHT + HORIZON) / 2;
  assert.equal(starsHaveLeft(half - 1e-6), false);
  assert.equal(starsHaveLeft(half + 1e-6), true);
});

test("their screen stays under the stars until they leave", () => {
  // A share of the scroll, as `top` of .constellations is (globals.css).
  const stay = css.match(
    /--stay: calc\(\(var\(--journey-length\) - 100svh\) \* ([\d.]+)\)/,
  );
  assert.ok(stay, "--stay");
  const share = Number(stay[1]);
  assert.ok(Math.abs(share - (HORIZON - NIGHT) / 2) < 1e-9);
  // Pulled up by its height, then by `top`: from the end of the track, the screen starts
  // two stays and a screen up, which is the constellations' view.
  const rule = css.match(/--stay: [^}]*\}/)?.[0] ?? "";
  assert.match(rule, /top: calc\(-1 \* var\(--stay\)\)/);
  assert.match(rule, /[^-]height: calc\(100svh \+ var\(--stay\)\)/);
  assert.match(rule, /margin-top: calc\(-100svh - var\(--stay\)\)/);
  assert.ok(Math.abs(1 - 2 * share - NIGHT) < 1e-9);
});

test("gone is not only unseen: no focus, and nothing for assistive tech", () => {
  assert.match(
    css,
    /\.constellations\[data-left="true"\] \.tool-star \{\s*visibility: hidden;/,
  );
});
