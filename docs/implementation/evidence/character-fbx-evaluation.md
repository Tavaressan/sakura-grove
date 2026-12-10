# Evaluation: "Man in Suit" as the protagonist

- **Issue:** [#47](https://github.com/Tavaressan/sakura-grove/issues/47)
- **Date:** 2026-12-10
- **Status:** evaluation only. Nothing was replaced; the current character and the scene are unchanged. The decision is the owner's.

## 1. Verdict

**Reject** as a replacement for the current character. Confidence: **high** on the technical and outfit findings, **medium** on style, which is the owner's taste.

1. **It is not Vitor.** It is a generic man: none of the identity cues in the [reference matrix](../../references/reference-matrix.md) are in it (face, short side fade, hat, outfit). Getting there means remaking the head and most of the outfit.
2. **It does not raise quality.** It has 3,620 triangles against 44,092, flat colors, no textures and no shading detail. Up close it is cleaner and more cartoon-like, not more detailed.
3. **It starts without a rig, clips or eyelids.** A rig is feasible (section 5) but is work the current character already has done.

Animation, scale, license and performance are **not** reasons to reject it: all four turned out fine or fixable. The verdict would change if the owner prefers this cartoon style over likeness; the path would then be **adapt**, with the work listed in section 4.

How to read this file: "measured" comes from a tool, "judgment" is a visual opinion, and section 8 lists what is unknown.

## 2. Files and license

| | |
|---|---|
| Downloaded file | `docs/models/man-in-suit.zip`, untracked, 476,081 bytes, SHA-256 `07a6c546...5ef6182` |
| Model inside it | `source/Man_In_Suit.zip` > `Man_In_Suit.fbx`, 209,920 bytes, FBX 7.2 binary, exported by 3ds Max 2020 |
| Textures inside it | `floor_color.png` and `floor_opacity.png` only: the display floor, not the man |
| Source | [Man In Suit](https://sketchfab.com/3d-models/man-in-suit-7668c90721144544b3a929edf9eeac9c), by [jetsu](https://sketchfab.com/jetsu), published 2020-07-05 |
| License | **CC BY 4.0**. Sketchfab: "Author must be credited. Commercial use is allowed." |

The license was read on 2026-12-10 from the public model page and the public Sketchfab API, without signing in; both agree. The download itself contains no license file.

CC BY 4.0 permits publishing the model in the portfolio and modifying it, under these obligations: credit the author, link the license, say what was changed, and do not suggest endorsement. If it were ever used, this credit would be enough:

> "[Man In Suit](https://sketchfab.com/3d-models/man-in-suit-7668c90721144544b3a929edf9eeac9c)" by [jetsu](https://sketchfab.com/jetsu), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Modified.

One provenance note: the FBX metadata records a source folder named after a studio ("GDR Studio"), which is not the uploader's name. This may mean nothing, but it was not resolved.

## 3. Measured: model

| | Candidate | Current character |
|---|---|---|
| Triangles | 3,620 | 44,092 (body 39,184, hat 4,908) |
| Vertices (in Blender) | 1,862 | 25,397 |
| Objects | One mesh, plus a floor to discard | Skinned body, separate hat |
| Material slots (draw calls per pass) | 15 | 6 |
| Textures | None | None |
| Color | One flat color per material | Vertex colors with baked occlusion |
| Skeleton | **None** | 29 bones |
| Animation clips | **None** | 4 |
| Height | 1.78 m | 1.77 m, 1.80 m with the hat |
| GLB | 138 KB static; 577 KB with the test rig and clips | 1,942 KB |

- **Scale and orientation:** authored in centimeters with Z up. Blender imports it at the right size, feet at zero, facing the same way as the project's character. No correction needed.
- **Hierarchy:** two meshes at the root (`man_in_suit`, `floor`), no parents, no empties.
- **Topology:** all triangles. 1,564 of the vertices form one closed, connected surface: skin, hair, blazer, shirt, tie, trousers and shoes are welded together. Buttons, eyes and eyebrows are separate. So the blazer is not a layer over the trousers, and no garment can be swapped on its own.
- **Joints:** about three vertex rings at the knee and one at the elbow. It is enough for restrained poses, but bends are angular.
- **Symmetry:** 1,776 of 1,862 vertices mirror within 1 mm.
- **UVs:** one channel, going outside the 0-1 range (up to 1.78). Nothing uses it.
- **Pose:** arms hanging, like the current character. Not a T-pose.

## 4. Comparison

### Outfit

| Approved item | Candidate | Work needed |
|---|---|---|
| Light hat, dark band | **Missing** | Model or reuse a hat. The current one would cut into the hair: the hair is about 0.18 m wide where the hat opening is about 0.17 m (measured, not rendered) |
| Brown blazer | Navy blazer | Recolor. Cut and flap pockets are compatible; two of its buttons sit on the open front edges |
| White shirt | Present, with visible cuffs | None |
| Dark tie | Purple, down to the belt | Recolor; the tip shows below the fastened button |
| Beige trousers | Navy, **same material as the blazer** | Split the material at the hem, then recolor |
| Black shoes | Dark brown | Recolor |
| (not in the outfit) | Brown belt with a visible buckle | Remove or hide |

The colors are easy. The hat is the real gap, because `LyingDown` depends on taking it off.

### Appearance (judgment)

| | Candidate | Current character | References |
|---|---|---|---|
| Face | Generic; large round eyes, thick brows, strong jaw, half smile | Oval face, straight brows, neutral mouth | Current is closer (CHAR-001, CHAR-002) |
| Hair | Full brown volume, sideburns | Dark, short side fade | Current is closer |
| Build | Broad shoulders, V-shaped torso | Slim | Current is closer (CHAR-003) |
| Age | Adult, around 30 | Young adult | Current is closer |
| Silhouette from behind (opening view) | Dark suit, no hat: any office worker | Hat, brown over beige: reads at once | Current is closer (OUTFIT-001) |
| Style | Polished low-poly cartoon with facets | Smooth, softer, semi-stylized | Both fit "stylized"; the candidate's facets suit the low-poly trees |
| What it does better | Expressive face at a distance, better neck and shoulder slope, natural hands | | |

The last row is useful: if the owner finds the current character stiff, those proportions are worth studying for a pass on the **current** model.

## 5. Motion: demonstrated

The FBX has nothing to reuse. The test rebuilt the project's own rig (`assets/blender/character/rig.py`) on the candidate's joints, used Blender's automatic weights (all 1,862 vertices got weights), and ran the project's own `animation.py`, which recomputes the poses for the new joints. All four clips were exported to GLB, loaded by the app's `GLTFLoader` and `CharacterAnimator`, and rendered.

| State | Result | What was seen | Still missing |
|---|---|---|---|
| `Idle` | Can be retargeted | Clean at both times rendered | No blink: the model has no eyelids |
| `Walk` | Can be retargeted | Clean stride at four phases | Foot sliding not measured |
| `LookAtSakura` | Can be retargeted | Arm and index finger reach the blossom, as today | No lowered eyelids (POSE-001 asks for them); the elbow is angular |
| `LyingDown` | Can be retargeted, **with custom work** | Crouch, sit and supine pose all hold | There is no hat: the hand removes and lays down nothing. The welded blazer folds at the seat instead of hanging |

None is infeasible. The weights are automatic, so hand tuning would improve them, but it would not add the missing rings, eyelids or hat.

## 6. GLB in the live scene

Tested on a temporary page with the real environment, lights, loader and animator, in a production build at 1280x720. The page was removed afterwards and no model file entered Git.

- **Import works** and the colors survive, **after one fix**. The FBX leaves a reflection value that Blender reads as `Metallic = 1.0` on every material. Exported as is, the man is almost black in our scene, which has no environment map. Setting it to 0 solves it.
- **Scale and position:** it stands in the current character's place with no adjustment.
- **Cost of swapping it in,** shadow pass included:

| | Current | Candidate |
|---|---|---|
| Draw calls in the frame | 38 | 56 |
| Triangles in the frame | 446,221 | 365,277 |
| Download (character only) | 1,942 KB | 577 KB |

It would save 1.4 MB of download and add 18 draw calls; merging its 15 flat materials into vertex colors would remove most of those. Both versions held 60 fps on the test machine, which is the display cap, so this says nothing about phones.

## 7. Evidence and method

Images are kept locally and not committed, following the issue:

| File | Shows |
|---|---|
| `01-body-*`, `02-head-*` | Front, three-quarter, side and back; candidate above, current below |
| `03-wireframe` | Topology |
| `04-clips-*`, `05-clips-*`, `06-deformation-*` | The four states on both characters, and close-ups |
| `07-turntable` | Candidate, 360 degrees |
| `r3f-arrival-*`, `r3f-profile-*` | Opening and profile views with each character in place |
| `r3f-front-side`, `r3f-close-side`, `r3f-side-walk`, `r3f-side-lie` | Both side by side in the scene |
| `r3f-front-naive-metallic` | The black import described in section 6 |

Tools: Blender 5.3.0 in background mode, three.js 0.187, React Three Fiber 9.8.2, headless Chromium on a real GPU. Nothing was installed.

## 8. Not verified

- Phones, other browsers, loading over a slow network and frame rate above the 60 fps cap.
- Clips were checked at sampled frames, not watched in real time, and transitions between states were not tested.
- A hat on the candidate, or the recolored outfit: not mocked up, so the design would not be altered to make the candidate appear to fit.
- The origin of the model beyond what Sketchfab states (section 2).

## 9. If the owner decides to adapt it anyway

Keep `public/models/character/vitor-character.glb` and its sources in place, and load the candidate from a different file, until it passes animation, framing, reduced-motion and no-WebGL fallback, and performance checks. Publish the CC BY credit together with the model.
