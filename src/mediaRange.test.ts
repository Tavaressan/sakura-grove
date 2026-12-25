import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { onRequestGet } from "../functions/_middleware";
import { cafey } from "./content/projects/cafey";

const ask = (headers: Record<string, string> = {}, status = 200) =>
  onRequestGet({
    request: new Request("https://example.com/sound/a.m4a", { headers }),
    next: async () =>
      new Response(status === 200 ? "0123456789" : null, { status, headers: { ETag: '"v1"' } }),
  });

for (const [range, body, content] of [
  ["bytes=0-1", "01", "bytes 0-1/10"],
  ["bytes=4-", "456789", "bytes 4-9/10"],
  ["bytes=8-99", "89", "bytes 8-9/10"],
  ["bytes=-3", "789", "bytes 7-9/10"],
]) {
  test(`a part of a media file: ${range}`, async () => {
    const r = await ask({ Range: range });
    assert.equal(r.status, 206);
    assert.equal(r.headers.get("Content-Range"), content);
    assert.equal(await r.text(), body);
  });
}

test("the whole file without a range, with one it does not know, or of another version", async () => {
  const asks: Record<string, string>[] = [
    {},
    { Range: "bytes=-" },
    { Range: "bytes=0-1,4-5" },
    { Range: "bytes=0-1", "If-Range": '"v0"' },
  ];
  for (const headers of asks) {
    const r = await ask(headers);
    assert.equal(r.status, 200);
    assert.equal(await r.text(), "0123456789");
  }
});

test("past the end, and answers that are not the file", async () => {
  const past = await ask({ Range: "bytes=10-" });
  assert.equal(past.status, 416);
  assert.equal(past.headers.get("Content-Range"), "bytes */10");
  assert.equal((await ask({ Range: "bytes=0-1" }, 304)).status, 304);
});

test("the function runs for the music and the videos only", () => {
  const { include } = JSON.parse(
    readFileSync(new URL("../public/_routes.json", import.meta.url), "utf8"),
  );
  assert.deepEqual(include, ["/sound/*", "/projects/*.mp4"]);
  assert.match(cafey.video?.src ?? "", /^\/projects\/.+\.mp4$/);
});
