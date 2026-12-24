import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { PROJECTS } from "../../content/projects/index";
import { BADGE_RADIUS } from "../experience/scene/paperBacks";

// Logos de fundo opaco têm os cantos arredondados, no topo da página e no verso do papel
// (#202). A regra vem dos dados (`opaqueBackground`), não do slug.

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

test("the logos on an opaque background are Vetor's and Gisele's", () => {
  assert.deepEqual(
    PROJECTS.filter((p) => p.logo?.opaqueBackground).map((p) => p.slug).sort(),
    ["portfolio-gisele", "vetor"],
  );
});

test("the page rounds a logo by its data, as much as the paper does", () => {
  const page = read("./CaseStudy.tsx");
  assert.match(page, /project\.logo\.opaqueBackground\s*\?\s*"case-study-logo case-study-badge"/);
  assert.doesNotMatch(page, /slug === "(vetor|portfolio-gisele)"/);
  const rule = read("./case-study.css").match(/\.case-study-badge \{([^}]*)\}/);
  assert.ok(rule, "a rule for the badge");
  assert.match(rule[1], new RegExp(`border-radius:\\s*${BADGE_RADIUS * 100}%`));
});
