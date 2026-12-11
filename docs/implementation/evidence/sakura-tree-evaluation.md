# Evaluation: sakura tree strategies

- **Issue:** [#53](https://github.com/Tavaressan/sakura-grove/issues/53)
- **Date:** 2026-12-10
- **Status:** evaluation only. The scene, the trees in it and the visual direction are unchanged. The decision is the owner's.

## 1. Verdict

**Keep generating the trees with our own script, and improve three things in it.** The hero's skeleton already suits this scene better than anything a candidate produced. What looks poor is the blossom, the trunk joint and the repeated small trees.

| Option | Decision | Main reason |
|---|---|---|
| Ancient Sakura (Sketchfab) | **Reject** | It cannot be downloaded and shows no license. 2.45 million triangles would rule it out anyway |
| Sapling Tree Gen | **Adapt**, only if we want new tree shapes | It works and exports. Its stock tree is unusable on the web (18.5 MB); reduced, it costs about the same as ours, but it ignores the two limbs the scene depends on |
| Modular Tree | **Reject for now: could not be run** | Its compiled module does not fit this Blender's Python. Nothing on its page offers what the others lack |
| Our script, improved (prototype B) | **Adopt** | Same silhouette, flowers instead of squares, three small-tree shapes; no add-on, no third-party license, 2 more draw calls |

Confidence: **high** on size, license and compatibility; **medium** on looks, which is the owner's taste. The gain of B over today's tree is real but moderate: it is a refinement, not a new tree.

"Measured" comes from a tool; "judgment" is a visual opinion; section 8 lists what is unknown.

## 2. Pictures

Same scale, camera and lights within each row. The man is 1.8 m tall.

**Hero, front and three-quarter**

![Hero tree from the front and at three-quarters: current, prototype, Sapling adapted, Sapling stock](../../review/m03/sakura-trees/hero-front-and-three-quarter.jpg)

**In context: the opening view**

![The opening view with each tree](../../review/m03/sakura-trees/opening.jpg)

**Small trees**

![Small trees in the grove](../../review/m03/sakura-trees/secondary-trees.jpg)

- **A, current.** What the site shows today.
- **B, prototype.** [`sakura-tree-prototype.py`](./sakura-tree-prototype.py). The hero's limbs are A's, vertex for vertex.
- **C, Sapling adapted.** Sapling's wood, with its flower positions grouped into B's clusters. Settings in section 5.
- **D, Sapling stock.** The Hill Cherry preset, only rescaled to 6 m. Hero only.

In context, the limb that carries the papers and the one he reaches for are always the site's own. In C they meet the new trunk only because of the seed chosen (others left a limb's end hanging in the air); in D they do not.

## 3. Measured: cost

Hero plus the six small trees (D: hero only).

| | A current | B prototype | C Sapling adapted | D Sapling stock |
|---|---|---|---|---|
| Triangles drawn | 67,090 | 124,006 | 118,930 | 447,274 |
| Hero: wood | 4,842 | 5,078 | 4,392 | 181,824 |
| Hero: blossom | 64 x 499 | 130 x 503 | 130 x 319 | 265,450 |
| Draw calls | 4 | 6 | 6 | 2 |
| Materials / textures | 2 / 0 | 2 / 0 | 2 / 0 | 2 / 2 (1.8 MB of JPEG) |
| Hero wood, vertices | 2,875 | 2,997 | 2,788 | 109,886 |
| Download | 223 KB (its share of the grove file) | 360 KB | 572 KB | 18,503 KB |
| Gzipped | 164 KB | 256 KB | 399 KB | 10,940 KB |

In the opening view, whole scene, shadow pass included:

| | Without them | A | B | C | D |
|---|---|---|---|---|---|
| Draw calls | 36 | 42 | 44 | 44 | 40 |
| Triangles | 346,390 | 450,258 | 540,864 | 511,182 | 1,240,938 |
| Time per frame, ms | 2.7 | 3.2 to 3.5 | 3.5 to 3.8 | 3.4 to 3.6 | 4.8 to 4.9 |

Time per frame is the median of 200 frames, each drawn and then read back, so that the GPU has really finished; the range is three interleaved rounds. One integrated AMD Radeon (Renoir), 1280x800, pixel ratio 1, headless Chromium, with other work possible on the same GPU. It compares the columns and is **not** a frame rate. Here A, B and C are nearly the same; it says nothing about phones.

