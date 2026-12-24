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
const SKY = at("night-sky");

const css = readFileSync(
  new URL("../../../app/globals.css", import.meta.url),
  "utf8",
);

test("the star buttons are there up to the constellations, and gone from there on", () => {
  for (const w of WAYPOINTS)
    assert.equal(starsHaveLeft(w.at), w.at > NIGHT, w.id);
});

test("they leave halfway, where the reduced-motion camera jumps to the turning sky", () => {
  const half = (NIGHT + SKY) / 2;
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
  assert.ok(Math.abs(share - (SKY - NIGHT) / 2) < 1e-9);
  // Pulled up by its height, a screen and a stay, then by `top` less the stay: from the
  // end of the track, the screen starts at the constellations' view.
  const rule = css.match(/--stay: [^}]*\}/)?.[0] ?? "";
  const top = rule.match(
    /top: calc\(\(var\(--journey-length\) - 100svh\) \* -([\d.]+) \+ var\(--stay\)\)/,
  );
  assert.ok(top, "top");
  assert.match(rule, /[^-]height: calc\(100svh \+ var\(--stay\)\)/);
  assert.match(rule, /margin-top: calc\(-100svh - var\(--stay\)\)/);
  assert.ok(Math.abs(1 - Number(top[1]) - NIGHT) < 1e-9);
});

test("gone is not only unseen: no focus, and nothing for assistive tech", () => {
  assert.match(
    css,
    /\.constellations\[data-left="true"\] \.tool-star \{\s*visibility: hidden;/,
  );
});
