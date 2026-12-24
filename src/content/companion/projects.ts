import type { Claim, Evidence, Project, Section } from "../projects/schema";
import type { Entry, Source, Topic } from "./schema";

// Entries about projects are derived from src/content/projects/, never copied,
// so a case-study edit reaches the companion without a second edit. The passages
// are quoted as written (first person, by the author); the interface shows them
// as quotations from the case study (see the answer policy).

export const REVIEWED_ON = "2026-12-10";

/** What is written around the passages, in the language of the notes. */
export interface Wording {
  readonly privateSource: string;
  readonly unlinkedSource: string;
  readonly interpretation: string;
  readonly undocumented: (project: string, what: string) => string;
  /** The questions, the search terms and the name of what each entry is about. */
  readonly entries: Record<
    | "overview"
    | "role"
    | "architecture"
    | "stack"
    | "decisions"
    | "results"
    | "limitations",
    {
      readonly questions: (project: string) => readonly [string, ...string[]];
      readonly terms: readonly string[];
      readonly label: (project: string) => string;
    }
  >;
}

const ENGLISH: Wording = {
  privateSource: "private, not available to visitors",
  unlinkedSource: "public, address not listed",
  interpretation: "Interpretation",
  undocumented: (project, what) =>
    `The ${project} case study does not document ${what}, so I cannot say. I will not guess.`,
  entries: {
    overview: {
      questions: (n) => [
        `What is ${n}?`,
        `Tell me about ${n}`,
        `What was the goal of ${n}?`,
      ],
      terms: ["project", "about", "objective", "purpose", "goal"],
      label: () => "what it is",
    },
    role: {
      questions: (n) => [
        `What was Vitor's role in ${n}?`,
        `Did he build ${n} alone?`,
      ],
      terms: [
        "role",
        "contribution",
        "alone",
        "team",
        "author",
        "built",
        "responsible",
      ],
      label: () => "his role",
    },
    architecture: {
      questions: (n) => [
        `How is ${n} built?`,
        `What is the architecture of ${n}?`,
      ],
      terms: [
        "architecture",
        "design",
        "structure",
        "components",
        "implementation",
        "how",
        "works",
      ],
      label: () => "its architecture",
    },
    stack: {
      questions: (n) => [
        `What technologies does ${n} use?`,
        `What is the stack of ${n}?`,
      ],
      terms: [
        "stack",
        "technologies",
        "tools",
        "languages",
        "frameworks",
        "built with",
      ],
      label: (n) => `Stack of ${n}`,
    },
    decisions: {
      questions: (n) => [
        `What design decisions were made in ${n}?`,
        `Why was ${n} built this way?`,
      ],
      terms: ["decisions", "trade-offs", "choices", "why", "reasons"],
      label: () => "its design decisions",
    },
    results: {
      questions: (n) => [
        `What were the results of ${n}?`,
        `Is ${n} used in production?`,
      ],
      terms: [
        "results",
        "outcome",
        "impact",
        "users",
        "metrics",
        "production",
        "adoption",
        "success",
      ],
      label: () => "results or outcomes",
    },
    limitations: {
      questions: (n) => [
        `What are the limitations of ${n}?`,
        `What does ${n} not do yet?`,
      ],
      terms: [
        "limitations",
        "weaknesses",
        "problems",
        "missing",
        "pending",
        "not implemented",
        "shortcomings",
      ],
      label: () => "its limitations",
    },
  },
};

export function toSource(e: Evidence, wording = ENGLISH): Source {
  if (e.kind === "private-repository" || e.kind === "private-document") {
    return {
      label: `${e.label} (${wording.privateSource})`,
      access: "private",
    };
  }
  if (e.kind === "unlinked-public") {
    return {
      label: `${e.label} (${wording.unlinkedSource})`,
      access: "unlinked",
    };
  }
  return { label: e.label, access: "public", url: e.url };
}

type Item =
  Claim | { readonly name: string; readonly evidence: readonly string[] };

const textOf = (i: Item): string => ("name" in i ? i.name : i.text);
const isInterpretation = (i: Item) =>
  "kind" in i && i.kind === "interpretation";

function pickSources(
  p: Project,
  ids: Iterable<string>,
  wording: Wording,
): Source[] {
  const wanted = new Set(ids);
  return p.evidence
    .filter((e) => wanted.has(e.id))
    .map((e) => toSource(e, wording));
}

function fromSections(
  p: Project,
  kind: keyof Wording["entries"],
  topic: Topic,
  sections: readonly Section<Item>[],
  wording: Wording,
  asList = false,
): Entry {
  const { questions, terms, label: labelOf } = wording.entries[kind];
  const label = labelOf(p.name);
  const items: Item[] = [];
  for (const s of sections) {
    if (s.status === "known") items.push(...s.items);
  }
  const base = {
    id: `${p.slug}-${kind}`,
    topic,
    questions: questions(p.name),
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
      answer: wording.undocumented(p.name, label),
      sources: pickSources(p, [p.primaryEvidence], wording),
    };
  }
  const lines = items.map((i) =>
    isInterpretation(i) ? `${wording.interpretation}: ${textOf(i)}` : textOf(i),
  );
  return {
    ...base,
    state: "known",
    quoted: true,
    basis: items.some(isInterpretation) ? "interpretation" : "fact",
    answer: asList ? `${label}: ${lines.join("; ")}.` : lines.join("\n\n"),
    sources: pickSources(
      p,
      items.flatMap((i) => i.evidence ?? []),
      wording,
    ),
  };
}

export function projectEntries(
  projects: readonly Project[],
  wording = ENGLISH,
): Entry[] {
  return projects.flatMap((p) => {
    const entry = (
      kind: keyof Wording["entries"],
      topic: Topic,
      sections: readonly Section<Item>[],
      asList = false,
    ) => fromSections(p, kind, topic, sections, wording, asList);
    return [
      entry("overview", "projects", [p.context, p.objective]),
      entry("role", "projects", [p.role]),
      entry("architecture", "architecture", [p.architecture, p.implementation]),
      entry("stack", "skills", [p.stack], true),
      entry("decisions", "architecture", [p.decisions]),
      entry("results", "projects", [p.results]),
      entry("limitations", "limitations", [p.limitations]),
    ];
  });
}
