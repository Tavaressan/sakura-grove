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
  const visible = headerBottom("fixed", { height: 75.5 });
  assert.equal(visible, 75.5);
  // Hidden, CSS slides it up by its own height, which stays the same.
  assert.match(
    css,
    /html\[data-header="hidden"\][^{]*\{[^}]*translateY\(-100%\)/,
  );
});

test("on a short window the header goes with the page, and leaves its room even when read at the top", () => {
  assert.equal(headerBottom("absolute", { height: 75.5 }), 0);
});

test("the sky is laid out with that room, at first and as the header changes size", () => {
  assert.doesNotMatch(stars, /getBoundingClientRect\(\)\??\.bottom/);
});
