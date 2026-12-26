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
  | "screenshot"
  // Visitors cannot open these: a private repository or document the owner
  // consulted. They have a label and a date, never a url.
  | "private-repository"
  | "private-document"
  // Public, but its address is deliberately not listed here (owner decision).
  | "unlinked-public";

/**
 * A source a claim points to. Linkable kinds carry an https `url`. Private
 * kinds are shown as "consulted by the author, not available to visitors" and
 * unlinked-public ones as "public, address not listed here", so the page never
 * implies the reader can check what they cannot.
 */
export interface Evidence {
  readonly id: EvidenceId;
  readonly kind: EvidenceKind;
  readonly label: string;
  readonly url?: string;
  /** ISO date when the source was last checked by hand, when it can change. */
  readonly checkedOn?: string;
}

export const hasNoUrl = (e: Evidence): boolean =>
  e.kind === "private-repository" ||
  e.kind === "private-document" ||
  e.kind === "unlinked-public";

export const isPrivateEvidence = (e: Evidence): boolean =>
  e.kind === "private-repository" || e.kind === "private-document";

/** An optional, lightweight image. Files live under public/projects/<slug>/. */
export interface Figure {
  /** Site-relative path, e.g. "/projects/cafey/app-home-prototype.avif". */
  readonly src: string;
  readonly width: number;
  readonly height: number;
  /** English alternative text describing what the image shows. */
  readonly alt: string;
  /** Visible caption. Must say when the image shows a prototype. */
  readonly caption: string;
  readonly evidence: readonly [EvidenceId, ...EvidenceId[]];
}

/**
 * An optional video file served with the site, under public/projects/<slug>/.
 * It loads only when the visitor plays it; the poster is an image of it.
 */
export interface Video {
  /** Site-relative path to an H.264 MP4, e.g. "/projects/cafey/brew-from-app.mp4". */
  readonly src: string;
  /** Site-relative AVIF or WebP frame of the video, without faces. */
  readonly poster: string;
  /** Site-relative WebVTT with English captions, if someone speaks in the video. */
  readonly captions?: string;
  readonly width: number;
  readonly height: number;
  /** English description of what the video shows, for those who cannot watch it. */
  readonly description: string;
  readonly caption: string;
  readonly evidence: readonly [EvidenceId, ...EvidenceId[]];
}

/** The project's own mark, shown at the left of its name. Same rules as a figure. */
export interface Logo {
  readonly src: string;
  readonly width: number;
  readonly height: number;
  readonly alt: string;
  /** Vazia só num logo desenhado neste repositório. */
  readonly evidence: readonly EvidenceId[];
  /** O arquivo tem fundo opaco (um selo): onde aparece, os cantos são arredondados. */
  readonly opaqueBackground?: boolean;
}

/** Lucide icons a highlight may use (src/components/case-study/Icon.tsx draws them). */
export const HIGHLIGHT_ICONS = [
  "plug-zap",
  "calendar-clock",
  "smartphone",
  "presentation",
  "git-branch",
  "shield-check",
  "rotate-ccw",
  "package",
  "file-search",
  "boxes",
  "building-2",
  "users",
  "chart-pie",
  "app-window",
  "flask-conical",
  "globe",
  "database",
  "accessibility",
  "layout-template",
] as const;

export type HighlightIcon = (typeof HIGHLIGHT_ICONS)[number];

/**
 * One line of the "At a glance" strip: a fact the page already states
 * elsewhere, retold in a lead and one sentence, with the same evidence.
 */
export interface Highlight {
  readonly icon: HighlightIcon;
  readonly lead: string;
  readonly text: string;
  readonly evidence: readonly [EvidenceId, ...EvidenceId[]];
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
      /** Short bold lead shown before the text (#199). */
      readonly lead?: string;
    }
  | {
      readonly kind: "interpretation";
      readonly text: string;
      readonly evidence?: readonly EvidenceId[];
      readonly lead?: string;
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

/** The line under the title: what he did, with what, and where it stands. */
export interface Summary {
  readonly role: string;
  readonly technologies: string;
  readonly status: string;
}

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
  /** Shown as "role · technologies · status". Must agree with `role` and `stack`. */
  readonly summary: Summary;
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
  /** Optional images for the case study. At most MAX_FIGURES. */
  readonly figures?: readonly Figure[];
  /** Optional video for the case study, shown beside the highlights. */
  readonly video?: Video;
  /** Optional logo, at the left of the name. */
  readonly logo?: Logo;
  /** Optional "At a glance" strip. At most MAX_HIGHLIGHTS. */
  readonly highlights?: readonly Highlight[];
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

/** Gives a claim its short bold lead. */
export const lead = (text: string, claim: Claim): Claim => ({ ...claim, lead: text });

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
