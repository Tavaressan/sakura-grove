import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { test } from "node:test";
import { SOUND_FILES } from "./credits";

const FREE = /^(Public domain|CC0 1\.0)$/;

test("every sound file is credited with its source, author, licence and link", () => {
  const files = readdirSync(new URL("../../../public/sound/", import.meta.url));
  assert.deepEqual([...files].sort(), SOUND_FILES.map((f) => f.file).sort());
  for (const f of SOUND_FILES) {
    assert.ok(f.title && f.author && f.source, f.file);
    assert.match(f.licence, FREE, f.file);
    assert.match(f.link, /^https:\/\//, f.file);
  }
});
