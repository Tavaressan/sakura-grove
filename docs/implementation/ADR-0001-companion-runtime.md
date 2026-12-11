# ADR-0001: Companion runtime

**Status:** Accepted for the first version. Changing it needs the owner's approval (section 5).
**Issue:** #44 (epic #38). **Date:** 2026-12-10

## Context

The site is a static export on GitHub Pages. It has no server route and cannot hold a secret. [M03 section 4](M03-TANABATA-AND-COMPANION.md) requires an ADR before any live model call, and an honest non-live fallback when no endpoint is approved. No endpoint or provider is approved.

## Decision

Static retrieval in the browser over a versioned corpus in the repository (`src/content/companion/`). A pure function, `search`, matches the visitor's words against reviewed passages and returns an answer with links, or "I do not know" with suggestions. No server, provider, key or recurring cost. It is not an LLM and is presented as a search over written text ([policy](../design/COMPANION_ANSWER_POLICY.md)).

## Options compared

| | Static retrieval (chosen) | Separately hosted endpoint with a model |
| --- | --- | --- |
| Fits GitHub Pages | Yes | Yes, as a separate origin |
| Secrets | None | Provider key on the server; never in the bundle |
| CORS | Not applicable | Must allow only the site's origin |
| Rate limiting and abuse | Not applicable | Required, or anyone can spend the owner's money |
| Privacy | Questions stay in the browser | Questions go to the host and the provider; needs a notice and a retention rule |
| Cost | Zero | Recurring, usage-based, unbounded without a cap |
| Failure behavior | Works offline once loaded | Needs timeout, retry and fallback to the static search |
| Maintenance | Edit text, run checks | Deploy, monitor, rotate keys, track provider changes |
| Answer quality | Literal; only what is written; misses rephrased questions | Fluent, but can state things the corpus does not support |
| Honesty risk | Low: it cannot say what is not written | Needs grounding, refusal tests and monitoring |

For a portfolio whose principle is "no unsupported claims", a system that can only repeat reviewed text is the safer fit. Its weakness is recall: it matches words, not meaning (see the evaluation results in the issue report).

## Consequences

- The corpus ships in the client bundle, so it must stay small and contain nothing private. It reuses `src/content/projects/`, which is public already, so the size is the project content plus a few kilobytes. #45 should load it lazily when the companion opens.
- Anything the corpus lacks (education, experience, interests, contact) is an explicit gap until the owner provides approved facts.
- The search is deterministic and testable without a browser: `npm run companion:eval`.

## If the owner later wants a live model

These need explicit owner approval before any work, and a new ADR:

1. Provider and model, and the monthly spending cap.
2. Where the endpoint runs and who operates it (a separate host, since Pages is static).
3. The secret boundary: key only on the server, none in the repository or bundle.
4. CORS limited to the site's origin, and per-visitor rate limiting.
5. A privacy notice for questions sent to a third party, and what is logged.
6. Failure behavior: timeout, then fall back to the static search, with the interface saying which one answered.
7. Grounding: the model answers only from retrieved corpus passages, cites them, and the evaluation set must pass with refusals intact.

The static search stays as the fallback and as the retriever in that design, so this work is not discarded.
