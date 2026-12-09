# M02.1 review: character blockout

Issue #20. Compared with the [reference matrix](../../../references/reference-matrix.md) by logical ID. The photographs are private: the captures below show only the model.

**Visual fidelity gate: approved by the owner on 2026-12-09, for the blockout only.** The self-assessment below is not an approval.

## Asset

| Item | Value |
| --- | --- |
| Model | `public/models/character/vitor-character.glb`, 1.22 MB, 50,212 triangles, no textures, no rig (temporary) |
| Source | `assets/blender/character/build_character.py` (Blender 5.3, deterministic shapes; rebuild command in its header). There is no `.blend` |
| Nodes | `Character` > `Head`, `Face`, `Hair`, `Hands`, `Hat`, `Blazer`, `Shirt`, `Tie`, `Trousers`, `Shoes` |
| Hat | Separate node, origin at the center of the head opening; the hair underneath is complete |
| Scale | Meters, origin between the feet; 1.75 m to the skull, about 1.80 m with the hat |
| Color | Albedo times ambient occlusion in vertex colors. To recolor, edit the palette at the top of the script |

## Captures

| File | View | References |
| --- | --- | --- |
| `model-body.png` | Front, right profile, three-quarter, back | CHAR-003, OUTFIT-001, -002, -003 |
| `model-head.png` | Same head with and without the hat: front, right profile, three-quarter | CHAR-001, CHAR-002, OUTFIT-003 |
| `scene-desktop-hero.png`, `scene-hero-closeup.png` | Hero, 1440x900 (close-up is a 2x crop) | OUTFIT-001 |
| `scene-desktop-grove.png`, `scene-desktop-profile.png` | Later waypoints, 1440x900 | CHAR-002 (profile) |
| `scene-mobile-hero.png`, `scene-mobile-small-hero.png` | 390x844, 375x667 | |
| `scene-mobile-grove.png`, `scene-mobile-profile.png` | 390x844 | |
| `scene-tablet-hero.png` | 820x1180 | |
| `scene-model-missing.png` | Model returns 404: scene and HTML keep working | |

Headless Chromium with SwiftShader against the static export. Frame rate and real devices were not measured.

## Fidelity self-assessment

| Item | References | Read | Weak points |
| --- | --- | --- | --- |
| Head and hair silhouette | CHAR-001, CHAR-002 | Good: fuller dark top, short faded sides, hat clears the hair | Hair is one sculpted mass. No source for the back of the head |
| Face | CHAR-001, CHAR-002 | Partial: straight dark brows, dark eyes, oval face, defined jaw, profile with nose, lips and chin. Reads as a stylized person, not yet as an unmistakable likeness | Expression is neutral and a little stern; nose bridge is column-like from the front; ears are simplified; the face may read slightly long. Main work for #21 |
| Body | CHAR-003 | Good: slim build, narrow waist, long legs | Symmetric and stiff, kept neutral for the rig. Head-to-body ratio (about 1:7) is interpretation: the matrix calls it unsafe to measure |
| Outfit | OUTFIT-001, -002, -003 | Good: every confirmed item is recognizable from front, profile and three-quarter | Tie knot and lapel notch are coarse; trousers have few folds; the straw weave is only a tint |

## Decisions

- **C-01:** blazer in neutral dark brown, by owner decision. The scene's warm light makes it redder than in the neutral model renders; the material is not corrected for that because lighting is still a placeholder (#23, #24).
- **C-02:** dark hat band kept. **C-03:** three buttons, the middle one fastened. The lapel accessory is left out.
- **Hero framing:** the arrival waypoint now puts the character right of the copy. Below an aspect ratio of 1.4 there is no room beside the copy, so the same waypoint looks lower and the character stands above it. `JourneyCamera` is still the only camera writer.
- **Profile framing:** unchanged from M01, so the character is small there. C-04 and the final composition belong to #24.
- **Loading:** the scene appears without waiting for the model; if it fails, the scene continues without a character.

## Interpretation (no direct evidence)

Three-quarter and back views (G-01, G-02), left side mirrored (G-05), exact proportions (G-04), shoe shape (G-08), eye and skin color, hands, and the head opening and crease depth of the hat.

## Known limitations

- A few single-pixel specks show on the character in software rendering, probably from sub-pixel triangles. Check on a real GPU; the retopology in #21 should remove them.
- The mobile profile loads the same GLB. Compression and a lighter variant are for #21 and #24.
- On a 375x667 screen the shoes end just above the hero copy, with little margin.
