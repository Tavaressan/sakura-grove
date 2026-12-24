# M06-18 review: what Columbina knows and the five case studies (#178)

Review only. Nothing in `src/content/` changes until the owner answers the questions at the end. Caféy's proposed structure and its media catalogue are in [CAFEY.md](CAFEY.md).

## Sources and how each was checked

| Source | What it can support | Checked on 2026-12-23 |
| --- | --- | --- |
| Résumé, `public/resume-portfolio-en.pdf` | Read in full (`pdftotext`). The answer policy (§2) allows only employer, job title and dates from it | Yes |
| Owner's confirmed facts in this repository | `src/content/contact/` (four contact facts), the UP Barber statement of 2026-12-22 (#134, `owner-statement`), the home page (`src/app/page.tsx`), the README | Yes |
| Owner's fact of 2026-12-23 | Caféy: he built the software on his own; the hardware had major support from Alfabra Elevadores, in particular his mentor and Alfabra's CEO, Alexandre Carobelli, and Alfabra's engineers Ismael Lucena and Adalton Teixeira. He allows these names and the company on the site, with the final text read by him first | Recorded as "owner, 2026-12-23" |
| Caféy repository (private, local copy, read only) | README, STATUS, hardware, firmware and talk notes. The local `main` is at 2026-11-19; `origin/main` is at 2026-12-02 and was read with `git show`. The newest work is the branch of 2026-12-19 (`preparo-aquecimento-consumo`). Untracked showcase notes (`docs/mostruario/`) date from 2026-12-13 | Yes |
| Vetor repository (public, local copy) | README and wiki at the commit the case study pins (`2c85e8f`); contributor count through the GitHub API | Yes |
| UP Barber dashboard repository (public) | Contributors and two source files at the pinned commit, through the GitHub API | Spot check |
| Gisele Tavares website | That it answers (HTTP 200) | Yes |
| Delphos, the Gisele Tavares Portfolio and the UP Barber API repositories | Private and not on this computer, except a `~/Work/delphos-rag-eval` folder, which is the employer's and was not opened | **Not checked.** Their claims keep the owner's consultation of 2026-12-10 as their only source |

Status words in the tables: **ok** (the source says it), **outdated** (true when written, a newer source says otherwise), **disagrees** (two sources the owner wrote say different things), **unsupported** (the cited source does not say it), **not checked** (private source not available here).

## Main findings

