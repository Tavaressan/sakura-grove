---
id: blueprint:m05-horizon
type: blueprint
project: sakura-grove
status: approved
created: 2026-12-19
updated: 2026-12-19
---
# Blueprint: M05 — The Horizon

## Starting point

M04 is implemented and the owner approved it on their phone on 2026-12-18 ([M04 review](../review/m04/REVIEW.md)). What exists for M05:

- **Journey:** seven waypoints end at `constellations` (`at` = 1) on a 1080 svh track (`JOURNEY_LENGTH` in `waypoints.ts` and `--journey-length` in `globals.css`). The time of day holds the night (1) and the stars hold full light (1) from `constellations` on (`timeOfDay.ts`).
- **End of the page:** `#about` follows the track: a prototype note and `BirdCredit`, which the bird's CC BY-NC-SA licence requires. The menu ends with "About" and "Source" (this repository).
- **Contact:** no contact fact exists in the repository. Columbina's `contact` entry answers "not documented" (`src/content/companion/entries.ts`); education and experience are also gaps (ADR-0001).
- **Tree:** tree D is mostly definitive. Its flowers sit at Sapling's flower frames with our own flower (`build_grove.py`, `hero_flower`); some are cut through by branches. The papers and Columbina keep their M03 places, which the owner deferred moving until the tree settled (`BIRD_POSITION` in `layout.ts`, `build_tanabata.py`).
- **Open bookkeeping:** epic #75 is open with every child closed; #99 (night lighting, PR #100) waits for the owner's phone check.

Seed: none (free text). Baseline: Prototype Specification v0.3 (M05), Design Direction v3 §2.06, Motion System v3 (direct navigation to contact).

## End point (scenarios)

- **S1 — The Horizon:** past the constellations, scrolling on lifts the camera from the rise and turns it out over the lake to the far tree line, under the same night sky; the character and his hat stay small in the foreground. The star buttons leave. The Horizon section shows GitHub, LinkedIn, email and résumé as ordinary links, then the prototype note and the bird credit.
- **S2 — Direct:** "Contact" in the menu jumps to `#horizon`; nobody waits through the night.
- **S3 — No WebGL or no JavaScript:** `#horizon` is plain HTML with the same links; the résumé opens as a PDF.
- **S4 — Reduced motion:** the scene cuts to the horizon view.
- **S5 — Asking Columbina:** "How can I contact Vitor?" answers with the same links.
- **S6 — The tree:** no flower is cut by a branch in the hero views; the papers and Columbina sit on the branch the owner picked, and the wishes and companion views follow them; the opening stills match the live scene.

## Out of scope and budget

Out: audio, TTS, the leaner background, the companion's failing eval, #99 itself, new character clips, dawn (alternative B), education and experience in the companion, and the character restyle (a parallel spike, see D15).

