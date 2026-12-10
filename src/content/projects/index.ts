import { cafey } from "./cafey";
import { delphos } from "./delphos";
import { portfolioGisele } from "./portfolio-gisele";
import type { Project } from "./schema";
import { validateProjects } from "./validate";
import { upBarber } from "./up-barber";
import { vetor } from "./vetor";

export * from "./schema";
export { toTanzaku, type TanzakuContent } from "./tanzaku";

/**
 * The curated selection, in tanzaku order. This array is the single source of
 * truth for how many papers the scene hangs: the 3D layer must use
 * PROJECT_COUNT and never a literal number. The owner chose these projects;
 * the case-study text still waits for the owner's approval
 * (docs/design/PROJECT_CONTENT.md).
 */
export const PROJECTS: readonly Project[] = [
  vetor,
  cafey,
  delphos,
  upBarber,
  portfolioGisele,
];

// Runs on import. No route imports this module yet; the check starts guarding
// the build when #42 does.
validateProjects(PROJECTS);

export const PROJECT_COUNT = PROJECTS.length;

export const getProject = (slug: string): Project | undefined =>
  PROJECTS.find((p) => p.slug === slug);
