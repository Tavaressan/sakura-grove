import assert from "node:assert/strict";
import { test } from "node:test";
import { CORPUS, search } from "./index";

// The owner's answers of 2026-12-23 (#178): Columbina answers education,
// languages, certifications and his city from the résumé, citing it.

const fromResume = (question: string, id: string) => {
  const r = search(question, CORPUS);
  assert.equal(r.kind, "answer", question);
  if (r.kind !== "answer") throw new Error(question);
  assert.equal(r.id, id, question);
  assert.ok(r.links.some((l) => /resume-portfolio-en\.pdf$/.test(l.url ?? "")), `${question}: résumé link`);
  assert.doesNotMatch(r.answer, /@|\d{4,}\s*\d{4}/);
  return r.answer;
};

test("education comes from the résumé: institution, degree and dates", () => {
  const a = fromResume("Which university did he attend?", "education-details");
  assert.match(a, /FATEC Itaquera/);
  assert.match(a, /Associate Degree in Multiplatform Software Development/);
  assert.match(a, /February 2024/);
  assert.match(a, /to December 2026\./);
  assert.doesNotMatch(a, /studies for/);
});

test("certifications come from the résumé, with what is still in progress", () => {
  const a = fromResume("Does he have any certifications?", "education-details");
  assert.match(a, /Cisco Networking Basics/);
  assert.match(a, /AWS Certified Cloud Practitioner \(expected March 2027\)/);
  assert.match(a, /in progress/);
});

test("the languages he speaks come from the résumé", () => {
  const a = fromResume("What languages does he speak?", "languages");
  for (const l of ["English", "French", "Spanish", "Portuguese"]) assert.match(a, new RegExp(l));
});

test("his city is São Paulo; his age stays not documented", () => {
  const a = fromResume("Where does he live?", "personal-details");
  assert.match(a, /São Paulo/);
  assert.match(a, /age/);
  assert.match(a, /not documented/);
});

test("the bird's credit cites the model's licence", () => {
  const e = CORPUS.find((x) => x.id === "companion-bird")!;
  assert.ok(e.sources.some((s) => s.repoPath === "public/models/companion/LICENSE.md"));
});