On a phone, today's profile draws 40% of the hero's clusters and no small trees. By the same rule the hero would be about 31,000 triangles in B against 18,000 in A (calculated, not measured).

## 4. The questions in the issue

**Best mix of looks, control, cost and WebGL?** Our own script. Sapling's skeleton is natural and cheap, but the scene asks for things a generator does not know: a limb that ends at his finger, another that carries the papers, a clear view of the lake. In our script those are hand-placed points.

**A hero with an expressive trunk, irregular crown and grouped flowers, no loose petals?** Yes. B's cluster is one small mesh of 13 five-petal flowers, repeated 503 times in one draw call, with no texture and no transparency.

**Small trees that do not look copied?** Today all six are one mesh, turned and scaled. B makes three habits (low and wide, upright, leaning) with the same function and three sets of numbers, for two more draw calls. C does the same with three seeds.

**Is wind needed?** Not for this decision. The [motion system](../../design/MOTION_SYSTEM.md) does list wind in the foliage, and the cheap way works: a few lines in the blossom's vertex shader moved the clusters in the test page, at the same draw calls and triangles. It would have to stop with reduced motion, as the papers do. Sapling's wind only leaves Blender as a skeleton: 396 bones, 1,188 animation channels and 27.4 MB for one tree.

## 5. Candidates

### Ancient Sakura / Cherry Blossom Tree: reject

