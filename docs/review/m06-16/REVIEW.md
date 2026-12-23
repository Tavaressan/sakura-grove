# Samples: the hill, with a larger ume over him, the camera, and the right-hand tree moved right

Issue [#175](https://github.com/Tavaressan/sakura-grove/issues/175). Made on 2026-12-23 against `main` at `4d9d943`, after #169's samples ([m06-13](../m06-13/REVIEW.md)). Samples only, except for one file: `assets/blender/environment/journey.py` now has #165's `horizon` waypoint and `targetVia` (below), with a test that keeps it equal to `waypoints.ts`. Nothing else in `src/`, `assets/` or `public/` changed. The variants are shown by a patch, [hill175.patch](hill175.patch), which adds four address parameters:

- `?ume=x,z,scale,yaw&umeglb=<name>`: #169's ume;
- `?tree=x,z,dx,dz`: moves the grove's tree nearest to (x, z), with its crown. `?tree=x,z,hide` hides it instead;
- `?cam=<name>`: one of the camera sets in the patch's `hill175.ts` ([cams.json](cams.json); a copy, [hill175.ts](hill175.ts), lets this folder's scripts run without the patch). A set can change the Katawaredoki and `#constellations` poses, the dawn travel's `via` and `targetVia`, and the night sky's floor and sides.

**Recommendation.** The numbers are measured; the judgement is my opinion from the boards and the checks.

1. **Move the right-hand tree 4 m to the right, whatever is chosen for the ume.** With today's cameras this uncovers every star button and name it covers today on the three screens (9, 6 and 9 buttons; 3, 1 and 2 names). It changes nothing else that was measured: the suns, the header, the Horizon's text and today's dawn travel, which passes 5.2 m from it, against 2.6 m today. It is the smallest change in this issue and does not depend on the ume.
2. **The ume: no variant that puts a larger tree over him passes every check.** All three fail one thing: **the header's name at Katawaredoki.**
   - **V1 comes closest to the brief.** It is a 6 m tree whose crown is over 88% of the ground he lies on. Both suns stay clear on every screen. It covers no star button or name. Every travel keeps 2.27 m or more from it.
   - **V1 fails the header.** At Katawaredoki its limbs pass behind "Vitor Tavares" on all three screens, at 1.13 to 1.18:1 (4.5:1 is the WCAG minimum). It also needs a new night camera and a new dawn path, it shows fewer star names, and it is the costliest tree (145,741 triangles, 130 KB gzip).
   - **So the choice is the owner's:**
     - **V1, plus one more sample** to clear the header. Either turn or trim the crown so that no limb reaches the top-left, or bring back the header's patch, which #158 removed.
     - **#169's F, plus the tree move,** if every check must pass now. F passes everything, but he lies beside the tree, not under it.
   - V3 has the same tree as V1 with the night camera turned instead of moved, and adds a second header failure. V2 fails the most checks.
3. **Flower size: keep the hero's 13.6 cm.** At the same flowers per metre, the 6.8 cm flower makes the crown read bare at Katawaredoki and at the dawn. It is cheaper: 35% fewer triangles, 31% fewer gzip bytes, and no stalked flowers needed. A denser crown of small flowers was not sampled.

**A simpler alternative to weigh first:** the tree move with F needs no change to any camera and passes every check here. The larger ume over him is what costs the camera changes, the lost star names and the header.

## The right-hand tree

**Which tree.** It is `OPEN_TREES[0]` of `build_grove.py`: the `Trees_Open_Wood` instance at (15.2, −11.6), at scale 1.05, with its leaves in `Trees_Near_Leaves`. That node also holds the leaves of the overhang tree at (−7.4, −7).

How this was found: the frames were taken with that one tree hidden (`?tree=15.2,-11.6,hide`), and every pixel of the tree on the right of `#constellations` and Katawaredoki went away. Hiding the small sakura at (15.5, −2.2) instead left the frames byte-identical (md5).

**What it covers today.** These counts come from the frames: today's frame against the same frame with the tree hidden, counted in each visible star button, name and text box ([coverage.py](coverage.py), [coverage.jsonl](coverage.jsonl)).

