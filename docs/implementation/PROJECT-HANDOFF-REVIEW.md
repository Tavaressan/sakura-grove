# Project handoff review

**Date:** 2026-12-14. **Commit audited:** `9cbd56b` on `main`. **Scope:** read-only audit before M04. No production code, asset or issue was changed.

**Summary.** M01 is done. M02 and M03 are implemented, with reviews and evidence for every closed issue. Two things are left before M04: the real-phone retest (#39) and the owner's decision on the next sakura tree (#53). Two investigations (#65, #66) recommend changes that are not applied yet. This audit found two new defects: a loading-screen race and a companion answer that is wrong but looks confident. It also found one performance hypothesis and a set of stale documents. The site never plays `Walk` or `LyingDown`, so the travel and the lying-down that M04 needs do not exist at runtime yet.

> **Update, 2026-12-14, after this audit.** The owner approved the real-phone retest (#39: Galaxy A56, Brave, 4G, scene in under 3 s), now recorded in the [M02 review](../review/m02/REVIEW.md#update-2026-12-14-real-phone-retest). The owner chose tree **D** (Sapling, Hill Cherry preset) instead of the recommended B; adapting it to the scene is investigation [#71](https://github.com/Tavaressan/sakura-grove/issues/71). Sections C, E.4 and F.1 below describe the state before these decisions.

Each claim is labelled with how it was checked: **verified** (seen in code, files or a run during this audit), **documented** (taken from an existing review, not re-measured) or **hypothesis**.

---

## A. Repository

| | |
|---|---|
| Branch / HEAD | `main`, `9cbd56b` "docs(m03): investigate a leaner background per scene"; in sync with `origin/main`; the Pages deploy of that commit succeeded |
| Local changes | Untracked only: `.claude/vetor/metrics/` (tool metrics) and `docs/models/` (`bird-orange.zip` 6.5 MB, `man-in-suit.zip` 0.5 MB, both third-party). Neither is ignored by `.gitignore` (see E.3) |
| Worktrees / branches | Two detached worktrees under `.claude/worktrees/` (`agent-ae83b225…`, `opening-camera`); 21 local branches, 18 merged into `main`. Housekeeping only; nothing deleted |
| `AGENTS.md` | **Does not exist** in the repository (also noted by the #53 report). The rules live in `.claude/rules/` and the design docs |
| Node / npm | Node 26.14.0, npm 11.21.3 locally; `engines` asks for >=22; CI uses Node 22 |
| Dependencies | Next 16.5.1, React 19.3.1, TypeScript 6.0.3, three 0.187.0, R3F 9.8.2, ESLint 9.39.5. No Drei, no GSAP. Matches the README table (verified in `package.json`) |
| Scripts | `dev`, `lint`, `typecheck`, `build`, `preview`, `validate` (lint + typecheck + build), `companion:check`, `companion:eval` |

**Layout.** `src/app` (home, `projects/[slug]`, stills), `src/components/experience/{camera,runtime,scene,scroll,wishes}`, `src/components/{companion,case-study}`, `src/content/{projects,companion}`, `assets/blender/{character,environment,companion}` (generator scripts only), `public/models`, `docs/{design,implementation,investigations,references,review}`. `docs/visual_references/` is ignored (private photos), as M02 requires.

**Runtime assets** (verified, bytes on disk):

| File | Bytes | Source and license |
|---|---:|---|
| `public/models/character/vitor-character.glb` | 2,226,576 | Original (`assets/blender/character/*.py`) |
| `public/models/environment/grove-environment.glb` | 1,551,152 | Original (`build_grove.py`) |
| `public/models/environment/tanabata.glb` | 355,832 | Original (`build_tanabata.py`) |
| `public/models/companion/bird.glb` | 416,036 | Bird Orange by Wen Yeh, **CC BY-NC-SA 4.0**, `LICENSE.md` beside it |
| `public/projects/**/*.avif` | 7–36 KB each, 11 files | Owner-released project images |
| `src/app/stills/hero-*.avif` | 3 stills | Scene stills for the fallback |

Models total 4.55 MB raw. Review media in `docs/review` is 29 MB; `.git` is 58 MB.

**Validation run for this audit** (verified):

| Command | Result |
|---|---|
| `npm ci` | OK, 368 packages, 0 vulnerabilities |
| `npm run lint` | Pass |
| `npm run typecheck` | Pass |
| `npm run build` | Pass (static export) |
| `BASE_PATH=/sakura-grove npm run build` | Pass |
| `npm run companion:check` | Pass: 52 entries, 10 documented gaps |
| `npm run companion:eval` | **39/53 (74%), exit code 1**, same as the M03 review. Not part of `validate` or CI |

`npm run validate` was not run as one command; its three steps were run one by one and all passed. All 37 tracked Markdown files were checked for relative links: every link resolves to a tracked file.

---

## B. Milestones

### M01 — The First Walk

- **Implemented:** app shell, R3F boundary, single camera owner (`JourneyCamera`), native scroll, direct anchors, quality profiles, reduced motion, no-WebGL fallback. Epic #1 and children #2–#6, #14–#16 closed.
- **Evidence:** `docs/review/m01/REVIEW.md` and 12 captures.
- **Divergence:** `M01-THE-FIRST-WALK.md` still says "Status: Ready for implementation".

### M02 — Character and Place

- **Implemented:** stylized character (55-joint skin, hat as a separate prop), four clips, lakeside grove with rise, lake and tree line, GLB integration, quality profiles. Epic #19 closed.
- **Evidence:** `docs/review/m02/REVIEW.md` plus `character-blockout`, `character-rig`, `character-animation`, `environment`, `scene-integration`, `final` (captures and a 55 s walkthrough).
- **Real gaps:**
  - The real-phone retest (#39) has not been done. A phone was used once, before the change to antialiasing and DPR up to 2; the owner reported "no stutter, jagged edges" (documented).
  - **`Walk` and `LyingDown` are never played by the site** (verified: `SakuraGroveScene.tsx` maps progress only to `Idle` / `LookAtSakura`; the M02 review says so too). The lying captures and the walk come from a temporary build that was not committed. The character never moves from `CHARACTER_POSITION`.
- **Divergences:**
  - `M02-CHARACTER-AND-PLACE.md` still says "Ready for implementation", and its acceptance criterion still lists **beige** trousers (the scope line was updated for #51, the criterion was not).
  - `docs/review/m02/REVIEW.md` contradicts itself. Line 9 says the motion was approved on 2026-12-11, but the criteria table (line 163) says "Motion **not approved yet**", and the closing recommendation still waits on that approval.
  - Design Direction §2.02 says "the character walks naturally through the environment"; at runtime he stands still. This is documented in the M02 review but not in the design docs.

### M03 — Tanabata and Companion

- **Implemented** (verified in code and in this audit's browser run): five tanzaku from one typed content source; focus, keyboard and two-tap reveal; static case-study routes; Columbina close-up at `#companion`; text companion as a static corpus search (ADR-0001); loading screen with retries; scene stills.
- **Evidence:** `docs/review/m03/REVIEW.md` plus `tanabata`, `companion`, `animation`, `trousers`, `scene-still`, `loading`, `final`, `sakura-trees`; ADR-0001; `PROJECT_CONTENT.md`; `COMPANION_ANSWER_POLICY.md`.
- **Real gaps** (documented): real-phone frame rate, screen reader, Firefox and Safari were never measured; the companion's evaluation is at 74%; the first visit on slow networks is slow. #64 explained the wait but did not shorten it; #65 proposes how to shorten it.
- **Divergences:**
  - Epic #38's checklist is entirely unchecked, although every child but #39 is closed.
  - `DESIGN_SYSTEM.md` §4 still specifies a "dove: white", and `PROTOTYPE_SPEC.md` a "dove placeholder". The owner's decision (M03 plan, #61, companion review) is Columbina, the Bird Orange model as it is: a stylized European robin, not recolored.

---

## C. Issues

| Issue | State | Deliverable found | Classification |
|---|---|---|---|
| #38 Epic M03 | Open | All children delivered except #39 | **Open; tracking is stale.** The checklist is unchecked. Do not close yet: it still owns #39 |
| #39 M02 motion + phone retest | Open | Approval recorded in `docs/review/m02/REVIEW.md` l.9 and `m03/animation/README.md`; no phone retest | **Open and still needed.** The issue's last comment (2026-12-11) still says "not approved"; the approval appears only in the docs |
| #47 Man in Suit | Closed (PR #50) | `docs/implementation/evidence/character-fbx-evaluation.md` (reject; owner kept the character) | Closed, verified |
| #51 Gray trousers | Closed (PR #54) | `docs/review/m03/trousers/` (review and 4 boards); gray trousers visible in current captures | Closed, verified |
| #53 Sakura strategies | Closed (PR #58) | `docs/implementation/evidence/sakura-tree-evaluation.md` with measured costs, licenses, 3 comparison boards, prototype script | Closed, verified. **Its decision is pending:** the owner has not approved prototype B (searched all docs) |
| #60 Animation polish | Closed (PR #62) | `docs/review/m03/animation/` (before/after video, hands board, walkthrough); owner approval 2026-12-11 | Closed, verified. The "teleport" was an editorial cut in the M02 video |
| #61 Close-ups | Closed (PR #63) | `docs/review/m03/tanabata/`, `companion/`; confirmed in this audit's captures | Closed, verified |
| #64 Loading + retry | Closed (PR #68) | `LoadingScreen.tsx`, `loadingScript.ts`, `docs/review/m03/loading/REVIEW.md` | Closed, verified. **New defect found** (E.1, D) |
| #65 Download order | Closed (PR #69) | `docs/investigations/model-downloads.md` and `prototype.patch` | Closed, verified. **Recommendation not applied** (meshopt plus resampling: 19.1 s → 10.1 s at 1.4 Mbps, lab) |
| #66 Leaner background | Closed (PR #70) | `docs/investigations/leaner-background.md` and `prototype.patch` | Closed, verified. **Recommendation not applied** (variant B). Its A/B path videos are not in the repo, as the report itself states |

No closed issue lacks its deliverable.

---

## D. Visual and technical state

**Captures for this audit** (local static export under `/sakura-grove`, Chromium 159, AMD Radeon integrated (Renoir), ANGLE/OpenGL; mobile is a 390×844 DPR 3 touch emulation, not a phone):

| View | Capture |
|---|---|
| Arrival, 1440×900 | [arrival-desktop.jpg](handoff-review/arrival-desktop.jpg) |
| Grove | [grove-desktop.jpg](handoff-review/grove-desktop.jpg) |
| Profile | [profile-desktop.jpg](handoff-review/profile-desktop.jpg) |
| Wishes / keyboard focus on a paper | [wishes-desktop.jpg](handoff-review/wishes-desktop.jpg), [wishes-focus-desktop.jpg](handoff-review/wishes-focus-desktop.jpg) |
| Companion | [companion-desktop.jpg](handoff-review/companion-desktop.jpg) |
| Arrival and Wishes, 390×844 | [arrival-mobile.jpg](handoff-review/arrival-mobile.jpg), [wishes-mobile.jpg](handoff-review/wishes-mobile.jpg) |
| No WebGL, after a visit in the same session | [no-webgl-reload-mobile.jpg](handoff-review/no-webgl-reload-mobile.jpg) |

No recording was made. Lying, dusk and night views do not exist on the site.

| Area | Observation | Class |
|---|---|---|
| Arrival composition | The character and the hero sakura frame the scene; the copy has its own space and a scrim. The subtitle describes the site ("A continuous journey through a grove…") rather than a professional positioning | IMPLEMENTED; the copy is **NEEDS DECISION** |
| Camera continuity | One writer (`JourneyCamera`); five waypoints on normalized progress 0..1, 660svh track. Anchors land in place (verified for grove, profile, wishes, companion) | IMPLEMENTED |
| Character / animation | Outfit matches (hat with dark band, brown blazer, gray trousers). `LookAtSakura` plays at the profile. `Walk` and `LyingDown` are never triggered | IMPLEMENTED for M02 scope; the gap matters for M04 |
| Trees and vegetation | The hero and grove blossoms read as scattered flat squares, and a blunt stump is visible at the trunk fork in the profile. The five-petal flowers on the Tanabata branch are clearly better, so the two close-ups look inconsistent. Background trees are low-poly umbrella shapes, with visible repetition. This matches the #53 diagnosis | **NEEDS DECISION** (#53 B) |
| Mobile sakura | At 40% of the blossom clusters, the hero tree reads almost bare on the phone, so the pink no longer guides the eye in the opening | UNINTENTIONAL (hypothesis that it is fixable by B or by a different thinning); needs the owner's eye |
| Wishes / tanzaku | Five blank papers; the focus ring and the HTML card (name, one line, link) work by keyboard; legible at 390×844. The paper does not visibly "turn" on focus: the reveal is the HTML card | IMPLEMENTED / REINTERPRETED |
| Columbina | Close-up and control work. The textured, near-realistic robin is much higher fidelity than the low-poly grove; the change of style is noticeable | REINTERPRETED (owner-approved asset); style coherence **NEEDS DECISION** later |
| Companion | Opens as `role="dialog"`, focus moves inside, says "Not an AI". "Tell me about Delphos", "Where did Vitor study?" and "Does Vitor know Kubernetes?" answer honestly. **"What did Vitor build with RAG?" returned a Vetor passage about GitHub contributions**, a wrong answer shown as an answer (Delphos is the RAG project) | **UNINTENTIONAL** (retrieval quality; see the 74% evaluation) |
| Loading screen | Works on first visit (documented in #64). **Defect, reproduced twice:** with `groveSeen` in sessionStorage and no WebGL, `SceneStage` closes the screen, then `LoadingScreen`'s 1.5 s grace timer reopens it. It stays at 0%, with `main` inert, until "Continue without waiting" is pressed. A first visit without WebGL is correct | **UNINTENTIONAL** |
| No-WebGL fallback | `data-scene="static"`, no canvas, five paper links and the companion remain; track shortened (verified) | IMPLEMENTED, except for the defect above |
| Reduced motion | Two frames 1.5 s apart between waypoints are byte-identical (verified) | IMPLEMENTED |
| Render cost when idle | `SceneCanvas` uses `frameloop="always"` whenever the stage is visible. With reduced motion and a static frame, the scene still issued about 4,700 draw calls in 2 s (about 57 frames/s). Off-screen or in a hidden tab it does stop, as the README says | Not a regression. **Hypothesis:** it matters for phone heat and battery |
| Asset cost | Opening needs environment + character: 2.04 MB gzip (documented #65). Character is 14% larger after #60. Each view draws about 478k triangles / 36 calls on desktop and 170k / 23 on mobile (documented) | Known; #65 and #66 propose cuts |
| Console | Only a 404 for `/favicon.ico` (no favicon declared). The M03 review also notes a three.js `Clock` deprecation, which comes from R3F 9.8.2's own `new THREE.Clock()` | Minor |

---

## E. Risks and pending decisions

### E.1 Confirmed problems

1. **Loading-screen race on reload without WebGL** (above). It is contained, because the screen can be dismissed, but it contradicts "With no WebGL there is nothing to wait for". A small fix: the grace timer should not reopen once the scene phase is `failed`.
2. **Companion returns a wrong answer with no warning** for a natural recruiter question (RAG). The corpus is honest; retrieval is the weak point. Per the policy, the eval cases must not be tuned to the exact test phrases.
3. **Stale tracking and docs:** #38 checklist, #39 comment, M01/M02 plan status, M02 beige criterion, M02 review l.163 and l.182, the Design System's "white dove", README "Three.js + React Three Fiber + **Drei**" in Technical direction (contradicting "Drei is intentionally not installed"), and the README design baseline, which omits the M03 plan, ADR-0001 and both policies.

### E.2 Hypotheses to test

- The continuous 60 fps render of a static view drives phone heat and battery. Test on the #39 phone run; if confirmed, render on demand while the camera and animations are at rest.
- The first visit on a phone is mostly download time (documented 17–19 s at 1.4 Mbps in the lab). The #39 run should record the real figure on the owner's network.
- Prototype B's blossoms on the phone profile: about 31k triangles against 18k today (calculated in #53, not measured).

### E.3 Technical debt

- #65 (meshopt, resampling, deferred Tanabata) and #66 (variant B, culling of off-screen instanced nodes) are measured and unapplied.
- `companion:eval` is outside `validate` and CI. It is a quality signal, not a gate, so that is acceptable, but nothing records its trend over time.
- `docs/models/*.zip` (third-party archives) are untracked but **not ignored**: one `git add -A` would publish them in a public repository.
- Two stale worktrees and 18 merged local branches.
- Waypoints use normalized progress with `companion` at 1.0. M04 and M05 will have to renormalize every `at` and extend `--journey-length` without moving the earlier views, as #61 did.

### E.4 Decisions that belong to the owner

1. **Sakura tree:** approve, adjust or reject prototype B (#53). Then decide where the tanzaku and Columbina hang on the new tree. The owner said on 2026-12-11 that they would move them "probably in the next version of the tree" and keep the current blossoms.
2. **Background:** adopt #66 variant B (pending an art review), and #65's meshopt pipeline. Meshopt needs a GLB optimization step (glTF-Transform as a dev tool) and the decoder that ships with three; confirm whether a new devDependency is acceptable.
3. **Columbina license:** CC BY-NC-SA 4.0 is *non-commercial*. The owner approved its use on 2026-12-10. Whether a professional portfolio counts as non-commercial use is the owner's call; asking the author for written permission would remove the doubt. (This is not legal advice.)
4. **Hero subtitle:** a statement of professional positioning, written by the owner.
5. **Facts for M04/M05:** the constellations may only use tools that portfolio content supports, and contact, résumé, education and experience are documented gaps today. The owner has to supply the Horizon links and confirm the tool list.
6. **Audio:** source and licenses of ambience and interaction sounds (off by default), or deferring audio past M04.
7. **Housekeeping:** add `docs/models/` to `.gitignore`; remove stale worktrees and merged branches.

### E.5 Can be done without changing the art direction

The loading race fix, the doc and issue reconciliation, the `.gitignore` entry, culling off-screen instanced nodes (#66 finding), and on-demand rendering while at rest (after the phone test confirms it is worth it).

---

## F. Recommended continuation

### F.1 Blocking M04

1. **#39 phone retest**, run by the owner with the script in `docs/review/m02/REVIEW.md#test-on-a-real-phone`. Without it, nothing in M04 can claim to be fit for mobile, and M04 adds the most expensive scenes (dusk lighting, sky, reflections).
2. **Decide the tree** (#53 B or alternative) and **where the papers and Columbina go**. M04's camera leaves from `#companion`; moving the branch afterwards would redo the M04 path.
3. **Make the character move.** M04 needs him to walk to the rise (`Marker_LyingPose` exists in the environment) and lie down. Today nothing drives his root transform. As with the camera, there should be one writer of his position, derived from journey progress. This is architecture, so it needs a short design note before code.

### F.2 Quality work before M04

1. Fix the loading-screen race (small, contained).
2. Apply #65: meshopt + animation resampling, deferred Tanabata with route- and scroll-aware priority. Fix the fast-scroll-to-profile regression the report found before adopting it.
3. Apply #66's culling finding, and variant B after an art review. If the tree is replaced first, re-measure on the new tree.
4. Reconcile the stale docs and issues (E.1.3): update #38's checklist and #39's thread; do not close either.
5. Companion retrieval: look at the 14 failing cases and the RAG miss as a class of problem (synonyms, project-to-topic terms), without copying evaluation phrases into the corpus.

### F.3 Investigations that can run in parallel

- **Dusk feasibility spike:** the sky is a mesh in the environment GLB (`Horizon_Sky`), and the lights are hard-coded in `SakuraGroveScene.tsx`. Measure the cost of a progress-driven sky, light and fog ramp, and a lake reflection approximation, on desktop and on the phone profile. Investigation only, report in `docs/investigations/`.
- **Constellation content model:** a typed `src/content/constellations/` that derives tools from the five projects' `stack` and `evidence`, so that every star links to a real project. The same pattern as #40 preceding #42. Content and owner review only, no 3D.
- On-demand rendering at rest: measure before and after on the phone.

### F.4 First implementation increment

**The loading-screen race fix**, with the doc and issue reconciliation as a separate docs-only change. It is small, verifiable and does not touch the art direction. It also leaves the base clean for the #65 pipeline, the first larger increment once the owner approves the devDependency question.

The first **M04** increment, after F.1: **character travel to the rise and the lying transition at a new waypoint, still in afternoon light**. It exercises the new character-position writer, journey renormalization, the hat in `LyingDown`, reduced motion and the mobile profile. Dusk, stars and audio come later.

### F.5 Acceptance criteria

For the loading fix:
- With `groveSeen` set and WebGL unavailable, `html[data-loading]` is never set after `data-scene="static"`, and `main` is never inert (the reproduction above, run again).
- The first visit, the cached reload, failure messages and "Continue without waiting" behave as in `docs/review/m03/loading/REVIEW.md`.
- lint, typecheck, build and the `BASE_PATH` build pass.

For the first M04 increment:
- One writer each for the camera and the character's root; no new render loop.
- The anchors before the new waypoint keep their scroll positions (measured before and after).
- The character walks without foot sliding (the existing in-place `Walk` at 0.8 m/s), lies down, and the hat ends beside him. Interrupting or reversing the scroll at any point produces no jump (sampled as in #60: per-frame change bounded).
- Reduced motion: static poses per waypoint, no travel.
- Desktop and 390×844 captures of the rise; a continuous recording; deviations classified with the review loop.
- No claim about phone performance without a phone run.

---

## Method and limits

Read: README, the six design docs, the three milestone plans, ADR-0001, the evidence and investigation reports, every review, the issues listed above with their comments, and the runtime code (`SceneStage`, `SceneCanvas`, `SakuraGroveScene`, `Character`, `characterAnimator`, `layout`, `waypoints`, `quality`, loading). Browser checks were scripted in one Chromium instance against the local static export: one run each, no network throttling, no frame-rate or loading measurements. No phone, Firefox, Safari or screen reader. The visual judgments in D are judgments, not measurements.
