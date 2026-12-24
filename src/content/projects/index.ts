import type { Locale } from "../../i18n/texts";
import { translate } from "../../i18n/translate";
import { CONTENT_PT } from "../content.pt";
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
 * truth for how many papers the scene hangs: one per project (app/page.tsx),
 * never a literal number. The owner chose these projects and approved their
 * text (docs/design/PROJECT_CONTENT.md).
 */
export const PROJECTS: readonly Project[] = [
  vetor,
  cafey,
  delphos,
  upBarber,
  portfolioGisele,
];

// Runs on import. The home page imports this module, so it guards the build.
validateProjects(PROJECTS);

const PROJECTS_IN: Record<Locale, readonly Project[]> = {
  en: PROJECTS,
  pt: translate(PROJECTS, CONTENT_PT),
};

/** The same projects, in the language of a page. */
export const projectsIn = (locale: Locale) => PROJECTS_IN[locale];

export const PROJECT_COUNT = PROJECTS.length;

export const getProject = (slug: string): Project | undefined =>
  PROJECTS.find((p) => p.slug === slug);
