import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { headerBottom } from "./starPlaces";

const css = readFileSync(
  new URL("../../../app/globals.css", import.meta.url),
  "utf8",
);
const stars = readFileSync(new URL("./Stars.tsx", import.meta.url), "utf8");

test("the stars leave the header its room while it is hidden above the screen (#220)", () => {
  const visible = headerBottom("fixed", { bottom: 75.5, height: 75.5 });
  assert.equal(visible, 75.5);
  // Hidden, or on its way: CSS slides it up by its own height.
  assert.match(
    css,
    /html\[data-header="hidden"\][^{]*\{[^}]*translateY\(-100%\)/,
  );
  assert.equal(headerBottom("fixed", { bottom: 0, height: 75.5 }), visible);
  assert.equal(headerBottom("fixed", { bottom: 31.2, height: 75.5 }), visible);
});

test("on a short window the header goes with the page, and leaves its room", () => {
  assert.equal(
    headerBottom("absolute", { bottom: -4000, height: 75.5 }),
    -4000,
  );
});

test("the sky is laid out with that room, at first and as the header changes size", () => {
  assert.doesNotMatch(stars, /getBoundingClientRect\(\)\??\.bottom/);
});
