// Companion knowledge base: typed schema. Plain data and types, no React and
// no three, so it works without WebGL and loads in the browser (issue #45).
// Policy: docs/design/COMPANION_ANSWER_POLICY.md.

/** Where a visitor can check an answer. Private sources never carry a url. */
export interface Source {
  readonly label: string;
  /**
   * public: opens for any visitor. private: consulted by the author, not
   * available to visitors. unlinked: public, address deliberately not listed.
   */
  readonly access: "public" | "private" | "unlinked";
  readonly url?: string;
  /** Repository-relative file this source is, checked by `npm run companion:check`. */
  readonly repoPath?: string;
}

/** A link a visitor may see next to an answer. */
export interface AnswerLink {
  readonly label: string;
  readonly access: Source["access"];
  readonly url?: string;
}

export const TOPICS = [
  "identity",
  "education",
  "experience",
  "skills",
  "projects",
  "architecture",
  "evidence",
  "interests",
  "contact",
  "limitations",
  "site",
  "companion",
] as const;

export type Topic = (typeof TOPICS)[number];

export interface Entry {
  /** Stable, unique, lowercase with hyphens. Never reused. */
  readonly id: string;
  readonly topic: Topic;
  /** Questions this entry answers, as a visitor might ask them. */
  readonly questions: readonly [string, ...string[]];
  /** Extra search terms (synonyms). Never shown. */
  readonly terms?: readonly string[];
  /**
   * known: the answer is written and supported by `sources`.
   * unknown: nothing in the approved sources supports an answer; `answer` is
   * the honest "not documented" text the visitor sees.
   */
  readonly state: "known" | "unknown";
  /** fact: stated by a source. interpretation: the author's reading. */
  readonly basis: "fact" | "interpretation";
  readonly answer: string;
  readonly sources: readonly Source[];
  /** Slugs of the projects it is about: the answer links to their case studies. */
  readonly projects?: readonly string[];
  /** The answer is quoted from the case study of its only project. */
  readonly quoted?: boolean;
  /** ISO date (YYYY-MM-DD) when a person last reviewed this entry. */
  readonly reviewedOn: string;
}

export interface Suggestion {
  readonly id: string;
  readonly question: string;
}

export type SearchResult =
  | {
      readonly kind: "answer";
      readonly id: string;
      readonly topic: Topic;
      readonly basis: Entry["basis"];
      readonly answer: string;
      readonly links: readonly AnswerLink[];
      readonly projects: readonly string[];
      readonly quoted: boolean;
      readonly reviewedOn: string;
      /** 0 to 1. Retrieval score, not a probability of being right. */
      readonly confidence: number;
      /** Other entries that also matched, for "related questions". */
      readonly related: readonly Suggestion[];
    }
  | {
      readonly kind: "unknown";
      /** not-documented: a known gap. no-match: nothing close enough. */
      readonly reason: "not-documented" | "no-match";
      readonly id?: string;
      readonly message: string;
      readonly links: readonly AnswerLink[];
      readonly projects: readonly string[];
      readonly suggestions: readonly Suggestion[];
    };