1. **Caféy is out of date and claims too much solo work.** The hardware it describes (revision B: a solid-state relay, a USB charger and a breaker) is not the module that was built (revision R3: a 15 A relay with a driver, 10 A and 1 A fuses, a varistor, a 12 V Hi-Link supply and an HLW8032 energy meter). Its results stop at a breadboard test, while the owner's notes record the assembled module brewing a real coffee maker from the app, the button and a schedule, and the paper presented at EnGeTec 2026. Its summary ("Solo capstone project") and role ("I did it on my own: … the electronic schematic and the assembly") contradict the owner's fact of 2026-12-23. Details and a rewrite in [CAFEY.md](CAFEY.md).
2. **The home page and Columbina disagree about who he is.** The page says "Software developer in São Paulo" (`src/app/page.tsx`, `layout.tsx`, tested by `pageCopy.test.ts`); Columbina says "Vitor Tavares is a software engineer" and that where he lives is not documented. The résumé says "Software developer" and "São Paulo, Brazil".
3. **The résumé states facts Columbina calls gaps.** Education (FATEC Itaquera, associate degree, Feb 2024 to Dec 2026 expected), languages (English C1, French, Spanish, Portuguese), certifications and city are in the public résumé, but `education-details` and `personal-details` answer "not documented". This follows the policy (§2 limits the résumé to employer, title and dates), so it is consistent with the rules and inconsistent with the résumé. The owner decides whether to widen the rule.
4. **Two résumé disagreements remain.** UP Barber: "Mainly backend … Also handled client contact and project documentation" against the owner's statement of 2026-12-22 (dashboard, tests, documentation; the API and the app are the team's). Open since #134; it is the owner's document. Caféy: the résumé does not say the work was solo, so it does not need the hardware credit, but it could carry it.
5. **One source is cited wrongly.** `companion-bird` cites the Columbina asset review, which does not name the model or its author; `public/models/companion/LICENSE.md` does ("Bird Orange" by Wen Yeh).
6. **One figure has aged.** Vetor: "400 contributions credited on GitHub" (checked 2026-12-10); the GitHub API gives 461 on 2026-12-23.
7. **`reviewedOn` did not move.** Every entry, hand-written or derived, shows 2026-12-10, although `experience-employment` was rewritten on 2026-12-22 (#135). The policy (§4) asks for it to change when a source changes.

## Columbina: hand-written entries (`src/content/companion/entries.ts`)

| Entry | Claim | Cited source | Status |
| --- | --- | --- | --- |
| `identity-who` | "Vitor Tavares is a software engineer." | Home page, README | **Disagrees**: the page says "Software developer"; the résumé says "Software developer" and its job title is "Software Engineering Intern". The README says "Vitor Tavares's portfolio" but not his profession |
| `identity-who` | The site is his portfolio, a prototype built around engineering work and evidence | README | ok |
| `identity-projects-overview` | Five projects, each with its one-liner | Content rules; derived from the case studies | ok (inherits Caféy's one-liner, which stays true) |
| `team-or-solo` | UP Barber split: dashboard, tests, documentation his; API and app the team's | Dashboard contributors, API commits, owner's statement | ok; the résumé disagrees (finding 4) |
| `team-or-solo` | "Caféy was an individual capstone project" | Caféy README | **Suggests solo work.** The README does say "execução individual" (he was the only student), but the owner's fact of 2026-12-23 credits Alfabra with the hardware. Needs the credit |
| `team-or-solo` | Delphos and the Gisele Tavares Portfolio "built on his own" | Private repositories | Delphos: résumé says "individual work, under supervision" (ok, though "under supervision" is dropped here). Gisele: not checked |
| `team-or-solo` | "For Vetor he is the main author" | Contributor graph | ok (GitHub API: Tavaressan 461, one other contribution) |
| `team-or-solo` | How the UP Barber team divided the work is not documented | — | ok (gap) |
| `skills-overview` | Technologies named in the case studies, no ranking | Derived from the stacks | ok; inherits Caféy's stack |
| `skills-proficiency` | Years, seniority and level not documented | — | ok (gap). The résumé has no years either |
| `education-degree` | A software development degree; Caféy sixth semester, UP Barber fifth | Caféy README, UP Barber API README | ok. The résumé adds the institution and dates (finding 3) |
| `education-details` | Institution, dates, completion and certifications not documented | — | **Disagrees with the résumé**, by policy (finding 3) |
| `experience-employment` | Software engineering intern (IoT and cloud) at Alfabra Elevadores, December 2025 to October 2026, built Delphos there; earlier jobs in the résumé | Résumé | ok |
| `interests` | Hobbies not documented | — | ok (gap; the résumé has none) |
| `contact` | GitHub, LinkedIn, email, résumé; availability not documented | `src/content/contact/` | ok |
| `personal-details` | Where he lives, age and spoken languages not documented | — | **Disagrees with the home page** (São Paulo) **and the résumé** (São Paulo; four languages) |
| `limits-outcomes` | No usage, user, performance or outcome figures claimed | Content rules | ok in substance. Two borderline items: Delphos "proved the product in about two months" (an outcome, from a private plan) and Vetor's contribution count |
| `evidence-private` | Private sources shown by name without a link | Content rules | ok |
| `site-about` | Next.js and TypeScript, Three.js with React Three Fiber, Blender, static export on GitHub Pages | README, home page | ok (README lines on the stack and the Pages target) |
| `companion-bird` | "Bird Orange" by Wen Yeh, looks like a European robin | Asset review (m03) | **Unsupported by the cited file** for the model and author (the robin is in it). `LICENSE.md` beside the model supports both |
| `companion-what`, `companion-limits` | Not a language model; fixed passages in the browser; does not guess | Answer policy, ADR-0001 | ok |

## Columbina: entries derived from the case studies (`projects.ts`)

Seven per project (overview, role, architecture, stack, decisions, results, limitations), quoted from the case study. They are as right or wrong as the case study they quote: every Caféy finding below reaches Columbina's answers ("What was Vitor's role in Caféy?" quotes "I did it on my own"). Fixing the case study fixes them; the policy says not to edit them separately.

## Case studies

### Caféy (`cafey.ts`)

| Section | Claim (short) | Cited | Checked against | Status |
| --- | --- | --- | --- | --- |
| Summary | "Solo capstone project" | — | Owner, 2026-12-23 | **Disagrees**: software solo, hardware with Alfabra's support |
| Summary | "Kotlin, ESP32 and C++, PostgreSQL"; "Study prototype" | — | README; talk notes ("research prototype, not a product") | ok |
| Context | A base between the socket and an unmodified coffee maker | readme | README | ok |
| Context | Four parts; individual sixth-semester capstone of a software development degree | readme | README; owner, 2026-12-23 | ok as course facts; "individual" needs the hardware credit beside it |
| Objective | Remote switching, recurring schedules, automatic shut-off | readme | README | ok |
| Objective | Schedules run on the device, so a brew starts without Wi-Fi or internet | readme, firmware | README; talk notes | ok, with a caveat in the talk notes: the clock must have synced at least once, or the schedule does not fire (#399) |
| Role | "I did it on my own: the backend, the shared app code, the firmware, the electronic schematic and the assembly" | readme, firmware | Owner, 2026-12-23; LinkedIn post texts (three days of soldering with the engineers) | **Disagrees** for the schematic and the assembly |
| Architecture | ESP32, C++ on ESP-IDF and FreeRTOS; a **solid-state relay**; button with RGB ring; temperature and humidity sensor; buzzer | firmware, hardware | `origin/main` hardware README (relay swap of 2026-11-25), talk notes (R3), photos of the module | **Outdated**: a relay module, not an SSR; the HLW8032 energy meter is missing |
| Architecture | AWS IoT Core over MQTT with mutual TLS; Spring Boot and PostgreSQL ingest and serve the API | readme, firmware | README | ok |
| Architecture | Kotlin Multiplatform apps for Android, desktop and web; Bluetooth LE without internet | readme, repo | README, talk notes | ok |
| Stack | Eight items | readme, firmware, hardware, ci | README | ok; more than the three items per section of the editorial rule (rule 8) |
| Decisions | Schedules in non-volatile memory; relay output forced low at boot; pull-down keeps the load off | readme, firmware, status | Firmware README on `origin/main` | ok for the boot behaviour; the pull-down is marked "to confirm" on the module |
| Decisions | Revision B: SSR, USB charger, 10 A breaker | status, hardware | Talk notes; photos | **Outdated**: revision R3 replaced it (relay 15 A, 10 A and 1 A fuses, varistor, 12 V Hi-Link supply, HLW8032) |
| Decisions | Enclosure moved from bent sheet metal to one 3D-printed body | physical, mechanical | Physical module notes (pivot of 2026-09-08); photos | ok |
| Implementation | CI builds firmware, tests backend and apps, lints; deploy workflows | ci | README | ok |
| Implementation | Demo mode with mocked data | status | STATUS (#184) | ok |
| Implementation | Schematic checked with KiCad tools, zero ERC errors for revision B | status | STATUS | ok but about a superseded revision |
| Results | End-to-end command on a bench ESP32 with a first-revision relay module, "not the assembled revision-B module" | status | Talk notes, lab videos of 2026-12-13, showcase notes | **Outdated**: the assembled R3 module brewed a real coffee maker from the app and the button, and a schedule fired with the real load |
| Results | A backend and a web app deployed for the course delivery | readme | README (Lightsail, Vercel, the web app address) | ok |
| Results | — | — | Résumé: "Research paper accepted and presented at EnGeTec 2026"; talk videos at EnGeTec and Fatec Itaquera | **Missing** |
| Limitations | Mains-side safety validation still pending | hardware | Hardware README on `origin/main` (pending, #19) against the talk notes (validated by Alfabra's engineers) | **Disagrees** between the owner's own documents; the owner decides the wording |
| Limitations | Enclosure untested; thermal and load tests needed | physical, mechanical | Talk notes: thermal test passed | **Outdated** for the thermal test |
| Limitations | No over-the-air updates; flashed over USB | spike-ota | OTA spike; memory spike on `origin/main` (a local implementation, not merged) | ok |
| Limitations | — | — | Talk notes: automated tests ran on a PC with mocks, none on the ESP32; the brew time is fixed and the coffee maker's extraction time was not measured | **Missing**, worth stating |
| Figures | Breadboard prototype; two app screens from the article; the symbol | article-figures, brand-assets | See [CAFEY.md](CAFEY.md) | Three of four are **old** |

### Delphos (`delphos.ts`)

| Claim | Cited | Status |
| --- | --- | --- |
| Summary "Solo work during an internship · Rust, Java, Python · Deployed as a pilot" | — | ok against the résumé (individual work under supervision, Rust services, Java API, pilot) |
| Built during the internship at Alfabra Elevadores, deployed as a pilot; developed on his own under supervision | resume, repo | ok (résumé) |
| RAG over private documents with agent orchestration | readme | ok (résumé: "internal RAG and AI-agent platform") |
| Next.js front end, Spring Boot core API with JWT and role-based access | readme | ok (résumé: "Java 21/Spring Boot API (business rules, RBAC/JWT) … Next.js web interfaces") |
| Rust services for ingestion, embeddings and retrieval; RabbitMQ | readme, repo | ok (résumé: "5 Rust services … Tokio, Axum, RabbitMQ … text extraction, document ingestion, embeddings and vector search") |
| PostgreSQL with pgvector, S3-compatible store, Python agent worker, Vertex AI with a fallback to AI Studio and Ollama | readme, repo | not checked (private) |
| Prompt-injection guard, dead-letter path, CI per module, OIDC deploy, spec per feature | specs, ci, deploy-docs | not checked (private); CI is consistent with the résumé ("CI on GitHub Actions") |
| "Proved the product in about two months" | rebuild-docs | not checked (private); an outcome claim, see `limits-outcomes` above |
| A rebuild on Google ADK is planned; documentation only | rebuild-repo | not checked (private) |
| Not used, by the decision of #134: the résumé's 5 services, ~7.8k lines and 109 unit tests | — | consistent with #134 |

### UP Barber (`up-barber.ts`)

| Claim | Cited | Status |
| --- | --- | --- |
| Dashboard, tests and documentation his; API and app the team's | owner-statement, dash-contributors, back-commits | ok (owner, 2026-12-22; the dashboard repository has only his commits). **Résumé disagrees** ("Mainly backend … REST API with PIX") |
| Fifth-semester integrative project | back-readme | not checked (private) |
| Self-service booking and Pix payment through a mobile app and a REST API | back-readme | not checked (private); the résumé agrees on Pix and the API |
| Dashboard in Kotlin Multiplatform Compose, WebAssembly, Ktor client | dash-build, dash-vm | ok by the public build file (not reopened here) |
| Charts drawn on the Compose canvas | dash-charts | ok (the source imports `Canvas`) |
| Revenue by payment method; weekly bar chart on sample data | dash-vm, dash-charts | ok for the grouping by payment method; the sample data not reopened |
| Results and limitations not documented | — | ok (gaps) |

### Gisele Tavares Portfolio (`portfolio-gisele.ts`)

| Claim | Cited | Status |
| --- | --- | --- |
| The site is deployed and public | site | ok (HTTP 200 on 2026-12-23) |
| Hosted on Vercel | design-docs, site | ok by the site's address |
| Everything else (Framer prototype, page contracts, Next.js 16, Sanity, revalidation, accessibility, SEO) | readme, repo, design-docs | not checked (private). The résumé does not mention this project |

### Vetor (`vetor.ts`)

| Claim | Cited | Status |
| --- | --- | --- |
| Skills plugin for agents through git worktrees; native to Claude Code, partial elsewhere; Claude Code plugin and npm installer | readme, npm | ok (README at `2c85e8f`; `npm view` gives version 0.2.1, MIT) |
| Full cycle: ideation, backlog, worktree, fix, ship, guard | readme | ok |
| Main author, **400 contributions** | contributors | **Outdated**: 461 on 2026-12-23 (GitHub API). A count that changes; consider dropping the number |
| Coordinator, `issue-worker`, `code-review` that never blocks, module test map | wiki-architecture | ok |
| Own orchestration instead of claude-squad or vibe-kanban; status file on disk; hooks enforce policy | wiki-decisions, wiki-hooks | ok |
| Partial compatibility, Codex hooks not validated in production; two known platform limitations | wiki-hooks, wiki-decisions | ok (the wiki lists a third, nested worktrees) |
| Résumé: "Open-source plugin (MIT) that automates the cycle backlog → … → merge" | — | consistent |

## Résumé against the site

| Topic | Résumé | Site or Columbina | Note |
| --- | --- | --- | --- |
| Profession | Software developer | Page: software developer; Columbina: software engineer | Pick one |
| City | São Paulo, Brazil | Page: São Paulo; Columbina: not documented | Pick one |
| UP Barber | Mainly backend | Dashboard, tests, documentation | Owner's document to correct (#134) |
| Caféy | Capstone; paper accepted and presented at EnGeTec 2026 | Solo capstone; no paper | Add the paper; add the hardware credit |
| Education, languages, certifications | Listed | Not documented | Policy §2; owner decides |
| Delphos counts | 5 services, ~7.8k lines, 109 tests | Not used | Decision of #134 |

## Not done here

- No change to `src/content/`, tests or the answer policy.
- Delphos, Gisele and the UP Barber API: private claims not rechecked.
- The Caféy web app was not opened, so no new screenshot of the real app was taken.

## Companion checks today

`npm run companion:check`: corpus ok, 52 entries (8 documented gaps). `npm run companion:eval`: 48/62 (77%), the same 14 failures as after #134.

## Questions for the owner

1. **Caféy credit.** Accept the credit wording in [CAFEY.md](CAFEY.md) ("Role") and the new summary "Capstone: software solo, hardware with Alfabra Elevadores"? The same text then reaches Columbina's `team-or-solo` answer.
2. **Safety wording.** Your hardware README says mains validation by a qualified professional is pending (#19); your talk notes say Alfabra's engineers validated the electrical safety. Which one should the site say?
3. **Profession and city.** "Software developer" (page and résumé) or "software engineer" (Columbina)? May Columbina say he is in São Paulo, as the page does?
4. **Résumé facts beyond employer, title and dates.** Should Columbina answer education (institution and dates), languages and certifications from the résumé? That needs a change to policy §2.
5. **Vetor's count.** Update it to 461, or drop the number?
6. **Caféy media.** Pick from the catalogue in [CAFEY.md](CAFEY.md); say whether the inside of the module may be shown (you left it out of the LinkedIn posts).

## The owner's answers (2026-12-23) and what was applied

| # | Answer | Applied |
| --- | --- | --- |
| 1 | Accepts the credit (Role, items 1 and 2, without the optional sentence about three days of soldering) and the summary "Capstone: software solo, hardware with Alfabra Elevadores"; the same idea in `team-or-solo` | `cafey.ts` (summary, role, new evidence `owner-credit`); `entries.ts` `team-or-solo` |
| 2 | Safety: "validated by Alfabra". Text: "Its electrical safety was reviewed by Alfabra's engineers; it is still a research prototype, not a certified product." | `cafey.ts`, first item of Limitations. **Left to the owner:** the Caféy hardware README still says the validation is pending (#19 of the Caféy repository); that repository was not touched |
| 3 | Profession: "software engineer", on the page and in Columbina. City: Columbina may say São Paulo | Columbina already said "software engineer"; `personal-details` now answers São Paulo (home page and résumé) and keeps age as not documented. **Not applied on the page**: see "Waiting" below. The résumé PDF says "Software developer"; it is the owner's document and was not changed |
| 4 | Widen policy §2: education (institution and dates), languages and certifications from the résumé, citing it | `COMPANION_ANSWER_POLICY.md` §1 rule 6 and §2; `education-details` and `personal-details` became known answers; new entry `languages`; five new eval cases; synonyms added to `education-details` ("certified", "study", "studies", "studying", "enrolled") |
| 5 | Vetor: drop the contribution count | `vetor.ts`: "I am its main author, as GitHub's contributor graph shows." |
| 6 | Caféy media without the inside of the module: C01, C04, C03 and the current symbol; metadata stripped; old images removed | `base-with-coffee-maker.avif` (C01), `app-brewing.avif` (C04), `base-button.avif` (C03), each 478×850 like its source, AVIF with `-strip`; `bench-prototype.avif`, `app-home-prototype.avif` and `app-schedule-prototype.avif` removed |
| 7 | Video (study #179, option D): host one file, the brew from the app (V05) | `brew-from-app.mp4`, see below |

The rest of the proposal in [CAFEY.md](CAFEY.md) was applied as drafted: Architecture names the 15 A relay and the HLW8032; Decisions tells the three hardware versions once; Implementation drops revision B's ERC and adds the check of power against the command (on Caféy's `main`: the app text "Preparo comandado, mas sem consumo detectado", with a test); Results has the brew with a real coffee maker, EnGeTec 2026 and the college's examining board; Limitations has the tests run on a PC and the fixed brew time. Caféy evidence re-read today carries `checkedOn` 2026-12-23; the mechanical README, the CI files and the brand assets keep 2026-12-10.

Columbina's `companion-bird` now cites `public/models/companion/LICENSE.md` first. The entries changed today carry `reviewedOn` 2026-12-23; the entries derived from the case studies keep the shared date of 2026-12-10 (one constant for all projects).

### The video

- Source: `~/Videos/cafey_videos/cafey_montado_ideal.mp4` (V05), 478×850, 33 s, H.264 with stereo AAC.
- Encoded with ffmpeg: H.264 High, CRF 30, `yuv420p`, `+faststart`, 478×850 kept (under 720 px wide), metadata and chapters removed (`-map_metadata -1 -map_chapters -1`, bit-exact flags). `ffprobe` shows only the container's technical tags (brand, encoder, handler).
- **Sound since 2026-12-24.** The owner asked for it. The line below was wrong: the track has the narration of the test, in Portuguese (about 22 s of speech). The picture is the same stream; the sound is mono AAC, 80 kb/s, with a fixed gain of 16 dB and a limiter. English captions are in `brew-from-app.en.vtt`. The file went from 1,857,959 to 2,204,806 bytes.
- **No audio** (until then). The track is quiet room noise (mean −39 dB, long silences); the demo is visual, and dropping it removes any chance of other people's voices and the need for captions. The description says the video is silent.
- Poster: the frame at 2 s, the coffee maker on the base, no people; AVIF, stripped.
- Markup: native `<video controls preload="none" playsInline>` with the poster, an `aria-describedby` text description and a caption, after the figures. The schema got a minimal optional `video` field (`Video` in `schema.ts`), checked by `validate.ts` (an mp4 and an AVIF or WebP poster under the project's folder, a size, a description and a caption, known evidence), with tests in `cafey.test.ts`.
- **No link to the LinkedIn post**: no public address of post 01 is in the owner's documents (`posts_linkedin/` has its text, not its URL). It can be added later as evidence.
- Measured in headless Brave on the static build: the page did not request the mp4 at 1440×900 or 390×844 (`readyState` 0); the poster loads.

### Bytes

| | Bytes |
| --- | ---: |
| Added to `public/projects/cafey/`: three images, the poster, the video | 94,789 + 1,857,959 = 1,952,748 |
| Removed: the three old images | 73,434 |
| Net in the repository (media) | +1,879,314 |
| Caféy case study, images on first load (four figures and the poster), before → after | 81,781 → 103,136 (+21,355) |
| When the visitor presses play | +1,857,959 |

### Checks

- `npm run validate`: pass (lint with one warning from an unrelated file on `main`, typecheck, 203 tests, build).
- `npm run companion:check`: corpus ok, 53 entries (6 documented gaps; was 52 and 8).
- `npm run companion:eval`: 53/67 (79%). The same 14 failures as before; the five new cases pass. No existing case was changed.
- Captures, headless Brave over CDP on the static build, tab visible, full page: [`cafey-1440x900.jpg`](cafey-1440x900.jpg) and [`cafey-390x844.jpg`](cafey-390x844.jpg). The case study has no 3D scene, so the scene's `data-ready` check does not apply.

### Waiting

**The page still says "Software developer".** Changing it means editing `src/app/page.tsx` (hero), `src/app/layout.tsx` (`TITLE` and `DESCRIPTION`) and `public/og-image.png` (the link preview shows "Software developer"), and changing three assertions of an existing test, `src/app/pageCopy.test.ts` (lines 25, 84 and 87). The project's rule keeps existing tests unchanged unless the owner approves that change, so it waits for that approval. The image would need to be re-rendered.

### Profession on the page (approved 2026-12-23)

The owner approved changing three assertions of `src/app/pageCopy.test.ts` (lines 25, 84 and 87), only "Software developer" to "Software engineer" ("Allowed judge changes" in #178). Applied in `src/app/page.tsx` (hero), `src/app/layout.tsx` (`TITLE` and `DESCRIPTION`) and `public/og-image.png`. No other old assertion changed. The résumé PDF still says "Software developer"; the coordinator corrects it, and it was not touched here.

The link preview was regenerated by the method of [m06-1](../m06-1/REVIEW.md#the-link-preview): the built home page at the same scroll fraction (0.643, the sunset), 1200×630 at 2×, reduced motion, page text hidden, then the name and the role set in the site's fonts over it. Scripts in [`og/`](og/): `og-bg.mjs` adds one rule to the original, hiding the scrollbar, which headless Brave drew at the right edge; `compose.html` points to the current CSS chunk. The scene behind the text matches the old image closely (looked at side by side); the only intended change is the word. 1200×630 PNG, no EXIF, 698,108 bytes (was 664,667).

After this change: `npm run validate` pass (203 tests); `companion:eval` 53/67, unchanged. The built page's `<title>` is "Vitor Tavares · Software engineer".
