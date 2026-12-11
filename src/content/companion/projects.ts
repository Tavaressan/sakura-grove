import type { Claim, Evidence, Project, Section } from "../projects/schema";
import type { Entry, Source, Topic } from "./schema";

// Entries about projects are derived from src/content/projects/, never copied,
// so a case-study edit reaches the companion without a second edit. The passages
// are quoted as written (first person, by the author); the interface shows them
// as quotations from the case study (see the answer policy).

export const REVIEWED_ON = "2026-12-10";

export function toSource(e: Evidence): Source {
  if (e.kind === "private-repository" || e.kind === "private-document") {
    return { label: `${e.label} (private, not available to visitors)`, access: "private" };
  }
  if (e.kind === "unlinked-public") {
    return { label: `${e.label} (public, address not listed)`, access: "unlinked" };
  }
  return { label: e.label, access: "public", url: e.url };
}

type Item = Claim | { readonly name: string; readonly evidence: readonly string[] };

const textOf = (i: Item): string => ("name" in i ? i.name : i.text);
const isInterpretation = (i: Item) => "kind" in i && i.kind === "interpretation";

function pickSources(p: Project, ids: Iterable<string>): Source[] {
  const wanted = new Set(ids);
  return p.evidence.filter((e) => wanted.has(e.id)).map(toSource);
}

function fromSections(
  p: Project,
  id: string,
  topic: Topic,
  questions: readonly [string, ...string[]],
  terms: readonly string[],
  sections: readonly Section<Item>[],
  label: string,
  asList = false,
): Entry {
  const items: Item[] = [];
  for (const s of sections) {
    if (s.status === "known") items.push(...s.items);
  }
  const base = {
    id,
    topic,
    questions,
    // The items of a list are names, which a visitor may ask for.
    terms: [p.name, p.slug, ...terms, ...(asList ? items.map(textOf) : [])],
    projects: [p.slug],
    reviewedOn: REVIEWED_ON,
  };

  if (items.length === 0) {
    return {
      ...base,
      state: "unknown",
      basis: "fact",
      answer: `The ${p.name} case study does not document ${label}, so I cannot say. I will not guess.`,
      sources: pickSources(p, [p.primaryEvidence]),
    };
  }
  const lines = items.map((i) =>
    isInterpretation(i) ? `Interpretation: ${textOf(i)}` : textOf(i),
  );
  return {
    ...base,
    state: "known",
    quoted: true,
    basis: items.some(isInterpretation) ? "interpretation" : "fact",
    answer: asList ? `${label}: ${lines.join("; ")}.` : lines.join("\n\n"),
    sources: pickSources(p, items.flatMap((i) => i.evidence ?? [])),
  };
}

export function projectEntries(projects: readonly Project[]): Entry[] {
  return projects.flatMap((p) => {
    const n = p.name;
    const k = (s: string) => `${p.slug}-${s}`;
    return [
      fromSections(p, k("overview"), "projects",
        [`What is ${n}?`, `Tell me about ${n}`, `What was the goal of ${n}?`],
        ["project", "about", "objective", "purpose", "goal"],
        [p.context, p.objective], "what it is", false),
      fromSections(p, k("role"), "projects",
        [`What was the owner's role in ${n}?`, `Did he build ${n} alone?`],
        ["role", "contribution", "alone", "team", "author", "built", "responsible"],
        [p.role], "his role", false),
      fromSections(p, k("architecture"), "architecture",
        [`How is ${n} built?`, `What is the architecture of ${n}?`],
        ["architecture", "design", "structure", "components", "implementation", "how", "works"],
        [p.architecture, p.implementation], "its architecture", false),
      fromSections(p, k("stack"), "skills",
        [`What technologies does ${n} use?`, `What is the stack of ${n}?`],
        ["stack", "technologies", "tools", "languages", "frameworks", "built with"],
        [p.stack], `Stack of ${n}`, true),
      fromSections(p, k("decisions"), "architecture",
        [`What design decisions were made in ${n}?`, `Why was ${n} built this way?`],
        ["decisions", "trade-offs", "choices", "why", "reasons"],
        [p.decisions], "its design decisions", false),
      fromSections(p, k("results"), "projects",
        [`What were the results of ${n}?`, `Is ${n} used in production?`],
        ["results", "outcome", "impact", "users", "metrics", "production", "adoption", "success"],
        [p.results], "results or outcomes", false),
      fromSections(p, k("limitations"), "limitations",
        [`What are the limitations of ${n}?`, `What does ${n} not do yet?`],
        ["limitations", "weaknesses", "problems", "missing", "pending", "not implemented", "shortcomings"],
        [p.limitations], "its limitations", false),
    ];
  });
}