Read on 2026-12-10 from the [model page](https://sketchfab.com/3d-models/ancient-sakuracherry-blossom-tree-2b75479fe75f4ac7837585e0ef3047a1) and Sketchfab's public API, without signing in:

| | |
|---|---|
| Author | [v_petkov](https://sketchfab.com/v_petkov), published 2023-03-19, made in SpeedTree |
| Download | None: no download button, no price, and the API says `isDownloadable: false` |
| License | None shown on the page; the API's `license` field is empty |
| Size | 2,450,045 triangles, 1,800,817 vertices, 2 materials, 10 textures |

**Blocked:** it was not tested, and nothing is claimed about its mesh. With no license shown, we have no stated permission to publish it. The legitimate route is to ask the author for a file and written terms. It is not worth it: reaching the cost of B's hero (about 70,000 triangles) means discarding 97% of it, and thin branches and scattered flowers are what automatic reduction handles worst (judgment). It can still be looked at, by link.

### Sapling Tree Gen: adapt, as an optional tool

| | |
|---|---|
| Source | [Blender Extensions](https://extensions.blender.org/add-ons/sapling-tree-gen/), by Brad-Chamberlain, version 1.3.0 of 2026-12-09, for Blender 5.2 and newer |
| License, read 2026-12-10 | "GNU General Public License v3.0 or later" (page). The Hill Cherry preset file says GPL-3.0-only |
| Tested | Yes, on Blender 5.3.0 |

- **How it was run:** version 1.3.0 was already in this machine's Blender profile. Nothing was installed: a copy of its folder was loaded in a background Blender with a separate profile.
- **Compatibility:** it generates, exports GLB and loads in three.js. The same seed gave the same file twice. A review on the page reports a bark UV fault in Blender 5.3 (on 1.2.1); not investigated.
- **Control:** about 100 settings for trunk, splits, curvature, crown and flowers, with sliders in Blender. No setting places a given limb at a given point.
- **Flowers:** a 50-triangle cherry flower, 5,309 of them in the stock tree, with no grouping. They have to be thinned and grouped outside the add-on, as in C.
- **Pictures of bark and leaves:** the package does not say where they come from, so **do not publish them**. C uses none. The page also does not say what license a generated tree has; confirm before publishing one.
- **Stability:** 1.0.0 was a full rewrite and 1.3.0 is one day old. A later version may not give the same tree, so the version would have to be recorded.
- **C's settings,** over the preset: `seed 9, scale 6, scaleV 0, ratio 0.04, ratioPower 1.9, rootFlare 1.8, branches 0/9/8/9, baseSize 0.3, leaves 30, segSplits 0.5/0.2/0/0, splitAngle 28/24/0/0, attractUp 0/0.4/0.6/0.5, curve 10/-30/-30/0, curveV 60/70/70/0, bendV 40/60/60/0, pruneWidth 0.95, curveRes 8/5/4/1, bevelRes 0, resU 1, minRadius 0.006`, no textures. Three rounds of tuning; more would improve it.

### Modular Tree: reject for now

| | |
|---|---|
| Source | [Blender Extensions](https://extensions.blender.org/add-ons/modular-tree/), by Brandyn-Britton, version 5.6.0 of 2026-10-20, for Blender 4.5 and newer |
| License, read 2026-12-10 | "GNU General Public License v3.0 or later" (page); its description adds "Blender addon: GPLv3, Core library: MIT" |
| Tested | **No: blocked** |

Version 5.6.0 was also in the profile, but its engine is a compiled module, shipped there for Python 3.11 and 3.13. This Blender, the system package, runs Python 3.14.10 and cannot load it. To try it, the owner would have to authorize a Blender build that runs Python 3.13, or wait for a newer release.

From the page only: its presets are oak, pine and willow; leaves can be a custom mesh; flowers and sakura are not mentioned. It is built on its own nodes and a compiled engine, with Geometry Nodes placing the leaves. At best it would give wood for B's clusters, which Sapling already does.

### Our script, improved: adopt

What B changes over A, all generated:

1. **Blossom cluster.** Flat squares become notched five-petal flowers with a darker heart. This is the visible gain, in the opening and above the papers. Near the camera some flowers look large.
2. **Trunk.** The blunt stump in the fork is gone, and the base flares slightly.
3. **Small trees.** Three shapes instead of one.

It is all original, with nothing to attribute. Two runs gave the same file.

## 6. Comparison

Judgment, except cost and license.

| | Ancient Sakura | Sapling (C) | Modular Tree | Ours (B) |
|---|---|---|---|---|
| Fits the art direction | Realistic; ours is stylized | Good | Not seen | Best: built for these views |
| Silhouette at a distance | Full and dense | Good, a little regular | Not seen | Irregular, as today |
| Grouped flowers | Not assessed | Only with our clusters | None mentioned | Yes |
| Variation | One model | Seeds and sliders | Seeds (page) | Three habits, by numbers |
| Cost | Far over | Near B; larger file | Unknown | 1.8x A's triangles |
| Pipeline | Blocked | GLB works; one add-on to pin | Blocked | Already in use |
| License | None shown | Tool is GPL; pictures unclear | Tool is GPL | Ours |
| Effort | High | Medium | Unknown | Low |

A hybrid was tried in C's small trees: Sapling's wood with our clusters. They are not better than B's, have about twice the wood triangles and add a tool to maintain.

## 7. Next step

One small production issue, if the owner approves the look of B:

1. Move B's cluster, trunk and small trees into [`build_grove.py`](../../../assets/blender/environment/build_grove.py), and use the cluster on the low branch and on the Tanabata branch, which B leaves with the old squares.
2. Update [`quality.ts`](../../../src/components/experience/runtime/quality.ts): the small trees' wood becomes three nodes, and the phone profile hides it by name. Missing this leaves bare trunks on phones.
3. Review the opening, the profile and the papers, on desktop and phone. Then retake the loading still.

**Needs the owner's decision:** the look of B, at 1.8x A's triangles.

**Needs the owner's authorization, only if wanted:** Sapling as part of the production process; another Blender build for Modular Tree; writing to the author of Ancient Sakura. The next step needs none of these.

## 8. Method and limits

- **Environment:** Blender 5.3.0 (Python 3.14.10), three.js 0.187.0, headless Chromium on the GPU named in section 3. Nothing was installed or downloaded.
- **Test page:** outside the app, it loads each GLB with three's `GLTFLoader`, under the scene's lights, shadow, tone mapping and cameras. In context it also uses the fog and the published grove, papers and character, hiding the sakura that a prototype replaces. React Three Fiber was not used; it loads models through the same loader.
- **Counts** come from the GLB files and from the renderer's counters.
- **Not verified:** phones, other browsers, frame rate and slow networks; wind beyond two still frames; B with the clusters thinned for a phone; Sapling's repository and the Ancient Sakura post on ArtStation, which refused automated reading; whether another Blender build loads Modular Tree.
- The issue asks to read `AGENTS.md`; the repository has none.
