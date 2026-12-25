import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { TEXTS } from "../i18n/texts";

const page = readFileSync(new URL("./Home.tsx", import.meta.url), "utf8");
const css = readFileSync(new URL("./globals.css", import.meta.url), "utf8");

test("only the views that exist in the scene alone are marked scene-only", () => {
  const marked = [
    ...page.matchAll(/<li className="scene-only">\s*<a href="([^"]+)"/g),
  ].map((m) => m[1]);
  assert.deepEqual(marked, ["#grove", "#profile", "#katawaredoki"]);
});

test("they leave the menu without the scene, as the page comes without script, and only then", () => {
  assert.match(
    css,
    /html\[data-scene="static"\] :is\(\.scene-only, \.journey-anchor h2\),\s*html:not\(\[data-scene="static"\]\) \.simple-only \{\s*display: none;/,
  );
  // No other rule hides them.
  assert.equal(css.match(/\.scene-only/g)?.length, 1);
});

test("the simple version does not speak of the scene", () => {
  for (const { simple, wishes, stars } of Object.values(TEXTS)) {
    const said = [...Object.values(simple), wishes.invitation.plain, stars.invitation.plain];
    for (const text of said)
      assert.doesNotMatch(text, /paper|star|wish|papel|estrela|desejo|constela/i);
  }
  for (const id of ["arrival", "wishes", "companion", "constellations"])
    assert.ok(page.includes(`<ByVersion scene={menu.${id}} simple={simple.${id}} />`), id);
});