| Screen | Star buttons covered | Names covered | Header and Horizon text |
|---|---|---|---|
| 1440×900, `#constellations` | **9 of 33**: Google Vertex AI (Gemini), Ktor, AWS IoT Core, Docker, GitHub Actions, Vercel, Sanity, JUnit, JaCoCo | **3 of 15**: Cloud and delivery, Docker, Content | none |
| 390×844, `#constellations` | **6 of 33**: PostgreSQL, Flyway, RabbitMQ, MQTT, Vercel, JUnit | **1 of 10**: Data and messaging | none |
| 360×640, `#constellations` | **9 of 33**: Tailwind CSS, PostgreSQL, pgvector, Flyway, RabbitMQ, Ollama, MQTT, Vercel, JUnit | **2 of 7**: Front end, AI | none |
| Katawaredoki | none in view (the tree is 9.9%, 1.3% and 1.6% of the frame) | none | none |
| `#horizon` | not in the frame | none | none |

The geometry search ([search.ts](search.ts)) agrees within a star or two: 8 buttons and 3 names, then 8 and 2, then 10 and 2.

**Moved right.** At +4 m in x (19.2, −11.6; ground −0.19 m, above the lake at −0.40) it covers **nothing** on any screen ([tree-1440.jpg](tree-1440.jpg), [tree-390.jpg](tree-390.jpg)). At Katawaredoki it stays in the frame on desktop only, at the right edge. V3 moves it +6, +1 (21.2, −10.6; ground 0.00 m); at +6, 0 it still touched two desktop stars, which V3's turned camera brings into view.

## The variants

