# M04.1 review: meshopt models and resampled character animation

Issue #76, blueprint milestone 1 (D2, D17). Run on 2026-12-15 against `main` at `da18bef`.

## Result

The four runtime GLBs are meshopt-compressed (`EXT_meshopt_compression`) and the scene decodes them with three's `MeshoptDecoder`. The character's animation is resampled by glTF-Transform's `resample()`, which drops keyframes within its default tolerance. The models served on the opening (environment and character) go from 2,470,024 to 1,038,770 gzip bytes (−58%). All four models go from 2,953,712 to 1,314,579 (−55%).

Position is **not** quantized, unlike the default of `gltf-transform meshopt`. The first draft of this change used that default. glTF-Transform 4.5.1 dequantizes positions by rewriting the transform of every mesh's parent node, with either quantization volume (`transformMeshParents` in `packages/functions/src/quantize.ts`). The scene reads those nodes and their local geometry:

- the papers swing around their node and place their links from `geometry.boundingBox`;
- the hat is a node of its own;
- the sky's vertices are in local space.

The draft moved the Wishes caption on the phone (20.96% of pixels changed) and would have moved the papers' pivot. Excluding POSITION keeps every node transform as exported: 0 of 35, 0 of 58 and 0 of 9 nodes changed in the environment, the character and the Tanabata. The bird has 1 of 44 changed, a −0.00001 rotation on the leaf bone `ToesAEnd_R` rounded to 0. The cost is about 4% more gzip bytes in all (1,314,579 instead of 1,264,382). The opening pair stays the same (1,038,770 instead of 1,032,636).

## Bytes

`stat -c%s` and `gzip -c | wc -c` (gzip 1.15, default level) on each file:

| Model | Before raw | Before gzip | After raw | After gzip |
|---|---:|---:|---:|---:|
| `grove-environment.glb` (tree D) | 2,419,696 | 1,435,970 | 991,364 | 719,277 |
| `vitor-character.glb` | 2,226,576 | 1,034,054 | 492,652 | 319,493 |
| `tanabata.glb` | 355,832 | 216,921 | 137,028 | 98,692 |
| `bird.glb` | 416,036 | 266,767 | 199,260 | 177,117 |

Not included in these totals: the decoder (`three/examples/jsm/libs/meshopt_decoder.module.js`) is 7,719 gzip bytes as a source file.

## Structure kept

Read back with glTF-Transform 4.5.1 after decoding:

- The character keeps its 55-joint skin and four clips: Idle (49 channels), Walk (48), LookAtSakura (33) and LyingDown (53).
- The bird keeps its 42-joint skin and `Glance` (4 channels).
- `EXT_mesh_gpu_instancing` remains on the environment and the Tanabata.

## Five views

Chromium 159 with Playwright, reduced motion, the static export of `main` and of this branch served side by side, each view opened by its anchor once the scene reported `data-ready`. Values are mean absolute RGB differences on a 0–255 scale. They were measured on the whole page, and on the 3D scene alone with every other element hidden. In the control, two captures of `main` were identical (0.000% in every view).

| View | Size | Page mean | Page px > 8 | Scene mean | Scene max | Scene px > 8 |
|---|---|---|---:|---|---|---:|
| arrival | 1440×900 | 0.164, 0.157, 0.247 | 0.017% | 0.206, 0.191, 0.305 | 56, 52, 52 | 0.017% |
| grove | 1440×900 | 0.207, 0.194, 0.308 | 0.014% | 0.222, 0.204, 0.319 | 60, 57, 55 | 0.014% |
| profile | 1440×900 | 0.287, 0.280, 0.367 | 0.165% | 0.302, 0.293, 0.379 | 158, 143, 146 | 0.165% |
| wishes | 1440×900 | 0.106, 0.085, 0.101 | 0.000% | 0.115, 0.094, 0.106 | 9, 6, 7 | 0.000% |
| companion | 1440×900 | 0.100, 0.093, 0.105 | 0.001% | 0.107, 0.101, 0.111 | 59, 87, 97 | 0.001% |
| arrival | 390×844 | 0.105, 0.117, 0.172 | 0.019% | 0.170, 0.184, 0.275 | 78, 71, 80 | 0.019% |
| grove | 390×844 | 0.159, 0.159, 0.264 | 0.014% | 0.188, 0.172, 0.272 | 53, 53, 49 | 0.014% |
| profile | 390×844 | 0.239, 0.209, 0.336 | 0.173% | 0.258, 0.224, 0.348 | 110, 104, 101 | 0.173% |
| wishes | 390×844 | 0.080, 0.080, 0.114 | 0.000% | 0.117, 0.105, 0.138 | 6, 4, 4 | 0.000% |
| companion | 390×844 | 0.065, 0.064, 0.063 | 0.001% | 0.092, 0.082, 0.075 | 57, 43, 51 | 0.001% |

The largest differences, in the profile view, are on the character's outline, his raised hand and the edge of his shadow. They come from the resampling tolerance and the 8-bit skin weights, and are not visible side by side.

Main on the left, this branch on the right:

- Desktop: [arrival](arrival-desktop.jpg), [grove](grove-desktop.jpg), [profile](profile-desktop.jpg), [wishes](wishes-desktop.jpg), [companion](companion-desktop.jpg)
- Phone: [arrival](arrival-phone.jpg), [grove](grove-phone.jpg), [profile](profile-phone.jpg), [wishes](wishes-phone.jpg), [companion](companion-phone.jpg)

## Opening time on the real phone

Measured by the owner on 2026-12-18:

- Device: Galaxy A56, Brave, 4G, cold cache.
- Result: the opening took **under 3 s**, as reported by the owner, and scrolling was smooth. No exact figure, number of runs or range was taken, so the planned median of 3 runs was not recorded.
- D17: the owner decided on 2026-12-18 **not** to set an opening-time limit. D17 records this measurement only ([blueprint](../../blueprints/m04-katawaredoki.md)). The criterion of #76 that asked for a limit is met by that decision: no limit is set, by choice.

The [M04 review](../m04/REVIEW.md#download-and-opening-time) sets the gzip bytes of every model next to this figure (D16).

## Reproduce

- `npm run models:optimize` rebuilds `public/models/` from `assets/source-models/`. Two runs give identical bytes.
- The Blender build scripts now export to `assets/source-models/`. The bird keeps its CC BY-NC-SA 4.0 `LICENSE.md` beside both copies.
