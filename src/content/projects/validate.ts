import {
  CASE_STUDY_SECTIONS,
  hasNoUrl,
  type Claim,
  type Project,
  type Section,
} from "./schema";

// Editorial limits. See docs/design/PROJECT_CONTENT.md.
// The Tanabata branch has this many papers (assets/blender/environment/build_tanabata.py).
export const MAX_PROJECTS = 6;
export const MAX_NAME_LENGTH = 32;
export const MAX_ONE_LINER_LENGTH = 100;
export const MAX_TANZAKU_STACK = 3;
export const MAX_FIGURES = 5;
export const MAX_HIGHLIGHTS = 4;
export const MAX_LEAD_LENGTH = 40;
export const MAX_HIGHLIGHT_TEXT_LENGTH = 140;

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Throws on the first rule broken. It runs when the content module loads, and
 * the home page imports it, so broken content fails `npm run build` (there is
 * no unit test runner).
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

    for (const part of Object.values(p.summary)) {
      if (part.trim() === "") fail(`${p.id}: empty summary part`);
    }

    const ids = new Set<string>();
    for (const e of p.evidence) {
      if (ids.has(e.id)) fail(`${p.id}: duplicate evidence id ${e.id}`);
      ids.add(e.id);
      if (hasNoUrl(e)) {
        if (e.url !== undefined) fail(`${p.id}/${e.id}: unlinked evidence has a url`);
        if (!e.checkedOn) fail(`${p.id}/${e.id}: unlinked evidence needs checkedOn`);
      } else if (!e.url?.startsWith("https://")) {
        fail(`${p.id}/${e.id}: public evidence needs an https url`);
      }
    }
    const check = (id: string, where: string) => {
      if (!ids.has(id)) fail(`${p.id}/${where}: unknown evidence "${id}"`);
    };
    check(p.primaryEvidence, "primaryEvidence");

    const figures = p.figures ?? [];
    if (figures.length > MAX_FIGURES) fail(`${p.id}: too many figures`);
    for (const f of figures) {
      const dir = `/projects/${p.slug}/`;
      if (!f.src.startsWith(dir) || !/\.(avif|webp)$/.test(f.src)) {
        fail(`${p.id}: figure ${f.src} must be an avif/webp under ${dir}`);
      }
      if (!(f.width > 0 && f.height > 0)) fail(`${p.id}: figure ${f.src} size`);
      if (f.alt.trim() === "" || f.caption.trim() === "") {
        fail(`${p.id}: figure ${f.src} needs alt and caption`);
      }
      for (const id of f.evidence) check(id, `figure ${f.src}`);
    }

    if (p.logo) {
      const l = p.logo;
      const dir = `/projects/${p.slug}/`;
      if (!l.src.startsWith(dir) || !/\.(avif|webp)$/.test(l.src)) {
        fail(`${p.id}: logo ${l.src} must be an avif/webp under ${dir}`);
      }
      if (!(l.width > 0 && l.height > 0)) fail(`${p.id}: logo ${l.src} size`);
      if (l.alt.trim() === "") fail(`${p.id}: logo ${l.src} needs alt text`);
      for (const id of l.evidence) check(id, `logo ${l.src}`);
    }

    if (p.video) {
      const v = p.video;
      const dir = `/projects/${p.slug}/`;
      if (!v.src.startsWith(dir) || !v.src.endsWith(".mp4")) {
        fail(`${p.id}: video ${v.src} must be an mp4 under ${dir}`);
      }
      if (!v.poster.startsWith(dir) || !/\.(avif|webp)$/.test(v.poster)) {
        fail(`${p.id}: video poster ${v.poster} must be an avif/webp under ${dir}`);
      }
      if (v.captions && !(v.captions.startsWith(dir) && v.captions.endsWith(".vtt"))) {
        fail(`${p.id}: video captions ${v.captions} must be a vtt under ${dir}`);
      }
      if (!(v.width > 0 && v.height > 0)) fail(`${p.id}: video ${v.src} size`);
      if (v.description.trim() === "" || v.caption.trim() === "") {
        fail(`${p.id}: video ${v.src} needs a description and a caption`);
      }
      for (const id of v.evidence) check(id, `video ${v.src}`);
    }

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
        if ("kind" in item && item.lead !== undefined) {
          if (item.lead.trim() === "" || item.lead.length > MAX_LEAD_LENGTH) {
            fail(`${p.id}/${key}: lead must be 1-${MAX_LEAD_LENGTH} characters`);
          }
        }
      }
    }

    // A highlight retells a fact of the page: its evidence must be cited by one.
    const cited = new Set(
      CASE_STUDY_SECTIONS.flatMap(({ key }) => {
        const s = p[key] as Section<Claim | { evidence: readonly string[] }>;
        if (s.status === "unknown") return [];
        return s.items
          .filter((i) => !("kind" in i) || i.kind === "fact")
          .flatMap((i) => i.evidence ?? []);
      }),
    );
    const highlights = p.highlights ?? [];
    if (highlights.length > MAX_HIGHLIGHTS) fail(`${p.id}: too many highlights`);
    for (const h of highlights) {
      if (h.lead.trim() === "" || h.lead.length > MAX_LEAD_LENGTH) {
        fail(`${p.id}: highlight lead must be 1-${MAX_LEAD_LENGTH} characters`);
      }
      if (h.text.trim() === "" || h.text.length > MAX_HIGHLIGHT_TEXT_LENGTH) {
        fail(`${p.id}: highlight "${h.lead}" text must be 1-${MAX_HIGHLIGHT_TEXT_LENGTH} characters`);
      }
      for (const id of h.evidence) {
        check(id, `highlight "${h.lead}"`);
        if (!cited.has(id)) fail(`${p.id}: highlight "${h.lead}" cites ${id}, which no fact cites`);
      }
    }
  }
}
