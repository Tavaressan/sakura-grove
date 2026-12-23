# Samples: an ume tree by or over where he lies

Issue [#166](https://github.com/Tavaressan/sakura-grove/issues/166). Made on 2026-12-22 against `main` at `a1adc39`. Samples only: nothing in `src/`, `assets/` or `public/` changed. The trees are the #156 spike's: [build_ume.py](../../investigations/dawn-spike/build_ume.py) and [optimize_ume.mjs](../../investigations/dawn-spike/optimize_ume.mjs) (rebuilt here, same bytes as in the spike), shown by its [prototype.patch](../../investigations/dawn-spike/prototype.patch), which still applies to `a1adc39`. The placements below use the prototype's own `?ume=x,z,scale,yaw` parameter, so no new code was needed. #165 (the real dawn) is still open, so the dawn view is the prototype's `?dawn=b`.

**Recommendation (opinion, from the boards; the numbers are measured):** placement **1, "over"**, with the **cluster** flowers. It is the one that reads as "he lies under a tree" at both Katawaredoki and `#constellations`, with the crown above and to the left of him; it keeps clear of the sun at Katawaredoki, of every star button and name and of the Horizon's text, and the journey's camera stays 3.6 m from it or more. The clusters read as a tree in bloom at the distances of these views; the single flowers read as bare twigs with white specks (see the [close-ups](#cluster-or-single-flowers)). One thing to settle with #165: the prototype's travel into the dawn passes 0.44 m from its crown, so the dawn's real travel has to go around it (below).

**The simpler alternative:** placement **3, "side"**, a tree 3 m to his right by the water. It is the furthest from every camera (1.6 m or more even on the prototype's dawn travel) and never enters the dawn frame, but he is beside a tree rather than under one, and on the phone at Katawaredoki it barely shows.

## The placements

His place is `RISE_POSITION` (10.6, 2.2, −7.5) in `scene/layout.ts`, facing the lake (−Z); `LyingDown` lays him back onto the level spot `LYING` (10.6, −6.6) of `build_grove.py`, so his head ends toward +Z, toward the Katawaredoki and `#constellations` cameras, and his feet toward the lake. One tree each, cluster flowers (`umelite`) unless the name says otherwise. Coordinates are x, z in metres; yaw turns the tree from +Z toward +X.

| | Where | x, z, scale, yaw | Address (add `#katawaredoki`, `#constellations`, or `dawn=b&…#horizon`) |
|---|---|---|---|
| **1. over** | Trunk 1.5 m to his left (from the cameras), its long low limb turned toward him, over his head and shoulders | 9.1, −6.7, 0.62, 255 | `?ume=9.1,-6.7,0.62,255&umelite` |
| **2. head** | Trunk 1.1 m past the top of his head, to the left; the crown between the night camera and him | 9.9, −4.8, 0.55, 135 | `?ume=9.9,-4.8,0.55,135&umelite` |
| **3. side** | Trunk 3 m to his right, on the lake side of the crown, not over him | 13.4, −8.2, 0.62, 15 | `?ume=13.4,-8.2,0.62,15&umelite` |
| **1, single flowers** | As 1 | as 1 | `?ume=9.1,-6.7,0.62,255` |

At scale 0.62 the tree is 2.3 m tall and 2.4 m across (3.73 and 3.95 m at scale 1).

**Why no crown sits squarely over his body** (measured with [search.ts](search.ts), a grid of 945 candidates; the boxes are the page's own): at Katawaredoki the line from the camera to the sun crosses over his body, about 0.5 m to his right of his middle and 1.3 m above the ground (computed from the camera, `AZIMUTH` and the 5.2° elevation in `scene/sunset.ts`), so a crown over him hides the sun; and at `#constellations` on the phone the star names come down to 427 px of 844, which most candidates at scale 0.7 (2.6 m tall) near him reached. Every candidate that put limbs over his whole body hit one of the two. On his right side, every candidate tried except the two furthest toward the lake (x 13.2 to 13.6, z −8.2) also falls on the Horizon's text in the dawn B frame, whose text corner is on that side. 1 is the closest to "over" that passes all three.

Dropped on the way: the same "head" idea right behind his head (10.25, −4.4, 0.55, 195) passed the screen checks but comes 0.98 m from the camera on the travel to Katawaredoki; the first tries at scale 0.75 to 0.85 covered star names ("Agent tooling", "Embedded and hardware") and, at his right (12.5, −7.6), the dawn's text.

## Boards

Today's frame in the first row, then 1, 2, 3, and 1 with single flowers; columns Katawaredoki, `#constellations` (star buttons on) and dawn B. Page text on, reduced motion on, the view held.

- [board-1440.jpg](board-1440.jpg), 1440×900 at 1×
- [board-390.jpg](board-390.jpg), 390×844 at 2×, touch
- [flowers-katawaredoki.jpg](flowers-katawaredoki.jpg) and [flowers-constellations.jpg](flowers-constellations.jpg): crops at 1:1 of 1, clusters against single flowers, desktop

What they show (opinion):

- **1, over.** At Katawaredoki the crown fills the upper left, its limbs leaning toward him, and stops short of the sun and its path on the lake. At night it is a white crown just above and left of him over the dark water, below the stars. At dawn it shows only at the right edge, behind his shoulder (on the phone, behind his left shoulder, under the header).
- **2, head.** A foreground tree at the left edge at Katawaredoki (trunk and lower crown cut by the frame); at night the crown sits in front of him on the left, the nearest to "over him" in that view, but it hides part of the slope and he reads smaller beside it. At dawn, the right edge, behind him.
- **3, side.** At Katawaredoki a full small tree on the right, in front of the big trunk, framing the sun from the other side; on the phone only a few twigs at the right edge. At night a white crown at the right edge of the water. Not in the dawn frame on either screen.
- Today's frame in each column is unchanged by the prototype without `?ume` (below).

### Cluster or single flowers

At Katawaredoki and at night the clusters give the crown a mass of white; the single flowers (1,694 of 3.2 cm each per tree, at scale 0.62 about 2 cm) are below a pixel or two at these distances and leave the dark wood to carry the tree: a bare tree with white specks, which at night nearly disappears into the trees behind (opinion). The spike noted the opposite trade up close (the clusters are the sakura's confetti in white); no view of the journey comes that close to these trees. That matches the owner's first reading on 2026-12-22 that the cluster version looks the most interesting.

## The stars, the text and the camera

**Star buttons, star names and the Horizon's text: none touched** (measured). For each of the 24 frames with a tree, the canvas alone (page text hidden) was compared with today's frame from the same build, pixel by pixel (a pixel counts as the tree's when a channel differs by more than 16 of 255), and the changed pixels were counted inside the box of every visible `.tool-star` button, every `.sky-name` and every text of the Horizon (`.horizon h2`, `.horizon-content` paragraphs and links, `.horizon-credit`, `.horizon-foot` buttons), read from the page at the same moment ([coverage.py](coverage.py), [coverage.jsonl](coverage.jsonl)). All counts are zero, except two device pixels inside the Horizon's title on the phone at dawn in 2 and 3. Those two pixels also differ between two loads of today's dawn frame with no tree at all (and 3 is not even in that frame: its draw calls are today's), so they are noise in that frame, not a tree.

**The camera stays out of the crowns** (measured with [measure.ts](measure.ts), output in [clearance.json](clearance.json)). Each tree's every vertex, wood and flowers of both kinds, was placed as the prototype places it (on the ground by a ray down to `Terrain_Ground`, scaled and turned), and the camera's position was sampled at 2,001 points from the companion to the end of the journey with `sampleJourney` and `waypointsFor` from `src/`, for both aspect ratios; the table gives the smallest distance from the camera to any vertex. (The search over the path uses every 7th vertex, then all of them at the nearest point.)

| Nearest approach of the camera | 1. over | 2. head | 3. side |
|---|---:|---:|---:|
| Today's journey, desktop | 3.63 m (at Katawaredoki) | 2.00 m (arriving at Katawaredoki) | 4.92 m |
| Today's journey, phone | 4.00 m | 2.32 m | 5.42 m |
| With the prototype's dawn B as the last view, desktop | **0.44 m** | **0.87 m** | 1.87 m |
| Same, phone | **0.61 m** | **0.99 m** | 1.64 m |

Today's journey keeps 2 m or more from all three. The prototype's dawn B is a straight line from the night camera (12.6, 3.9, −1.2) down to the close-up (10.05, 3.6, −10.0), over the crown of the rise at about 3.7 m, so it passes through any tree near him: 1 and 2 come within a metre of it, 3 does not. It is the prototype's travel, not #165's: whichever tree is chosen, the dawn's real travel has to keep out of it (a `via`, as the other travels have, and the tree added to `NEAR_TREES` in `horizonTravel.test.ts`).

## Cost per option

| | Triangles per tree | GLB (meshopt) | gzip -9 | Draw calls |
|---|---:|---:|---:|---:|
| Clusters (lite) | 19,341 (wood 6,597 + 354 × 36) | 71,748 B | 58,165 B | +2 per tree in view |
| Single flowers | 108,237 (wood 6,597 + 1,694 × 60) | 130,052 B | 105,497 B | +2 per tree in view |

The bytes are one GLB for any number of trees of the same shape, measured on the files. The triangles were checked in the browser: each tree in view adds exactly its count to the frame (for example, at Katawaredoki on desktop 876,915 today, 896,256 with a cluster tree, 985,152 with a single-flower tree). The prototype clones the tree, so each tree adds two draw calls; in production, as the spike says, it would be one more instanced prototype in `grove-environment.glb`.

**GPU time per frame**, ms, timer queries, the view held, reduced motion on; two page loads per case, four windows of 2.5 s each per load, the median of the eight windows and their range ([gpu.json](gpu.json)):

| View | Today | 1. over | 2. head | 3. side | 1, single |
|---|---|---|---|---|---|
| Katawaredoki, desktop | 2.65 (2.53–3.09) | 3.05 (2.91–3.21) | 2.98 (2.81–3.15) | 3.24 (2.98–3.57) | 2.75 (2.56–3.12) |
| Katawaredoki, phone | 1.52 (1.39–1.67) | 1.70 (1.62–1.87) | 1.68 (1.58–1.79) | 1.61 (1.56–1.81) | 1.63 (1.60–1.94) |
| `#constellations`, desktop | 3.74 (3.22–4.60) | 3.65 (3.55–4.78) | 3.84 (3.42–4.59) | 4.17 (3.39–4.65) | 3.53 (3.07–4.63) |
| `#constellations`, phone | 1.66 (1.40–1.77) | 1.74 (1.54–1.98) | 1.76 (1.59–2.07) | 1.80 (1.65–1.97) | 1.69 (1.60–1.93) |
| Dawn B, desktop | 2.47 (2.29–3.25) | 2.50 (2.44–3.13) | 2.58 (2.41–3.19) | 2.65 (2.26–3.14) | 2.46 (2.36–3.10) |
| Dawn B, phone | 1.74 (1.69–1.86) | 1.92 (1.84–2.19) | 2.13 (2.04–2.21) | 1.75 (1.64–1.84) | 1.87 (1.76–2.08) |

- **A tree costs up to about 0.4 to 0.6 ms**, where it takes the most of the frame (Katawaredoki on desktop, 6 to 8% of the pixels; the dawn on the phone for 2). At night on desktop the spread between windows (over 1 ms) is larger than any difference, so nothing can be read there.
- **The single flowers cost less GPU time than the clusters, not more**, though they draw 5.6 times the triangles: as in the #156 spike and the #71 spike, the frame time follows the pixels covered (the clusters cover about twice as many: 7.7% against 3.4% of the frame at Katawaredoki) more than the vertices. This is an inference from these numbers, not profiled. The clusters are cheaper in bytes (55% of the gzip) and triangles.

## Method and limits

- One static build of `a1adc39` with `prototype.patch` applied and the two ume GLBs in `public/models/environment/` (for the build only; reverted), served locally; headless Brave 159 with Vulkan ANGLE on an integrated AMD GPU, driven by raw CDP ([capture.mjs](capture.mjs), adapted from the spike's: it also records the boxes of the star buttons, star names and the Horizon's text; [jobs.json](jobs.json) lists the GPU and still jobs). Desktop 1440×900 at 1×; phone 390×844 at 2× with touch, which selects the mobile profile. GPU times are this computer's, not a phone's.
- Before every capture the scene had loaded (`.scene-stage[data-ready="true"]`, no `data-loading`, the tab visible), and reduced motion was on, so the camera snaps to the view and holds.
- **The prototype without `?ume` is today:** a second build of clean `a1adc39` gave byte-identical frames (md5) at Katawaredoki and `#constellations` on desktop and phone, except one device pixel on the lake in the phone's night frame. Two loads of the same build were identical in every frame except the dawn on the phone (two pixels).
- The frames with a tree differ from today's where expected (md5 differs; the changed share of the frame is in `coverage.jsonl`), and each image cited here was looked at.
- To reproduce: from a clean tree at `a1adc39` or later, `npm ci`, Blender 5.3, then `bash docs/investigations/dawn-spike/build_dawn.sh`, serve `out/`, and open the addresses above. The measures run from the repository root with the GLBs in place: `node --no-warnings --import ./scripts/companion/register.mjs docs/review/m06-10/measure.ts '{"over":[[9.1,-6.7,0.62,255]]}'` (and `search.ts`, see its header); `python3 docs/review/m06-10/coverage.py <results.json> today-c-d=over-c-d …`. Boards with the spike's [board.py](../../investigations/dawn-spike/board.py).
- **Not done:** a real phone; other GPUs and browsers; the trees' shadows (the prototype casts none) and wind; the views before Katawaredoki (not captured; the clearance above covers the camera from the companion on); a scroll recording of the travels; #165's real dawn view and travel, which did not exist yet; more than one tree at a time.
