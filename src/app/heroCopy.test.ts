import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const css = readFileSync(new URL("./globals.css", import.meta.url), "utf8");

test("the opening copy stays in place and fades with the scroll, only where the scene runs", () => {
  const block = css.match(
    /@supports \(animation-timeline: scroll\(\)\) \{\s*@media \(scripting: enabled\) and \(min-height: 36rem\) \{\s*html:not\(\[data-scene="static"\]\) \.hero-copy \{([^}]*)\}/,
  );
  assert.ok(block, "a scroll-driven rule for .hero-copy, behind @supports");
  assert.match(block[1], /position:\s*fixed/);
  assert.match(block[1], /pointer-events:\s*none/);
  assert.match(block[1], /animation-timeline:\s*scroll\(root/);
  assert.match(block[1], /animation-range:\s*0 100svh/);
  const keyframes = css.match(/@keyframes hero-copy-fade \{([^]*?)\n\}/);
  assert.ok(keyframes);
  assert.match(keyframes[1], /opacity:\s*0/);
  assert.doesNotMatch(keyframes[1], /transform|translate|top:/);
});
