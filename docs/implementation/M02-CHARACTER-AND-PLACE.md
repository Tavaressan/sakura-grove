# Sakura Grove M02 — Character and Place

**Status:** Implemented; see the [M02 review](../review/m02/REVIEW.md).  
**Design baseline:** Design Direction v3, Design System v3, Motion System v3, Prototype Specification v0.3  
**Repository:** `Tavaressan/sakura-grove`  
**Previous milestone:** [M01 — The First Walk](./M01-THE-FIRST-WALK.md)

## 1. Purpose

Replace the M01 character and environment placeholders with the first authored, identity-bearing character and a convincing grove composition. M02 must make the protagonist feel like a person in a place, while preserving the continuous spatial experience and the restrained visual language established in M01.

The character is the primary identity asset. Validate its proportions and silhouette inside the existing scene before committing to fine modeling. Build the environment around the character's scale, camera framing and narrative needs rather than maximizing asset density.

## 2. Visual diagnosis carried into M02

The current M01 capture establishes the composition and palette, but still reads as a blockout:
- the character is assembled from primitive volumes and has no recognizable facial/hair silhouette;
- clothing is represented as simplified colored forms rather than a coherent outfit;
- sakura and tree masses are oversized/simple primitives with limited organic variation;
- foreground, middle ground and distant tree line have insufficient atmospheric separation;
- lighting and horizon read as placeholders;
- the hero copy does not yet have reliable negative space at all relevant viewports.

These are the targets for M02. Do not interpret them as a mandate for photorealism or indiscriminate polygon/detail growth. Preserve the existing broad composition and palette while making shapes, materials, light and depth feel authored and organic.

## 3. Reference pack and visual-fidelity gate

The user's original reference photographs are available to Claude Code in a local, Git-ignored directory. They are production inputs, not repository assets. The directory name/location must be discovered in the local workspace; do not assume it from this plan.

