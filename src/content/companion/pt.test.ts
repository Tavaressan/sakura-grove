import assert from "node:assert/strict";
import { test } from "node:test";
import { CORPUS as ENGLISH } from "./index";
import { CORPUS, search } from "./pt";

const answered = (question: string) => {
  const r = search(question, CORPUS);
  return r.kind === "answer" || r.reason === "not-documented" ? r.id : null;
};

test("the notes in Portuguese are the same entries, with the same state, dates and sources", () => {
  const facts = (corpus: typeof CORPUS) =>
    corpus.map((e) => [
      e.id,
      e.state,
      e.basis,
      e.reviewedOn,
      e.projects,
      e.sources.map((s) => s.access),
    ]);
  assert.deepEqual(facts(CORPUS), facts(ENGLISH));
});

test("every written question finds its own entry", () => {
  for (const e of CORPUS)
    for (const q of e.questions) assert.equal(answered(q), e.id, q);
});

test("questions in other words, with and without accents", () => {
  const cases: [string, string][] = [
    ["qual a formacao do vitor", "education-degree"],
    ["em que faculdade ele se formou?", "education-details"],
    ["ele fala francês?", "languages"],
    ["quero o email dele", "contact"],
    ["baixar currículo", "contact"],
    ["em que empresa ele trabalhou?", "experience-employment"],
    ["ele fez estagio onde", "experience-employment"],
    ["arquitetura do Delphos", "delphos-architecture"],
    ["tecnologias do Caféy", "cafey-stack"],
    ["o up barber foi feito em equipe?", "up-barber-role"],
    ["você é uma inteligência artificial?", "companion-what"],
    ["em que cidade ele mora", "personal-details"],
  ];
  const wrong = cases.flatMap(([q, id]) =>
    answered(q) === id ? [] : [[q, id, answered(q)]],
  );
  assert.deepEqual(wrong, []);
});

test("what is not in the notes is not answered", () => {
  for (const q of [
    "Qual é a capital da França?",
    "Vai chover amanhã?",
    "Me dá uma receita de bolo",
  ]) {
    const r = search(q, CORPUS);
    assert.equal(r.kind, "unknown", q);
    assert.match(r.kind === "unknown" ? r.message : "", /Não tenho resposta/);
  }
});

test("the résumé is the one in Portuguese", () => {
  const urls = CORPUS.flatMap((e) => e.sources.flatMap((s) => s.url ?? []));
  assert.ok(urls.some((u) => u.endsWith("/resume-portfolio-pt.pdf")));
  assert.ok(!urls.some((u) => u.endsWith("/resume-portfolio-en.pdf")));
});
