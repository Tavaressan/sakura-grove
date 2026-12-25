import assert from "node:assert/strict";
import { test } from "node:test";
import { LOADING_SCRIPT } from "./loadingScript";

/** The attributes of <html> before the first paint; the page comes in its simple version. */
function arrive({
  hash = "",
  type = "navigate",
  saved = {} as Record<string, string>,
}) {
  const dataset: Record<string, string> = { scene: "static" };
  const clicks: ((event: unknown) => void)[] = [];
  const run = new Function(
    "document",
    "location",
    "performance",
    "sessionStorage",
    "addEventListener",
    "setTimeout",
    LOADING_SCRIPT,
  );
  run(
    { documentElement: { dataset } },
    { hash },
    { getEntriesByType: () => [{ type }] },
    saved,
    (name: string, listener: (event: unknown) => void) =>
      name === "click" && clicks.push(listener),
    () => 0,
  );
  const pressClose = () =>
    clicks.forEach((click) => click({ target: { closest: () => ({}) } }));
  return { dataset, saved, pressClose };
}
const SEEN = { groveSeen: "1" };

test("a first visit gets the loading screen, wherever it lands", () => {
  for (const hash of ["", "#wishes", "#paper-vetor"])
    assert.deepEqual(arrive({ hash }).dataset, { loading: "show" });
});

test("back from a project, the screen covers the page at once: the list never shows before the papers", () => {
  for (const hash of ["#paper-vetor", "#horizon", "#constellations"])
    assert.deepEqual(arrive({ hash, saved: { ...SEEN } }).dataset, { loading: "show" });
  // A página volta ao meio da jornada, e o endereço não diz.
  for (const type of ["reload", "back_forward"])
    assert.deepEqual(arrive({ type, saved: { ...SEEN } }).dataset, { loading: "show" });
});

test("only at the opening, whose still is the same view, a visitor who has seen the scene waits without it", () => {
  for (const hash of ["", "#arrival"])
    assert.deepEqual(arrive({ hash, saved: { ...SEEN } }).dataset, { loading: "wait" });
});

test("the simple version, once chosen, comes as it is: no screen and no scene", () => {
  for (const hash of ["", "#wishes", "#main"])
    assert.deepEqual(
      arrive({ hash, saved: { ...SEEN, groveVersion: "simple" } }).dataset,
      { scene: "static" },
    );
  assert.deepEqual(arrive({ saved: { groveVersion: "full" } }).dataset, {
    loading: "show",
  });
});

test("the screen's button chooses it even before the page's scripts arrive", () => {
  const visit = arrive({});
  visit.pressClose();
  assert.deepEqual(visit.dataset, { scene: "static" });
  assert.equal(visit.saved.groveVersion, "simple");
});
