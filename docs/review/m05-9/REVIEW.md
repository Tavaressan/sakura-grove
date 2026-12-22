# M05.9: flowers cut by wood, the pointed flower, and the cost of stalked flowers

Issue [#132](https://github.com/Tavaressan/sakura-grove/issues/132). 2026-12-22. Anchors: [#106 and #115](../m05-3/REVIEW.md).

**Status: the fix is in this branch; the Tanabata-style flowers are measured below, not built into the site, for the owner to decide.**

## Why the flowers were still cut

Counted on the published files (`public/models/`, after compression) with a separate script, [`method/meshcheck.py`](method/meshcheck.py), against all the wood: the hero tree, the low limb, the Tanabata limb, the small sakuras and the other trees.

The #106 clean-up called a flower cut only when **a petal triangle crossed a wood triangle**. It then pushed each cut flower to the nearest spot where no petal was crossed. That spot was almost always one where the branch still ran **through the flower without touching a petal**: in the gap between two petals (they part toward the tips), through the open heart, or out of the heart toward the viewer, inside the cup. #106's own count said 0, and so does a petal count today; the eye sees a branch through the flower.

The check now tests the **closed cup** of each flower: its petals, a ring from a quarter of its radius out to the petal tips (over the cup, so it fills the gaps), and a cap across the rim. The only free way is from behind into the heart, where a flower is held.

| Flowers (published file)               | Before: flowers |       cut | of which petals | After: flowers |   cut |
| -------------------------------------- | --------------: | --------: | --------------: | -------------: | ----: |
| Hero crown (`Sakura_Hero_Blossoms`)    |           5,286 | **4,257** |               0 |          4,625 | **0** |
| Low limb (`Sakura_LowBranch_Blossoms`) |              79 |        30 |               0 |             79 | **0** |
| Tanabata limb, flowers                 |             158 |    **19** |              17 |            157 | **0** |
| Tanabata limb, buds                    |              82 |     **9** |               9 |             82 | **0** |

- **Hero crown and low limb:** cut by their own wood: the 4,257 by the hero wood (one of them also by the low limb), the 30 of the low limb by the low limb. None by the Tanabata limb or the other trees.
- **Tanabata limb:** cut by its own wood, which #106 never checked: it only cleared the hero's flowers. 26 were cut in their petals (17 flowers, 9 buds), by the stalks of neighboring flowers and buds, by twigs and by the limb; the other 2 flowers had wood across the face, between the petals. A flower's own stalk does not count.
- **The other trees** (small sakuras, the far trees) have leaf and blossom clumps, not flowers; they were not counted.

### In the `#wishes` frame

Flowers with any point inside the `#wishes` camera's view (`waypoints.ts`), hidden or not:

|                                                        | 1440×900                     | 390×844              | 360×640              |
| ------------------------------------------------------ | ---------------------------- | -------------------- | -------------------- |
| Hero flowers in view, before → cut                     | 62 → **46**                  | 60 → **46**          | 56 → **42**          |
| Tanabata flowers in view, before → cut                 | 74 → **8**                   | 60 → **8**           | 60 → **8**           |
| Tanabata buds in view, before → cut                    | 38 → **4**                   | 33 → **3**           | 33 → **3**           |
| **After: cut, all of them**                            | **0** (58 + 75 + 38 in view) | **0** (54 + 60 + 33) | **0** (51 + 60 + 33) |
| Paper links taking the pointer at their center         | 5 of 5                       | 5 of 5               | 5 of 5               |
| Touching or pointing at the third paper shows its name | Yes                          | Yes                  | Yes                  |
| Smallest paper link                                    | 96×345 px                    | 44×152 px            | 44×140 px            |

The flowers between the camera and the papers stay (#115). Captures of the site: [desktop](wishes/desktop.jpg), [phones](wishes/phones.jpg); and three close-ups along the `#wishes` camera's line of sight, before on the left: [close-up.jpg](wishes/close-up.jpg).

## The flower he points at

It was one of three or four large flowers drawn on the tip of the low limb with a random facing, `out and a little up`. From his eyes it was edge-on and the limb ran through it; from the `#profile` camera a twig crossed the cluster.

Now the flower nearest to `BLOSSOM_FACE` faces halfway between his eyes and the `#profile` camera, `(-0.02, -0.10, 0.99)` in scene space: 35° from the way to his eyes and 33° from the way to the camera. Its heart sits on the tip of the limb, moved ahead of it the least that leaves it whole (2 mm steps, up to 3 cm); the build stops if anything moves it. It also faces the opening camera, behind him (22°).

[Close-ups](pointed/close-up.jpg), before on the left: from the `#profile` camera's side and from his eyes, 0.55 m and 0.3 m away, with him in the `LookAtSakura` pose. [The site's `#profile` view](pointed/profile-site.jpg), enlarged 3×.

## What the fix changed

`build_grove.py`, `clear_of_wood` (and `outline`, new): a cut flower is first **turned** about its heart, the least turn that clears it, so it stays where it grew; if no facing clears it, it is **pushed** the shortest way out up to 6 cm, as #106 did; if neither, it is dropped. The build stops if any flower is left cut. `build_tanabata.py`: the same rule for its flowers and buds, which may only turn on their own stalk (it stays behind them) and are never pushed off it.

| `clear_of_wood`          |   Cut | Turned | Pushed | Dropped |                     Kept |
| ------------------------ | ----: | -----: | -----: | ------: | -----------------------: |
| Hero crown, of 5,327     | 5,114 |    460 |  3,952 | **702** | 4,625 (86.8%; was 99.2%) |
| Low limb, of 81          |    34 |     31 |      1 |       2 |                       79 |
| Tanabata flowers, of 158 |    19 |     18 |      — |       1 |                      157 |
| Tanabata buds, of 82     |     9 |      9 |      — |       0 |                       82 |

**The crown has 661 flowers fewer than the one the owner approved (−12.5%).** In the opening, grove and profile views the difference is hard to see: [desktop](crown/desktop.jpg) and [phone](crown/phone.jpg), before on the left. That is a judgment about the look, by eye.

The wood, the papers and the bird's perch (`BIRD_POSITION` unchanged) are untouched; every node but `Sakura_Hero_Blossoms` keeps its triangle and instance counts. The environment build takes about 5 to 6 minutes instead of 1.5.

### Size

| Published file          | Before, raw | After, raw | Before, gzip -9 | After, gzip -9 |
| ----------------------- | ----------: | ---------: | --------------: | -------------: |
| `grove-environment.glb` |   989,808 B |  965,104 B |       717,233 B |  **698,880 B** |
| `tanabata.glb`          |   130,648 B |  130,644 B |        93,530 B |   **93,519 B** |

### Opening stills

Redone by the [scene-still method](../m03/scene-still/REVIEW.md#the-stills), since the crown changed. Mean difference against the live scene, of 255:

|                                                       | 1440×900 | 390×844 | 1024×768 |
| ----------------------------------------------------- | -------: | ------: | -------: |
| Old stills against today's scene (before this change) |      5.6 |     3.4 |     10.0 |
| Old stills against the new scene                      |      8.9 |     6.3 |     11.3 |
| **New stills against the new scene**                  |  **5.1** | **3.1** |  **9.9** |

`hero-wide.avif` 135,408 → 135,377 B; `hero-narrow.avif` 43,198 → 43,176 B; `hero-portrait.avif` 57,541 → 57,439 B.

## Cost of Tanabata-style flowers on the hero tree

Built, not merged. [`method/variants.py`](method/variants.py) copies the two generators and puts the Tanabata limb's flower (`build_tanabata.flower()`: 106 triangles against 60, with a calyx and stamens) on each chosen site of the hero tree, at the size of the flower it replaces. Each flower gets a stalk from its calyx to the nearest wood: a 3-sided tube bent a little, merged into `Sakura_Hero_Wood`, or one straight unit stalk drawn as its own instanced mesh (`Sakura_Hero_Stalks`). Each flower then goes through the same closed-cup rule as the fix; none is left cut.

| Variant          | Which flowers                                                                                             | Stalks                   |
| ---------------- | --------------------------------------------------------------------------------------------------------- | ------------------------ |
| **a**, merged    | the whole crown (4,625) and the low limb (79)                                                             | merged into the wood     |
| **a**, instanced | the same                                                                                                  | their own instanced mesh |
| **b**, merged    | those inside the `#wishes` frame or the opening frame on any screen: 4,459 of the crown, and the low limb | merged                   |
| **c**, merged    | those inside the `#wishes` frame on any screen: 76 of the crown, and the low limb                         | merged                   |

**b is almost a.** The opening frame takes in nearly the whole crown, so "only what is seen up close" is not much smaller than the whole crown once the opening counts. **c** leaves the opening out: only the `#wishes` frame and the pointed limb.

|                                             | Today (the fix) |          a, merged |     a, instanced |          b, merged |             c, merged |
| ------------------------------------------- | --------------: | -----------------: | ---------------: | -----------------: | --------------------: |
| Triangles in the file                       |          72,399 |            128,939 |           72,497 |            127,007 |                74,411 |
| Triangles placed (all instances)            |         593,377 |            866,209 |          837,985 |            856,581 |               602,367 |
| `grove-environment.glb`, raw                |       965,104 B |        1,528,540 B |      1,101,044 B |        1,512,916 B |             988,896 B |
| `grove-environment.glb`, gzip -9            |   **698,880 B** | 1,165,305 B (+67%) | 829,346 B (+19%) | 1,150,708 B (+65%) | **716,865 B (+2.6%)** |
| Opening, 1440×900: GPU time per frame       |     **3.91 ms** |     5.05 ms (+29%) |   5.07 ms (+30%) |     4.87 ms (+25%) |     **4.08 ms (+4%)** |
| `#wishes`, 1440×900                         |     **3.01 ms** |     3.38 ms (+12%) |   3.41 ms (+13%) |     3.51 ms (+17%) |     **3.20 ms (+6%)** |
| Opening, 390×844                            |     **2.28 ms** |     3.01 ms (+32%) |   3.04 ms (+33%) |     3.03 ms (+33%) |     **2.42 ms (+6%)** |
| `#wishes`, 390×844                          |     **1.64 ms** |     2.15 ms (+31%) |   2.03 ms (+24%) |     1.91 ms (+16%) |    **1.87 ms (+14%)** |
| Triangles drawn per frame, opening 1440×900 |       1,034,094 |          1,576,124 |        1,519,676 |          1,556,868 |             1,048,440 |
| Draw calls, opening 1440×900                |              48 |                 48 |               50 |                 50 |                    50 |

The site before this change, for reference (661 more flowers): 4.06 ms in the opening at 1440×900, 3.11 ms at `#wishes`; 2.54 and 1.65 ms at 390×844; 717,233 B gzip.

GPU time: [`method/measure.mjs`](method/measure.mjs), a copy of the [sunset spike's](../../investigations/sunset-spike/measure.mjs) with the two views changed; WebGL timer queries (`EXT_disjoint_timer_query_webgl2`) in headless Brave on this machine's GPU, the median of 3 rounds, each round loading every build in a fresh page and timing 2.5 s of frames after it is ready. "390×844" is the screen size in the same browser, with the site's phone quality; it is not a phone. Between rounds the same build moved by up to 0.2 ms (up to 1 ms once, at `#wishes`), so **c**'s 0.14–0.23 ms is at the edge of the noise; the 0.7–1.1 ms of **a** and **b** is not.

**Merged or instanced stalks:** the same GPU time, as expected (the same triangles drawn); instanced adds under a third of the bytes (+130 kB gzip against +466 kB), because 4,704 stalks merged are 56,448 triangles in the file and instanced they are 6. If the whole crown were ever chosen, instanced is the one.

Boards, today on the left, then a (merged), a (instanced), b, c:

- [The pointed flower](cost/pointed.jpg), from the `#profile` camera's side.
- [The `#wishes` frame](cost/wishes.jpg), 1440×900, and [the top of it, close](cost/wtop.jpg), along the camera's line of sight.
- The crown in the opening, the site at 1440×900 ([cropped](cost/opening.jpg)) and at 390×844 ([whole](cost/opening-phone.jpg)), and [close, 1.6 m from the crown](cost/crown.jpg) along the opening camera's line of sight.

In the boards, the stalks show only where the flower is near and turned up or sideways. In the opening, the crown in a and b looks denser and paler than today's (the Tanabata flower is fuller and lighter), and c looks like today's. That is a judgment by eye.

## Recommendation

Merge the fix as it is: no flower crossed by wood anywhere it was counted, the pointed flower whole and turned to him and the camera, the papers still taking the tap, and the file 18 kB smaller. The crown lost 661 flowers (12.5%), which is hard to see at the opening's distance.

For the stalked flowers, if the owner wants them: **c** (the `#wishes` frame and the pointed limb) is the one with a cost close to nothing, +18 kB gzip and 0.1–0.2 ms, and it covers the places seen within a meter or two. The whole crown (**a** with instanced stalks) costs +130 kB gzip and about +1.2 ms per frame in the opening on desktop and +0.8 ms at phone size, for flowers seen from afar, where the stalk does not show and the change is a denser, paler crown; **b** costs the same as **a**, so it is not a middle option. This is my opinion; the decision is the owner's.

## Method

- Blender 5.3.0, Sapling Tree Gen 1.3.0, as #106 and #115; `npm run models:optimize`.
- The check: [`method/decode.mjs`](method/decode.mjs) undoes the meshopt compression of a published GLB; [`method/meshcheck.py`](method/meshcheck.py) reads the plain GLBs with its own parser, places every instance and tests each flower's petals, ring and cap against every wood mesh with Blender's BVH overlap. Its ring and cap are drawn a little inside the build's (a quarter of the radius against 0.24, inscribed against circumscribed), so a flower the build barely cleared is not counted twice. With the ring taken down to the heart (`INNER` 0), 496 hero flowers have wood at the heart; all of it comes from behind.
- Captures: the production build in headless Brave with the GPU, reduced motion, after `.scene-stage[data-ready="true"]`, visible tab. The close-ups use a copy of the test page of the [tree D investigation](../../investigations/sapling-tree-d.md), with meshopt decoding and a free camera added, on the published models; the copy is not committed.

## Not checked

- No real phone, and no other browser.
- The camera's travel into and out of `#wishes` was not watched again.
- The variants were not run through the independent check, and their stalks were not checked against the other flowers (one may cross a neighbor). Their pointed flower keeps its place but tilts its face toward its stalk. They are cost samples, not finished builds.
- A flower can still be hidden behind a branch, or a branch drawn in front of a flower from some angle; that is depth, not a cut, and the check does not count it.
