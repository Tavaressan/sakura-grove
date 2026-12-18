import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const css = readFileSync(new URL("./globals.css", import.meta.url), "utf8");

test("a short window lets the fixed menu go with the page, so it never covers the focus", () => {
  // WCAG 2.2 SC 2.4.11: at 400% zoom on 1440x900 the menu took 175 of 225 px.
  const rule = css.match(
    /@media \(max-height: 30rem\) \{\s*\.site-header \{([^}]*)\}/,
  );
  assert.ok(rule, "a max-height media query sets .site-header");
  assert.match(rule[1], /position:\s*absolute/);
});
