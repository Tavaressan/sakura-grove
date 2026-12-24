import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

test("the ring is drawn around the star, off the button by the offset the scene sets", () => {
  const css = readFileSync(
    new URL("../../../app/globals.css", import.meta.url),
    "utf8",
  );
  const ring = css.match(/\.tool-star::before \{([^}]*)\}/)?.[1] ?? "";
  assert.match(ring, /translate: var\(--ring-x, 0px\) var\(--ring-y, 0px\)/);
  assert.match(ring, /border-radius: 50%/);
  // Centred on the button before the offset, whatever the size of the target.
  assert.match(ring, /inset: calc\(50% - [\d.]+rem\)/);
  // The button clips nothing, so the ring shows off it.
  const button = css.match(/\n {2}\.tool-star \{([^}]*)\}/)?.[1] ?? "";
  assert.doesNotMatch(button, /overflow: hidden/);
  for (const state of [
    /\.tool-star:hover::before \{[^}]*border-color/,
    /\.tool-star:focus-visible::before \{[^}]*outline: 2px solid var\(--sakura\)/,
    /\.tool\[data-selected="true"\] \.tool-star::before \{[^}]*border-color/,
  ])
    assert.match(css, state);
});
