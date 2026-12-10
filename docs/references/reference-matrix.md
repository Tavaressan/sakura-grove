# M02 Reference Matrix

- **Scope:** [M02 — Character and Place](../implementation/M02-CHARACTER-AND-PLACE.md)
- **Produced by:** [#26](https://github.com/Tavaressan/sakura-grove/issues/26)
- **Coverage:** 6 local images inspected, 6 classified, 0 discarded

The photographs are private production inputs and stay out of Git. This file records what they show and how to use it. Contributors with the local pack resolve IDs through the ignored `reference-map.local.md` kept next to the images. Never add images, thumbnails, filenames, local paths or metadata here.

## 1. How to read this matrix

- **`IMG-nn`** is one photograph. **`CHAR-`, `OUTFIT-`, `POSE-` and `ENV-nnn`** are one *use* of a photograph. Cite the use ID in issues and review notes: one photograph can be strong evidence for one use and weak for another.
- **Left/right** are the *subject's* left and right unless "image-left" or "image-right" is written.
- **Confidence:** **High** = clearly visible. **Medium** = visible but affected by light, angle or grading. **Low** = partial or ambiguous.
- **Observation** columns hold only what is visible. Interpretation is in the "use" columns and in sections 5–7, and is labeled.

### Images

| Image | Primary role | Secondary roles | View and framing | Light |
|---|---|---|---|---|
| IMG-01 | Character identity (`CHAR-001`) | `OUTFIT-002`, `POSE-003`, `ENV-001` | Front, hat off; cropped below the knees | Dusk, low and cool; little color grading evident |
| IMG-02 | Outfit (`OUTFIT-001`) | `CHAR-003`, `POSE-002`, `ENV-006` | Front, full body, hat on; wide-angle look | Daylight, strong warm film-style grade, light leak on image-right edge |
| IMG-03 | Pose (`POSE-001`) | `CHAR-002`, `OUTFIT-003`, `ENV-005` | Right profile, waist-up, hat on | Daylight, high contrast, blown-out sky |
| IMG-04 | Environment: terrain (`ENV-003`) | None | First-person view from low on the ground, wide angle | Clear daylight, broken cloud |
| IMG-05 | Environment: sakura and water (`ENV-002`) | None | Eye level, looking through trees | Dusk, very dark midtones |
| IMG-06 | Environment: tree line and sky (`ENV-004`) | None | Tilted up over a blossom thicket | Sunset, silhouettes |

## 2. Character references

### Identity

| ID | Image | Visible content | Usable views | Modeling use | Limitations and confidence | Tasks |
|---|---|---|---|---|---|---|
| CHAR-001 | IMG-01 | Bare head, level gaze, closed mouth, neutral expression. Short dark hair, fuller on top, clipped sides; both ears visible. Oval face, defined jaw, straight dark brows. | Front, head and torso | Front face proportions; hairline and hair volume without hat | Dim, soft light hides facial planes; face is small in frame. Proportions **Medium**, hair shape **High**, color **Low**. | #20, #21 |
| CHAR-002 | IMG-03 | Face and neck seen from the right, eyelids lowered. Nose bridge, lips, chin, jaw angle and ear placement readable. Sides fade very short at the temple and nape; a darker mass at the back of the head sits in hat shadow. | Right profile, head and shoulders | Profile contour, ear placement, neck angle, side fade | Hat hides crown, hairline and most of the forehead. Close viewpoint can exaggerate nose and hat brim. Profile **High**, back of head **Low**. | #20, #21 |
| CHAR-003 | IMG-02 | Entire figure: slim build, narrow waist, long legs. Face close to front, tilted. | Front, full body | Shoulder, torso, arm and leg proportion | Wide-angle and slightly high viewpoint, tilted head and hat make head-to-body ratio unsafe to measure. Build **High**, exact ratios **Low**. | #20, #21 |

### Outfit

| ID | Image | Visible content | Usable views | Modeling use | Limitations and confidence | Tasks |
|---|---|---|---|---|---|---|
| OUTFIT-001 | IMG-02 | Every item at once: cream hat with black band and creased crown; brown notched-lapel blazer ending at the hip, flap pockets, chest pocket; white shirt with cuffs showing past the sleeves; dark textured tie; slim tan trousers ending at the ankle; black shoes with a tapered toe. | Front, full body | Primary outfit silhouette and layering | Grade shifts all hues toward red; corner blur at the feet. Shapes **High**, hues **Low**. | #20, #21 |
| OUTFIT-002 | IMG-01 | Blazer fastened at one visible button, lapels rolling to mid-chest, shirt and dark tie; trousers to below the knee. Hat held by the crown: wide brim, dark band, woven light straw. | Front, shin-up; hat seen off the head | Hat as a separate prop; blazer closed; least-graded color check | Dusk light cools and darkens everything. Hat shape **High**, colors **Medium**. | #20, #21, #22 |
| OUTFIT-003 | IMG-03 | Hat side view: open weave, creased crown, wide brim with a slight upturn. Blazer shoulder, sleeve and lapel roll; shirt collar standing above the blazer collar; shirt cuff on the raised arm. | Right profile, waist-up | Hat profile and tilt, collar stack, shoulder line | Blazer reads near-black; the hat band is not visible (see C-02). Shapes **High**, color **Low**. | #20, #21 |

A small accessory on the left lapel appears in IMG-01 and IMG-02. It is not part of the confirmed outfit; leave it out unless the owner asks for it.

### Pose

| ID | Image | Visible content | Usable views | Animation use | Limitations and confidence | Tasks |
|---|---|---|---|---|---|---|
| POSE-001 | IMG-03 | **Orientation:** profile, torso upright. **Head/gaze:** head about level, eyelids lowered, face toward the blossom at head height. **Limbs:** far (left) arm raised, elbow bent, hand near mouth height, index finger just below the blossom, other fingers curled; near (right) arm hangs. **Support:** not visible. | Right profile, waist-up | Key pose for `LookAtSakura` | Finger-to-blossom contact is unclear. Nothing below the waist is visible. Upper body **High**, lower body **none**. | #22, #24 |
| POSE-002 | IMG-02 | **Orientation:** front. **Head/gaze:** head tilted toward the right shoulder, gaze up and to the subject's left. **Limbs:** arms loose, fingers half-curled, left elbow slightly bent. **Support:** both feet on flat ground, about hip width, toes slightly out. Shoulders slope down to the right. | Front, full body | Relaxed `Idle` offset and gaze shift | Wide angle exaggerates lean; weight distribution cannot be confirmed. Pose **Medium**. | #22 |
| POSE-003 | IMG-01 | **Orientation:** front, upright, shoulders nearly level. **Head/gaze:** straight to camera. **Limbs:** right arm hangs; left hand holds the hat by the crown beside the thigh. **Support:** feet out of frame. | Front, shin-up | Neutral `Idle` base; hat-in-hand key for the start of `LyingDown` | No motion information; feet not visible. Pose **High** for what is in frame. | #22 |

**No photograph shows walking, lying down, sitting up from the ground, or the hat resting on grass.** `Walk` and `LyingDown` are animation interpretation; label them as such in review notes.

## 3. Environment references

| ID | Image | Visible content | Usable views | Reconstruction use | Limitations and confidence | Tasks |
|---|---|---|---|---|---|---|
| ENV-001 | IMG-01 | **Lake and shore.** Foreground: patchy grass with worn bare-earth tracks, then a low rustic log rail and a strip of waterside plants. Middle: calm lake, narrowing between wooded banks, with sky and tree reflections. Background: low wooded far bank, warm point lights with vertical reflections, purple-gray sky. Dark overhanging tree upper image-left; shrubs both sides. | Standing eye level, facing the water | Primary lake, shore, far-bank and water-value reference | The person covers part of the rail and shoreline. No clear daylight water color. Layout **High**, color **Low** for afternoon. | #23, #24 |
| ENV-002 | IMG-05 | **Sakura in front of dark trees, with water beyond.** Foreground: low, small-trunked sakura at both sides, clustered pink blossom on thin bare branches. Middle: tall dark evergreen mass with lichen-pale branches. Background: a pale strip, probably the lake, through a central gap. | Eye level, sakura framing a gap | Depth layering; blossom against dark foliage; small opening to water | Very dark; water extent and shore unreadable. Sakura **High**, water **Low**. | #23 |
| ENV-003 | IMG-04 | **Terrain, rise and horizon.** Foreground: dry short grass in shade, then a band of taller bright grass with a hard shadow edge. Middle: open field falling gently away, faint path from image-right. Background: continuous low tree line and a thin distant horizon near mid-frame. Two tall, open-crowned trees frame the view; drooping narrow-leaf branches hang over the top. | Low first-person view, roughly level | Primary grassy rise, open ground, tree-line height and daylight reference; eye point for the lying chapter | Wide angle flattens the slope; no water in frame. Layout and light **High**, slope angle **Low**. | #23, #24 |
| ENV-004 | IMG-06 | **Tree silhouettes and sky.** Foreground: blossom thicket. Middle: one tall conifer, bare trunk, branches curving up into tufted ends and a rounded open crown; a smaller, denser one beside it; broad flat-topped canopies. Background: layered blue-gray cloud with a bright yellow gap low in the sky. | Tilted up, skyline | Varied tree-line silhouettes and one landmark tree; cloud layering | Ground and true horizon hidden. Silhouettes **High**, distances **Low**. | #23 |
| ENV-005 | IMG-03 | **Sakura close-up.** Rising, forking dark branches, mostly bare; small blossom clusters along the twigs with a few young green and bronze leaves. One branch tip reaches face height. Grass, distant blossoming trees and a dark wooded backdrop behind. | Eye level, near the branches | Branch structure and blossom density for the hero tree; branch height for `LookAtSakura` | Right edge partly blown out and color-shifted. Structure **High**, color **Medium**. | #22, #23, #24 |
| ENV-006 | IMG-02 | **Grove floor.** Straight dark conifer trunks, hanging dry foliage, bare reddish-brown earth with scattered litter, low wooden rail. | Front, standing | Optional ground and trunk texture | Hue is graded; most of the background is incidental and out of scope. **Low** priority. | #23 |

### Lake/shore and terrain/horizon are separate evidence

| Attribute | Use | Do not use |
|---|---|---|
| Water, shoreline, far bank, reflections | ENV-001; ENV-002 as support | ENV-003, ENV-004 (no water visible) |
| Grassy rise, open field, ground falling away, distant horizon | ENV-003 | ENV-001 (near-flat bank; horizon closed by trees) |
| Tree line and silhouettes | ENV-004 for shapes, ENV-003 for height against an open field | ENV-001 except as dusk massing |
| Sakura structure and blossom | ENV-005, then ENV-002 | ENV-004 except as foreground mass |
| Afternoon light (M02) | ENV-003 | ENV-001, ENV-002, ENV-004 (low light; useful for the later dusk chapter) |

Nothing visible shows that these images are one location or when each was taken. No photograph shows the grassy rise *and* the lake together, so placing the rise above the lake is an artistic composition.

## 4. Fidelity checklists

### Character

Head and face
- [ ] Front read matches CHAR-001: oval face, defined jaw, straight dark brows.
- [ ] Right profile matches CHAR-002: nose, lips, chin, jaw angle, ear position.
- [ ] Hair has more volume on top than at the sides, with a short side fade, and works with the hat off (CHAR-001).

Body
- [ ] Slim build, narrow waist and long legs match CHAR-003; numeric ratios are noted as interpretation.

Outfit
- [ ] Silhouette and layering match OUTFIT-001: hip-length blazer, visible white cuffs, ankle-length slim trousers.
- [ ] Hat is a separate mesh with woven light surface, creased crown, wide brim and dark band (OUTFIT-001, -002, -003).
- [ ] Colors follow section 5, not a single photograph.

Pose
- [ ] `LookAtSakura` follows POSE-001 for the upper body; `Idle` stays between POSE-002 and POSE-003.
- [ ] `Walk`, `LyingDown` and the hat on the grass are labeled as interpretation.

Review
- [ ] Front and right-profile captures are compared with references. Left, back and three-quarter captures are checked for consistency only.

### Environment

- [ ] Lake sits behind a near bank and narrows between wooded sides to a low far bank (ENV-001).
- [ ] Grassy rise looks out over ground that falls away to a low tree line and open sky (ENV-003).
- [ ] Foreground, middle ground and background are each readable in value alone.
- [ ] Sakura are open and branching with small clusters and visible sky between them, not solid pink masses (ENV-005, ENV-002).
- [ ] Tree line mixes at least three silhouettes: tufted tall conifer, open spreading crown, rounded dense mass (ENV-004, ENV-003).
- [ ] Ground varies between short grass, tall grass and worn earth (ENV-003, ENV-001).
- [ ] M02 lighting is afternoon (ENV-003); dusk values are not baked into materials.
- [ ] People, tents, plant containers, decorations and utility poles are not reproduced.

## 5. Authority by attribute

| Attribute | Authoritative | Support |
|---|---|---|
| Face, front; hair without hat | CHAR-001 | CHAR-003 |
| Face, profile; side fade | CHAR-002 | None |
| Body build | CHAR-003 | CHAR-001 |
| Outfit shapes and layering | OUTFIT-001 | OUTFIT-002, OUTFIT-003 |
| Outfit colors | M02 plan wording, checked against OUTFIT-001 and OUTFIT-002 together | None |
| Hat shape | OUTFIT-003 (side), OUTFIT-002 (top and band) | OUTFIT-001 |
| `LookAtSakura` | POSE-001 | ENV-005 |
| Idle stance | POSE-003 | POSE-002 |
| Lake and shore | ENV-001 | ENV-002 |
| Rise, ground, horizon, daylight | ENV-003 | None |
| Tree silhouettes | ENV-004 | ENV-003 |
| Sakura | ENV-005 | ENV-002 |

## 6. Conflicts

The outfit in the M02 plan is confirmed: each item (light hat with dark band, brown blazer, white shirt, dark tie, beige trousers, black shoes) is visible in at least one photograph, and OUTFIT-001 shows them all. The photographs disagree on these points:

| # | Conflict | Recommendation |
|---|---|---|
| C-01 | **Outfit color.** The blazer reads reddish brown (IMG-02), charcoal brown (IMG-01) and near-black (IMG-03). Trousers read tan (IMG-02) and olive-khaki (IMG-01). | Use a neutral dark brown and beige per the plan. Do not color-pick from one photograph. **Owner to confirm the blazer's real color.** |
| C-02 | **Hat band.** Black band in IMG-01 and IMG-02, not visible in IMG-03, where the near brim may cover it. | Keep the dark band. Treat IMG-03 as occluded. |
| C-03 | **Blazer buttons.** Three visible in IMG-02, where open or closed is unclear; one visible and fastened in IMG-01. | Model three and fasten one; low visual impact at scene scale. |
| C-04 | **Blossom side.** In POSE-001 the blossom is *in front of* the face at head height. In the current profile waypoint the canopy is *behind* the character and well above head height. | #24 should place a low branch in front of the character or change the facing. `LookAtSakura` cannot match POSE-001 otherwise. |
| C-05 | **Lying view.** The design asks for a supine, sky-facing pose. ENV-003 is a low, roughly *level* view with no body pose. | Use ENV-003 for place and eye height only. Supine remains the design decision. |
| C-06 | **Time of day.** The lake appears only at dusk; the rise only in daylight. | Build M02 in ENV-003 daylight, take layout from ENV-001, and record lake color as interpretation. |
| C-07 | **Rise and lake.** Never seen together, possibly different places. | Combine them deliberately. **Owner to confirm the rise should overlook the lake.** |
| C-08 | **Sakura density.** Photographs show sparse blossom on bare branches; the M01 placeholder uses full rounded canopies. | Follow the photographs' structure. Fuller bloom is a stylization choice to record in #23. |

**Owner decision, 2026-12-10 ([#51](https://github.com/Tavaressan/sakura-grove/issues/51)):** the trousers are now gray, and straight rather than slim. The photographs still show what they show; where this document says beige, tan or slim, the decision wins.

## 7. Missing references

None of these blocks M02. Highest value first:

| # | Missing view | Why it helps | Without it |
|---|---|---|---|
| G-01 | Three-quarter head and body, even light | #20 and #21 require a three-quarter review | Three-quarter is inferred from front and right profile |
| G-02 | Back view of head and blazer | Hair at the back, blazer vents, hat from behind | Back is interpretation |
| G-03 | Lying on the back, from the side and from above, hat on the grass | Key pose for `LyingDown` in #22 | Pose and hat placement are interpretation |
| G-04 | Full body in neutral daylight, camera at chest height, arms slightly away | Reliable proportions and colors | Proportions stay Medium/Low |
| G-05 | Left profile | Asymmetry check | Mirror the right profile |
| G-06 | Short walking clip, side view | Stride and arm swing for `Walk` | Generic restrained walk |
| G-07 | Lake in afternoon light, and the rise with the lake in frame | Water color; resolves C-06 and C-07 | Artistic composition |
| G-08 | Shoe close-up, side view | IMG-02 does not show whether the black at the ankle is sock or shoe | Plain low-cut black shoe |

## 8. Guide by task

| Task | Read first | Also relevant |
|---|---|---|
| #20 Character blockout | CHAR-001, CHAR-002, CHAR-003, OUTFIT-001, OUTFIT-002, OUTFIT-003 | Section 4 (Character), C-01 to C-03, G-01, G-04 |
| #21 Modeling and rig | CHAR-001, CHAR-002, CHAR-003, OUTFIT-001, OUTFIT-002, OUTFIT-003 | Section 5, C-01 to C-03, G-01, G-02, G-05, G-08 |
| #22 Animation | POSE-001, POSE-002, POSE-003 | OUTFIT-002 (hat prop), ENV-005, C-04, C-05, G-03, G-06 |
| #23 Environment | ENV-001, ENV-002, ENV-003, ENV-004, ENV-005 | ENV-006 (optional), sections 3 and 4 (Environment), C-06 to C-08, G-07 |
| #24 Integration and framing | POSE-001, ENV-001, ENV-003, ENV-005 | C-04, C-05, C-07 |
