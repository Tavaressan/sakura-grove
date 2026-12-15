import { PROJECTS } from "../projects";
import type { Tool } from "./schema";

export type { Tool } from "./schema";

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** Throws on a tool without a project, with an unknown one, or with a repeated slug. */
export function validateTools(tools: readonly Tool[]) {
  const projects = new Set(PROJECTS.map((p) => p.slug));
  const seen = new Set<string>();
  for (const tool of tools) {
    if (!SLUG.test(tool.slug)) throw new Error(`Tool "${tool.slug}": bad slug`);
    if (seen.has(tool.slug)) throw new Error(`Tool "${tool.slug}": repeated`);
    seen.add(tool.slug);
    if (tool.projects.length === 0) {
      throw new Error(`Tool "${tool.slug}": no project`);
    }
    for (const p of tool.projects) {
      if (!projects.has(p)) throw new Error(`Tool "${tool.slug}": no project "${p}"`);
    }
  }
}

/**
 * The tools of the constellations, in drawing order.
 *
 * VETOR-PLACEHOLDER(#78) a single record, for the skeleton: the list drafted from the
 * project stacks, and approved by the owner, replaces it.
 */
export const TOOLS: readonly Tool[] = [
  {
    slug: "typescript",
    name: "TypeScript",
    domain: "Languages",
    role: "main",
    usage:
      "The language of Vetor, and of the Next.js front ends of Delphos and of Gisele Tavares Portfolio.",
    source: "stack",
    projects: ["vetor", "delphos", "portfolio-gisele"],
  },
];

// Runs on import. The home page imports this module, so it guards the build.
validateTools(TOOLS);

export const toolBySlug = (slug: string): Tool | undefined =>
  TOOLS.find((t) => t.slug === slug);
