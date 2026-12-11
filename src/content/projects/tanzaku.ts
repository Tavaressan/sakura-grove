import { projectPath, type Project } from "./schema";
import { MAX_TANZAKU_STACK } from "./validate";

/** Everything a paper may show. Derived, never stored, so facts live once. */
export interface TanzakuContent {
  readonly id: string;
  readonly name: string;
  readonly oneLiner: string;
  /** Up to MAX_TANZAKU_STACK names, as plain text (no logos on the paper). */
  readonly stack: readonly string[];
  /** Relative path of the case study; prefix the base path at the link site. */
  readonly path: string;
}

export function toTanzaku(project: Project): TanzakuContent {
  return {
    id: project.id,
    name: project.name,
    oneLiner: project.oneLiner,
    stack:
      project.stack.status === "known"
        ? project.stack.items.slice(0, MAX_TANZAKU_STACK).map((s) => s.name)
        : [],
    path: projectPath(project.slug),
  };
}
