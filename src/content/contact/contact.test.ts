import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { CORPUS, search } from "../companion";
import { CONTACT, contactLinks } from "./index";

test("the record holds only the four facts the owner supplied", () => {
  assert.deepEqual(Object.keys(CONTACT).sort(), ["email", "github", "linkedin", "resumePath"]);
  assert.equal(CONTACT.github, "https://github.com/Tavaressan");
  assert.equal(CONTACT.linkedin, "https://www.linkedin.com/in/vitor-tc-tavares");
  assert.equal(CONTACT.email, "vitortctavares+portfolio@gmail.com");
  assert.equal(CONTACT.resumePath, "/resume-portfolio-en.pdf");
});

test("the links are ordinary https:, mailto: and file addresses", () => {
  const links = contactLinks();
  assert.deepEqual(
    links.map((l) => l.id),
    ["github", "linkedin", "email", "resume"],
  );
  const byId = Object.fromEntries(links.map((l) => [l.id, l.href]));
  assert.match(byId.github, /^https:\/\//);
  assert.match(byId.linkedin, /^https:\/\//);
  assert.equal(byId.email, `mailto:${CONTACT.email}`);
  assert.ok(byId.resume.endsWith(CONTACT.resumePath));
});

test("the record imports no scene code", () => {
  const source = readFileSync(new URL("./index.ts", import.meta.url), "utf8");
  const imports = [...source.matchAll(/from\s+"([^"]+)"/g)].map((m) => m[1]);
  for (const from of imports) {
    assert.ok(!/three|experience|react/.test(from), `unexpected import ${from}`);
  }
});

test("Columbina answers a contact question with the same links", () => {
  assert.ok(CORPUS.some((e) => e.id === "contact"));
  for (const question of ["How can I contact Vitor?", "What is his email?"]) {
    const r = search(question, CORPUS);
    assert.equal(r.kind, "answer");
    if (r.kind !== "answer") continue;
    assert.equal(r.id, "contact");
    assert.deepEqual(
      r.links.map((l) => l.url),
      contactLinks().map((l) => l.href),
    );
    assert.ok(r.links.every((l) => l.access === "public"));
  }
});

test("availability for hire stays a gap", () => {
  const r = search("Is he available for hire?", CORPUS);
  assert.equal(r.kind, "answer");
  if (r.kind === "answer") assert.match(r.answer, /not documented/i);
});
