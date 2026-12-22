# M06-6 — Stalked flowers where the camera comes close (#143)

The hero sakura now carries the Tanabata flower on a stalk wherever the camera comes close: on the low limb he points at, on the way into the papers and on the way out of them. Each of these flowers has its own stalk and calyx and grows from a spur on its twig. The rest of the crown keeps the light flowers. The crown looks the same in the opening ([crown/opening.jpg](crown/opening.jpg)). Up close, the flowers now hang from their twigs ([crown/inside-the-crown.jpg](crown/inside-the-crown.jpg)).

## Which flowers count as "close"

A flower gets a stalk if, at some point of the camera's path, its on-screen radius reaches **21 device px** at 1440×900 (DPR 1) or at 390×844 (DPR 2). The path is the whole journey, sampled at 20,000 points.

To get the path, [`journey.py`](../../../assets/blender/environment/journey.py) copies `waypoints.ts` into Python: the waypoints, the narrow-screen override, `sampleJourney` with its easing and `via` curves, and `cameraFov`. At each sample it projects every flower's bounding sphere.

**Why 21 px.** The stalk is 0.095 of the flower's radius wide. At 21 px of radius it is 2 px wide, which is the size at which a line stops reading as a speck. Below that, the stalk would be a sub-pixel line, which costs triangles and shows nothing. The curve is smooth, so no threshold is special:

| Threshold (px)         |    10 |    16 |    20 |    24 |    32 |    40 |    50 |  64 | 100 | 150 |
| ---------------------- | ----: | ----: | ----: | ----: | ----: | ----: | ----: | --: | --: | --: |
| Hero flowers, of 4,625 | 4,583 | 4,152 | 3,431 | 2,909 | 2,190 | 1,748 | 1,335 | 955 | 484 | 195 |

The camera flies **through** the crown between `#profile` and `#wishes`, and goes back through it between `#companion` and `#katawaredoki`. That is why most of the crown comes close at some point.

| Stretch where the flower is largest               |         Hero crown | Low limb (the pointed one) |
| ------------------------------------------------- | -----------------: | -------------------------: |
| Into `#wishes` (`profile>wishes`)                 |              2,782 |                   79 of 79 |
| At `#wishes` (the hold)                           |              0 (a) |                          — |
| Out of `#wishes` (`wishes>companion`)             |                 78 |                          — |
| Back through the crown (`companion>katawaredoki`) |                412 |                          — |
| **Picked**                                        | **3,272 of 4,625** |                     **79** |

(a) Every flower that is large at the hold is larger on the way in, so it is counted there. In the `#wishes` frame itself, 56 stalked flowers are in view at 1440×900, 55 at 390×844 and 54 at 360×640 (meshcheck).

On the pointed limb, all 79 flowers are picked: the camera passes over it on the way into `#wishes`.

## How a stalk grows

In `build_grove.py`, `stalk_routes` and `stalked_flowers` tie each picked flower to bark samples of its own group's wood (1 sample per cm²). Its stalk is a spur on the twig plus a green stalk, in the Tanabata limb's colors and proportions. Routes are tried in order:

1. **In place** (2,396 flowers). The flower stays where it was. It hangs from a bark point 0.6 to 2.0 radii away whose outward side faces the flower and whose line to the heart is clear.
2. **Moved out** (812). From the nearest bark point, a spur goes outward, and the stalk spreads at 3 angles × 8 azimuths × 2 lengths. The flower is placed at the stalk's end.
3. **Dropped** (143). This happens when no route keeps the flower's cup off the wood, off its own spur and off other stalks, and keeps its stalk out of every flower and petal (the light flowers and the Tanabata ones included).

Of 3,351 picked flowers, **3,208 are kept**. The crown has 4,561 flowers against 4,704 before (−3.0%). The median stalk is 0.74 flower radii long (10th–90th percentile: 0.55–1.33).

The stalked flowers use the **light flowers' material** (`Env_Blossom`, single-sided). The first build used the Tanabata limb's emissive, double-sided material. That made the near half of the crown visibly whiter and denser than the far half, which was the seam the issue warns about. Only double-sidedness was tested again, on the final build. It still made the crown denser, so it was rejected ([crown/double-sided-rejected.jpg](crown/double-sided-rejected.jpg): rows are before, after, and after double-sided).

**Seam.** [crown/which-are-stalked.jpg](crown/which-are-stalked.jpg) shows the opening frame twice. In the bottom copy, the stalked flowers are painted red. The boundary runs across the middle of the crown. In the top copy (as shipped), nothing marks it. This was checked on build 2 (3,213 stalked), which is the same code and material as the final build (3,208). Each frame of the travel strips below was looked at, and none shows a line.

## Mesh check (extends #132)

[`../m05-9/method/meshcheck.py`](../m05-9/method/meshcheck.py) now also reads `Sakura_Hero_Stalks` as wood and `Sakura_Hero_Blossoms_Stalked` as flowers. It counts `by_stalk`: flowers whose petals or cup touch a stalk other than their own. It exits with status 1 if any flower is cut. The build runs the same test and stops with `RuntimeError` otherwise.

It ran on the **published** files, decoded, with `INNER` 0.25 as in #132:

| Group                            | Flowers | Cut by wood | Cut by a stalk | `#wishes` in view (1440×900 / 390×844 / 360×640) |
| -------------------------------- | ------: | ----------: | -------------: | ------------------------------------------------ |
| Hero crown, light                |   1,353 |       **0** |          **0** | 0 / 0 / 0                                        |
| Hero crown and low limb, stalked |   3,208 |       **0** |          **0** | 56 / 55 / 54, 0 cut                              |
| Tanabata flowers                 |     157 |       **0** |          **0** | 75 / 60 / 60, 0 cut                              |
| Tanabata buds                    |      82 |       **0** |          **0** | 38 / 33 / 33, 0 cut                              |

