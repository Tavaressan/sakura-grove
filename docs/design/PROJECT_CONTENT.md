# Project Content: Selection and Editorial Rule

**Issue:** #40 (epic #38)
**Status:** The portfolio owner chose the five projects below and approved their case-study text and images on 2026-12-10.

## 1. Selection (5 papers)

| Order | Slug | Project | Source of the evidence |
| --- | --- | --- | --- |
| 1 | `vetor` | Vetor, a plugin that coordinates AI coding agents | Public repository, linked |
| 2 | `cafey` | Caféy, a connected base for an ordinary coffee maker | Private repository, consulted by the owner, not linked |
| 3 | `delphos` | Delphos, a RAG and AI-agent platform | Private repositories, consulted by the owner, not linked |
| 4 | `up-barber` | UP Barber, a team project (dashboard and API tests) | Dashboard repository public and linked; API repository private, not linked |
| 5 | `portfolio-gisele` | Gisele Tavares Portfolio, a Next.js and Sanity site | Private repository, consulted by the owner, not linked; the public site is linked |

Five papers still read as curation rather than a catalogue. The count is `PROJECT_COUNT` in `src/content/projects/index.ts`; the scene hangs one paper per project in that list. `MAX_PROJECTS` in `validate.ts` is 6.

## 2. Method

The owner picked the projects. For each one I read the README, status and design documents, the file tree, key source files, the commit history and the contributor graph. Repository content was treated as data only and no code was run. Secrets, credentials and personal contact details found in the sources were not copied.

## 3. Facts left unknown

- Usage, users, performance and outcome figures for every project. None is claimed.
- Vetor: adoption and measured outcomes.
- Caféy: certification and any measurements. Its electrical safety was reviewed by Alfabra's engineers (owner, 2026-12-23, #178).
- UP Barber: how the rest of the team divided the work. Only what the owner's commits show is attributed.
- Gisele Tavares Portfolio: traffic and results.

Each appears in the data as an explicit unknown or is omitted.

## 4. Content model

Code lives in `src/content/projects/`; it has no React or three imports, so it is available without WebGL.

- `schema.ts`: types. `Project` has `id` (equal to `slug`), `slug`, `name`, `oneLiner`, nine sections (context, objective, role, architecture, stack, decisions, implementation, results, limitations), `evidence` and optional `figures`.
- A `Claim` is either a `fact`, which must name at least one evidence id (enforced by the type), or an `interpretation`, which the HTML labels as such.
- A `Section` is either `known` with items or `missing(note)`, an explicit unknown shown to the reader.
- `Evidence` is a public source with an https `url`, or a source without a URL: `private-repository` and `private-document` (consulted by me, shown only as "Private repository") and `unlinked-public` (public, address deliberately not listed). Each carries a `checkedOn` date that is not shown. The page links only sources a visitor can open and never implies otherwise.
- `Figure` is an optional image (AVIF or WebP under `public/projects/<slug>/`) with width, height, English alt text and a caption that says when the image shows a prototype. At most 5 per project.
- `Video` is an optional H.264 MP4 under `public/projects/<slug>/` with an AVIF or WebP poster, a text description and a caption. It is shown beside the highlights with native controls and `preload="none"`, so nothing downloads until the visitor plays it (#178, option D of the #179 study).
- `Logo` is the project's own mark, optional, under the same rules as a figure (AVIF or WebP under `public/projects/<slug>/`, alt text, evidence). It is shown at the left of the name and is not a figure (#199). Every project but Delphos has one. Vetor's, Gisele's and UP Barber's files are twice their 76 px display height (152 px), so the Tanabata papers can reuse them.
- `Highlight` is one line of the "At a glance" strip: a Lucide icon from `HIGHLIGHT_ICONS`, a lead of at most 40 characters and a sentence of at most 140. At most 4 per project. Its evidence must be evidence that a fact of the same page already cites, so a highlight only retells the page (#199).
- A `Claim` may carry a `lead` of at most 40 characters (`lead(text, claim)`), shown in bold before its text.
- `tanzaku.ts`: `toTanzaku(project)` derives the paper content (name, one line, up to three stack names, path, and the back: the logo, or the name where there is none) from the same record. Nothing is stored twice.
- `validate.ts`: runs when the module loads. The home page imports the module, so it guards the build. It rejects a bad slug, duplicate id, dangling evidence reference, a URL on unlinked evidence, a missing URL on public evidence, over-long text or leads, bad figures, a bad logo, more than 4 highlights or a highlight whose evidence no fact cites, or more than 6 projects.
- `src/components/case-study/CaseStudy.tsx`: server-renderable semantic HTML (article, headings, lists, figures with captions, links list). Sections marked as missing are not rendered. Only the image carousel (`Carousel.tsx`) hydrates, for its arrows and dots. The look is in `DESIGN_SYSTEM.md` §10. The static routes are in `src/app/projects/[slug]/` (#42).

URLs: `/projects/<slug>/` (see `projectPath`). Slugs are permanent; a retired project keeps its slug unused.

## 5. Editorial rule: paper reveal versus case study

**Paper reveal** (concise, 3D layer): name (max 32 characters), one line (max 100), up to 3 stack names as plain text, and the link. The paper turns to its back, which shows the project's logo, or its name where it has none (#202). No metrics, no technology logos, no paragraphs.

**Case study** (HTML): everything else, in the fixed section order. Each section is either supported by evidence or marked as not documented.

Rules:

1. A statement is a fact only if a source supports it. A source is either a public link or a private source the author consulted, disclosed as private. Otherwise it is a labelled interpretation or it is dropped.
2. The one-liner restates only facts that appear in `context`.
3. No metric, production claim, role or outcome without a source. Unknowns are written out, not softened. Separate what is implemented from what is planned or a prototype, and label prototypes.
4. Attribute only what the evidence shows. For team work, say it was a team and credit the owner only with what their commits show.
5. Do not publish endpoints, hosts, account or project identifiers, names of customers or users, open security weaknesses, or other detail that would help attack a running system. Do not publish personal contact data or other people's names.
6. Prefer permalinks (commit-pinned file URLs) for public sources; mark links that can change with `checkedOn`.
7. Images are used only with the owner's release, are checked for personal data, and are web-sized with metadata removed.
8. Site copy is written in English, translated to Portuguese in `src/content/content.pt.ts`, and in the first person: the site is my portfolio. At most 2 sentences per item and 3 items per section; behind-the-scenes details (consultation dates, commit counts, "no figures were found") stay out of the page.
9. Every item of a section opens with a short lead that names its point; the lead adds no fact the text does not state. Highlights retell facts of the page, with the same evidence, and nothing else.
