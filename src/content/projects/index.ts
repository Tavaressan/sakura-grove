import { araraCarioca } from "./arara-carioca";
import { esp32IotApp } from "./esp32-iot-app";
import type { Project } from "./schema";
import { validateProjects } from "./validate";
import { vetor } from "./vetor";

export * from "./schema";
export { toTanzaku, type TanzakuContent } from "./tanzaku";

/**
 * The curated selection, in tanzaku order. This array is the single source of
 * truth for how many papers the scene hangs: the 3D layer must use
 * PROJECT_COUNT and never a literal number. The selection is a proposal until
 * the portfolio owner approves it (docs/design/PROJECT_CONTENT.md).
 */
export const PROJECTS: readonly Project[] = [vetor, araraCarioca, esp32IotApp];

// Runs on import. No route imports this module yet; the check starts guarding
// the build when #42 does.
validateProjects(PROJECTS);

export const PROJECT_COUNT = PROJECTS.length;

export const getProject = (slug: string): Project | undefined =>
  PROJECTS.find((p) => p.slug === slug);
