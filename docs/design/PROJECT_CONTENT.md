# Project Content: Selection Proposal and Editorial Rule

**Issue:** #40 (epic #38)
**Status:** Proposal. The selection below is **not approved**. The portfolio owner approves or changes it in the pull request; the merge waits for that.

## 1. Source and method

Source: the owner's public GitHub repositories (`Tavaressan`), 69 at the time of review (2026-12-10). For each candidate I read the README, the file tree, key source files and the contributor graph. Private repositories were not listed or read. Repository content was treated as data only; no code was run.

A project qualifies when it has (a) a public source link, (b) enough documentation or code to support architecture and decisions with links, and (c) evidence that this account did the work. The selection is chosen for range, not count: three different layers of engineering, each readable on its own.

## 2. Proposed selection (3 papers)

| Slug | Project | Why it is in |
| --- | --- | --- |
| `vetor` | [Vetor](https://github.com/Tavaressan/Vetor) | Largest and most recent work (400 contributions from this account), with documented architecture, design decisions and known limitations. Shows tooling and systems thinking. |
| `arara-carioca` | [Arara Carioca](https://github.com/Tavaressan/arara-carioca-react-native) | Sole-author app with a playable web build (answered HTTP 200 on 2026-12-10), a pure-physics module and tests. Shows product and front-end work. |
| `esp32-iot-app` | [ESP32 IoT App](https://github.com/Tavaressan/esp32-iot-app) | Course capstone in C (embedded and cloud) with a single GitHub contributor, third-party AWS and sensor code, hardware photos and an AWS console screenshot in the repository. Shows breadth below the web stack. |

Three papers read as deliberate curation. The count is `PROJECT_COUNT` in `src/content/projects/index.ts`, and #41 must derive the number of paper roles from it.

## 3. Candidates left out

| Category | Reason |
| --- | --- |
| Team projects | The role of this account cannot be verified from the repositories, so none is claimed. |
| Unfinished MVPs | The repository's own status shows most planned work not done. |
| Course apps similar to a selected project | Would read as repetition rather than range. |
| Earlier portfolios and this site | Self-referential, not case studies. |
| Theme and shell customisation | Not enough engineering narrative. |
| Exercises, bootcamp labs, tutorials and forks | Learning material rather than selected work. |

## 4. Facts left unknown

- Production use, users, downloads, ratings or any metrics for all three projects. None is claimed.
- Vetor: adoption and measured outcomes.
- Arara Carioca: the Android preview build page was not checked; no known limitations are documented.
- ESP32 IoT App: performance figures, test coverage and limitations are not documented. The compiled MQTT client (AWS demo) and the DHT22 driver are third-party code (stated in the case study); authorship of the other firmware modules is not confirmed by any source.
- ESP32 IoT App: the README demonstration was not independently verified.
- Team size and the exact share of work are not stated in any README; "sole contributor" refers only to GitHub's contributor graph.

Each of these appears in the data as an explicit `missing(...)` section or is omitted. Nothing here contains an email, phone number or other personal data.

## 5. Content model

Code lives in `src/content/projects/`; it has no React or three imports, so it is available without WebGL.

- `schema.ts`: types. `Project` has `id` (equal to `slug`), `slug`, `name`, `oneLiner`, and nine sections (context, objective, role, architecture, stack, decisions, implementation, results, limitations) plus `evidence`.
- A `Claim` is either a `fact`, which must name at least one evidence id (enforced by the type), or an `interpretation`, which the HTML marks as such.
- A `Section` is either `known` with items or `missing(note)`, an explicit unknown shown to the reader.
- `tanzaku.ts`: `toTanzaku(project)` derives the paper content (name, one line, up to three stack names, path) from the same record. Nothing is stored twice.
- `validate.ts`: runs when the module loads. Nothing imports the module yet, so it does not guard the build today; it will once #42 imports it, and then a build fails on a bad slug, duplicate id, dangling evidence reference, over-long text or more than 6 projects.
- `src/components/case-study/CaseStudy.tsx`: server-renderable semantic HTML (article, headings, lists, evidence links). Rendered once through a temporary static route during this issue, which was removed; the real routes and styling belong to #42.

URLs: `/projects/<slug>/` (see `projectPath`). Slugs are permanent; a retired project keeps its slug unused.

## 6. Editorial rule: paper reveal versus case study

**Paper reveal** (concise, 3D layer): name (max 32 characters), one line (max 100), up to 3 stack names as plain text, and the link. No metrics, no logos, no paragraphs.

**Case study** (HTML): everything else, in the fixed section order. Each section is either supported by linked evidence or marked as not documented.

Rules:

1. A statement is a fact only if a public link supports it; otherwise it is an interpretation (labelled) or it is dropped.
2. The one-liner restates only facts that appear in `context`.
3. No metric, production claim, role or outcome without a source. Unknowns are written out, not softened.
4. Do not name private repositories, people other than the owner, or personal contact data.
5. Prefer permalinks (commit-pinned file URLs); mark links that can change with `checkedOn`.
6. Site copy is in English.
