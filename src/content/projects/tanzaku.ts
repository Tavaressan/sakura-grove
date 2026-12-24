import { projectPath, type Project } from "./schema";
import { MAX_TANZAKU_STACK } from "./validate";

/** What the back of a paper shows: the project's logo, or its name where it has none. */
export type TanzakuBack =
  | {
      readonly src: string;
      readonly width: number;
      readonly height: number;
      /** Um selo de fundo opaco: impresso com os cantos arredondados. */
      readonly opaqueBackground: boolean;
    }
  | { readonly name: string };

/** Everything a paper may show. Derived, never stored, so facts live once. */
export interface TanzakuContent {
  readonly id: string;
  readonly name: string;
  readonly oneLiner: string;
  /** Up to MAX_TANZAKU_STACK names, as plain text. */
  readonly stack: readonly string[];
  /** Relative path of the case study; prefix the base path at the link site. */
  readonly path: string;
  /** Printed on the back, which the paper turns to the visitor when revealed (#202).
      A logo's `src` is relative too. */
  readonly back: TanzakuBack;
}

export function toTanzaku(project: Project): TanzakuContent {
  const { logo } = project;
  return {
    id: project.id,
    name: project.name,
    oneLiner: project.oneLiner,
    stack:
      project.stack.status === "known"
        ? project.stack.items.slice(0, MAX_TANZAKU_STACK).map((s) => s.name)
        : [],
    path: projectPath(project.slug),
    back: logo
      ? {
          src: logo.src,
          width: logo.width,
          height: logo.height,
          opaqueBackground: logo.opaqueBackground === true,
        }
      : { name: project.name },
  };
}