Budget: four delivery steps (M04 had eight). No new model; no byte cap and no opening-time limit (as M04's D16/D17), but the review records the gzip bytes and the owner's opening time. One real-phone pass at the end.

## Parts and boundaries

```mermaid
flowchart LR
  C[Contact record] --> H[Horizon section]
  C --> K[Companion corpus]
  R[Résumé PDF] --> H
  W[Journey waypoints] --> H
  W --> T[Time of day]
  W --> S[Constellation overlay]
  E[Environment authoring] --> G[Environment GLB and scene layout]
  G --> W
  G --> P[Opening stills]
```

| Part | Responsibility | Owner | Boundary (what it never does) |
| ---- | -------------- | ----- | ----------------------------- |
| Contact record | Typed GitHub, LinkedIn, email, résumé | Owner supplies | Never holds an unsupplied fact; no placeholder on `main` |
| Résumé PDF | The owner's publication copy in `public/` | Owner | No phone number or home address |
| Horizon section | Final HTML: links, note, bird credit; replaces `#about` | Agent | Never needs WebGL or JavaScript |
| Journey waypoints | New `horizon` view, renormalized `at` values, track length, menu destinations | Agent | Never moves the scroll position of an earlier view |
| Time of day | Keeps night and full stars past `constellations` | Agent | No dawn |
| Constellation overlay | Star buttons leave before the Horizon section arrives | Agent | Panels and list unchanged |
| Companion corpus | `contact` entry built from the contact record | Agent | Other gaps stay gaps (ADR-0001) |
| Environment authoring | Flower placement; new branch for papers and bird | Agent, owner picks | Keeps our flower model and density |
| Environment GLB and scene layout | Exported tree, papers, bird position | Agent | No new model |
| Opening stills | Redone from the new GLB | Agent | Same method as #97 |

## Contracts between parts

- `Contact record -> Horizon section`: typed object rendered as plain `<a>` (`mailto:`, `https:`, PDF path via `withBasePath`).
- `Contact record -> Companion corpus`: the `contact` answer and its `links` are built from the record at build time; the corpus stays static.
- `Journey waypoints -> Horizon section`: `horizon` in `DESTINATIONS`; the section lies over the end of the track as the constellations do.
- `Journey waypoints -> Time of day`: `timeOfDay` and `starlight` return 1 for every progress past `constellations` (unit test).
- `Environment authoring -> Environment GLB and scene layout`: the exported tree, and the paper and bird positions `build_tanabata.py` prints, which `layout.ts` takes.
- `Environment GLB and scene layout -> Journey waypoints`: the new bird and paper positions; `wishes` and `companion` follow them.
- `Environment GLB and scene layout -> Opening stills`: stills are rendered from the exported GLB.

## Skeleton slice

The `horizon` waypoint with renormalized `at` values, and a `#horizon` section that folds in `#about` (note, credit, the existing Source link), reachable through the menu. It proves track → camera → section → navigation without any contact fact. It is the first part of step 3 and the first M05 merge; step 1 merges after it, and the menu keeps "About" until then.

## Delivery steps

| Step | What | Parts changed |
| ---- | ---- | ------------- |
| 1 | Contact content: the owner's four facts and résumé PDF; the links in `#horizon`; menu "About" becomes "Contact"; Columbina's `contact` answer and its eval cases | Contact record, Résumé PDF, Horizon section, Companion corpus |
| 2 | Tree touch-up: flowers out of the wood; 2–3 rendered candidate branches, owner picks; papers and bird moved; `wishes`/`companion` views; opening stills | Environment authoring, Environment GLB and scene layout, Journey waypoints, Opening stills |
| 3 | The Horizon: skeleton, then the camera move, overlay exit, reduced motion and no-WebGL checks | Journey waypoints, Time of day, Constellation overlay, Horizon section |
| 4 | Review M05 on three viewports, no WebGL, no JS, reduced motion, zoom; owner's phone pass, which also records the owner's check of #99 (closing #99 stays the owner's call); bytes and opening time | All (evidence only) |

Steps 2 and 3 run in parallel; both touch `waypoints.ts`, so the second to merge rebases and recaptures its evidence on the other's positions and stills. Step 1 merges after the skeleton, when the owner's facts arrive.

## Decisions and discarded alternatives

- **D1 — Night horizon (alternative A).** *Reversed by the owner on 2026-12-22 (#165): the journey ends at dawn, see the note below.* A camera-only `horizon` view under the existing night; the "release" comes from the view opening, not the light. Wrong if the ending must leave the night. *Discarded:* B, dawn (strongest close, but a new lighting key, phone recheck and longer review; stays possible later); C, HTML over the last still (closest to the "unrelated footer" the Direction rules out).
- **D2 — Owner supplies the facts.** GitHub, LinkedIn, email and résumé come from the owner in step 1; scene work does not wait; no placeholder link merges. A fact the owner does not supply is left out, not stubbed, so step 1 never blocks on all four.
- **D3 — Plain `mailto:`.** Ordinary accessible link; JavaScript obfuscation would break S3. More spam accepted.
- **D4 — Résumé as a PDF in `public/`.** The owner prepares and reviews a publication copy (no phone number or home address); its document metadata is stripped before commit. Accepted: in a public repository it stays in git history after replacement.
- **D5 — `#about` folds into the Horizon.** It keeps the prototype note and `BirdCredit`; anchor `#horizon`, heading "The Horizon", menu label "Contact". `#about` stays as an alias inside the section, so old links still land.
- **D6 — Columbina's contact answer.** Built from the contact record, its links carried in the answer's existing `links` (`AnswerLink`), checked by the eval cases; availability for hire, education and experience stay gaps.
- **D7 — Budget.** Four steps, no new model, no byte or time cap, review records the numbers.
- **D8 — Flowers in M05.** The fix belongs to this milestone (owner, 2026-12-19).
- **D9 — Flower rule.** Push each cut flower out to the branch surface; drop the ones that still collide. Measured as the count of flowers intersecting wood, before and after; the owner also approves before/after close-ups, since the count alone could improve while the crown looks worse.
- **D10 — Papers and Columbina move with the flowers.** Deferred since M03 until the tree settled; now inside M05.
- **D11 — Their new place.** Step 2 renders 2–3 candidate branches of tree D; the owner picks. If the pick fails the recapture of `#wishes` and `#companion` (papers or bird hidden, overlay off its target, touch targets lost), the step returns to the candidates.
- **D12 — The star buttons leave before the Horizon.** As the papers' overlay leaves before the dusk; panels and the list stay as M04 left them.
- **D13 — Steps 2 and 3 in parallel.** One environment change and one stills redo, in step 2.
- **D14 — No new clip.** The character keeps lying on the rise through the Horizon. *Reversed by the owner on 2026-12-22 (#165): he stands up at the Horizon, with no new clip (`LyingDown` rewound).*
- **D15 — Character restyle is a parallel spike, outside M05.** Cel shading and outline, an anime-style face and eyes, a livelier idle, on the current procedural model; judged against the grove at a pinned commit of `main`, on desktop and the owner's phone, with bytes, and kept apart from the M05 sign-off; report and patch, no merge until the owner picks. Original style in the genre: no copied character and no third-party game assets or shaders. Not a child of the M05 epic.
- **D16 — The character stays in frame.** At `horizon` he and the hat stay small in the foreground on the rise; the view opens past him to the lake, tree line and sky (owner, 2026-12-19). *Reversed by the owner on 2026-12-22 (#165): he is large in the frame, facing the camera.*

**Note, 2026-12-22 (#165).** After the dawn spike ([#156](../investigations/dawn-spike.md)), the owner chose dawn B inside `#horizon`, with the same scroll length, which reverses D1, D14 and D16. After the night at the constellations the light turns back toward the golden hour, the stars go out and a sun rises in the east. At the end he stands facing the camera, with the sun rising just beside his head and a warm rim light on his outline. The star buttons still leave halfway (D12). Review: [m06-12](../review/m06-12/REVIEW.md).

## Risks

- **The night may not read as a release** (D1). Mitigation: the step 3 review asks the owner directly; B stays open.
- **Moving papers and bird stales M03 evidence** (touch targets, companion overlay place). Mitigation: step 2 recaptures `#wishes` and `#companion` on three viewports.
- **Pushing flowers out changes the crown the owner praised.** Mitigation: before/after close-ups and the counts.
- **Renormalization shifts views.** Mitigation: `waypoints.test.ts` pins the svh scroll position of every earlier view; `horizon` needs its own narrow-viewport framing.
- **Parallel spike and M05 diverge.** The spike changes only the character and merges nothing; a later adoption rebases on M05.

## Open questions

None open. Deferred:
- Deferred to delivery step 1: the closing line of the Horizon section, drafted by the agent, approved by the owner.
- Deferred to delivery step 2: which branch, from the rendered candidates.
- Deferred to delivery step 3: the exact horizon camera and the track length it adds.

## Derived items

- Epic: #103.
- Delivery step 3, skeleton: #104 (M05.1).
- Delivery step 1: #105 (M05.2), blocked by #104.
- Delivery step 2: #106 (M05.3), parallel (D13).
- Delivery step 3, the rest: #107 (M05.4), blocked by #104.
- Delivery step 4: #108 (M05.5), blocked by #105, #106 and #107.
- Outside the epic (D15): spike #109.
- Specs: none.
