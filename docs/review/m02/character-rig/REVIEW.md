# M02.2 review: character model and rig

Issue #21. Compared with the [reference matrix](../../../references/reference-matrix.md) by logical ID. The photographs are private: the captures below show only the model.

**Visual fidelity gate: waiting for the owner.** The blockout was approved; this model has not been. The self-assessment below is not an approval.

## Asset

| Item | Value | Blockout |
| --- | --- | --- |
| `public/models/character/vitor-character.glb` | 1,509,024 bytes | 1.22 MB |
| Triangles / vertices | 42,804 / 24,714 | 50,212 triangles |
| Meshes / draw calls | 2 meshes, 6 draw calls | 10 meshes |
| Materials / textures | 5 / 0 | 5 / 0 |
| Bones | 27, four influences per vertex | none |

The extra size is the skin data. Bones, axes, export settings and how to release the hat are in [`assets/blender/character/README.md`](../../../../assets/blender/character/README.md).

## Captures

| File | View | References |
| --- | --- | --- |
| `model-head.png` | With and without the hat: front, right profile, three-quarter | CHAR-001, CHAR-002, OUTFIT-003 |
| `model-body.png` | Front, right profile, three-quarter, back | CHAR-003, OUTFIT-001, -002, -003 |
| `pose-limbs.png` | Raised arm after POSE-001, stride; bent knee and elbow, arms out | POSE-001 (upper body) |
| `pose-head-and-supine.png` | Head turned about 50 degrees; supine, hat on the ground | Supine is interpretation (G-03) |
| `scene-desktop-hero.png`, `scene-hero-closeup.png`, `scene-desktop-profile.png` | Live scene, 1440x900 | OUTFIT-001, CHAR-002 |
| `scene-mobile-hero.png`, `scene-mobile-profile.png`, `scene-mobile-small-hero.png` | Live scene, 390x844 and 375x667 | |
| `scene-bones-and-hat.png` | Live scene, bones moved and hat released by a temporary script | |
| `scene-model-missing.png` | Model returns 404: scene and HTML keep working | |

Scene captures: headless Chromium on a real GPU (AMD, Vulkan) against the static export under `/sakura-grove`. Frame rate and phones were not measured.

## Fidelity self-assessment

| Item | References | Read | Weak points |
| --- | --- | --- | --- |
| Head and hair | CHAR-001, CHAR-002 | Good: fuller top in swept locks, faded sides, works without the hat | The back of the head is smooth and has a faint line where the hair meets the fade; it has no source |
| Face | CHAR-001, CHAR-002 | Better, and the largest change: short nose that widens toward the base, long chin, jaw narrowing from the cheekbones, straight dark brows, fuller lips, relaxed eyes. Reads as neutral and friendly | Still a stylized resemblance, not a portrait. Fine detail disappears at hero distance, where the dark lighting makes it look more serious than in the neutral renders |
| Body | CHAR-003 | Unchanged from the approved blockout | Rest pose is symmetric and stiff until #22 |
| Outfit | OUTFIT-001, -002, -003 | Good: every confirmed item kept; tie knot, gorge and notch of the lapel, trouser creases are new | Trouser folds are subtle; the straw weave is only a tint |
| Rig | POSE-001 | Good: no visible tearing at shoulders, elbows, hips and knees in the test poses; no clothing pokes through | Above about 60 degrees of hip flexion the blazer's front edge follows the thigh stiffly |

The proportions of the face come from one observation that holds in CHAR-001, -002 and -003: from the eyes to the chin, the nose ends at about 40% and the mouth sits at about 58%. It was estimated by eye.

## Notes

- **Specks:** the stray pixels seen in the blockout captures appear only in software rendering (SwiftShader) with multisampling. They are absent on a real GPU and with antialiasing off, and the mesh has no bad normals. They are not a defect of the model.
- **Runtime:** frustum culling is off for the skinned mesh, because three.js measures its bounds only once.
- **Fit for #22:** the supine test needs the body lifted 0.125 m so that the back rests on the ground.

## Interpretation (no direct evidence)

Three-quarter and back views (G-01, G-02), left side mirrored (G-05), exact proportions (G-04), shoes (G-08), eye and skin color, direction of the hair locks, ear detail, hands, and the inside and crease depth of the hat.
