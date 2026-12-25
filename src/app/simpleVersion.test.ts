import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { TEXTS } from "../i18n/texts";

const read = (path: string) =>
  readFileSync(new URL(path, import.meta.url), "utf8");

test("the page comes in its simple version, which is all there is without a script", () => {
  assert.match(read("./Shell.tsx"), /<html[^>]*data-scene="static"/);
});

test("the choice is a button at the foot of the menu, after the index, and not in it", () => {
  assert.match(read("./Home.tsx"), /<\/ul>\s*<VersionSwitch \/>\s*<\/nav>\s*<\/SiteMenu>/);
  const control = read("../components/VersionSwitch.tsx");
  assert.match(control, /<button\s+type="button"/);
  // Nothing in the HTML of the server: it would do nothing without a script.
  assert.match(control, /if \(!scripted \|\|[^;]*return null;/);
});

test("the loading screen offers the same version, by the same name", () => {
  for (const { version, loading } of Object.values(TEXTS))
    assert.ok(loading.skip.toLowerCase().includes(version.simple.toLowerCase()));
});
