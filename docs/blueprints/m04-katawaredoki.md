---
id: blueprint:m04-katawaredoki
type: blueprint
project: sakura-grove
status: approved
created: 2026-12-15
updated: 2026-12-18
---
# Blueprint: M04 — Katawaredoki and Constellations

## Starting point

M03 is implemented and reviewed ([M03 review](../review/m03/REVIEW.md)). The journey has five waypoints (arrival, grove, profile, wishes, companion) and the page ends at `#about`. What exists for M04:

- **Character:** the `LyingDown` clip, with the hat taken off and laid on the grass, was authored in M02 (`assets/blender/character/animation.py`) and is not used in the journey.
- **Place:** the grassy rise overlooking the lake exists in the environment (`RISE_CENTER` at (11.5, −6.8), 2.3 m high).
- **Sky:** a baked `MeshBasicMaterial` mesh. It cannot change with the time of day yet.
- **Interaction pattern:** the M03 papers are plain HTML links placed over their projected 3D positions (`Wishes.tsx`, `Tanabata.tsx`).
- **Content:** each of the five projects lists stack items with evidence (`src/content/projects/*.ts`).
- **Cost:** tree D (PR #73) took the environment GLB from 885 KB to 1.43 MB gzip. The [model-downloads investigation](../investigations/model-downloads.md) measured meshopt plus animation resampling at 10.1 s instead of 19.1 s for the opening at 1.4 Mbps (lab, not a phone). It has not been adopted.
- **Open bookkeeping:** epic #38, #39 (owner approved the real-phone test on 2026-12-14, on a Galaxy A56 with Brave over 4G, but the M02 review does not record it) and spike #71 (tree D merged).

Seed: none (free text). Baseline: Prototype Specification v0.3 (M04), Design Direction v3 §2.05, Design System v3 §6, Motion System v3 §4–5.

## End point (scenarios)

- **S1 — Dusk:** after the Companion, scrolling warms the light to golden hour. The character is already on the rise, lies down and lays the hat beside him. Twilight falls and, after a quiet pause, the stars appear. The navigation jumps straight to `#katawaredoki` or `#constellations`; nobody waits through an animation.
- **S2 — A tool:** hovering, focusing or tapping a star brightens it and its constellation lines. Selecting it opens an HTML panel with the tool's name, how it was used and links to the case studies. The reflected stars in the lake respond a moment later.
- **S3 — No WebGL or no JavaScript:** `#constellations` is a plain HTML list of domains and tools, with the same text and project links.
- **S4 — Reduced motion:** there is no animated time change. The scene cuts to the night, and selecting a star still works.
- **S5 — Phone:** the same story with every tool star. Only the decorative stars and the effects are reduced; the reflection's wobble becomes still.

The journey ends at night.

## Out of scope and budget

Out:
- Audio. It is a later, separate prototype, as the spec already asks.
- The Horizon and its contact links (M05).
- TTS (text-to-speech).
- Logos.
- The leaner background (variant B), which still needs an art review.
- The companion's failing eval (39/53): a separate issue.
- Repositioning the papers and Columbina.

Budget:
- Download: no byte cap for M04 (D16). The risk is recorded below.
- Time: no opening-time limit (D17). The real-phone opening was measured instead: under 3 s on a Galaxy A56 with Brave over 4G, cold cache (owner, 2026-12-18).
- Cost: no new service and no recurring cost; the site stays a static export on GitHub Pages.

## Parts and boundaries

```mermaid
flowchart LR
  P[Journey progress] --> T[Time of day]
  T --> SKY[Sky, lights, fog, water]
  P --> CH[Character on the rise]
  TOOLS[Tools content] --> LIST[#constellations HTML list]
  TOOLS --> STARS[Stars and constellations 3D]
  STARS -->|screen positions| LIST
  LIST -->|selected tool| STARS
  STARS --> REF[Lake reflection]
  LIST --> PANEL[Tool panel]
```

| Part | Responsibility | Owner | Boundary (what it never does) |
| --- | --- | --- | --- |
| Journey progress | Scroll progress and the two new waypoints | `camera/`, `scroll/` | Never animates on a timer; stays the only camera writer |
| Time of day | One value from 0 (afternoon) to 1 (night), derived from progress | new, `scene/` | Never reads the scroll itself or keeps its own clock |
| Sky, lights, fog, water | Sky gradient, light colors, haze and water color driven by time of day | `scene/` | Never drawn as a full-scene reflection |
| Character on the rise | Moves off-frame during Wishes/Companion; plays `LyingDown` with the hat | `scene/Character.tsx` | Never moves while in frame |
| Tools content | Typed list: domain, tool, main or supporting, usage text, source section, project slugs | `src/content/tools/` | Never holds a tool without a project; never imports scene code |
| `#constellations` list | Semantic list, panel and selection state; the version without WebGL | new, `constellations/` | Never depends on WebGL |
| Stars and constellations | Tool stars, lines, decorative stars; projects screen positions | `scene/` | Never the source of tool text; never handles keyboard input |
| Lake reflection | Mirrored stars with a shader wobble; delayed brightening on selection | `scene/` | Never a real-time scene reflection |

## Contracts between parts

- `Journey progress -> Time of day`: progress (0–1) in, time of day (0–1) out, as a pure function of the waypoints.
- `Time of day -> Sky, lights, fog, water`: one number per frame; reduced motion snaps it like the camera.
- `Journey progress -> Character on the rise`: the active waypoint id chooses the place and the clip.
- `Tools content -> #constellations list` and `Tools content -> Stars`: the same typed records, keyed by tool slug.
- `Stars -> #constellations list`: tool slug to screen position (CSS px), placing each `<button>` over its star, as the papers do.
- `#constellations list -> Stars, Reflection`: the selected or focused tool slug (or none), through a small shared store like `revealedPaper.ts`.

## Skeleton slice

One tool, end to end:
- The `#constellations` waypoint sets the time of day to night, and a minimal sky shader shows it.
- One star is drawn from one tools record, and its HTML button is placed over it.
- Selecting the button opens the panel with the record's text and project link, and the star brightens.
- Without WebGL, the same record shows in the plain list.

It proves the scroll, the time of day, the content, the projection and the panel connect before any art is made.

## Milestones

0. **Close M03:** record the phone test in the M02 review; close #39, #71 and #38.
1. **Lighter downloads:** meshopt compression and animation resampling, with the investigation's fidelity checks (Journey progress untouched; assets only).
2. **Skeleton slice** (all parts, minimally).
3. **Tools content:** a draft from the project stacks, approved by the owner (Tools content, `#constellations` list).
4. **Dusk:** sky shader, lights, fog and water on the time of day; `#katawaredoki` waypoint and nav entry (Time of day; Sky, lights, fog, water; Journey progress).
5. **Katawaredoki:** the character on the rise, lying down with the hat; camera composition (Character on the rise, Journey progress).
6. **Constellations:** domains, main and supporting stars, decorative stars, focus, tap and panel; `#constellations` nav entry (Stars, list, panel).
7. **Reflection:** mirrored stars, wobble and delayed response (Lake reflection).
8. **Review:** captures, measurements, accessibility, reduced motion, no WebGL, and the real-phone test on the Galaxy A56 with Brave over 4G, recording cold or warm cache and scroll smoothness.

## Decisions and discarded alternatives

**Chosen — A: 3D stars with HTML buttons placed over them.** It is the M03 paper pattern: real buttons give keyboard, touch and screen-reader access, and the stars share 3D space with the fog and the reflection. To keep the projection cheap, the camera holds still while the sky is explored. **Wrong if** the camera must keep moving during exploration, or tool stars cluster so tightly that touch targets overlap.

Discarded:
- **B — everything in WebGL with pointer picking, plus a synced keyboard list.** It needs two input paths kept in sync and has small touch targets, and it drops the proven M03 pattern.
- **C — an SVG overlay over a still night view.** Cheapest, but the stars do not live in 3D. It needs a lake mask per aspect ratio, because the framing already differs between phone and desktop, and it blends poorly with the fog and light.

Other decisions:
- **D1:** M03 is closed in step 0.
- **D2:** adopt meshopt and resampling; variant B stays out.
- **D3:** audio is out.
- **D5:** tools are drafted from the project stacks, and each tool needs at least one project.
- **D6:** the real-phone test is part of done.
- **D9:** domains without an evidenced tool are hidden.
- **D10:** two new waypoints, `#katawaredoki` and `#constellations`.
- **D11:** the character relocates off-frame.
- **D12:** a phone keeps every tool star.
- **D13:** a tool backed by two or more projects is a main tool; the owner can override.
- **D14:** names only, no logos.
- **D15:** usage text is drafted from the case studies, linked to its source section and approved with the list.
- **D16:** no byte cap for M04 (decided 2026-12-15, against the recommendation of a net change of 0 or less). Trade-off: the environment can grow again, as it did with tree D (885 KB to 1.43 MB gzip), and nothing will stop it. Mitigation: the milestone 8 review reports the gzip size next to the time, so growth is visible.
- **D17:** no opening-time limit (decided by the owner on 2026-12-18). D17 records the measurement only: on a Galaxy A56 with Brave over 4G and a cold cache, the opening took under 3 s, as reported by the owner, with smooth scrolling (no exact figure was taken). See the [M04.1 review](../review/m04-1/REVIEW.md#opening-time-on-the-real-phone) and the [M04 review](../review/m04/REVIEW.md#download-and-opening-time). The desktop Chromium captures do not stand in for this measurement.

## Risks

- **The tool list may look thin.** Deriving it from five projects leaves out tools the owner uses without a listed project. That is accepted, because nothing goes unbacked.
- **The off-frame move needs checking.** D11 assumes the character is off-frame at Wishes and Companion. If he is visible, it becomes a short walk at the edge of the frame.
- **Night blending may not hold up.** The baked vertex colors and `MeshBasicMaterial` sky may not tint well; the sky, and maybe the far tree line, may need new materials.
- **Phone cost is unknown.** Additive stars and the water shader may cost more than the M03 views, and there is no phone figure yet.
- **Nothing caps the download.** D16 sets no byte cap and D17 no time limit, so nothing stops the download from growing for now. The milestone 8 review sets the gzip bytes of every model next to the real-phone opening (under 3 s), so growth is visible; it is not blocked.
- **The numbers are lab results.** The meshopt gains are from the lab; GitHub Pages and a real phone were not tested.

## Open questions

Nothing blocks approval. Deferred, each with where it is settled:

- **Settled on 2026-12-18 (D17):** no opening-time limit. The lab figures at 1.4 Mbps were 19.1 s before and 10.1 s with meshopt plus resampling; on the real phone (Galaxy A56, Brave, 4G, cold cache) the opening took under 3 s, reported by the owner, and the owner chose to record that figure rather than set a limit.
- **Deferred to implementation:** the length of the "quiet pause" before the stars, in scroll distance. It is a constant tuned in milestone 4 and checked in the review.
- **Deferred to milestone 5:** does the character's place at night keep the hat and the lake in the same frame on phone and desktop? Settled in the composition review.

## Derived items

Empty until the breakdown (epic, Specs, issues) exists.
