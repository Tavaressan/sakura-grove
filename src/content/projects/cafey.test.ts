import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { test } from "node:test";
import { CORPUS, search } from "../companion";
import { getProject, type Project } from "./index";
import { validateProjects } from "./validate";

// The owner's answers of 2026-12-23 to the review of #178 (docs/review/m06-18/).

const publicFile = (src: string) => new URL(`../../../public${src}`, import.meta.url);

const cafey = () => getProject("cafey")!;
const texts = (p: Project) =>
  (["context", "objective", "role", "architecture", "decisions", "implementation", "results", "limitations"] as const)
    .flatMap((k) => {
      const s = p[k];
      return s.status === "known" ? s.items.map((c) => c.text) : [];
    })
    .join(" ");

test("Caféy credits the software to him and the hardware to Alfabra Elevadores", () => {
  const p = cafey();
  assert.equal(p.summary.role, "Capstone: software solo, hardware with Alfabra Elevadores");
  const role = p.role.status === "known" ? p.role.items.map((c) => c.text).join(" ") : "";
  assert.match(role, /software on my own/);
  assert.match(role, /Alfabra Elevadores/);
  for (const name of ["Alexandre Carobelli", "Ismael Lucena", "Adalton Teixeira"]) {
    assert.match(role, new RegExp(name));
  }
  assert.doesNotMatch(texts(p), /I did it on my own|Solo capstone/);
});

test("Caféy describes the module that was built and says how safety was checked", () => {
  const all = texts(cafey());
  assert.match(all, /15 A relay/);
  assert.match(all, /HLW8032/);
  assert.doesNotMatch(all, /solid-state relay, a commercial USB charger/);
  assert.match(all, /EnGeTec 2026/);
  assert.match(
    all,
    /Its electrical safety was reviewed by Alfabra's engineers; it is still a research prototype, not a certified product\./,
  );
});

test("Caféy shows the assembled base, not the old prototypes or the inside", () => {
  const srcs = cafey().figures!.map((f) => f.src);
  assert.deepEqual(srcs, [
    "/projects/cafey/base-with-coffee-maker.avif",
    "/projects/cafey/app-brewing.avif",
    "/projects/cafey/base-button.avif",
  ]);
  for (const src of srcs) assert.ok(existsSync(publicFile(src)), src);
  for (const old of ["bench-prototype", "app-home-prototype", "app-schedule-prototype"]) {
    assert.ok(!existsSync(publicFile(`/projects/cafey/${old}.avif`)), `${old} still in public/`);
  }
});

test("Caféy hosts one video of a brew from the app, with a poster", () => {
  const v = cafey().video;
  assert.ok(v, "no video");
  assert.equal(v.src, "/projects/cafey/brew-from-app.mp4");
  assert.ok(existsSync(publicFile(v.src)));
  assert.ok(existsSync(publicFile(v.poster)));
  assert.ok(statSync(publicFile(v.src)).size < 3_000_000, "video over 3 MB");
  assert.ok(v.description.trim().length > 0);
  assert.ok(v.captions, "he speaks in it: captions");
  assert.match(readFileSync(publicFile(v.captions), "utf8"), /^WEBVTT\n/);
});

test("the case study loads the video only on request, with native controls", () => {
  const source = readFileSync(
    new URL("../../components/case-study/CaseStudy.tsx", import.meta.url),
    "utf8",
  );
  assert.match(source, /<video[\s\S]*?controls[\s\S]*?preload="none"/);
});

test("a video must be an mp4 under the project's folder with a poster and a description", () => {
  const base = cafey();
  const bad = (video: object) => () =>
    validateProjects([{ ...base, video: { ...base.video!, ...video } } as Project]);
  assert.throws(bad({ src: "/projects/cafey/brew.webm" }), /video/);
  assert.throws(bad({ src: "/projects/other/brew-from-app.mp4" }), /video/);
  assert.throws(bad({ poster: "/projects/cafey/poster.png" }), /video/);
  assert.throws(bad({ captions: "/projects/cafey/brew.srt" }), /video/);
  assert.throws(bad({ description: " " }), /video/);
});

test("Vetor's role carries no contribution count", () => {
  const role = getProject("vetor")!.role;
  const text = role.status === "known" ? role.items.map((c) => c.text).join(" ") : "";
  assert.match(text, /main author/);
  assert.doesNotMatch(text, /\d/);
});

test("Columbina gives the same credit for Caféy", () => {
  const entry = CORPUS.find((e) => e.id === "team-or-solo")!;
  assert.match(entry.answer, /Alfabra Elevadores/);
  assert.doesNotMatch(entry.answer, /Caféy was an individual capstone project/);
  const r = search("What was Vitor's role in Caféy?", CORPUS);
  assert.equal(r.kind, "answer");
  if (r.kind === "answer") assert.match(r.answer, /Alfabra Elevadores/);
});
