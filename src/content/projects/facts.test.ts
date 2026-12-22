import assert from "node:assert/strict";
import { test } from "node:test";
import { CORPUS, search } from "../companion";
import { getProject, PROJECTS } from "./index";

const text = (slug: string, key: "context" | "role" | "results") => {
  const s = getProject(slug)?.[key];
  return s?.status === "known" ? s.items.map((c) => c.text).join(" ") : "";
};

test("every project has a summary line with role, technologies and status", () => {
  for (const p of PROJECTS) {
    for (const part of [p.summary.role, p.summary.technologies, p.summary.status]) {
      assert.ok(part.trim().length > 0, `${p.slug} summary`);
    }
  }
  const d = getProject("delphos")!.summary;
  assert.equal(d.role, "Solo work during an internship");
  assert.equal(d.technologies, "Rust, Java, Python");
  assert.equal(d.status, "Deployed as a pilot");
});

test("UP Barber credits the dashboard, tests and documentation, and leaves the API and app to the team", () => {
  const role = text("up-barber", "role");
  assert.match(role, /dashboard/i);
  assert.match(role, /tests/i);
  assert.match(role, /documentation/i);
  assert.match(role, /API itself and the mobile app are the team's/i);
});

test("Delphos says internship, employer, pilot and supervision", () => {
  const all = `${text("delphos", "context")} ${text("delphos", "role")}`;
  assert.match(all, /software engineering internship at Alfabra Elevadores/);
  assert.match(all, /pilot/);
  assert.match(all, /under supervision/);
});

test("Vetor opens with the command-line image", () => {
  assert.match(getProject("vetor")!.figures![0].src, /cli\.avif$/);
});

test("Columbina answers where he has worked from the resume", () => {
  for (const q of ["Where has Vitor worked?", "Where has he worked?", "What is his professional experience?"]) {
    const r = search(q, CORPUS);
    assert.equal(r.kind, "answer", q);
    if (r.kind !== "answer") continue;
    assert.equal(r.id, "experience-employment");
    assert.match(r.answer, /Alfabra Elevadores/);
    assert.match(r.answer, /December 2025 to October 2026/);
    assert.match(r.answer, /Delphos/);
    assert.ok(r.links.some((l) => /resume-portfolio-en\.pdf$/.test(l.url ?? "")));
    assert.doesNotMatch(r.answer, /@|\d{4,}\s*\d{4}/);
  }
});

test("availability for work stays not documented", () => {
  const r = search("Is he available for hire?", CORPUS);
  assert.equal(r.kind, "answer");
  if (r.kind === "answer") assert.match(r.answer, /not documented/i);
});
