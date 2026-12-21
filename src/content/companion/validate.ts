import { TOPICS, type Entry } from "./schema";

const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export const MAX_ANSWER_LENGTH = 1500;

/**
 * Throws on the first rule broken. Runs when the corpus module loads. Whether
 * a repository file exists is checked by scripts/companion/check.ts, because
 * the browser has no file system.
 */
export function validateCorpus(entries: readonly Entry[]): void {
  const fail = (message: string): never => {
    throw new Error(`Companion corpus: ${message}`);
  };
  if (entries.length === 0) fail("empty");

  const seen = new Set<string>();
  for (const e of entries) {
    if (!ID.test(e.id)) fail(`"${e.id}" is not a valid id`);
    if (seen.has(e.id)) fail(`${e.id}: duplicate id`);
    seen.add(e.id);
    if (!TOPICS.includes(e.topic)) fail(`${e.id}: unknown topic`);
    if (e.questions.some((q) => q.trim() === "")) fail(`${e.id}: empty question`);
    if (e.answer.trim() === "") fail(`${e.id}: empty answer`);
    if (e.answer.length > MAX_ANSWER_LENGTH) fail(`${e.id}: answer too long`);
    if (!DATE.test(e.reviewedOn) || Number.isNaN(Date.parse(e.reviewedOn))) {
      fail(`${e.id}: reviewedOn must be a valid YYYY-MM-DD date`);
    }
    if (e.state === "known" && e.sources.length === 0) {
      fail(`${e.id}: a known answer needs at least one source`);
    }
    if (e.state === "unknown" && e.basis !== "fact") {
      fail(`${e.id}: an unknown entry states a gap, so its basis is fact`);
    }
    for (const s of e.sources) {
      if (s.label.trim() === "") fail(`${e.id}: source without label`);
      if (s.access === "public") {
        // https: for pages, mailto: for the email, a path for a file of this site (the résumé).
        if (!s.url || !/^(https:\/\/|mailto:|\/)/.test(s.url)) {
          fail(`${e.id}: public source needs an https, mailto or site path url`);
        }
      } else if (s.url !== undefined) {
        fail(`${e.id}: ${s.access} source must not have a url`);
      }
    }
  }
}
