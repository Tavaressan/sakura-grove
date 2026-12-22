import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const page = readFileSync(new URL("./page.tsx", import.meta.url), "utf8");
const css = readFileSync(new URL("./globals.css", import.meta.url), "utf8");

test("only the views that exist in the scene alone are marked scene-only", () => {
  const marked = [
    ...page.matchAll(/<li className="scene-only">\s*<a href="([^"]+)"/g),
  ].map((m) => m[1]);
  assert.deepEqual(marked, ["#grove", "#profile", "#katawaredoki"]);
});

test("they leave the menu without the scene and without script, and only then", () => {
  assert.match(
    css,
    /html\[data-scene="static"\] \.site-menu \.scene-only \{\s*display: none;/,
  );
  assert.match(
    css,
    /@media \(scripting: none\) \{\s*\.site-menu \.scene-only \{\s*display: none;/,
  );
  // No other rule hides them.
  assert.equal(css.match(/\.scene-only/g)?.length, 2);
});
