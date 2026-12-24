import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const page = readFileSync(new URL("./Home.tsx", import.meta.url), "utf8");
const css = readFileSync(new URL("./globals.css", import.meta.url), "utf8");
const menu = readFileSync(
  new URL("../components/SiteMenu.tsx", import.meta.url),
  "utf8",
);

const NAV = page.match(/<SiteMenu>([^]*?)<\/SiteMenu>/);

test("the index is a closed <details> in the header, with the same nine links", () => {
  assert.ok(NAV, "the nav sits inside SiteMenu");
  assert.equal(NAV[1].match(/<a href=/g)?.length, 9);
  assert.match(menu, /<details\b/);
  assert.match(menu, /<summary\b/);
  // Closed by default: no `open` attribute, on any screen size.
  assert.doesNotMatch(menu, /<details[^>]*\bopen\b/);
  assert.doesNotMatch(css, /\.site-menu\[open\]\s*\{[^}]*display:\s*none/);
});

test("the links need no script: a <details> opens by itself", () => {
  // The script only closes the list; nothing hides the nav behind it.
  assert.doesNotMatch(menu, /\shidden[\s=>]|style=|display/);
  assert.match(menu, /Escape/);
  assert.match(menu, /\.focus\(\)/);
});

test("the button is at least 44px square and the open list does not animate", () => {
  const summary = css.match(/\.site-menu summary \{([^}]*)\}/);
  assert.ok(summary);
  assert.match(summary[1], /min-height:\s*2\.75rem/);
  assert.match(summary[1], /min-width:\s*2\.75rem/);
  assert.doesNotMatch(css, /\.site-menu[^{]*\{[^}]*transition/);
});

test("the open list scrolls inside a short window, so the focus on a link stays in sight", () => {
  const nav = css.match(/\.site-menu nav \{([^}]*)\}/);
  assert.ok(nav);
  assert.match(nav[1], /max-height:\s*calc\(100svh/);
  assert.match(nav[1], /overflow-y:\s*auto/);
});
