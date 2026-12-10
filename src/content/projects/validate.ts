import {
  CASE_STUDY_SECTIONS,
  type Claim,
  type Project,
  type Section,
} from "./schema";

// Editorial limits. See docs/design/PROJECT_CONTENT.md.
export const MAX_PROJECTS = 6;
export const MAX_NAME_LENGTH = 32;
export const MAX_ONE_LINER_LENGTH = 100;
export const MAX_TANZAKU_STACK = 3;

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Throws on the first rule broken. It runs when the content module loads.
 * Nothing imports the content module yet, so `npm run build` does not run this
 * today. It starts failing the build on broken content once the #42 routes
 * import `@/content/projects` (there is no unit test runner).
 */
export function validateProjects(projects: readonly Project[]): void {
  const fail = (message: string): never => {
    throw new Error(`Project content: ${message}`);
  };

  if (projects.length === 0 || projects.length > MAX_PROJECTS) {
    fail(`expected 1-${MAX_PROJECTS} projects, got ${projects.length}`);
  }

  const seen = new Set<string>();
  for (const p of projects) {
    if (!SLUG.test(p.slug)) fail(`"${p.slug}" is not a valid slug`);
    if (p.id !== p.slug) fail(`${p.id}: id must equal slug`);
    if (seen.has(p.id)) fail(`${p.id}: duplicate id`);
    seen.add(p.id);
    if (p.name.length > MAX_NAME_LENGTH) fail(`${p.id}: name too long`);
    if (p.oneLiner.length > MAX_ONE_LINER_LENGTH) {
      fail(`${p.id}: oneLiner longer than ${MAX_ONE_LINER_LENGTH}`);
    }

    const ids = new Set<string>();
    for (const e of p.evidence) {
      if (ids.has(e.id)) fail(`${p.id}: duplicate evidence id ${e.id}`);
      ids.add(e.id);
      if (!e.url.startsWith("https://")) fail(`${p.id}/${e.id}: url not https`);
    }
    const check = (id: string, where: string) => {
      if (!ids.has(id)) fail(`${p.id}/${where}: unknown evidence "${id}"`);
    };
    check(p.primaryEvidence, "primaryEvidence");

    for (const { key } of CASE_STUDY_SECTIONS) {
      const section = p[key] as Section<Claim | { evidence: readonly string[] }>;
      if (section.status === "unknown") {
        if (section.note.trim() === "") fail(`${p.id}/${key}: empty note`);
        continue;
      }
      if (section.items.length === 0) fail(`${p.id}/${key}: empty section`);
      for (const item of section.items) {
        for (const id of item.evidence ?? []) check(id, key);
        if ("kind" in item && item.kind === "fact" && item.evidence.length < 1) {
          fail(`${p.id}/${key}: fact without evidence`);
        }
      }
    }
  }
}
