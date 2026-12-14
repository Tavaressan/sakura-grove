Recommendation: adopt D as **D-own**: the preset's skeleton generated at 6 m, wood at the lowest resolution, and **our own flower** (60 triangles, Tanabata colors) instanced where Sapling puts its flowers. The owner chose this flower on 2026-12-14. Turn the tree 250° and move its foot 17 cm, so its trunk carries the Tanabata branch we already have.
The papers, Columbina, the bird and the `#wishes` and `#companion` cameras stay as they are; no new camera positions are needed.
The gesture twig (the one the character points at) now grows from a limb of D; its tip stays where it was. The owner accepted the license of the generated tree on 2026-12-14. The ground under the moved foot is level; it was checked too.
The tree costs about +0.85 MB raw (+0.5 MB gzip) in the environment GLB and about +1 ms per frame on the test machine. A real phone has not been tested.
Our flower costs the same as Sapling's (D1): same bytes, same frame time. D2 and D3 use a lighter flower that saves no frame time and looks broken up close.

Issue: #71. Data and pictures: `sapling-tree-d/`. Nothing in `src/` or `public/models/` was changed.

## Method
- Blender 5.3.0, Sapling Tree Gen 1.3.0, Hill Cherry preset, seed 0, in background mode (`--background --factory-startup`). Generation is deterministic: two runs gave the same mesh.
- The add-on was enabled only in a throwaway profile (`BLENDER_USER_RESOURCES` pointing to a temporary folder), as in #53. The owner's Blender was not touched.
- `build_d.py` builds each variant in scene space: meters, +Y up, nodes `Sakura_Hero_Wood` and `Sakura_Hero_Blossoms`. It reuses `build_grove.py` (`Mesh`, `material`, `to_blender`, `add_instancing`).
- `test-page.html` loads the published `grove-environment.glb`, the character, `tanabata.glb` and the bird under the scene's lights, haze, shadow and camera waypoints. It hides `Sakura_Hero_*` (and `Sakura_LowBranch_*` unless `lowbranch=1`) and adds a candidate. Before measuring, it was checked against the site: the opening view of the current tree matched.
- The test page is served from a folder holding it as `index.html`, with links `three` → `node_modules/three`, `models` → `public/models` and `cand` → the built GLBs.
- Measurements: Chromium with DevTools, AMD Renoir integrated GPU, 1280×800, dpr 1. Frame time is the median of 200 frames, each rendered and read back, taken twice. "Mobile" is `quality.ts`'s mobile thinning on that same GPU: **not a phone**.
- `skeleton.py` exports the tree's curves; `place.py` scores each yaw (rotation about the vertical) against the Tanabata branch, the gesture twig and the character.

## Variants
| Variant | Wood | Flowers | Tree triangles | GLB raw / gzip | Opening, desktop: scene T / calls / frame ms | Opening, mobile profile: T / calls / ms |
|---|---|---|---:|---:|---:|---:|
| A, today's tree (with low branch) | — | squares | ≈ 41,000 | ≈ 177 KB, inside the environment GLB¹ | 454,225 / 40 / 3.2–3.3 | 141,889 / 26 / 1.9 |
| D stock, flat bark | `resU` 4, `bevelRes` 1 | merged, as made | 448,942 | 16.4 MB / 8.9 MB | 1,269,489 / 36 / 4.6 | — |
| **D1** | `resU` 1, `bevelRes` 0 | Sapling's flower ×5,327, instanced | 296,782 | 1.02 MB / 650 KB | 965,169 / 36 / 4.3 | 258,233 / 24 / 2.6–2.7 |
| D2 | same | Sapling's flower decimated to 15 triangles, instanced | 110,337 | 1.02 MB / 652 KB | 592,329 / 37 / 4.4–4.7 | 183,648 / 24 / 2.4 |
| D3 | same | as D2, Tanabata colors (pink heart, pale edge) | 110,337 | 1.02 MB / 652 KB | as D2 | as D2 |
| **D-own** (chosen) | same | our flower, 60 triangles, Tanabata colors, ×5,327 instanced | 350,052 | 1.02 MB / 651 KB | 1,071,709 / 36 / 4.4 | 279,543 / 24 / 2.5 |

¹ `Sakura_Hero_*` and `Sakura_LowBranch_*` mesh bytes, from `leaner-background.md`. The D runs were measured without the Tanabata branch and the low branch, like A's.

