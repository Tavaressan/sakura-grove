// Typed project content. One record per selected project feeds both the short
// tanzaku reveal (see tanzaku.ts) and the full HTML case study.
//
// This module is plain data and types. It must not import React, three or
// anything from components/experience, so the content stays available without
// WebGL and the 3D scene never becomes the source of truth for project facts.

/** Stable identifier of an evidence entry, unique inside one project. */
export type EvidenceId = string;

export type EvidenceKind =
  | "repository"
  | "source-file"
  | "documentation"
  | "live-demo"
  | "package"
  | "screenshot";

/** A real, public source a claim can point to. */
export interface Evidence {
  readonly id: EvidenceId;
  readonly kind: EvidenceKind;
  readonly label: string;
  readonly url: string;
  /** ISO date when the source was last checked by hand, when it can change. */
  readonly checkedOn?: string;
}

/**
 * A verified fact must name at least one evidence entry; an interpretation is
 * the author's reading and is shown as such. The types make an unsourced fact
 * unrepresentable.
 */
export type Claim =
  | {
      readonly kind: "fact";
      readonly text: string;
      readonly evidence: readonly [EvidenceId, ...EvidenceId[]];
    }
  | {
      readonly kind: "interpretation";
      readonly text: string;
      readonly evidence?: readonly EvidenceId[];
    };

/** Explicit marker for something that could not be verified. */
export interface Missing {
  readonly status: "unknown";
  /** What is missing and why it is not claimed. Shown to the reader. */
  readonly note: string;
}

export type Section<T> =
  | { readonly status: "known"; readonly items: readonly T[] }
  | Missing;

export interface StackItem {
  readonly name: string;
  readonly evidence: readonly [EvidenceId, ...EvidenceId[]];
}

/** Case-study sections, in reading order. */
export const CASE_STUDY_SECTIONS = [
  { key: "context", heading: "Context" },
  { key: "objective", heading: "Objective" },
  { key: "role", heading: "Role" },
  { key: "architecture", heading: "Architecture" },
  { key: "stack", heading: "Stack" },
  { key: "decisions", heading: "Decisions" },
  { key: "implementation", heading: "Implementation" },
  { key: "results", heading: "Results" },
  { key: "limitations", heading: "Limitations" },
] as const;

export type CaseStudySectionKey = (typeof CASE_STUDY_SECTIONS)[number]["key"];

export interface Project {
  /** Stable id. Equal to the slug and never reused for another project. */
  readonly id: string;
  /** Stable URL segment: lowercase letters, digits and hyphens. */
  readonly slug: string;
  readonly name: string;
  /**
   * The single short line shown on the tanzaku and under the case-study title.
   * It may only restate facts that are present in `context`.
   */
  readonly oneLiner: string;
  /** Evidence entry for the project's home (usually the repository). */
  readonly primaryEvidence: EvidenceId;
  readonly context: Section<Claim>;
  readonly objective: Section<Claim>;
  readonly role: Section<Claim>;
  readonly architecture: Section<Claim>;
  readonly stack: Section<StackItem>;
  readonly decisions: Section<Claim>;
  readonly implementation: Section<Claim>;
  readonly results: Section<Claim>;
  readonly limitations: Section<Claim>;
  readonly evidence: readonly Evidence[];
}

// Authoring helpers keep the data files short and uniform.

export const fact = (
  text: string,
  ...evidence: readonly [EvidenceId, ...EvidenceId[]]
): Claim => ({ kind: "fact", text, evidence });

export const interpretation = (
  text: string,
  ...evidence: readonly EvidenceId[]
): Claim => ({ kind: "interpretation", text, evidence });

export const known = <T>(...items: readonly T[]): Section<T> => ({
  status: "known",
  items,
});

export const missing = (note: string): Missing => ({
  status: "unknown",
  note,
});

export const PROJECTS_BASE_PATH = "/projects";

/** Stable direct URL of a case study (site has trailingSlash enabled). */
export const projectPath = (slug: string) => `${PROJECTS_BASE_PATH}/${slug}/`;
