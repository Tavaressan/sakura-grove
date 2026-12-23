# Samples: the ume he lies under, with the sakura's flowers in white

Issue [#169](https://github.com/Tavaressan/sakura-grove/issues/169). Made on 2026-12-22 and 23 against `main` at `815a6f4`, which has #165's dawn (the real `#horizon` view and its travel) and #166's samples ([m06-10](../m06-10/REVIEW.md)). Samples only: nothing in `src/`, `assets/` or `public/` changed. The tree is the #156 spike's wood ([build_ume.py](../../investigations/dawn-spike/build_ume.py), unchanged) with the hero sakura's flowers in white, built by [build_ume_white.py](build_ume_white.py) and shown by a small patch, [ume169.patch](ume169.patch) (`?ume=x,z,scale,yaw&umeglb=<variant>`).

**Recommendation (opinion from the boards; the numbers are measured):** no variant gives "he lies under it" and keeps every check, so this is the owner's trade:

- If the sun at both ends must stay clear, **F, by the water**, is the only one of the six that fails nothing (and the only kind the search of 6,048 placements found: 42 placements, all about 3 m from him, none over him). He lies beside a tree, not under it.
- If "under the tree" comes first, **D, over him**, is the most "under" (its crown is right over his body) and covers no star, name or text, but it **hides the sun at Katawaredoki and at the dawn**, and #165's dawn travel passes **0.42 m** from its flowers. Choosing it means moving the dawn's camera path and accepting, or moving, both suns.
- **A, today's place 1 of #166, no longer passes**: with #165's real dawn its crown hides the rising sun on desktop and the dawn travel goes **through** it (0.00 m). The larger B and C keep both of those failures and add star buttons and names covered at `#constellations` and the header's name over flowers (down to 1.18:1 on the phone at `#horizon`).

**The simpler alternative to weigh first:** the flowers of the sakura in white at the hero's size (13.6 cm across) read large on a 2.3 m tree, and nearly every flower of these trees comes within the #143 threshold somewhere on the path (all of D's, E's and F's; all but 35 to 188 of A's, B's and C's), so they are stalked flowers (106 triangles each, plus two stalk pieces). If the cluster or single-flower ume of #166 (which the owner found interesting) is kept and only the place changes, the cost is lower, and the place question is the same as here.

## What was built

- **Wood:** `build_ume.ume_tree()`, the spike's, same seed, first draw, unchanged; 6,597 triangles.
- **Flowers: the hero's, in white.** `build_grove.hero_flower` made from Sapling's flower exactly as the hero's is (`sapling_tree`, `flower_fits`; 60 triangles, 6.8 cm radius at the hero's scale), with its three colours replaced. **Density as the hero crown's:** Sapling (Hill Cherry preset) puts the flowers along the twigs of its last level; on the hero that is **16.23 flowers per metre** of those twigs (5,327 flowers on 328.2 m; [hero_density.py](hero_density.py)). On the ume the last level is its thinnest limbs and their shoots of the year (34.8 m of them at scale 0.62, 56.1 m at 1.0, after the page's scale), so 570 to 921 flowers per tree, set along them at Sapling's leaf angles (45° off the twig, turning 77° from one to the next). Then `build_grove.clear_of_wood`, as for the hero (turned or pushed off the bark; 12 to 20 dropped per tree).
- **Stalked flowers (#143):** `build_grove.stalked_flowers`, unchanged, with `build_tanabata.flower()` in white, the 21 device px rule, 1440×900 at 1× and 390×844 at 2×. The camera path is [journey169.py](journey169.py): `assets/blender/environment/journey.py` with #165's `horizon` waypoint and `targetVia` added. That file on `main` still has the pre-#165 `horizon` (a finding for the hero too, below). **Result: every flower of every variant reaches the threshold** (A, B and C keep 35, 179 and 188 light flowers that the camera never sees closer than 21 px; D, E and F none). The flowers reach it on the travel to Katawaredoki and, mostly, on the dawn's travel and at `#horizon`: the dawn's close camera (fov 32°, 3 to 5 m away) draws a 6.8 cm flower over 21 px. 64 to 93 flowers per tree found no stalk route and were removed, as the hero's are.
- **The sizes are the hero's, not the tree's:** the GLB is in the tree's own space, as the spike's, and the flowers are sized against the placement so that after the page's scale they are the hero's real size. So each variant has its own GLB (the stalked choice depends on where it stands, too).

**The colour.** Petals `#fbf8f1` at the heart's side to `#ffffff` at the edge, the heart `#dfe3b8` (a faint green), stamens `#f4f0dc` with anthers `#e2b947`, the stalked flower's calyx `#6e3433`. These are the spike's ume tones (build_ume.py). Sources: *Prunus mume* flowers "have colors in varying shades of white, pink, and red" and are 2 to 2.5 cm across ([Wikipedia, *Prunus mume*](https://en.wikipedia.org/wiki/Prunus_mume), read 2026-12-22; its size sentence cites eFloras, the Flora of China; the reference of the colour sentence was not checked); the stamens are "thin white filaments tipped with yellow anthers" (an image caption of the cultivar 'Big Joe' on [NC State Extension's *Prunus mume*](https://plants.ces.ncsu.edu/plants/prunus-mume/), read 2026-12-22, which gives the species' colour as pale pink). Wikipedia is a secondary source; the primary ones could not be read. The faint green heart follows the white "green calyx" form (綠萼型, listed by Wikipedia) and is a choice, not a measured colour: no source read gives the heart's tone. eFloras (the Flora of China itself) and Kew's POWO refused the requests (HTTP 403). At night the white reads lavender-blue under the night light, as the hero's pink does.

## The six variants

His place: `LYING` (10.6, −6.6) of `build_grove.py`, head toward +Z (toward the Katawaredoki and `#constellations` cameras). x, z in metres; yaw from +Z toward +X. "Over" is the share of the tree's points above his body (x 10.25 to 10.95, z −7.6 to −5.8, more than 1 m up), from [search.ts](search.ts).

| | Where | x, z, scale, yaw | Over him | Address (add `#katawaredoki`, `#constellations` or `#horizon`) |
|---|---|---|---:|---|
| **A** | #166's placement 1, as it was | 9.1, −6.7, 0.62, 255 | 0.06 | `?ume=9.1,-6.7,0.62,255&umeglb=v0` |
| **B** | A, larger | 9.1, −6.7, 0.85, 255 | 0.17 | `?ume=9.1,-6.7,0.85,255&umeglb=v1` |
| **C** | A, larger still | 9.1, −6.7, 1.0, 255 | 0.21 | `?ume=9.1,-6.7,1,255&umeglb=v2` |
| **D** | Over him: trunk by his left hip (from the cameras), the crown over his body | 10.4, −7.0, 0.62, 180 | 0.46 | `?ume=10.4,-7,0.62,180&umeglb=v3` |
| **E** | Right side, large, limbs over him from the lake side | 11.6, −7.4, 1.0, 300 | 0.21 | `?ume=11.6,-7.4,1,300&umeglb=v4` |
| **F** | By the water, 3 m to his right; passes every check | 12.8, −8.2, 0.62, 0 | 0 | `?ume=12.8,-8.2,0.62,0&umeglb=v5` |

D and E were chosen from the search ([search-summary.json](search-summary.json)): D has the most "over" of the scale-0.62 trees that touch no star, name or text; E is the largest tree over him that keeps clear of the dawn's sun and travel. F is the passing placement that keeps furthest from the camera (1.79 m). At scale 0.62 the tree is 2.3 m tall; at 1.0, 3.7 m.

## Boards

Today's frame in the first row, then A to F; columns Katawaredoki, `#constellations` (star buttons on) and the real `#horizon` dawn. Page text on, reduced motion on, the view held.

- [board-1440.jpg](board-1440.jpg), 1440×900 at 1×
- [board-390.jpg](board-390.jpg), 390×844 at 2×, touch
- [flowers-1to1.jpg](flowers-1to1.jpg): crops at 1:1 of the flowers close up. A and D on the dawn's travel at 1,032 svh (motion on, the closest frames before the camera reaches the crowns), A at Katawaredoki and B at `#constellations`, desktop.

What they show (opinion):

- **A.** As in #166 at Katawaredoki and at night, a white crown to the upper left of him. At `#horizon` it is behind his left shoulder, right where the rising sun is: the sun is gone on desktop.
- **B, C.** The same, larger: at Katawaredoki the crown fills the left third and reaches the header's name; at night it rises into the star names on the left; at `#horizon` a wall of flowers behind him, and on the phone around the header's name.
- **D.** The one where he reads as lying under a tree: at Katawaredoki its trunk rises just behind his left hip and the crown spreads over him and over the sun (a sliver of the disc shows at the crown's edge); at night the crown is over him, below the stars; at `#horizon` its flowers fill the space around his head and shoulders and hide the sun.
- **E.** A big tree with its trunk at his feet: at Katawaredoki it stands between him and the lake, beside the sun; at night it covers most of the right constellations; at `#horizon` its trunk and limbs fill the left foreground, over the Horizon's text.
- **F.** A small tree at the water on the right at Katawaredoki and at night, apart from him; not in the dawn frame.
- **Close up**, the flowers are the sakura's, five notched petals, white with a green heart and yellow anthers, each on its stalk and spur (the stalks are visible as thin dark lines at 1:1).

## The checks

**Measured two ways.** On the frames: the canvas alone (page text hidden) against today's frame from the same build, a pixel counting as the tree's when a channel differs by more than 16 of 255, counted inside every visible star button, star name and Horizon text box read from the page ([coverage.py](coverage.py), [coverage.jsonl](coverage.jsonl)), and within 45 px of the sun's centre. And from the geometry: every vertex of the tree as placed, the camera from `sampleJourney` and `waypointsFor` of `src/` (main's, with #165), the suns from `sunAt` and `dawnSunAt` of `src/`, projected ([measure.ts](measure.ts), [measure.json](measure.json)). The projected suns were checked against today's frames (they fall on the disc).

| | A | B | C | D | E | F |
|---|---|---|---|---|---|---|
| **Sun at Katawaredoki**, desktop | clear (140 px) | clear (82 px) | clear (98 px) | **hidden** (centre covered, 44% of the 45 px disc) | grazed (26 px, 16%) | clear (216 px) |
| same, phone | near (36 px, 1%) | grazed (23 px, 7%) | grazed (24 px, 8%) | **hidden** (centre, 58%) | **hidden** (centre, 21%) | clear (106 px) |
| **Sun at `#horizon` (dawn)**, desktop | **hidden** (centre, 82%) | half (39%) | **hidden** (centre, 89%) | **hidden** (centre, 94%) | clear (101 px) | not in frame |
| same, phone | partly (10%) | partly (19%) | partly (18%) | partly (41%) | clear (54 px) | not in frame |
| **Star buttons and names**, desktop | none | 3 buttons, 2 names | 10 buttons, 6 names | 1 name (13 px) | 19 buttons, 11 names | none |
| same, phone | 1 name (3 px) | 1 button, 1 name | 4 buttons, 3 names | none | 8 buttons, 4 names | none |
| **The Horizon's text**, desktop | none | none | none | none | **7 texts** (title, Email, Résumé, credit) | none |
| same, phone | none | none* | none* | none | none* | none |
| **Camera, travel to Katawaredoki**, desktop / phone | 3.62 / 3.97 m | 3.28 / 3.58 m | 3.25 / 3.55 m | 2.94 / 3.39 m | 3.01 / 3.50 m | 4.66 / 5.17 m |
| **Camera, dawn travel (#165)**, desktop / phone | **0.00 / 0.01 m** | **0.01 / 0.03 m** | **0.19 / 0.21 m** | **0.42 / 0.42 m** | 1.47 / 1.45 m | 1.78 / 1.88 m |
| **The header's name** (contrast, below) | as today | as today | **4.43** and **2.31**:1 | **3.68** and **1.18**:1 | as today | **1.54** and **1.18**:1 | as today |
| **Fails** | dawn sun, dawn travel | dawn sun, stars, dawn travel, header | dawn sun, stars, dawn travel, header | both suns, dawn travel | Katawaredoki sun, stars, Horizon text, header | **none** |

Pixel percentages: the share of the 45 px disc around the sun's centre that the tree changes; px: the nearest tree point to the sun's centre on screen. "Partly" means the disc's centre stays visible. The camera rows give the nearest the camera comes to any vertex of the tree, wood or flower, from the companion on (4,000 steps per screen); the dawn travel's nearest points are at 1,040 to 1,046 svh, between `#constellations` (980) and `#horizon` (1,120), and E's and F's at 1,039 and 1,120.

\* Three device pixels at the foot of the title's box on the phone change in B, C and E alike, at the same three places (by up to 43 of 255), though the three trees stand in different places. They do not change between three loads of today's frame, so they are not load noise; the cause was not found. Three pixels are below anything visible, so they are left out of the table.

- **A and #165.** #166 chose place 1 against the prototype's dawn B; #165 made the real dawn come around his left side, through (8.2, 3.9, −8.1) at mid-travel, over the slope where A, B and C stand, and turned the view 15°, which put the rising sun behind his left shoulder, where A's crown is. Both checks it passed in #166 now fail.
- **"Over him" and the suns.** The line from the Katawaredoki camera to the setting sun crosses over his body at about 3.5 m up (x ≈ 11.1), and the line from the dawn camera to the rising sun runs over his head toward +Z at about 3.9 to 4.2 m (x ≈ 10.3 to 9.9). A crown over him at these heights is in one or both lines: every candidate of the search with any share over him failed a sun, the dawn travel, or both.

## Cost per variant

| | Flowers (light + stalked) | Triangles per tree | GLB (meshopt) | gzip -9 | Draw calls |
|---|---:|---:|---:|---:|---:|
| A | 35 + 438 | 63,009 | 119,944 B | 86,556 B | +4 |
| B | 179 + 522 | 82,065 | 134,136 B | 96,487 B | +4 |
| C | 188 + 649 | 98,353 | 148,508 B | 106,020 B | +4 |
| D | 0 + 468 | 64,629 | 118,520 B | 86,843 B | +3 |
| E | 0 + 811 | 107,161 | 156,164 B | 111,775 B | +3 |
| F | 0 + 478 | 65,869 | 119,324 B | 87,437 B | +3 |

Triangles: wood 6,597, a light flower 60, a stalked flower 106, a stalk piece 9 (two per stalked flower). For comparison, #166's cluster tree was 19,341 triangles and 58,165 B gzip, its single-flower tree 108,237 and 105,497 B. The draw calls are the GLB's nodes (wood, light flowers when any, stalked flowers, stalks); in production the tree would be one more group in `grove-environment.glb`.

**GPU time per frame**, ms, timer queries, the view held, reduced motion on, page text hidden; two page loads per case, four windows of 2.5 s each per load, the median of the eight windows and their range ([gpu.json](gpu.json)):

| View | Today | A | B | C | D | E | F |
|---|---|---|---|---|---|---|---|
| Katawaredoki, desktop | 2.41 (2.36–2.66) | 2.58 (2.55–2.61) | 2.69 (2.63–2.84) | 2.75 (2.70–2.79) | 2.72 (2.71–2.78) | 2.81 (2.78–2.88) | 2.61 (2.55–2.67) |
| Katawaredoki, phone | 1.18 (1.13–1.23) | 1.33 (1.24–1.40) | 1.35 (1.32–1.50) | 1.48 (1.38–1.54) | 1.42 (1.38–1.61) | 1.54 (1.49–1.72) | 1.28 (1.22–1.40) |
| `#constellations`, desktop | 3.01 (2.97–3.02) | 3.12 (3.08–3.29) | 3.17 (3.13–3.58) | 3.22 (3.18–3.25) | 3.13 (3.04–3.30) | 3.27 (3.24–3.32) | 3.09 (3.08–3.15) |
| `#constellations`, phone | 1.34 (1.32–1.42) | 1.39 (1.36–1.47) | 1.44 (1.36–1.53) | 1.46 (1.40–1.48) | 1.40 (1.34–1.49) | 1.47 (1.44–1.58) | 1.39 (1.31–1.45) |
| `#horizon`, desktop | 2.19 (2.14–2.22) | 2.29 (2.23–2.34) | 2.41 (2.36–2.59) | 2.45 (2.39–2.49) | 2.58 (2.56–2.63) | 2.68 (2.61–2.82) | 2.18 (2.14–2.30) |
| `#horizon`, phone | 1.49 (1.45–1.62) | 1.71 (1.64–1.81) | 1.90 (1.83–2.02) | 1.79 (1.69–1.87) | 2.02 (1.98–2.08) | 1.70 (1.62–1.79) | 1.56 (1.44–1.59) |

- **A tree costs about 0.05 to 0.55 ms** on this GPU: least at night (0.05 to 0.26 ms), most at the dawn, where it is closest and largest on screen (D +0.39 ms on desktop and +0.53 ms on the phone, E +0.49 ms on desktop). F costs nothing measurable at `#horizon`, where it is out of the frame.
- The triangles counted in the browser match the files: each tree in view adds its own count to the frame (at Katawaredoki on desktop 876,915 today, 939,924 with A, 984,076 with E). The draw calls go up by 3 or 4 (by 1 for F on the phone at `#horizon`, out of the frame: the wood's bounds alone pass the frustum test, +6,597 triangles, the wood's).
- As in #166, the time follows the share of the frame the tree covers more than its triangles: E draws 66% more triangles than D, and costs 0.09 ms more at Katawaredoki on desktop but 0.32 ms less at the dawn on the phone, where D fills more of the frame (18% of it changed against 4%, [coverage.jsonl](coverage.jsonl)). An inference from these numbers, not profiled.

## The header's name over the crowns

The owner chose the header with no patch behind it (#158), so a crown behind the name matters. WCAG contrast of the name against the darkest and brightest 5% of what is behind it, text made transparent ([contrast.py](contrast.py), from #165's; [contrast.jsonl](contrast.jsonl); WCAG 2.2 SC 1.4.3 asks 4.5:1 for this size):

| Lowest for "Vitor Tavares" | Today | A | B | C | D | E | F |
|---|---:|---:|---:|---:|---:|---:|---:|
| Katawaredoki, desktop | 7.74 | 7.74 | **4.43** | **3.68** | 7.74 | 7.74 | 7.74 |
| `#horizon`, desktop | 8.99 | 8.99 | 8.99 | 8.99 | 8.99 | **1.54** | 8.99 |
| `#horizon`, phone | 11.08 | 11.08 | **2.31** | **1.18** | 11.08 | **1.18** | 11.08 |

The other frames (Katawaredoki on the phone, `#constellations` on both) and every other text keep today's numbers. A, D and F leave the header as it is.

## Mesh check

No flower is cut by the wood or by another flower's stalk, in any of the six ([meshcheck.json](meshcheck.json)): the check of #132/#143 ([meshcheck.py](../m05-9/method/meshcheck.py)), run unchanged on each published GLB (decoded with [decode.mjs](../m05-9/method/decode.mjs)) by [meshcheck_ume.py](meshcheck_ume.py), which only adds the ume's node names to its lists. As a control, A with its stalked flowers moved onto the wood's vertices fails it (68 of 438 cut). `build_ume_white.py` also stops if `clear_of_wood` or `cut_by_wood_or_stalks` leaves any flower cut.

## A finding for the hero tree

`assets/blender/environment/journey.py`, which `build_grove.py` uses to choose the hero's stalked flowers, is a copy of `waypoints.ts` and `sampleJourney` "to change together", but it still has the `horizon` waypoint from before #165 and no `targetVia`. It probably changes nothing for the hero (the new dawn view and travel are 6 to 8 m from its crown; not measured here), but the copy is out of date. [journey169.py](journey169.py) is the updated copy used for these samples.

## Method and limits

- One static build of `815a6f4` with [ume169.patch](ume169.patch) (`/proto/`) and one of clean `815a6f4` (`/today/`), served locally; the variants' GLBs dropped into the patch build's `public/models/environment/` (they never went into the repository's `public/`). Headless Brave (Chromium 159) with Vulkan ANGLE on an integrated AMD GPU, driven by raw CDP with [capture.mjs](capture.mjs) (#166's, plus `motion` and `svh` for the close-ups); [jobs.json](jobs.json) lists every capture. Desktop 1440×900 at 1×; phone 390×844 at 2× with touch. GPU times are this computer's, not a phone's.
- Before every capture the scene had loaded (`.scene-stage[data-ready="true"]`, no `data-loading`, the tab visible); reduced motion on except in the close-ups.
- **The patch without `?ume` is today:** the clean build and the patch build gave byte-identical frames (md5) at Katawaredoki and `#horizon` on both screens and at `#constellations` on the phone; at `#constellations` on desktop one pixel differs, by less than the 16 of 255 threshold. Every frame with a tree in view differs from today's (md5); F's phone frame at `#horizon`, where F is out of view, is byte-identical to today's. Each image cited was looked at.
- The placement search used A's GLB (flowers sized for scale 0.62) and every 15th point for all scales; the six variants were then measured with their own GLBs and every point. The numbers can differ slightly between the two (for example D's 8 points in the Horizon's title on the phone in measure.ts, 0 pixels on the frame); the table uses the frames for the screen checks and measure.ts for the camera.
- To reproduce: from a clean tree at `815a6f4`, `npm ci`, Blender 5.3 with Sapling Tree Gen 1.3.0, `git apply docs/review/m06-13/ume169.patch`; for each variant, the ground from `node --no-warnings --import ./scripts/companion/register.mjs docs/review/m06-13/measure.ts '{"a":[9.1,-6.7,0.62,255,"-"]}'`, then `blender --background --factory-startup --python-exit-code 1 --python docs/review/m06-13/build_ume_white.py -- <raw.glb> 9.1 -6.7 0.62 255 2.2197` ([builds.jsonl](builds.jsonl) has each one's arguments and report) and `node docs/investigations/dawn-spike/optimize_ume.mjs <raw.glb> public/models/environment/ume-v0.glb`; `npm run build`, serve `out/`, open the addresses above. Boards with the spike's [board.py](../../investigations/dawn-spike/board.py).
- **Not done:** a real phone; other GPUs and browsers; the trees' shadows (the patch casts none) and wind (#164 is on wind and petals); more than one tree; petals falling from the ume; a recording of the travels; a version with the flowers at the ume's life size (2 to 2.5 cm), which the issue did not ask for.
