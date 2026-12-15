import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { PROJECTS } from "../projects";
import { TOOLS, toolBySlug, validateTools, visibleDomains, type Tool } from ".";

test("every tool names at least one project, and only known ones", () => {
  assert.ok(TOOLS.length > 0);
  const slugs = new Set(PROJECTS.map((p) => p.slug));
  for (const tool of TOOLS) {
    assert.ok(tool.projects.length > 0, tool.slug);
    for (const p of tool.projects)
      assert.ok(slugs.has(p), `${tool.slug}: ${p}`);
  }
});

test("a tool is found by its slug", () => {
  for (const tool of TOOLS) assert.equal(toolBySlug(tool.slug), tool);
  assert.equal(toolBySlug("no-such-tool"), undefined);
});

test("rejects a tool without a project, or with an unknown one", () => {
  const [tool] = TOOLS;
  assert.throws(() =>
    validateTools([{ ...tool, projects: [] } as unknown as Tool]),
  );
  assert.throws(() =>
    validateTools([{ ...tool, projects: ["no-such-project"] }]),
  );
  assert.throws(() => validateTools([tool, tool]));
});

test("rejects a source section the cited project does not have", () => {
  // Portfolio Gisele has no limitations ("unknown"): the panel link would dangle.
  const [tool] = TOOLS;
  assert.throws(
    () =>
      validateTools([
        { ...tool, source: "limitations", projects: ["portfolio-gisele"] },
      ]),
    /limitations/,
  );
});

test("every real tool has a rendered source section in each of its projects", () => {
  for (const tool of TOOLS) {
    for (const slug of tool.projects) {
      const project = PROJECTS.find((p) => p.slug === slug);
      assert.equal(
        project?.[tool.source].status,
        "known",
        `${tool.slug}: ${slug}`,
      );
    }
  }
});

test("a tool backed by two or more projects is main", () => {
  const [tool] = TOOLS;
  assert.throws(
    () =>
      validateTools([
        { ...tool, role: "supporting", projects: ["vetor", "delphos"] },
      ]),
    /main/,
  );
  for (const t of TOOLS) {
    if (t.projects.length >= 2) assert.equal(t.role, "main", t.slug);
  }
});

test("rejects an unknown domain, and hides the domains without a tool", () => {
  const [tool] = TOOLS;
  assert.throws(() =>
    validateTools([{ ...tool, domain: "Nope" } as unknown as Tool]),
  );
  const shown = visibleDomains(TOOLS);
  assert.ok(shown.length > 0);
  for (const d of shown)
    assert.ok(
      TOOLS.some((t) => t.domain === d),
      d,
    );
  assert.deepEqual(visibleDomains([]), []);
});

test("imports no scene code", () => {
  const dir = new URL("./", import.meta.url);
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".ts"))) {
    const source = readFileSync(new URL(file, dir), "utf8");
    assert.doesNotMatch(source, /from\s+["'][^"']*(components|three)/, file);
  }
});
