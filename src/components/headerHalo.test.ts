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
  assert.ok(!headerHalo(at("horizon"), WIDE).includes("sound"));
});

test("only where the ume stands behind: not the desktop's menu at Katawaredoki (#196)", () => {
  assert.ok(!headerHalo(at("katawaredoki"), WIDE).includes("menu"));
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
