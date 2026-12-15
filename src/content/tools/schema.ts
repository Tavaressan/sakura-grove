import type { CaseStudySectionKey } from "../projects/schema";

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
  readonly domain: string;
  /** Main tools are backed by two or more projects; the rest support them. */
  readonly role: "main" | "supporting";
  /** How it was used, drafted from the case studies. */
  readonly usage: string;
  /** The case-study section the usage text comes from. */
  readonly source: CaseStudySectionKey;
  /** Slugs of the projects that used it. Never empty. */
  readonly projects: readonly [string, ...string[]];
}
