/** English → the translation, phrase by phrase. */
export type Catalog = Readonly<Record<string, string>>;

/** The fields of the content that a visitor reads. The others are ids, dates and links. */
const READ = new Set([
  "oneLiner",
  "role",
  "technologies",
  "status",
  "text",
  "lead",
  "label",
  "alt",
  "caption",
  "description",
  "usage",
]);
/** `status` and `role` are also states of the data, which are not for reading. */
const STATES = new Set(["known", "unknown", "main", "supporting"]);

/** The phrases of a piece of content that need a translation. */
export function phrasesOf(content: unknown, found = new Set<string>()) {
  visit(content, (phrase) => {
    found.add(phrase);
    return phrase;
  });
  return found;
}

/**
 * The same content in another language. A phrase without a translation throws, so that
 * a change of the English text cannot leave the other language behind.
 */
export function translate<T>(content: T, catalog: Catalog): T {
  return visit(content, (phrase) => {
    const translation = catalog[phrase];
    if (!translation) throw new Error(`No translation: "${phrase}"`);
    return translation;
  }) as T;
}

function visit(value: unknown, each: (phrase: string) => string): unknown {
  if (Array.isArray(value)) return value.map((v) => visit(v, each));
  if (typeof value !== "object" || value === null) return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, v]) => [
      key,
      typeof v === "string" && READ.has(key) && !STATES.has(v)
        ? each(v)
        : visit(v, each),
    ]),
  );
}
