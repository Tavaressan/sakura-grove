import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import {
  HEADER_THRESHOLD,
  HEADER_TOP_ZONE,
  headerInkIsDark,
  nextHeaderHidden,
} from "./headerRule";

const css = readFileSync(
  new URL("../app/globals.css", import.meta.url),
  "utf8",
);
const page = readFileSync(new URL("../app/page.tsx", import.meta.url), "utf8");
const step = (hidden: boolean, y: number, lastY: number, atEnd = false) =>
  nextHeaderHidden({ hidden, y, lastY, atEnd });

test("scrolling down hides the header and scrolling up shows it", () => {
  assert.equal(step(false, 600, 400), true);
  assert.equal(step(true, 400, 600), false);
});

test("a small change in the scroll keeps the state, so it does not flicker", () => {
  const small = Math.floor(HEADER_THRESHOLD / 2);
  assert.equal(step(false, 600 + small, 600), false);
  assert.equal(step(true, 600 - small, 600), true);
});

test("it shows at the top of the page and at the end, whatever the direction", () => {
  assert.equal(step(true, HEADER_TOP_ZONE, 900), false);
  assert.equal(step(false, 0, 0), false);
  assert.equal(step(false, 5000, 4000, true), false);
});

test("the header is hidden only by CSS the script drives, never without it", () => {
  const hide = css.match(
    /html\[data-header="hidden"\]\s+\.site-header:not\(([^{]*)\{([^}]*)\}/,
  );
  assert.ok(hide, "a rule hides .site-header under data-header=hidden");
  // The menu open and the focus inside keep it in sight.
  assert.match(hide[1], /:focus-within/);
  assert.match(hide[1], /\[open\]/);
  assert.match(hide[2], /opacity:\s*0/);
  assert.match(hide[2], /pointer-events:\s*none/);
  // Reduced motion: no slide.
  assert.match(
    css,
    /prefers-reduced-motion: reduce\)\s*\{\s*\.site-header\s*\{\s*transition:\s*opacity[^}]*\}\s*html\[data-header="hidden"\][^{]*\{\s*transform:\s*none/,
  );
});

test("the dark band at the top is gone: the ink goes dark over the daylight sky", () => {
  assert.doesNotMatch(css, /\.site-header::before/);
  assert.match(
    css,
    /html\[data-header-ink="dark"\]:not\(\[data-scene="static"\]\)\s+:is\(\.site-mark, \.site-menu summary\)\s*\{\s*color:\s*var\(--night\)/,
  );
  assert.equal(headerInkIsDark(0), true);
  assert.equal(headerInkIsDark(0.5), true);
  assert.equal(headerInkIsDark(1), false);
});

test("the header is mounted by the page, and stays visible without script", () => {
  assert.match(page, /<HeaderVisibility\s*\/>/);
  assert.doesNotMatch(css, /\.site-header\s*\{[^}]*opacity:\s*0/);
});
