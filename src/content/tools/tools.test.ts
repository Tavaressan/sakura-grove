import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { PROJECTS } from "../projects";
import { TOOLS, toolBySlug, validateTools, type Tool } from ".";

test("every tool names at least one project, and only known ones", () => {
  assert.ok(TOOLS.length > 0);
  const slugs = new Set(PROJECTS.map((p) => p.slug));
  for (const tool of TOOLS) {
    assert.ok(tool.projects.length > 0, tool.slug);
    for (const p of tool.projects) assert.ok(slugs.has(p), `${tool.slug}: ${p}`);
  }
});

test("a tool is found by its slug", () => {
  for (const tool of TOOLS) assert.equal(toolBySlug(tool.slug), tool);
  assert.equal(toolBySlug("no-such-tool"), undefined);
});

test("rejects a tool without a project, or with an unknown one", () => {
  const [tool] = TOOLS;
  assert.throws(() => validateTools([{ ...tool, projects: [] } as unknown as Tool]));
  assert.throws(() =>
    validateTools([{ ...tool, projects: ["no-such-project"] }]),
  );
  assert.throws(() => validateTools([tool, tool]));
});

test("imports no scene code", () => {
  const dir = new URL("./", import.meta.url);
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".ts"))) {
    const source = readFileSync(new URL(file, dir), "utf8");
    assert.doesNotMatch(source, /from\s+["'][^"']*(components|three)/, file);
  }
});
