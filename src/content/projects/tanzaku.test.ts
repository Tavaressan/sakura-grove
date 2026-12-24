import assert from "node:assert/strict";
import { test } from "node:test";
import { getProject, PROJECTS, toTanzaku } from "./index";

// O verso de cada papel (#202): o logo do projeto, ou o nome onde não há logo.

test("a paper's back is its project's logo, at the logo's own size", () => {
  for (const p of PROJECTS.filter((p) => p.logo)) {
    const { src, width, height } = p.logo!;
    const opaqueBackground = p.logo!.opaqueBackground === true;
    assert.deepEqual(toTanzaku(p).back, { src, width, height, opaqueBackground }, p.slug);
  }
});

test("Delphos has no logo: its back is its name", () => {
  assert.deepEqual(toTanzaku(getProject("delphos")!).back, { name: "Delphos" });
});