One intermediate build had 1 flower whose own spur ran through a petal. The meshcheck caught it (`by_stalk` 1). Its exclusion had only covered the stalk entering the heart. The build now tests each flower's own spur against its cup.

## The flower he points at

Its heart is at the limb's tip, `[1.630, 1.639, −0.698]`, and it faces exactly between his eyes and the `#profile` camera (`facing · toward` = 1). The build checks this and stops if it drifts. In the #132 variants, a stalk had tilted it. Here it takes no stalk: the tip of the limb is its stem. It is the Tanabata flower with its calyx.

[pointed/close-ups.jpg](pointed/close-ups.jpg) shows it from the `#profile` side, from his eyes and from behind the limb. The top row is before and the bottom row is after.

## Papers and bird

Tested with headless Brave on the static build:

- **Papers:** the third paper was tapped, and the paper links were measured, at each size.
  - 1440×900: 5 of 5 take the pointer; smallest link 96×345 px.
  - 390×844: 5 of 5; 44×152 px.
  - 360×640: 5 of 5; 44×140 px.
  - The name shows at all 3 sizes. The sizes are identical to before.
- **Bird:** `tanabata.glb` is byte-identical: md5 `00777ce7…` for the source and `09eeff9d…` for the published file. The bird's perch is unchanged.

[wishes/desktop.jpg](wishes/desktop.jpg) is the `#wishes` frame, before on top and after below.

## Cost

**Bytes.** These are the published files after `npm run models:optimize`.

| `grove-environment.glb`               |       Raw | gzip -9                        |
| ------------------------------------- | --------: | ------------------------------ |
| Before (main, 05dacba)                |   965,104 | 698,880                        |
| **After, stalks instanced (shipped)** | 1,211,720 | **851,919** (+153,039, +21.9%) |
| After, stalks merged into the wood    | 1,491,136 | 1,143,001 (+63.5%)             |

**GPU time per frame.** Median of 3 rounds, in ms, measured with `EXT_disjoint_timer_query_webgl2` in headless Brave on this machine's GPU. Each row shows draw calls / triangles. The camera was held at the opening, at `#wishes`, and at progress 0.345 (in the crown, on the way into `#wishes`).

| View               | Before                | After (instanced)     | Δ GPU |
| ------------------ | --------------------- | --------------------- | ----: |
| Desktop, opening   | 4.20 ms · 48 / 1.03 M | 4.45 ms · 51 / 1.43 M |   +6% |
| Desktop, `#wishes` | 3.13 ms · 40 / 1.02 M | 3.56 ms · 44 / 1.42 M |  +14% |
| Desktop, travel    | 4.64 ms · 44 / 1.03 M | 5.17 ms · 47 / 1.43 M |  +12% |
| Phone, opening     | 2.51 ms · 33 / 0.47 M | 2.64 ms · 34 / 0.67 M |   +5% |
| Phone, `#wishes`   | 1.67 ms · 28 / 0.45 M | 1.99 ms · 30 / 0.65 M |  +19% |
| Phone, travel      | 2.76 ms · 31 / 0.46 M | 3.04 ms · 32 / 0.66 M |  +10% |

**Instanced or merged.** In one run of both, the GPU times were within noise of each other. Desktop: 4.13 / 3.49 / 4.95 ms instanced against 4.14 / 3.26 / 5.15 merged. Phone: 2.61 / 1.94 / 3.02 against 2.65 / 1.97 / 3.15. Merged costs 291 kB more gzip. **Instanced ships.** The merged path was removed from the build.

## Travel into and out of `#wishes`

In each strip, the top row is before and the bottom row is after. The frames were taken at the same progress, without reduced motion:

- [travel/into-desktop.jpg](travel/into-desktop.jpg): 0.300 → 0.375.
- [travel/into-phone.jpg](travel/into-phone.jpg): 0.300 → 0.375.
- [travel/out-desktop.jpg](travel/out-desktop.jpg): 0.420 → 0.610.
- [travel/out-phone.jpg](travel/out-phone.jpg): 0.420 → 0.610.

Two frames are byte-identical before and after: desktop 0.480 and phone 0.520. Both are framed on the bird, with no hero flower in view.

## Not done, and not verified

- **Opening stills.** The opening frame shifts slightly. Before against after: mean absolute difference 6.1 per channel at 1440×900 and 4.4 at 390×844. Mean luminance is 145.0 → 144.9 and 151.1 → 150.8. The stills in `src/app/stills/` were not regenerated, because `src/` was out of scope for this issue. They should be redone when `src/` is free.
- **Flowers seen from behind.** With single-sided petals, a stalked flower seen from behind shows only its calyx and the backs of its petals, culled where the material culls them. Before, the light flowers behaved the same way.
- **Platforms.** The GPU numbers come from one machine's GPU through headless Brave. No real phone was measured.
- **Video.** No video was made: the frame strips stand in for it.

## Method

- [`method/measure.mjs`](method/measure.mjs): GPU time, draw calls and triangles per view, with the travel view added to #132's script.
- [`method/travel.mjs`](method/travel.mjs): frames by progress.
- [`method/sitecap.mjs`](method/sitecap.mjs): paper taps at 3 sizes.
- The mesh check uses [`../m05-9/method/decode.mjs`](../m05-9/method/decode.mjs) and [`../m05-9/method/meshcheck.py`](../m05-9/method/meshcheck.py), with `INNER` 0.25.
