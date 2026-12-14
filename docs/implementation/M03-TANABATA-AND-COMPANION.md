# Sakura Grove M03 — Tanabata and Companion

**Status:** Implemented; see the [M03 integrated review](../review/m03/REVIEW.md).

**Design baseline:** Design Direction v3, Design System v3, Motion System v3, Prototype Specification v0.3  
**Repository:** `Tavaressan/sakura-grove`  
**Previous milestone:** [M02 — Character and Place](./M02-CHARACTER-AND-PLACE.md)  
**Epic:** [#38 — M03 Tanabata and Companion](https://github.com/Tavaressan/sakura-grove/issues/38)

**Owner decision (2026-12-11):** the tanzaku sheets are 7.5 × 27 cm, and the final close-up is named `#companion`; the bird is Columbina in the interface and knowledge base.

## 1. Purpose

Build the next two narrative chapters of the continuous grove journey:

1. **The Wishes:** a sakura branch carries a small number of Tanabata tanzaku papers. Each paper represents a selected project and opens a concise discovery path into an accessible, evidence-backed HTML case study.
2. **The Companion:** Columbina, the bird on the branch, introduces a text-first professional conversational agent grounded in a curated knowledge base.

The grove remains the visual discovery layer. Project facts, case-study content, conversation controls and answers remain semantic HTML and must work without WebGL. M03 is not a reason to turn the scene into a dashboard.

## 2. M02 carry-over

Two owner-facing items and one loading/fallback task are explicitly tracked alongside M03:

- [Issue #35 — Replace the M01 static background with an M02 scene still](https://github.com/Tavaressan/sakura-grove/issues/35). Done: matching stills replace the gradients; see the [scene-still review](../review/m03/scene-still/REVIEW.md). The slow first visit is still open: see the [M03 review](../review/m03/REVIEW.md#first-visit).
- [Issue #39 — Review M02 motion and retest on a real phone](https://github.com/Tavaressan/sakura-grove/issues/39). The owner approved the four clips on 2026-12-11 and the real-phone retest on 2026-12-14 (Galaxy A56, Brave, 4G; [M02 review](../review/m02/REVIEW.md#update-2026-12-14-real-phone-retest)).
- M02 review records a phone test as incomplete, not as a failed performance result. Record device/browser and observed behavior; do not generalize beyond the tested device.
- [Issue #47 — Evaluate the alternate Man in Suit character FBX](https://github.com/Tavaressan/sakura-grove/issues/47). This is an optional character-quality investigation, not an approved replacement. Keep the current character and approved outfit direction until the candidate passes visual, rig/animation, runtime and license checks and the owner approves the comparison. **Outcome:** the owner kept the current character and changed only the trousers, now gray ([#51](https://github.com/Tavaressan/sakura-grove/issues/51)).

These items should be addressed early, but do not silently expand M03 into a second environment-polish milestone.

## 3. Narrative and interaction direction

### 3.1 The Wishes

- A sakura branch enters the camera's field of view at a deliberate point in the journey.
- A small, curated number of 7.5 × 27 cm tanzaku papers hang from it.
- Papers use warm paper material, subtle natural movement and enough scale to be recognized.
- Focus (pointer or keyboard) emphasizes a paper and turns/reveals a concise project identity.
- Touch uses an explicit tap state; hover must never be the only discovery mechanism.
- Activation opens the complete case study in an accessible HTML layer or route.
- The paper is an entry point, not a container for dense technical copy or tiny technology logos.

### 3.2 Project case studies

Each selected project should expose the relevant fields supported by available evidence:

- Problem and context
- Objective
- Role/contribution
- Architecture
- Stack
- Decisions
- Implementation
- Results and limitations
- Evidence and links

Do not force every field when the source material does not support it. Missing facts should remain absent or be labeled as unknown. Never invent metrics, production status, roles, outcomes or evidence.

A single typed project-content source should feed both the short tanzaku reveal and the full HTML case study. The 3D scene must not become the source of truth for project data.

### 3.3 The Companion

- Columbina rests on a sakura branch. The owner has downloaded the FBX from [Bird Orange by Wen Yeh on Sketchfab](https://sketchfab.com/3d-models/bird-orange-0d31748606c2499fb652c0c1052b7cfa). Treat this exact downloaded asset as the starting point; do not replace it with a generic white dove or generate a new bird.
- Preserve the downloaded model's recognizable appearance, proportions, materials and texture. Do not recolor it white or redesign it as a generic dove. Adapt only what is necessary for scale, orientation, rig/animation compatibility and visual integration with the grove.
- Inspect the FBX before implementation: hierarchy, mesh/materials, textures, embedded animations/rig, axis/orientation, scale and dependencies. Document any conversion to GLB and verify visual/material parity.
- Motion is limited to restrained gaze/head behavior and only use beak motion if the model supports it cleanly; do not invent a rig or continuous animation loop if the asset is static.
- An accessible HTML control opens the companion; users must not have to discover a tiny 3D hotspot.
- The first version is text-only. Voice/TTS is deferred.
- The agent answers from a curated knowledge base covering identity, education, experience, skills, projects, architecture, evidence and interests.
- It must say when the knowledge base does not support an answer and link to relevant evidence where available.

## 4. Technical constraints and architecture gates

The current app is a Next.js static export deployed on GitHub Pages. It has no server route at the deployment target. Therefore:

- Never put provider API keys or private credentials in client-side code or static assets.
- Do not assume a Next.js API route will run on GitHub Pages.
- M03.5 must compare a static/non-live retrieval fallback with a separately hosted server-side endpoint.
- Any live model/provider call requires an ADR for provider/runtime, secret boundary, CORS, rate limiting, privacy, cost, failure behavior and maintenance.
- Do not select a paid provider or commit to recurring cost without documenting operational implications and obtaining owner approval.
- If no safe deployable endpoint is approved, ship an honest, useful non-live text fallback rather than presenting scripted responses as a generative agent.

The existing architecture remains authoritative unless an ADR justifies a change:

- Next.js owns routes, metadata, semantic HTML, content and fallback.
- The existing client-side R3F boundary owns the 3D scene.
- Preserve native scroll and the single camera-transform owner.
- Keep project and knowledge-base content independent of scene components.
- No graphics runtime abstraction or rendering responsibility moves into Vetor.

## 5. Implementation sequence and issues

| Order | Issue | Deliverable |
|---|---|---|
| 0 | [#35](https://github.com/Tavaressan/sakura-grove/issues/35) | M02 scene still and static fallback |
| 0 | [#39](https://github.com/Tavaressan/sakura-grove/issues/39) | Animation approval (2026-12-11) and real-phone retest (2026-12-14) recorded |
| 0 (optional) | [#47](https://github.com/Tavaressan/sakura-grove/issues/47) | Evaluate alternate character FBX; adopt only after owner approval |
| 1 | [#40](https://github.com/Tavaressan/sakura-grove/issues/40) | Curated projects and typed case-study content model |
| 2 | [#41](https://github.com/Tavaressan/sakura-grove/issues/41) | Tanabata branch and tanzaku assets |
| 3 | [#42](https://github.com/Tavaressan/sakura-grove/issues/42) | Focus/reveal interaction and accessible case-study activation |
| 4 | [#43](https://github.com/Tavaressan/sakura-grove/issues/43) | Integrate the owner-approved Columbina asset and restrained motion |
| 5 | [#44](https://github.com/Tavaressan/sakura-grove/issues/44) | Curated companion knowledge base and runtime ADR |
| 6 | [#45](https://github.com/Tavaressan/sakura-grove/issues/45) | Text-first companion interface and grounded responses |
| 7 | [#46](https://github.com/Tavaressan/sakura-grove/issues/46) | Integration, accessibility, performance and visual review |

Parallel work is acceptable only where dependencies allow. Project content (#40) should precede paper interaction (#42). The knowledge-base/runtime ADR (#44) must precede live companion integration (#45).

## 6. Motion and visual constraints

Use the existing motion families:

- **Wind:** subtle tanzaku sway.
- **Focus:** focus/hover/keyboard emphasis on a paper.
- **Draft:** concise project reveal and case-study panel transition.
- **Gaze:** restrained dove head/gaze movement.

Starting timing ranges remain those in Motion System v3. Avoid bounce/elastic easing, repeated hover sounds and unnecessary continuous motion. Audio is not part of M03.

Reduced motion must preserve all information and interactions while replacing nonessential movement with static states or short dissolves. Mobile may reduce geometry, transparency and animation frequency, but must preserve the same narrative and direct access.

## 7. Accessibility and resilience

- Semantic HTML for project links, case studies, chat controls and responses.
- Visible keyboard focus; equivalent pointer, keyboard and touch interactions.
- Correct focus entry/return and Escape behavior for dialogs where applicable.
- Direct case-study URLs or robust dialog navigation, depending on the chosen pattern.
- Project list and companion access remain available without WebGL.
- No information conveyed only by color, hover, motion or sound.
- Maintain no-WebGL, no-JavaScript and reduced-motion paths.
- Audio remains off and is not introduced in this milestone.

## 8. Performance

- Lazy-load the branch, tanzaku and dove assets when appropriate.
- Keep paper transparency and overdraw restrained.
- Avoid adding another continuous render loop or a second camera writer.
- Keep HTML content available before 3D assets finish loading.
- Measure asset/network/runtime cost on desktop and a real phone where available.
- Keep the fallback still small and verify it does not regress first contentful paint.
- Do not claim mobile performance based only on desktop or CPU-throttled simulation.

## 9. Definition of done

M03 is complete when the visitor can discover selected projects through Tanabata papers, reveal and open evidence-backed HTML case studies, discover the dove and use a grounded text-first companion; all essential content remains accessible without WebGL; mobile, keyboard and reduced-motion paths work; the loading fallback matches the M02 scene; and the review documents build results, performance observations, captures, deviations and limitations.

## 10. Explicitly out of scope

- Full afternoon → golden hour → twilight → night transition.
- Katawaredoki constellation domains and star selection.
- Lake reflection response to constellation interactions.
- Audio layers and interaction sounds.
- Voice/TTS.
- Broad portfolio redesign or replacement of the supporting editorial case-study language.
- Unverified project claims, fabricated metrics or unsupported knowledge.
