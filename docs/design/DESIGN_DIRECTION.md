# Design Direction v3
## Vitor Tavares Portfolio · Sakura Grove

This version supersedes conflicting visual and narrative decisions in v2. The portfolio remains an authored technical experience: the cinematic environment is a way to guide discovery, not a substitute for engineering evidence.

## 1. Creative Foundation

The experience is a continuous journey through a real-place-inspired grove, moving from afternoon to golden hour, *katawaredoki*, and night.

The visual language draws on the atmosphere, warmth, hand-painted backgrounds, natural light and quiet cinematic pacing associated with *Kaze Tachinu / The Wind Rises*. This is an atmospheric reference only. Do not reproduce protected characters, compositions or signature artwork. The central identity remains Vitor Tavares.

Core principles:
1. Atmosphere before ornament.
2. Engineering remains visible and verifiable.
3. Motion communicates state, continuity or hierarchy.
4. Technical claims are backed by evidence where possible.
5. The environment guides attention without becoming a theme-park interface.
6. Accessibility and performance are architectural requirements.
7. Do not invent metrics, production status, roles or results.

## 2. Narrative Architecture

The homepage is a continuous spatial experience with six chapters:

### 01. The Arrival
Afternoon in the grove. Vitor stands facing a sakura tree, seen from behind, so the visitor shares his view. The hero establishes identity, professional positioning and primary links.

### 02. The Passage
The camera moves through the grove and comes around from behind Vitor to a profile view, where he reaches for a blossom. The character walks naturally through the environment.

### 03. The Wishes
Tanabata wish papers (tanzaku) hang from branches. Each paper represents a selected project. On focus, it turns to reveal a concise project identity; activation opens the full case study in an accessible HTML layer or route. The paper is an entry point, not a container for dense technical copy.

### 04. The Companion
A small white dove/rolinha rests on a sakura branch and introduces the professional conversational agent. The agent answers questions grounded in a curated knowledge base covering identity, education, experience, skills, projects, architecture, evidence and interests. Voice/TTS is a later phase; the initial experience must work fully in text.

### 05. The Constellations — Katawaredoki
The afternoon transitions through golden hour and twilight. The character reaches a grassy rise overlooking the lake, lies on his back to watch the sky, and places his hat beside him on the grass. The camera transitions toward his view of the horizon and sky.

The stars gradually appear after a quiet sunset pause. Interactive constellations represent technology domains and the tools used by Vitor. Constellation lines and selected stars are reflected subtly in the lake. The reflection may respond slightly after the sky interaction, with restrained water distortion. The scene must remain contemplative rather than becoming a gamified skill dashboard.

Suggested domains:
- Web & UI
- Back-end & Systems
- AI & Agents
- Cloud & Infrastructure
- Embedded & IoT
- Tools & Workflow

Each domain contains a small number of primary tools and secondary tools. Selecting a tool reveals its logo/name, a concise explanation of how it is used, and relevant projects/evidence. Only include tools actually used and claims supported by the portfolio content. Prioritize depth and real usage over exhaustive logo coverage.

### 06. The Horizon
The journey resolves into a calm lakeside/forest horizon with GitHub, LinkedIn, email and résumé links. The ending should feel like a natural release from the night scene, not an unrelated footer.

## 3. Character Direction

Use the supplied photographs as separate references for identity, outfit, pose and environment. The character should be recognizably based on Vitor, but stylized rather than photorealistic.

Primary outfit reference:
- light-colored hat with a dark band;
- brown blazer;
- white shirt;
- dark tie;
- beige trousers;
- black shoes.

The outfit should remain consistent in the opening chapters unless a deliberate narrative reason requires a change. Preserve the recognizable silhouette and details. Use the side-profile photograph near the blossom as a pose/animation reference.

For the Katawaredoki scene, the character lies on his back, looking upward. The hat is removed and placed beside him on the grass, clearly visible but secondary to the character and sky. This is a confirmed design decision.

Character animation should be restrained: breathing, gaze, small posture changes, walking, and the transition into the lying pose. Avoid exaggerated acting or unnecessary facial animation.

## 4. Environment Direction

The grove should be inspired by the user's supplied photographs rather than a generic Japanese garden. Preserve the visual cues that matter:
- sakura trees and blossom clusters;
- dense, varied tree silhouettes and natural undergrowth;
- a real-feeling path and grassy areas;
- the lake and its surrounding tree line;
- the open sky and sunset light over the water;
- Tanabata papers as a meaningful environmental detail.

Do not reproduce incidental event infrastructure, tents or crowds unless needed for a specific composition. The environment is an artistic reconstruction, not a claim that the 3D scene is a photogrammetric replica.

## 5. Information Architecture and Engineering Evidence

The cinematic homepage is a discovery layer. Project case studies and the project archive remain directly accessible through normal navigation.

Every project should expose, as applicable: Problem, Context, Objective, Architecture, Stack, Decisions, Implementation, Results, Limitations, Evidence and Links.

Evidence may include repositories, architecture diagrams, screenshots, runtime recordings, protocol traces, measurements, ADRs, deployments and documented limitations. Never fabricate metrics.

## 6. Audio Direction

Audio is an optional environmental layer, off by default until the visitor explicitly enables it. Provide a persistent mute/volume control.

Soundscape evolves with time:
- Afternoon: soft wind, leaves, distant birds and restrained instrumental ambience.
- Golden hour/twilight: bird calls recede, wind becomes more present, distant insects emerge; music becomes sparse and contemplative.
- Night: crickets/insects, subtle water movement and minimal ambient music.

Interaction sounds:
- star hover/focus: extremely quiet glass-like harmonic shimmer;
- star selection: a soft bell or piano note;
- constellation reveal: a short, restrained sequence of tones;
- detail panel: subtle paper/page sound;
- close: a short soft wind texture.

Avoid repetitive hover sounds, loud UI effects, abrupt audio cuts and recognizable copyrighted melodies. Sound effects and music must be independently controllable. Respect reduced-motion and reduced-sensory preferences; the experience must remain complete with audio disabled.

## 7. Rule of Gold

If an element does not communicate identity, explain engineering, provide evidence, orient navigation, reveal content or create meaningful continuity, remove it. The atmosphere earns its place by making the content easier to discover and remember.