- [Reference audit issue #26](https://github.com/Tavaressan/sakura-grove/issues/26) defines the inspection task and privacy rules.
- The tracked deliverable is [`docs/references/reference-matrix.md`](../references/reference-matrix.md), created after local image inspection.
- The matrix uses stable logical IDs (for example `CHAR-001`, `OUTFIT-001`, `POSE-001`, `ENV-001`) and records visible evidence, intended use, limitations/confidence and linked M02 tasks.
- Original photographs, thumbnails/contact sheets, absolute paths, private filenames and EXIF/GPS metadata must not enter the public repository. Any local ID-to-file mapping remains ignored.
- Claude Code must distinguish direct visual observations from interpretation and uncertainty. Conflicting references must be recorded, not silently reconciled.
- Character blockout and detailed modeling are gated on reviewing the relevant matrix entries. Environment work must use the environment-specific entries.
- Fidelity is evaluated in comparable views: front, side, three-quarter and full-body where the references support them. Do not infer hidden anatomy or details not visible in the photographs.

### Fidelity gate

Before approving the character blockout:
- [ ] Every usable identity, outfit and pose reference has a stable ID in the matrix.
- [ ] The blockout is compared against the relevant references in equivalent views.
- [ ] Head/hair silhouette, face proportions, body proportions and outfit are reviewed separately.
- [ ] Uncertain or unreferenced details are identified as artistic interpretation, not claimed as faithful reconstruction.
- [ ] A turntable or equivalent multi-view review is captured.

Before environment polish:
- [ ] Lake/shore, terrain/elevation, vegetation/tree line and horizon references are mapped separately where the source images support that distinction.
- [ ] The reconstructed spatial relationships are compared against the reference matrix.
- [ ] The scene remains an artistic reconstruction, not a photogrammetry claim.

## 4. Scope

### Included

- Create a stylized likeness of Vitor using the supplied photographs as separate references for identity, outfit and pose.
- Preserve the opening outfit: light hat with dark band, brown blazer, white shirt, dark tie, gray trousers (beige until [#51](https://github.com/Tavaressan/sakura-grove/issues/51)) and black shoes.
- Keep the hat as a separate prop so it can be removed and placed beside the character in the later lying pose.
- Establish a practical humanoid rig and the animation states needed by the current narrative: `Idle`, `Walk`, `LookAtSakura` and `LyingDown`.
- Author the lying pose as a deliberate animation/pose transition, not by merely rotating the standing character. The character ends supine and looking upward; the hat rests visibly beside him on the grass.
- Establish the lake, surrounding tree line, grassy rise, natural ground and open horizon using the supplied environment references.
- Use a hybrid asset strategy: custom character and key environment forms; library vegetation may be used or adapted when it fits the art direction and license.
- Integrate authored assets into the existing Three.js / React Three Fiber scene through GLB.
- Correct the hero composition so the character and sakura frame the scene while the HTML identity/navigation retain readable negative space on desktop and mobile.
- Improve organic silhouettes, material response, lighting and depth without introducing later-chapter features.
- Validate asset loading, animation playback, responsive quality, reduced motion and runtime performance.

### Explicitly excluded

- Tanabata tanzaku and project interactions.
- Dove/rolinha and conversational agent.
- Stars, constellations, tool interactions and lake constellation reflections.
- Full afternoon-to-night transition and production dusk sequence.
- Audio and interaction sound.
- Detailed facial rigging or elaborate facial performance.
- Final production vegetation density or expensive full-scene water reflections.
- Any graphics runtime abstraction, Three.js adapter, engine integration or capability registry in Vetor.

## 5. Art and asset direction

### Character

- Stylized, not photorealistic. The likeness should come from recognizable head/hair silhouette, face proportions, body proportions and the confirmed outfit.
- Validate a low-detail blockout in the live scene before polishing the model.
- Keep the hat detachable/separate.
- Clothing may use integrated or separate meshes where practical; prioritize a clean deformation result and manageable rig.
- Use restrained animation: breathing and small gaze/posture changes for idle; natural walk; a controlled look toward sakura; authored transition to the supine pose.
- Avoid exaggerated acting and unnecessary facial animation.

### Environment

- Reconstruct the supplied place artistically; do not claim photogrammetric accuracy.
- Preserve sakura, varied tree silhouettes, natural undergrowth, a believable path/ground, lake and tree line, grassy rise and open sky.
- Build readable depth planes: foreground vegetation/terrain, middle-ground lake and tree line, distant horizon/sky.
- Keep the scene open enough for the character and HTML content to read. Avoid a closed, generic fantasy forest.
- Use organic variation in scale, silhouette and placement. Avoid a uniform wall of repeated assets.
- Improve lighting/material integration, but do not implement the full Dusk system in this milestone.

## 6. Technical direction

- **Authoring:** Blender for custom modeling, rigging and animation.
- **Runtime:** GLB assets consumed by the existing Three.js / React Three Fiber scene.
- **Boundary:** Sakura Grove owns scene loading, animation control and runtime integration. Do not move rendering responsibilities or graphics abstractions into Vetor.
- **Asset organization:** keep character and environment assets separately addressable; keep the hat separable; document source/license for any library asset.
- **Animation:** use named clips and a small project-local animation controller. Avoid multiple components writing the same rig transforms.
- **Camera:** preserve the existing single camera-transform owner. M02 may tune existing waypoints/framing, but must not introduce a competing camera controller.
- **Performance:** compress GLB/textures where appropriate, use sensible geometry/material reuse, mobile quality variants/LOD where needed, and avoid expensive transparency/shadows. Measure before adding complexity.
- **Resilience:** keep semantic HTML/navigation and the no-WebGL/reduced-motion experience usable. The scene is enhancement, not a gate to essential content.

Suggested asset layout (adapt to repository conventions; do not create empty abstractions):

```text
public/
  models/
    character/
      vitor-character.glb
    environment/
      grove-environment.glb
```

Suggested scene responsibilities (adapt existing structure):

```text
src/components/experience/
  scene/
    Character.tsx
    CharacterAnimation.tsx
    Environment.tsx
```

## 7. Implementation sequence

0. **Reference audit:** Claude Code inspects the ignored local photographs and creates the reference matrix in issue #26. This is a prerequisite for character blockout and environment reconstruction.
1. **Character blockout:** use the matrix IDs to model proportions and outfit silhouette; validate front, side and three-quarter views, then place it in the existing scene and confirm scale/framing.
2. **Character production and rig:** refine stylized likeness and clothing; create humanoid rig; keep hat separate; export a test GLB.
3. **Character animation:** author and validate `Idle`, `Walk`, `LookAtSakura` and `LyingDown`; ensure the hat placement is a separate prop state.
4. **Place blockout:** establish terrain, grassy rise, lake, tree line and horizon with clear foreground/middle/background depth.
5. **Environment art and integration:** improve tree/sakura silhouettes, undergrowth, materials and lighting; integrate assets into R3F and tune hero/profile framing.
6. **Responsive/performance review:** validate desktop/mobile, reduced motion, no-WebGL behavior, asset size/loading and representative-device performance.
7. **Review loop:** capture screenshots and a short walkthrough; classify deviations, fix unintended issues and record deferred decisions.

## 8. Acceptance criteria

### Character

- [ ] Character is a coherent stylized likeness based on the supplied references, not a primitive mannequin.
- [ ] The reference matrix is reviewed and the character passes the visual-fidelity gate using the relevant identity/outfit/pose IDs.
- [ ] Head/hair silhouette, body proportions and facial read are intentional and consistent across front, side and three-quarter views.
- [ ] Opening outfit is preserved: light hat with dark band, brown blazer, white shirt, dark tie, gray trousers (beige until [#51](https://github.com/Tavaressan/sakura-grove/issues/51)) and black shoes.
- [ ] Hat is independently removable/positionable.
- [ ] Rig supports the required body poses without obvious mesh collapse or severe deformation.
- [ ] Named animation clips `Idle`, `Walk`, `LookAtSakura` and `LyingDown` are available and play in the runtime.
- [ ] Lying pose is supine and sky-facing; hat rests visibly beside the character.

### Environment and composition

- [ ] Scene includes a readable lake, surrounding tree line, grassy rise, natural ground and open horizon.
- [ ] Environment blockout and polish are traceable to the environment reference IDs in the reference matrix.
- [ ] Foreground, middle ground and background are visually distinct.
- [ ] Sakura and varied grove silhouettes feel organic rather than repeated primitive placeholders.
- [ ] Materials and lighting integrate the character with the environment.
- [ ] Hero framing preserves negative space for HTML identity/navigation on desktop and mobile.
- [ ] Character remains a clear focal point without overwhelming the hero copy or being swallowed by vegetation.
- [ ] The profile composition can include the character and sakura as intended.

### Runtime, accessibility and performance

- [ ] Character/environment assets load through the existing client-side R3F boundary.
- [ ] Existing single camera-transform owner is preserved.
- [ ] No Vetor graphics adapter/runtime abstraction is introduced.
- [ ] Essential HTML content/navigation remain usable without WebGL and with reduced motion.
- [ ] Mobile uses a deliberately cheaper scene profile while preserving the same narrative.
- [ ] Asset sizes, loading behavior and representative-device performance are recorded; no unsupported performance claims.
- [ ] `npm run validate` passes.

### Review evidence

- [ ] Screenshots cover desktop hero, profile, character close-up and lying-pose composition.
- [ ] Mobile captures cover hero and at least one later waypoint.
- [ ] A short recording demonstrates animation transitions and camera continuity.
- [ ] Deviations are classified as IMPLEMENTED, REINTERPRETED, LOST, UNINTENTIONAL or NEEDS DECISION.
- [ ] Review documents limitations and explicitly deferred M03+ features.

## 9. Risks and decisions

- **Likeness vs. stylization:** prioritize silhouette and proportions before facial detail; avoid drifting into photorealism.
- **Character-first dependency:** validate scale and framing in the scene before environment polish.
- **Rig complexity:** do not overbuild facial controls; body motion and pose readability are the M02 requirement.
- **Environment scope:** create the place's spatial identity, not the complete final world. Keep Tanabata, dove, dusk and constellations out.
- **Asset performance:** profile GLB and texture cost on desktop and mobile; simplify rather than hiding performance problems behind unmeasured assumptions.
- **Visual references:** use the local ignored photo pack through the reference matrix; do not publish source photos, expose private filenames/metadata, or reproduce incidental event infrastructure/crowds.

## 10. Definition of done

M02 is complete when the stylized character, required animation states, hat prop behavior and key lakeside/grove composition are integrated into the existing experience; hero/profile/lying compositions work across desktop and mobile; the application validates; and review evidence records visual results, performance observations, deviations and deferred work.

The next milestone is M03 — Tanabata and Companion.

## Reference workflow

The local photo pack is intentionally excluded from Git. Claude Code must locate it, inspect it, create the tracked logical-ID matrix and keep any private file mapping/contact sheet ignored. See issue #26. Never commit the photographs or bypass ignore rules.
