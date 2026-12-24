---
id: blueprint:m06-finish
type: blueprint
project: sakura-grove
status: approved
created: 2026-12-23
updated: 2026-12-23
---
# Blueprint: M06 — Finish, sound, content and validation

## Starting point

The Prototype Specification v0.3 stops at M05. M05 is closed (epic #103; [M05 review](../review/m05/REVIEW.md), with the owner's phone pass on 2026-12-22). After it, the owner asked for polish that shipped outside any epic, from #115 to #171:

- **Character:** the lying-down arm (#116), the livelier idle (#123).
- **Opening and page:** the copy fades in place (#117), self-hosted fonts and a link preview (#133), site, Columbina and résumé agree (#134), the caption where he points at the flower (#138), the empty strip under the scene on phones (#141).
- **Header:** the index folds into a menu button (#122, #146), the menu without the scene (#127), the header hides while scrolling down (#148), its ink follows the time of day (#158).
- **Scene:** the sun setting in view at Katawaredoki (#124, #130), flowers out of the wood and the pointed flower (#132), names in the night sky (#137, #140), stalked flowers near the camera (#143, #151, #155), the Columbina card at rest (#154), wind and petals (#157, #164), and the journey ends at dawn, with him facing the camera (#156, #165; D1, D14 and D16 of M05 reversed).
- **Samples waiting for the owner:** the ume he lies under ([m06-10](../review/m06-10/REVIEW.md), [m06-13](../review/m06-13/REVIEW.md)). The owner left it pending on 2026-12-23.

Seed: the owner's notes of 2026-12-23. Baseline: Prototype Specification v0.3 ("Audio Prototype", "Performance and Accessibility", "Validation Checklist"), the [answer policy](../design/COMPANION_ANSWER_POLICY.md) and [ADR-0001](../implementation/ADR-0001-companion-runtime.md).

## End point (scenarios)

- **S1 — Phone bugs:** on a phone, the visitor can type to Columbina and send; tapping a star puts its ring on the drawn star, on every star, at 390×844, 360×640 and on the desktop.
- **S2 — The hill:** the owner has picked the ume's place and size and where the tree on the right of `#constellations` stands, from samples that check stars, names, the header, the sun at Katawaredoki and at dawn, and the camera path; the pick is built and `journey.py` has #165's `horizon`. The right-hand tree's move (+4 m in x, [#191](https://github.com/Tavaressan/sakura-grove/issues/191), [m06-20](../review/m06-20/REVIEW.md)) is the owner's pick of 2026-12-23 and is built.
- **S3 — Sound:** ambience for the afternoon, the golden hour, the night and the dawn, and cues for stars and panels. Off by default, no autoplay, a mute and volume control that persists, effects and ambience apart where practical. The journey works the same without sound.
- **S4 — Music:** a written answer on "Merry Christmas, Mr. Lawrence" (Ryuichi Sakamoto): which version, what a public site needs to play it, and the alternatives; then the owner's choice, built only if it is lawful.
- **S5 — Content:** what Columbina knows and the five case studies are checked against the résumé and the owner's facts; Caféy is reorganised with newer media the owner picked; a written answer on embedding LinkedIn post videos.
- **S6 — Resilience:** a real phone, Safari and Firefox, no WebGL, reduced motion, keyboard and touch over the whole journey, and performance on representative hardware, with evidence.
- **S7 — Final review:** the leftovers below are fixed or decided, and the specification's Validation Checklist is filled item by item with evidence.

## Out of scope and budget

Out: voice synthesis (TTS) for Columbina; a RAG (retrieval-augmented generation) study, a real AI that answers about the owner from his documents and cites them, which needs an outside service since the site is a static export; new character clips; a new character model.

Budget: six steps. No byte cap, but every step records the gzip bytes it adds. Sound and music load only after the visitor turns sound on, so the first visit does not pay for them.

## Parts and boundaries

| Part | Responsibility | Owner | Boundary (what it never does) |
| ---- | -------------- | ----- | ----------------------------- |
| Companion panel | Input, answers, the card at the bird | Agent | Answers stay inside the answer policy |
| Constellation overlay | Star buttons and their focus ring | Agent | The drawn stars do not move to fit the buttons |
| Environment authoring | Ume, the right-hand tree, `journey.py` | Agent, owner picks | No placement merges without the owner's pick |
| Sound | Ambience, cues, the control | Agent | Never plays before the visitor turns it on |
| Music | One piece, if lawful | Owner decides | No recording in the repository without a licence |
| Content | Companion corpus, case studies, media | Agent drafts, owner reads | Nothing published that the owner has not read |
| Review | Captures, measurements, the checklist | Agent; owner on the real phone | Evidence only |

## Delivery steps

| Step | What | Issue kind |
| ---- | ---- | ---------- |
| M06.0 | The two phone bugs: typing to Columbina; the star ring off its star (hypothesis: #137 split the drawn place from the button's) | Fix, each with a test |
| M06.1 | The hill: samples of a larger ume under him, the `#constellations` camera closer or turned and the sky moved, together with the right-hand tree moved right; owner picks; build | Samples, then build |
| M06.2 | Sound and cues; the music study | Build; spike |
| M06.3 | Content review; Caféy with new media; the LinkedIn embed study | Review; spike |
| M06.4 | Resilience validation | Review |
| M06.5 | Leftovers and the final review | Fix and review |

M06.0 goes first. M06.1, M06.2 and M06.3 run in parallel; M06.4 and M06.5 come last, since they check the others.

## Decisions and discarded alternatives

- **D1 — M06 closes the prototype (reading A).** The owner's additions read as finish, sound, content and validation. *Discarded:* B, a new section of the journey; nothing asked for one.
- **D2 — Bugs first.** They affect visitors today.
- **D3 — The ume and the right-hand tree are studied together.** Both share the sky over the hill, so one set of samples judges both, at `#katawaredoki`, `#constellations`, the dawn travel and `#horizon`.
- **D4 — Sound as the specification says.** Off by default, no autoplay, a persistent mute and volume, effects and ambience apart where practical.
- **D5 — Music only if lawful.** The study answers first; until then no recording enters the repository. The hypothesis to check is that both the composition and every recording are under copyright, so a public site needs a licence or an official embed.
- **D6 — Media pass through the owner.** The owner names the folders; the agent lists, the owner picks, and nothing private is published.
- **D7 — LinkedIn embeds are a study first.** Cost in privacy, load and the page without scripts.
- **D8 — The music is a free piece, and a link (owner, 2026-12-23).** After the study, the owner first chose a visible YouTube player (#176), then judged that a player on screen spoils the journey. The scene plays Satie's *Gymnopédie No. 1* in a public-domain recording through the sound control, and the panel links to "Merry Christmas Mr. Lawrence" on YouTube in a new tab ([m06-17](../review/m06-17/REVIEW.md)). *Discarded:* the YouTube player, in any of the three places sampled.

## Risks

- **The ume changes cameras that took many rounds** (Katawaredoki, constellations, dawn). Mitigation: samples before any build; each recaptures the touched views on three screens.
- **Sound adds bytes and a control in a crowded header.** Mitigation: lazy load after opt-in; the control's place is sampled.
- **The music may not be lawful to play.** Mitigation: D5; the alternatives are part of the study.
- **No real phone, Safari or Firefox in the agent's tools.** Mitigation: M06.4 asks the owner or a service.

## Leftovers for M06.5

- The tree that covers the frame halfway down the dawn travel; the text over him at 360×640; the phone toolbar's 29 px shift; the domain names missing on the desktop; the scene that jumps behind Columbina's panel while the visitor types, where the keyboard resizes the page (#173, [m06-14](../review/m06-14/REVIEW.md)).
- Old decisions: the résumé PDF's "Mainly backend", #99, the smooth scroll of "Contact" (M05 open point 1), old branches.

## Open questions

- The music's exact title and version ("Mr. Ward's" read as "Mr. Lawrence"; the three-piano version to be confirmed). The [music study](../investigations/music.md) (#177) confirms the piece in JASRAC's database and finds no recording titled "3 Piano Version"; the best match is the 1996 *Version for Piano Trio*, pending the owner's link.
- Which folders hold the new media.

## Derived items

- Epic: #172.
- M06.0: #173 (typing to Columbina), #174 (the star ring).
- M06.1: #175 (samples; the build is a later issue).
- M06.2: #176 (sound), spike #177 (music).
- M06.3: #178 (content review), spike #179 (LinkedIn videos).
- M06.4: #180.
- M06.5: #181.
- Built along the way (owner's requests, 2026-12-23/24): #191, #192 and #196 (the hill and the ume), #197 (the sky's names), #198 (idle hands and the close-up), #199 (project pages), #202 (logos on the Tanabata papers).
- Character polish (owner's request, 2026-12-24), from two reviews kept outside the repository (a Codex agent, and a Gemini agent compared image by image with Kamisato Ayato from Genshin Impact; no HoYoverse image enters the repository and the design stays original, D15 of M05); their findings are in the issues: #213 (own materials for eyes, lips, tie, shirt, jacket) and #206 (how he reads in the site's light, a daytime rim light) first, then #207 (tie, collar and one continuous lapel) and #211 (face and the hair's step), then #208 (deformation), #209 (hands), #210 (fabric and seams; the costliest, UVs or geometry) and #212 (hat, shoes, cuffs).
- After M06, not planned: TTS for Columbina; the RAG study; a graphics study (owner, 2026-12-23): post-processing in three.js (Unity only as the reference of quality, not a port), bark textures for the sakura and the ume, better clouds and shooting stars, and finer motion, light and materials for the character, the sakura and the ume, with Genshin Impact as the visual inspiration. An original style in the genre, as D15 of M05 says: no copied character, textures or shaders. The character spike #109 is its starting point.
