import { PROJECTS } from "../projects";
import { curatedEntries } from "./entries";
import { projectEntries } from "./projects";
import type { Entry } from "./schema";
import { validateCorpus } from "./validate";

export * from "./schema";
export { search, tokenize, toLinks, starterQuestions, MIN_CONFIDENCE } from "./search";

/** The whole knowledge base. Hand-written entries plus those derived from the projects. */
export const CORPUS: readonly Entry[] = [
  ...curatedEntries(PROJECTS),
  ...projectEntries(PROJECTS),
];

// Runs on import, like the project content, so a bad entry fails the build
// of whatever imports the corpus.
validateCorpus(CORPUS);
