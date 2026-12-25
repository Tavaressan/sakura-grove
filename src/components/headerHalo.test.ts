import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { WAYPOINTS } from "./experience/camera/waypoints";
import { headerHalo } from "./headerHalo";

const css = readFileSync(
  new URL("../app/globals.css", import.meta.url),
  "utf8",
);
const at = (id: string) => WAYPOINTS.find((w) => w.id === id)!.at;
const WIDE = 1440 / 900;
const PHONE = 390 / 844;

test("no halo at the opening, on any screen (#196)", () => {
  for (const aspect of [WIDE, PHONE, 360 / 640])
    assert.deepEqual(headerHalo(0, aspect), []);
});

test("the name has a halo at Katawaredoki, with the ume behind it (#196)", () => {
  for (const aspect of [WIDE, PHONE])
    assert.ok(headerHalo(at("katawaredoki"), aspect).includes("name"));
});

test("on the phones the sound button has a halo at the dawn, over a limb (#196)", () => {
  assert.ok(headerHalo(at("horizon"), PHONE).includes("sound"));
  assert.deepEqual(headerHalo(at("horizon"), WIDE), ["language"], "over a bough, it alone");
});

// Medido: ali mais de 90% dos pixels sob os ícones, e mais da metade dos sob o nome, ficam
// abaixo de 3:1 contra a tinta escura.
test("over the dark leaves by the lake too: the desktop's icons at Katawaredoki, the name at the grove", () => {
  assert.ok(headerHalo(at("katawaredoki"), WIDE).includes("menu"));
  assert.ok(headerHalo(at("katawaredoki"), WIDE).includes("sound"));
  assert.ok(headerHalo(at("grove"), WIDE).includes("name"));
});

test("only where it is needed: none over the open sky of the constellations", () => {
  for (const aspect of [WIDE, PHONE])
    assert.deepEqual(headerHalo(at("constellations"), aspect), []);
});

test("the halo is pale under the dark ink and dark under the light one, and fades unless motion is reduced (#196)", () => {
  assert.match(
    css,
    /html\[data-header-ink="dark"\]:not\(\[data-scene="static"\]\)\s*\{\s*--header-halo:\s*drop-shadow\([^;]*var\(--paper\)/,
  );
  assert.match(
    css,
    /html:not\(\[data-header-ink="dark"\]\):not\(\[data-scene="static"\]\)\s*\{\s*--header-halo:\s*drop-shadow\([^;]*var\(--night\)/,
  );
  assert.match(
    css,
    /html\[data-header-halo~="name"\] \.site-mark,[^{]*\{\s*filter:\s*var\(--header-halo, none\)/,
  );
  assert.match(css, /transition:\s*filter 0\.5s/);
  assert.match(
    css,
    /prefers-reduced-motion: reduce\)\s*\{\s*:is\(\.site-mark, \.header-tools svg\)\s*\{\s*transition:\s*none/,
  );
});
