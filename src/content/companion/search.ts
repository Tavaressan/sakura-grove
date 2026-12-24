import type { AnswerLink, Entry, SearchResult, Source, Suggestion } from "./schema";

// Pure retrieval over the corpus. No dependencies, no network, no clock.
// It scores how well the words of a question cover the words of an entry,
// weighting rare words more. It matches words, it does not understand them,
// so below MIN_CONFIDENCE it says it does not know.

/** Below this the question is treated as not covered by the corpus. */
export const MIN_CONFIDENCE = 0.45;
const MAX_RELATED = 2;
const MAX_SUGGESTIONS = 4;
const MAX_QUERY_LENGTH = 300;

// The name of the owner is one more pronoun: every entry is about him.
const STOPWORDS = new Set(
  (
    "a an the of to in on for and or is are was were be been am do does did " +
    "what who whom whose how why when where which can could would should will shall may might " +
    "he him his she her it its this that these those i me my mine you your we our they their them " +
    "with at by from as about tell please there has have had not no yes many much some any also " +
    "s t if so than then too very just vitor " +
    // Portuguese, without accents: both languages share the search.
    "o os um uma uns umas da das dos em na nas nos ao aos e ou com sem por para pelo pela que " +
    "qual quais quem quando onde como porque ele dele ela dela seu sua seus suas eu meu minha voce " +
    "foi foram ser sao era esta estao tem ter tinha ha pode poderia faz fez sobre este esse isso isto " +
    "me fale diga conte mais muito nao sim tambem ja quero queria gostaria saber"
  ).split(" "),
);

/** Lowercase, strip accents and punctuation. */
const words = (text: string): string[] =>
  text
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

/** The words that are not filler, once each, with plurals folded. */
export function tokenize(text: string): string[] {
  const out: string[] = [];
  for (const w of words(text)) {
    if (STOPWORDS.has(w)) continue;
    const stem = w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w;
    if (!out.includes(stem)) out.push(stem);
  }
  return out;
}

interface Index {
  readonly entries: readonly Entry[];
  readonly bags: readonly Set<string>[];
  readonly phrases: readonly (readonly Set<string>[])[];
  readonly idf: Map<string, number>;
  readonly unseen: number;
}

const cache = new WeakMap<readonly Entry[], Index>();

function indexOf(entries: readonly Entry[]): Index {
  const hit = cache.get(entries);
  if (hit) return hit;
  const phrases = entries.map((e) => e.questions.map((q) => new Set(tokenize(q))));
  const bags = entries.map((e, i) => {
    const bag = new Set<string>();
    for (const p of phrases[i]) for (const t of p) bag.add(t);
    for (const t of tokenize((e.terms ?? []).join(" "))) bag.add(t);
    return bag;
  });
  const df = new Map<string, number>();
  for (const bag of bags) for (const t of bag) df.set(t, (df.get(t) ?? 0) + 1);
  const idf = new Map<string, number>();
  for (const [t, n] of df) idf.set(t, Math.log(1 + entries.length / n));
  // A word the corpus never uses counts half as much as its rarest word.
  const index = { entries, bags, phrases, idf, unseen: 0.5 * Math.log(1 + entries.length) };
  cache.set(entries, index);
  return index;
}

const weight = (ix: Index, tokens: Iterable<string>) => {
  let w = 0;
  for (const t of tokens) w += ix.idf.get(t) ?? ix.unseen;
  return w;
};

function score(ix: Index, q: readonly string[], i: number): number {
  const wq = weight(ix, q);
  const shared = (set: Set<string>) => q.filter((t) => set.has(t));
  const coverage = weight(ix, shared(ix.bags[i])) / wq;
  let cosine = 0;
  for (const p of ix.phrases[i]) {
    const wp = weight(ix, p);
    if (wp > 0) cosine = Math.max(cosine, weight(ix, shared(p)) / Math.sqrt(wq * wp));
  }
  return 0.6 * coverage + 0.4 * cosine;
}

/** Turns sources into links, merging duplicates. Private ones have no url. */
export function toLinks(sources: readonly Source[]): AnswerLink[] {
  const seen = new Set<string>();
  const links: AnswerLink[] = [];
  for (const s of sources) {
    const key = s.url ?? s.label;
    if (seen.has(key)) continue;
    seen.add(key);
    links.push({ label: s.label, access: s.access, ...(s.url ? { url: s.url } : {}) });
  }
  return links;
}

const suggest = (e: Entry): Suggestion => ({ id: e.id, question: e.questions[0] });

/** Entries a visitor can ask about, for the "I do not know" reply. */
export function starterQuestions(entries: readonly Entry[]): Suggestion[] {
  const ids = ["identity-projects-overview", "skills-overview", "team-or-solo"];
  return ids
    .map((id) => entries.find((e) => e.id === id))
    .filter((e): e is Entry => e !== undefined)
    .slice(0, MAX_SUGGESTIONS)
    .map(suggest);
}

export const NO_MATCH_MESSAGE =
  "I do not have an answer for that in what is written down about this portfolio, and I would rather say so than guess. You could ask about one of these instead.";

export function search(
  query: string,
  entries: readonly Entry[],
  minConfidence: number = MIN_CONFIDENCE,
  noMatchMessage: string = NO_MATCH_MESSAGE,
): SearchResult {
  const ix = indexOf(entries);
  // Só a pergunta é limitada: os termos do corpus entram inteiros no índice.
  const question = query.slice(0, MAX_QUERY_LENGTH);
  const q = tokenize(question);
  const noMatch: SearchResult = {
    kind: "unknown",
    reason: "no-match",
    message: noMatchMessage,
    links: [],
    projects: [],
    suggestions: starterQuestions(entries),
  };
  // A written question always finds its entry, even one made of filler words only.
  const asked = words(question).join(" ");
  const isWritten = (e: Entry) =>
    e.questions.some((written) => words(written).join(" ") === asked);
  if (q.length === 0 && !entries.some(isWritten)) return noMatch;

  const ranked = entries
    .map((entry, i) => ({
      entry,
      s: isWritten(entry) ? 1 : q.length > 0 ? score(ix, q, i) : 0,
    }))
    .sort((a, b) => b.s - a.s);
  const top = ranked[0];
  if (!top || top.s < minConfidence) return noMatch;

  const e = top.entry;
  const related = ranked
    .slice(1)
    .filter((r) => r.s >= minConfidence * 0.8 && r.entry.topic !== e.topic)
    .slice(0, MAX_RELATED)
    .map((r) => suggest(r.entry));

  if (e.state === "unknown") {
    return {
      kind: "unknown",
      reason: "not-documented",
      id: e.id,
      message: e.answer,
      links: toLinks(e.sources),
      projects: e.projects ?? [],
      suggestions: related.length > 0 ? related : starterQuestions(entries),
    };
  }
  return {
    kind: "answer",
    id: e.id,
    topic: e.topic,
    basis: e.basis,
    answer: e.answer,
    links: toLinks(e.sources),
    projects: e.projects ?? [],
    quoted: e.quoted ?? false,
    reviewedOn: e.reviewedOn,
    confidence: Math.min(1, top.s),
    related,
  };
}