His place is `LYING` (10.6, −6.6), head toward +Z. Coordinates are x, z in metres, with yaw from +Z toward +X. "Cover" is the share of his body's ground (10 cm cells, x 10.25 to 10.95, z −7.6 to −5.8) that has some point of the crown over it, 1 m up or more. "Over" is #169's measure (the share of the tree's points above his body).

| | Ume x, z, scale, yaw | Crown top | Over / cover | Right-hand tree | Camera set | Address (add `#katawaredoki`, `#constellations` or `#horizon`) |
|---|---|---:|---|---|---|---|
| **V1** | 9.2, −7.6, 1.6, 210 (his left, from the cameras) | 6.0 m | 0.25 / 0.88 | +4, 0 | `v1` | `?ume=9.2,-7.6,1.6,210&umeglb=v1&tree=15.2,-11.6,4,0&cam=v1` |
| **V2** | 12, −5.6, 1.6, 210 (his right, at his feet) | 6.0 m | 0.14 / 0.56 | +4, 0 | `v2` | `?ume=12,-5.6,1.6,210&umeglb=v2&tree=15.2,-11.6,4,0&cam=v2` |
| **V3** | as V1 | 6.0 m | 0.25 / 0.88 | +6, +1 | `v3` | `?ume=9.2,-7.6,1.6,210&umeglb=v3&tree=15.2,-11.6,6,1&cam=v3` |
| V1s | as V1, flowers 6.8 cm | 6.0 m | 0.21 / 0.76 | +4, 0 | `v1` | `?ume=9.2,-7.6,1.6,210&umeglb=v1s&tree=15.2,-11.6,4,0&cam=v1` |
| D (#169) | 10.4, −7, 0.62, 180 | 2.35 m | 0.45 / 0.76 | — | today's | `?ume=10.4,-7,0.62,180&umeglb=D` |
| F (#169) | 12.8, −8.2, 0.62, 0 | 2.35 m | 0 / 0 | — | today's | `?ume=12.8,-8.2,0.62,0&umeglb=F` |
| tree only | — | | | +4, 0 | today's | `?tree=15.2,-11.6,4,0` |

**Why these.** The placement search tried 5,760 placements with today's cameras: x 8.8 to 12.4 and z −9.2 to −4.8 every 0.4 m, 12 yaws, and scales 1.0 to 1.6 (that is, 3.7 to 6 m tall). The results are in [search-summary.json](search-summary.json).

- **Only the largest trees keep both suns clear with the crown over him.** At scale 1.6, 47 placements do it with "over" of 0.1 or more; at scale 1.0, only 1.
- **None of them leaves the stars clear under today's night camera.** On the phones the sky starts low on the screen, right above him, so a crown over him rises into it.

The variants follow from this.

- **Two families pass the suns.**
  - *Left* (9.2, −7.6, 1.6, 210) is V1 and V3. #165's dawn travel goes **through** it: 0.24 m at 1,047 svh. So V1 and V3 send the dawn around his right instead, by `via` (15, 3.8, −11) and `targetVia` (2, 2.4, −10), found by [viasearch.ts](viasearch.ts).
  - *Right* (12, −5.6, 1.6, 210) is V2. It keeps today's dawn path.
- **The night camera moved so the crown stays under the stars.** This was found by a grid over the camera's position, yaw and pitch ([camsearch.ts](camsearch.ts)).
  - **V1:** desktop 2 m closer to the lake and 0.5 m lower, looking more down.
  - **V2:** desktop 1 m to the left and turned left.
  - **V3:** desktop at today's place, turned 23° right and 2.4° down.
  - **Phones:** in V1 and V3 the camera goes back up the hill (12.6, 4.6, 3.5) and looks up at the sky, with the sky's floor at 18° instead of 6°. V2 puts the phone camera at (11.6, 5.4, 2) with the floor at 14°.
  - The stars follow each camera, as they do today (`starPlaces.ts` lays the sky around the night camera's yaw). The patch only makes the floor and sides settable.

**The trees.** The trees were built by [build_ume175.py](build_ume175.py), which is #169's builder with two changes:

- it takes the camera path from `journey.py` with the variant's camera set;
- it takes a flower size (`FLOWER`).

Each tree is the spike's wood with the hero's flower in white, at the hero crown's density, with stalked flowers by the 21 device px rule (#143). Its build report is in [builds.jsonl](builds.jsonl). D and F were rebuilt from #169's arguments and came out the same as #169's: the same triangles and flowers, with gzip within a byte.

## Boards

The rows are today's frame, then V1, V2, V3, D and F. The columns are Katawaredoki, `#constellations` (star buttons and names on), the dawn travel at 1,050 svh (motion on, 5 s in) and `#horizon`. Page text is on and reduced motion is on, except in the travel column.

- [board-1440.jpg](board-1440.jpg): 1440×900 at 1×.
- [board-390.jpg](board-390.jpg): 390×844 at 2×, touch.
- [board-360.jpg](board-360.jpg): 360×640 at 2×, touch.
- [tree-1440.jpg](tree-1440.jpg) and [tree-390.jpg](tree-390.jpg): today's frame and the tree moved +4 m, with today's cameras.
- [flowers-1440.jpg](flowers-1440.jpg) and [flowers-390.jpg](flowers-390.jpg): V1 with the hero's flower (13.6 cm across) over V1s with 6.8 cm, on the same placement, at Katawaredoki, mid travel and `#horizon`.

What they show (my opinion):

- **V1.**
  - **Katawaredoki:** a large ume rises from the left. Its crown arches over him and over the top-left corner, where the header's name is, and the sun stays clear to its right.
  - **Night:** on desktop the camera is lower and nearer, he lies in the lower left third, and the crown is at the top-left, under the sky. On the phones the camera is back up the hill: he is small at the foot of the frame, the crown is in the lower sky, and the names sit above it.
  - **Dawn travel:** it passes the trunk on its right; his legs are in the frame on the phones.
  - **`#horizon`:** limbs and flowers cross the top-right corner, over the rising sun's side but clear of it.
- **V2.**
  - **Katawaredoki:** the trunk stands right of him in the middle of the frame, its edge against the sun's disc.
  - **Night:** the trunk fills the right third and the crown rises into the right-hand stars.
  - **`#horizon`:** on the phones the trunk and crown are behind the header's name.
- **V3.** The same tree as V1. At night the camera looks right, toward the moved tree and the small sakura; the ume's crown is in the top-left corner, by the header.
- **D, F.** As in #169. D's crown covers the sun at both ends; F stands by the water, apart from him.
- **Flower size.** At 6.8 cm and the same flowers per metre, V1s's crown reads as bare limbs with a scatter of white. At 13.6 cm it reads as a tree in bloom.

## The checks

These were measured two ways.

**On the frames.** The canvas alone (page text hidden) was compared with the same camera's frame with no ume and the right-hand tree hidden. A pixel counts as changed when a channel differs by more than 16 of 255. Changed pixels were counted inside every visible star button, name, header and Horizon text box, and within 45 px of each sun's centre ([coverage.py](coverage.py), [coverage.jsonl](coverage.jsonl)). V1s was compared with V1.

**From the geometry.** Every vertex of the tree as placed was checked against the camera from `sampleJourney` with the variant's camera set and the suns from `sunAt` and `dawnSunAt`, projected ([measure.ts](measure.ts), [measure.json](measure.json)).

**Where the two disagree, the table uses the frames.** For example, the geometry puts V2's nearest vertex 70 px from the Katawaredoki sun, but the trunk's faces between vertices reach the disc's edge on the frame.

| | Today | Tree +4 | V1 | V2 | V3 | D | F |
|---|---|---|---|---|---|---|---|
| **Star buttons covered** (desktop / phone / small) | 9 / 6 / 9 | 0 / 0 / 0 | 0 / 0 / 0 | **2 / 1 / 1** | 1 (1 px) / 0 / 0 | today's tree: 9 / 6 / 9 | today's tree: 9 / 6 / 9 |
| **Names covered** | 3 / 1 / 2 | 0 / 0 / 0 | 0 / 0 / 0 | **1 / 2 / 0** | 0 / 0 / 0 | + 1 name (13 px) / 0 / 0 | as today |
| **Names shown** at `#constellations` | 15 / 10 / 7 | 15 / 10 / 7 | **11 / 8 / 6** | **11 / 9 / 6** | **11 / 8 / 6** | 15 / 10 / 7 | 15 / 10 / 7 |
| **Sun at Katawaredoki** (share of the 45 px disc changed) | clear | clear | clear (0%) | **grazed**: 28 / 10 / 12%, centre visible | clear | **hidden**: 44 / 58 / 55%, centre covered | clear |
| **Sun at `#horizon`** | clear | clear | clear (0%) | clear | clear | **hidden**: 94% (centre) / 41 / 45% | out of the frame |
| **Header's name** (lowest contrast, table below) | 5.6:1 or more | as today | **1.13–1.18:1** at Katawaredoki | **1.16–1.19:1** on phones, Katawaredoki and `#horizon` | **1.13–1.18:1** at Katawaredoki; **3.37:1** at `#constellations` desktop | **3.02:1** at `#horizon`, small | as today |
| **The Horizon's text** | clear | clear | clear* | clear* | clear | **2 boxes** on 360×640 (title, Résumé) | clear |
| **Camera, travel to Katawaredoki** (nearest to the ume; desktop / phones) | — | — | 2.72 / 3.06 m | 1.53 / 1.97 m | 2.72 / 3.06 m | 2.94 / 3.39 m | 4.66 / 5.17 m |
| **Camera, dawn travel** (nearest to the ume) | — | — | 2.33 / 2.27 m | 1.57 / **0.39 m** | 2.32 / 2.27 m | **0.45 / 0.42 m** | 1.88 / 1.78 m |
| **Camera, dawn travel** (nearest to the right-hand tree) | 2.55 / 2.59 m | 5.24 / 5.15 m | 3.29 / 3.46 m | 5.24 / 5.15 m | 4.80 / 4.90 m | 2.55 / 2.59 m | 2.55 / 2.59 m |
| **Fails** | stars, names | **none** | header | header, stars, names, Katawaredoki sun, dawn travel | header ×2 | both suns, dawn travel, Horizon text, header (small) | **none** of the ume's (today's tree still covers stars) |

The "names shown" row counts names that appear, not names covered.

- **Lost names in V1, V2 and V3.** They come from the moved night camera, not from the tree: `skyNames` places names from the stars' layout and the open sky only, and knows nothing of the trees.
- **Which names go.** On desktop: Back end, Cloud and delivery, Content, Data and messaging. On the phone (V1, V3): Data and messaging, Embedded and hardware. On the small screen: Agent tooling, Cloud and delivery.
- **The likely reason (inference, not traced).** `skyNames` leaves a name out when it has no free place beside its group, and the lower or turned camera packs the groups tighter on screen.

\* Three device pixels at the foot of the Horizon title's box on the phone change in V1 and V2, as #169 found for B, C and E; this is below anything visible.

**On the camera rows.** Each gives the nearest the camera comes to any vertex of the tree, wood or flower, from the companion on (4,000 steps per screen). The phone and small screens share the narrow path.

- **V2's phone dawn travel passes 0.39 m from its flowers.** [viasearch.ts](viasearch.ts) tried 168 `via` / `targetVia` pairs and found none that keeps both the wide and the narrow travel within `horizonTravel.test.ts`'s rules and clear of the tree.
- **V1's and V3's dawn path is within those rules:** the lowest point is 3.4 m wide and 3.45 m narrow, he is 2.56 m and 2.68 m away, it is clear of the trees around the rise (narrow margin 0.15 m), and it turns at most 2.15° a step.
- **A V1 build would have to look at the test's lowest-height rule.** V1's night camera itself sits at 3.4 m, which is exactly the rule's floor (`y > 3.4`).

### The header's name

The owner chose a header with no patch behind it (#158). The figure is the WCAG contrast of "Vitor Tavares" against the darkest and brightest 5% of what is behind it, with the text made transparent ([contrast.py](contrast.py), [contrast.jsonl](contrast.jsonl)). WCAG 2.2 SC 1.4.3 asks 4.5:1 for this size (as #169).

| Lowest for "Vitor Tavares" | Today | Tree +4 | V1 | V2 | V3 | D | F |
|---|---:|---:|---:|---:|---:|---:|---:|
| Katawaredoki, 1440×900 | 7.74 | 7.74 | **1.18** | 7.74 | **1.18** | 7.74 | 7.74 |
| Katawaredoki, 390×844 | 5.60 | 5.60 | **1.13** | **1.16** | **1.13** | 5.60 | 5.60 |
| Katawaredoki, 360×640 | 9.25 | 9.25 | **1.18** | **1.16** | **1.18** | 9.25 | 9.25 |
| `#constellations`, 1440×900 | 17.78 | 17.78 | 16.32 | 17.66 | **3.37** | 17.78 | 17.78 |
| `#horizon`, 390×844 | 11.08 | 11.08 | 11.08 | **1.19** | 11.08 | 11.08 | 11.08 |
| `#horizon`, 360×640 | 10.98 | 10.98 | 10.98 | **1.19** | 10.98 | **3.02** | 10.98 |

The other frames, and every other text (the menu button, the Horizon's lines), keep today's numbers.

**Why the large crown reaches the header.** A crown over him is 5 to 6 m tall. At Katawaredoki, with today's camera, its top-left reaches the screen's top-left corner, where the header's name is. This is an inference from the boards. The camera search did not include the header; that is the next thing to add if V1 goes forward.

## Cost

| | Flowers (light + stalked) | Triangles per tree | GLB (meshopt) | gzip -9 | Draw calls |
|---|---:|---:|---:|---:|---:|
| V1, V3 | 519 + 871 | 145,741 | 183,684 B | 130,148 B | +4 |
| V2 | 813 + 605 | 130,397 | 164,624 B | 119,189 B | +4 |
| V1s (6.8 cm) | 1,468 + 0 | 94,677 | 112,352 B | 89,789 B | +2† |
| D | 0 + 468 | 64,629 | 118,520 B | 86,842 B | +3 |
| F | 0 + 478 | 65,869 | 119,324 B | 87,436 B | +3 |

- † From V1s's GLB nodes (wood and light flowers); not counted in the browser.
- **What a tree is made of:** wood 6,597 triangles, a light flower 60, a stalked flower 106 plus two stalk pieces of 9.
- **The browser's counts match the files.** At Katawaredoki on desktop, V1's frame draws 1,022,656 triangles against 876,915 for the tree move alone (+145,741), and 37 draw calls against 33.
- **Moving the right-hand tree costs nothing to draw.** Its triangles and draw calls are unchanged.
- **The small flowers need no stalks.** At 6.8 cm none of V1s's flowers reaches the 21 px threshold on the path, so none is stalked; that is most of the saving.
- **GPU time was not measured in this issue.** #169's numbers (0.05 to 0.55 ms per tree on this computer, growing with the share of the frame the tree covers) suggest V1 costs more than D at Katawaredoki and at night, where it fills more of the frame. That is an inference.

## `journey.py` (this one merges)

`assets/blender/environment/journey.py` is the copy of `waypoints.ts` and `sampleJourney` that `build_grove.py` uses to choose the hero's stalked flowers. It now has #165's `horizon` waypoint (with its `narrow`) and the target's curve by `targetVia`.

- **The new test catches drift.** [journeyCopy.test.ts](../../../src/components/experience/camera/journeyCopy.test.ts) samples both at 2,001 progress values, wide (1440×900) and narrow (390×844), and compares position, target and vertical fov within 1e-6. It is skipped where python3 with numpy is missing.
- **It failed before the change.** At progress 0.8755 the wide position's x was 12.5999991 in journey.py against 12.5999960 on the page.

**The hero.** With the old and the new path, each of the hero's light and stalked flowers has the same largest size on screen (difference 0.0 px), and no flower newly crosses 21 px. These were approximate flower radii, from the GLB's instance scales. So a rebuild of the grove with the new `journey.py` should not change the hero's stalked flowers; that is an inference, as the grove was not rebuilt.

## Method and limits

- **The builds.**
  - Two static builds: clean `4d9d943` (`/today/`), and the same with [hill175.patch](hill175.patch) (`/proto/`). The committed `journey.py` change does not touch the page.
  - The variants' GLBs were dropped into the patch build's `out/`. They never went into the repository's `public/`.
  - Headless Brave with Vulkan ANGLE on an integrated AMD GPU, driven by raw CDP with [capture.mjs](capture.mjs) (#169's, with the 360×640 screen and the header's box). [jobs.json](jobs.json) lists all 285 captures.
- **Before every capture** the scene had loaded (`.scene-stage[data-ready="true"]`), the tab was visible, and the view was held.
- **The patch without parameters is today.** Its frames were byte-identical to the clean build's (md5) at Katawaredoki, on desktop and on the phone.
- **The frames differ where they should.** Every frame with an ume or a moved tree in view differs from its base (md5). Frames that should be equal are byte-identical: V1 and V3 at Katawaredoki on the phones (same tree, same camera), and the tree move at `#horizon` (out of the frame). Each image cited was looked at.
- **Headless Brave has no fine pointer,** so the desktop captures have touch-size star buttons (40 px). The header's bottom is at 76 px on all three screens.
- **The geometry is vertex-based.** It misses large faces between vertices (V2's trunk at the sun), so the screen checks in the tables come from the frames.
- **The moved tree's contact shade stays at the old spot.** The patch moves the instances and their crown only; a build would move the tree in `build_grove.py` and rebuild the grove.
- **To reproduce:**
  1. From a clean tree at `4d9d943`, run `npm ci` and `git apply docs/review/m06-16/hill175.patch`. You need Blender 5.3 with Sapling.
  2. For each variant, build the tree with `HILL_CAM='<cams.json entry>' blender --background --factory-startup --python-exit-code 1 --python docs/review/m06-16/build_ume175.py -- <raw.glb> <x> <z> <scale> <yaw> <ground>`. [builds.jsonl](builds.jsonl) has each one's arguments and report.
  3. Optimize it with `node docs/investigations/dawn-spike/optimize_ume.mjs <raw.glb> out/models/environment/ume-<name>.glb`.
  4. Run `npm run build`, serve `out/`, and open the addresses above.
  5. Run `capture.mjs`, `coverage.py` and `contrast.py` as in #169. The boards are the spike's [board.py](../../investigations/dawn-spike/board.py).
- **Not done:**
  - a real phone, and other GPUs and browsers;
  - GPU time;
  - the mesh check of #169 on the new trees;
  - shadows of the ume (the patch casts none) and wind;
  - a variant that turns or trims V1's crown to clear the header;
  - a night camera search that also checks the header and the names shown;
  - a denser crown of small flowers;
  - recordings of the travels.
