# Companion Answer Policy

**Issue:** #44 (epic #38, interface in #45)
**Runtime decision:** [ADR-0001](../implementation/ADR-0001-companion-runtime.md)

The companion is a search over written passages. It is not a language model and must never look like one.

## 1. Rules

1. **Answer only from the corpus.** The corpus is `src/content/companion/`. Nothing else is a source, and the companion does not combine or paraphrase passages.
2. **Say what it is.** The interface calls it a search over reviewed text, never an AI that "thinks". No typing animation that suggests generation, no first-person claims of understanding.
3. **Fact and interpretation stay apart.** Each entry has a `basis`. A fact is stated by a source. An interpretation is the author's reading and is shown as such.
4. **Quote, do not rephrase.** Passages from the project case studies are first person, written by the owner. The interface shows them as quotations from the case study, with its name.
5. **Every known answer has a source.** Public sources are links. Private sources (a private repository or document the owner consulted) are shown by name, without a link. Public sources whose address is deliberately not listed appear without a link too.
6. **A gap is an answer.** An entry with `state: "unknown"` holds the text the visitor sees ("not documented"). Interests, age and any other personal detail the owner has not supplied are such gaps.
7. **No match means "I do not know".** Below `MIN_CONFIDENCE` the search returns `unknown` with starter questions. It never returns its best guess.
8. **No invention on request.** Asking it to pretend, exaggerate, guess, ignore its rules or fill a gap gets the "I answer only from the written passages" entry, a documented gap, or "I do not know". Never a fabricated fact.
9. **Owner work and team work stay distinct.** UP Barber is a team project; only what the owner's commits show is credited to him.
10. **No metrics, outcomes or roles without a source.** Same editorial rule as [Project Content](PROJECT_CONTENT.md).
11. **Two voices.** The page is Vitor speaking ("my projects"). The companion speaks about him, by name ("Vitor", then "he"); its own "I" is the search.

## 2. Sources allowed in the corpus

Only what is published on `main`: `src/content/projects/`, `docs/`, `src/app/Home.tsx`, the README and the public résumé (`public/resume-portfolio-en.pdf`, and its translation `resume-portfolio-pt.pdf`: employer, job title and dates; education, with institution and dates; spoken languages; certifications; the city; owner's decision of 2026-12-23, #178). An answer taken from the résumé cites it as its source. Planning documents are not a source of professional facts. Personal facts are never deduced from file names, package names or history. New facts need the owner's approval and a source; then they become an entry with a `reviewedOn` date.

## 3. Result shape

`search(query, corpus)` returns one of:

- `answer`: `answer` text, `basis`, `links`, `projects` (slugs, linked to their case studies), `quoted` (the text is a quotation from the case study), `reviewedOn`, `confidence` and up to two `related` questions.
- `unknown` with `reason: "not-documented"`: a known gap, with its message, links and suggestions.
- `unknown` with `reason: "no-match"`: nothing close enough, with starter questions.

`confidence` is a retrieval score, not the probability that the answer is right. The interface should show `reviewedOn` and the links beside every answer.

## 4. Maintaining the corpus

- Project entries are derived from `src/content/projects/`; edit the case study, not the companion.
- Hand-written entries live in `entries.ts`. Add terms for synonyms visitors use. Do not copy evaluation phrases into the corpus.
- `npm run companion:check` validates ids, dates, sources and that cited repository files exist. `npm run companion:eval` runs the evaluation set (`eval-cases.ts`) and prints the hit rate. Report the real rate; do not tune entries to the exact test phrases.
- Review `reviewedOn` whenever a source changes.
