import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { getProject, PROJECTS, type Project } from "./index";
import { validateProjects } from "./validate";

// The redesign of the project pages (#199): logo, highlights and short leads.

const publicFile = (src: string) => new URL(`../../../public${src}`, import.meta.url);
const cafey = () => getProject("cafey")!;
const validate = (p: object) => () => validateProjects([p as Project]);

test("a logo is optional", () => {
  assert.doesNotThrow(validate({ ...cafey(), logo: undefined }));
});

test("Caféy's symbol is its logo, not a figure", () => {
  const p = cafey();
  assert.equal(p.logo?.src, "/projects/cafey/symbol.avif");
  assert.ok(existsSync(publicFile(p.logo.src)));
  assert.ok(!p.figures?.some((f) => f.src === p.logo!.src), "the symbol is still a figure");
});

test("a logo must be an avif or webp under the project's folder, with alt text and evidence", () => {
  const base = cafey();
  const bad = (logo: object) => validate({ ...base, logo: { ...base.logo!, ...logo } });
  assert.throws(bad({ src: "/projects/cafey/symbol.png" }), /logo/);
  assert.throws(bad({ src: "/projects/vetor/symbol.avif" }), /logo/);
  assert.throws(bad({ alt: " " }), /logo/);
  assert.throws(bad({ evidence: ["nowhere"] }), /unknown evidence/);
});

test("highlights cite evidence that a fact on the page already cites", () => {
  const base = cafey();
  const one = base.highlights![0];
  const bad = (h: object) => validate({ ...base, highlights: [{ ...one, ...h }] });
  assert.throws(bad({ evidence: ["nowhere"] }), /unknown evidence/);
  // "brand-assets" exists but no fact cites it, so a highlight cannot rest on it.
  assert.throws(bad({ evidence: ["brand-assets"] }), /highlight/);
  assert.throws(bad({ lead: " " }), /highlight/);
  assert.throws(validate({ ...base, highlights: Array(5).fill(one) }), /highlights/);
});

test("every highlight and every lead stays short", () => {
  const base = cafey();
  const one = base.highlights![0];
  assert.throws(validate({ ...base, highlights: [{ ...one, text: "x".repeat(141) }] }), /highlight/);
  const ctx = base.context.status === "known" ? base.context.items : [];
  assert.throws(
    validate({ ...base, context: { status: "known", items: [{ ...ctx[0], lead: "x".repeat(41) }] } }),
    /lead/,
  );
});

test("Caféy shows three or four highlights, one of them the bivolt validation", () => {
  const h = cafey().highlights ?? [];
  assert.ok(h.length >= 3 && h.length <= 4, `${h.length} highlights`);
  const bivolt = h.find((x) => /bivolt/i.test(x.lead));
  assert.ok(bivolt, "no bivolt highlight");
  assert.match(bivolt.text, /127 V and 220 V/);
  assert.deepEqual([...bivolt.evidence], ["hardware"]);
});

test("Caféy's results say the module was validated on 127 V and 220 V by Alfabra's engineers", () => {
  const r = cafey().results;
  const items = r.status === "known" ? r.items : [];
  assert.ok(items.length <= 3, "more than 3 items in Results");
  const bivolt = items.find((c) => /127 V and 220 V/.test(c.text));
  assert.ok(bivolt, "no bivolt fact in Results");
  assert.match(bivolt.text, /Alfabra's engineers/);
  assert.ok(bivolt.evidence?.includes("hardware"));
});

test("every item of Caféy's sections opens with a short lead", () => {
  const p = cafey();
  for (const key of ["context", "objective", "role", "architecture", "decisions", "implementation", "results", "limitations"] as const) {
    const s = p[key];
    if (s.status !== "known") continue;
    for (const c of s.items) assert.ok(c.lead?.trim(), `${key}: "${c.text.slice(0, 40)}" has no lead`);
  }
});

test("every project still validates", () => {
  assert.doesNotThrow(() => validateProjects(PROJECTS));
});

test("icons are inlined Lucide SVGs, with no icon font or runtime fetch", () => {
  const icons = readFileSync(new URL("../../components/case-study/Icon.tsx", import.meta.url), "utf8");
  assert.match(icons, /Lucide/);
  assert.match(icons, /ISC/);
  assert.doesNotMatch(icons, /fetch\(|@import|url\(/);
  const pkg = readFileSync(new URL("../../../package.json", import.meta.url), "utf8");
  assert.doesNotMatch(pkg, /lucide/);
});

// The other four projects, after the owner approved the sample (2026-12-23).

test("every project shows three or four highlights and a lead on every item", () => {
  for (const p of PROJECTS) {
    const n = p.highlights?.length ?? 0;
    assert.ok(n >= 3 && n <= 4, `${p.slug}: ${n} highlights`);
    for (const key of ["context", "objective", "role", "architecture", "decisions", "implementation", "results", "limitations"] as const) {
      const s = p[key];
      if (s.status !== "known") continue;
      for (const c of s.items) assert.ok(c.lead?.trim(), `${p.slug}/${key}: "${c.text.slice(0, 40)}" has no lead`);
    }
  }
});

test("Vetor's logo is its symbol alone; the wordmark left the page", () => {
  const v = getProject("vetor")!;
  assert.equal(v.logo?.src, "/projects/vetor/symbol.avif");
  assert.deepEqual(v.figures?.map((f) => f.src), ["/projects/vetor/cli.avif"]);
  assert.ok(!existsSync(publicFile("/projects/vetor/logo.avif")), "the wordmark is still in public/");
});

test("every project but Delphos has a logo, and each file exists", () => {
  assert.deepEqual(
    PROJECTS.filter((p) => p.logo).map((p) => p.slug).sort(),
    ["cafey", "portfolio-gisele", "up-barber", "vetor"],
  );
  for (const p of PROJECTS) {
    if (p.logo) assert.ok(existsSync(publicFile(p.logo.src)), p.logo.src);
  }
});

test("a single figure is shown on its own, without a carousel", () => {
  const source = readFileSync(new URL("../../components/case-study/CaseStudy.tsx", import.meta.url), "utf8");
  assert.match(source, /figures\.length > 1 \?/);
});