- **Size:** generate at 6 m (`scale` 6, `scaleV` 6 × 3/13), not by scaling down the 13 m tree. The skeleton is the preset's (within 0.0001 of the height), and the flowers keep their real 12.7 cm; scaled down they would be 5.9 cm.
- **Wood:** `resU` and `bevelRes` thin the tubes without moving the skeleton. Wood triangles: 182,592 at stock; 91,296 with `resU` 2; 45,648 with `resU` 1; **30,432** with `resU` 1 and `bevelRes` 0 (−83%). Changing `curveRes` gives another tree. `minRadius` changes nothing.
- **Flowers:** the 5,327 flowers are copies of one 46-vertex, 50-triangle flower. A Kabsch fit (best rotation and scale against the first flower) recovers each one with zero error, so instancing is exact.
- **Bark:** the add-on's pictures (`cherry.jpg`, `cherry_normal.jpg`, origin not stated) are not used. The wood has one flat vertex color, `#5a4540` ±8%; the implementation should use `SAKURA_BARK` (`#57423e`).
- **Frame time barely follows triangles.** D2 draws 38% fewer triangles than D1 for the same time. A hypothesis, not profiled: the cost is in pixels (thin branches and flowers overlapping, and the shadow pass), not in vertices. So D2 buys nothing that shows and costs looks.
- **Bytes:** the instances (position, rotation, scale and tint per flower) and the 30k-triangle wood dominate, so D1 and D2 weigh the same. Meshopt (#65) was not tried on them.

**Opening view (`#arrival`).** Top row, left to right: A (today's tree), D stock, D1. Bottom row: D2, D3. Each picture is captioned.

![Opening view, five variants](sapling-tree-d/variants-arrival.jpg)

**Profile view (`#profile`).** Same order.

![Profile view, five variants](sapling-tree-d/variants-profile.jpg)

**The whole tree, seen from the path.** Same order.

![The whole tree, five variants](sapling-tree-d/variants-front.jpg)

At this distance D stock, D1, D2 and D3 cannot be told apart. The difference is in the close-up:

**Flowers up close.** Top row, left to right: A (today's tree), D stock, D1. Bottom row: D2, D3. Each picture is captioned.

![Flowers up close, five variants](sapling-tree-d/flowers-close.jpg)

D2's 15-triangle flower breaks into shards. D3 is D2's flower with a pink heart: a little warmer, but just as broken up. Sapling's whole flower (D1) in Tanabata colors was not rendered. Under the scene's light Sapling's pink reads as a pale grey-pink, much softer than today's flowers. Our Tanabata flower (`build_tanabata.flower`, about 106 triangles) over the whole crown would be 565k triangles: keep it for the Tanabata branch, as today.

### Our flower (chosen)
`own_flower()` in `build_d.py` is a lighter version of `build_tanabata.flower`: five notched, cupped petals, a pink heart fading to a pale edge, 60 triangles. It has no stamens and no calyx. It takes the place of Sapling's flower in each of the 5,327 positions, with the same rotation and scale. Measured in the same session as D1: 4.3–4.4 ms against 4.4 ms on desktop, 2.5–2.6 ms against 2.5 ms in the mobile profile.

**Up close.** Top row, left to right: A (today's tree), D1 (Sapling's flower), our flower, all on a hanging limb near the path. Bottom row: D1 and our flower in the close-up used above. Each picture is captioned.

![Our flower up close, against today's tree and D1](sapling-tree-d/own-flower-close.jpg)

**In the scene,** turned 250°, with the Tanabata branch. Top row: opening view with D1, then with our flower. Bottom row: profile view, same order.

![Our flower in the opening and profile views](sapling-tree-d/own-flower-scene.jpg)

The flowers read pinker and warmer than D1's, closer to the Tanabata branch. Petals seen from behind turn tan, as D stock's do. The petal normals and the back color can be adjusted in the implementation.

## Placement: papers, Columbina and the gesture
**A simpler path than the issue expected.** The issue planned to choose new limbs of D for the papers and Columbina, with new cameras. Instead, the existing Tanabata branch can be grafted onto D's trunk:
- Move D's foot so that its trunk axis, at 1.72 m, passes through the branch's root (`SAKURA + (0.2, 1.72, −0.06)`).
- Choose the yaw at which no limb of D crosses the branch, the character or the views.

| Yaw | Foot (x, z) | Nearest D limb to the Tanabata branch | Gesture twig root to D | Nearest D limb to the character (below 1.95 m) | Views |
|---|---|---:|---:|---:|---|
| 80° | (3.80, −2.58) | 12.4 cm | 20.9 cm | 1.23 m | A limb of D crosses the `#wishes` frame |
| 205° | (3.56, −2.87) | 11.3 cm | 10.6 cm | 0.69 m | A twig enters the left edge of `#wishes` |
| **250°** | **(3.42, −2.77)** | **10.7 cm** | **19.2 cm** | **0.51 m** | `#wishes` and `#companion` as today |

Limbs thinner than 6 mm were left out of the Tanabata check. Of the 72 yaws (every 5°), seven kept 10 cm from the branch and 0.5 m from the character: 75–85°, 205–210°, 250° and 305°. At 305° a limb passes 3 cm from the gesture twig. One from each group was rendered.

These pictures show the Tanabata branch and the gesture twig as they are today. **Opening view.** Top row: today's tree, D1 turned 80°. Bottom row: D1 turned 205°, D1 turned 250° (the proposal). Each picture is captioned.

![Opening view, four rotations](sapling-tree-d/yaw-arrival.jpg)

**Profile view.** Same order.

![Profile view, four rotations](sapling-tree-d/yaw-profile.jpg)

**`#wishes` (the papers).** Same order.

![The papers, four rotations](sapling-tree-d/yaw-wishes.jpg)

**`#companion` (Columbina).** Same order.

![Columbina, four rotations](sapling-tree-d/yaw-companion.jpg)

**Still open:**
- **Gesture twig:** solved in the prototype; see the next section.
- **Ground under the moved foot: level.** `build_grove.height` flattens the ground within 1.2 m of `SAKURA` (the `flat` term), and the foot moved only 17 cm. The height is 0.02 m at today's foot and at D's, and around both at 0.17, 0.3 and 0.5 m (72 points per ring). The tree stands at y = 0, as today's does, so its foot sinks 2 cm into the ground and leaves no gap. In the scene mesh, too, the trunk meets the ground cleanly. Unlike today's tree, D's trunk has no flare at the foot: it reads more like a post. A small flare can be added in the implementation.

  **Foot of the tree.** Top row: today's tree, then D, both from the path. Bottom row: the same from the lake side. Each picture is captioned.

  ![Foot of the tree, today's and D](sapling-tree-d/tree-foot.jpg)
- **Branch and crown:** the Tanabata branch is 3.3 m long and reaches beyond D's crown (about 3.1 m). In the views tested this reads as a long limb of the tree, but it has not been seen from the lake side, because the hill hides it there.

## Gesture twig
Today's twig (`build_grove.low_branch`) starts at today's tree. With D at 250° its root hangs 19 cm from the nearest limb, in the air. `gesture_twig()` in `build_d.py` (option `"twig": true`) grows it again:
- **Root:** the point of D's skeleton on a limb at least 2 cm thick, between 1.9 and 2.9 m high, closest to the first two points of today's twig. It falls at (2.654, 2.465, −2.767), on a limb 34.5 mm in radius, 22 cm from today's root.
- **Path and tip:** today's control points, unchanged from the second one on. The tip stays at `BLOSSOM_FACE`, where the character points (`LookAtSakura`).
- **Thickness:** 28 mm at the root (80% of the limb, so it does not come out thicker than the limb it grows from), thinning to 9 mm at the tip, as today.
- **Side shoots and flowers:** the same five side shoots as today. Its 73 flowers are our flower, in the same instanced node as the crown's, each turned outward and a little up at random.

Cost: 732 triangles of wood and 73 flowers (4,380 triangles), one more draw call. GLB: 1.04 MB raw / 668 KB gzip, 17 KB more than without it.

**Twig in orange** (the test page's `mark=1` option). Left column: today's twig with D, floating. Right column: the twig grown from D. Rows: profile view, root up close, tip and hand up close. Each picture is captioned.

![The gesture twig marked in orange](sapling-tree-d/gesture-twig-marked.jpg)

In the root close-up, today's twig ends in a hook in the air; the new one runs into the limb of D. In the tip close-up, both end at the same point, by the hand; D's own hanging twigs pass in front of the camera there, which is outside the site's path.

**In the profile view, without the marking.** Left to right: today's tree, D with today's floating twig, D with the twig grown from D.

![Profile view, gesture twig](sapling-tree-d/gesture-twig-profile.jpg)

## License
- The add-on is GPL-3.0-or-later (`blender_manifest.toml`). The Hill Cherry preset is GPL-3.0-only, ported from tree-gen (header of `presets/hill_cherry.py`). These scripts do not copy the preset: they load it from the add-on.
- The flower is "this add-on's own procedural geometry" (`model/blossoms.py`): its shape comes from constants in GPL code. #53 already noted that the add-on does not say what license a generated tree has. Whether a generated GLB inherits the GPL has not been settled here, and is not a technical question. Our flower (D-own) removes the add-on's flower geometry from the output. The wood and the flower positions are still generated by GPL code, from a GPL-3.0-only preset. **The owner accepted this on 2026-12-14.**
- The repository would need the add-on in its pipeline: a regenerating script cannot run without it. Options: commit the GLB with a pinned add-on version, or document how to get the add-on.

## Next steps (for the owner to choose)
1. ~~Flowers~~: decided on 2026-12-14, our own flower (D-own).
2. ~~License of the generated tree~~: accepted by the owner on 2026-12-14.
3. Then: carry `build_d.py` into `assets/blender/environment/` as a generator (with `gesture_twig` in place of `low_branch`), rebuild `grove-environment.glb`, and run a real-phone test like #39's.
