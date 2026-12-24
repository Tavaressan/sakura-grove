import assert from "node:assert/strict";
import { test } from "node:test";
import { PROJECTS } from "../projects";
import { CORPUS, search, type Entry } from "./index";

// #219: Columbina denied technologies and studies that are documented.

test("the length limit does not cut the terms of the corpus", () => {
  const entry: Entry = {
    id: "long",
    topic: "skills",
    questions: ["What are his skills?"],
    terms: [...Array.from({ length: 80 }, (_, i) => `filler${i}`), "zig"],
    state: "known",
    basis: "fact",
    answer: "answer",
    sources: [],
    reviewedOn: "2026-12-24",
  };
  assert.equal(search("Zig?", [entry]).kind, "answer");
});

test("every technology of the case studies gets an answer", () => {
  const names = PROJECTS.flatMap((p) =>
    p.stack.status === "known" ? p.stack.items.map((s) => s.name) : [],
  );
  assert.ok(names.length > 0);
  const unanswered = names.filter((n) => search(`Does he know ${n}?`, CORPUS).kind !== "answer");
  assert.deepEqual(unanswered, []);
});

test("a very long question answers at once", () => {
  const long = `What did he study? ${Array.from({ length: 200_000 }, (_, i) => `w${i}`).join(" ")}`;
  const start = performance.now();
  assert.ok(search(long, CORPUS).kind);
  assert.ok(performance.now() - start < 1000);
});

test("the education questions give what the résumé says", () => {
  for (const q of ["What is his education?", "What did he study?", "Does he have a degree?"]) {
    const r = search(q, CORPUS);
    assert.equal(r.kind, "answer", q);
    if (r.kind !== "answer") continue;
    assert.match(r.answer, /Associate Degree in Multiplatform Software Development from FATEC Itaquera/, q);
    assert.doesNotMatch(r.answer, /Nothing more/, q);
    assert.ok(r.links.some((l) => /resume-portfolio-en\.pdf$/.test(l.url ?? "")), `${q}: résumé link`);
  }
});
