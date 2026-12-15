import type { CaseStudySectionKey } from "../projects/schema";

/**
 * The candidate domains, one constellation each, in drawing order. A domain
 * with no tool is hidden (see `visibleDomains`), so listing one here is free.
 */
export const DOMAINS = [
  "Languages",
  "Front end",
  "Back end",
  "Data and messaging",
  "AI",
  "Cross-platform apps",
  "Embedded and hardware",
  "Cloud and delivery",
  "Content",
  "Testing",
  "Agent tooling",
  "Design",
  "Observability",
] as const;

export type Domain = (typeof DOMAINS)[number];

/**
 * A tool of the constellations: one star in the scene and one entry in the
 * #constellations list, which both read it by `slug`. Content only: it never
 * imports scene code.
 */
export interface Tool {
  /** Stable key: lowercase letters, digits and hyphens. */
  readonly slug: string;
  readonly name: string;
  /** The constellation it belongs to. */
  readonly domain: Domain;
  /** Main tools are backed by two or more projects; the rest support them. */
  readonly role: "main" | "supporting";
  /** How it was used, drafted from the case studies. */
  readonly usage: string;
  /** The case-study section the usage text comes from. */
  readonly source: CaseStudySectionKey;
  /** Slugs of the projects that used it. Never empty. */
  readonly projects: readonly [string, ...string[]];
}
