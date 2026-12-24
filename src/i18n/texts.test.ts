import assert from "node:assert/strict";
import { test } from "node:test";
import { DESTINATIONS } from "../components/experience/camera/waypoints";
import { projectsIn, toolsIn } from "../content/localized";
import { PROJECTS } from "../content/projects";
import { TOOLS } from "../content/tools";
import { CONTENT_PT } from "../content/content.pt";
import { localePath, TEXTS } from "./texts";
import { phrasesOf, translate } from "./translate";

test("Portuguese lives under /pt, English at the root", () => {
  assert.equal(localePath("en", "/projects/vetor/"), "/projects/vetor/");
  assert.equal(localePath("pt", "/projects/vetor/"), "/pt/projects/vetor/");
});

test("every stop of the journey has a name in both languages", () => {
  for (const { id } of DESTINATIONS)
    for (const locale of ["en", "pt"] as const)
      assert.ok(TEXTS[locale].stops[id], `${id} in ${locale}`);
});

test("the content in Portuguese changes the phrases, and nothing else", () => {
  const pt = projectsIn("pt");
  // The résumé is a file for each language.
  const links = (projects: typeof PROJECTS) =>
    projects.map((p) => [
      p.slug,
      p.evidence.map((e) => [
        e.id,
        "url" in e
          ? e.url?.replace("portfolio-pt.pdf", "portfolio-en.pdf")
          : "",
      ]),
    ]);
  assert.deepEqual(links(pt), links(PROJECTS));
  assert.ok(JSON.stringify(pt).includes("/resume-portfolio-pt.pdf"));
  assert.ok(!JSON.stringify(pt).includes("/resume-portfolio-en.pdf"));
  assert.deepEqual(
    toolsIn("pt").map(({ slug, name, role, projects }) => [
      slug,
      name,
      role,
      projects,
    ]),
    TOOLS.map(({ slug, name, role, projects }) => [slug, name, role, projects]),
  );
  assert.notEqual(pt[0].oneLiner, PROJECTS[0].oneLiner);
});

test("a phrase without a translation, and a translation without its phrase, are caught", () => {
  assert.throws(() => translate({ text: "New" }, {}), /No translation: "New"/);
  const used = phrasesOf(TOOLS, phrasesOf(PROJECTS));
  for (const phrase of Object.keys(CONTENT_PT))
    assert.ok(used.has(phrase), `no longer in the content: "${phrase}"`);
});

test("a translation keeps the code, the numbers and the names of its phrase", () => {
  const facts = (s: string) => (s.match(/`[^`]+`|\d+/g) ?? []).sort();
  for (const [phrase, translation] of Object.entries(CONTENT_PT)) {
    // "4:55" and the like stay; a number in words is a matter of language.
    assert.deepEqual(facts(translation), facts(phrase), phrase);
  }
});
