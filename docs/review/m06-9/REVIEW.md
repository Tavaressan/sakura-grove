# M06-9 — The stalked flower in front of the papers, repositioned (#155)

A large stalked flower came in with #143. Its long green stalk crossed in front of the Caféy and Delphos papers in the `#wishes` view. That flower now sits higher up and to the right, on its twig above the limb, between the UP Barber and Gisele Tavares cords. No stalked flower or stalk of #143 covers a paper anymore, either its sheet or its cord, at 1440×900, 390×844 or 360×640.

[wishes/desktop.jpg](wishes/desktop.jpg) shows 1440×900 with before on top and after below. [wishes/phone.jpg](wishes/phone.jpg) (390×844) and [wishes/small.jpg](wishes/small.jpg) (360×640) show before on the left and after on the right.

## Measured, not by eye

[`method/papercheck.py`](method/papercheck.py) rasterizes the `#wishes` frame in device pixels. It uses the camera of `journey.py`, which copies `waypoints.ts`, and DPR 1, 2 and 2. In that frame it draws:

- the five hung papers, at rest, from `tanabata.glb`: the sheet and, separately, the cord;
- every triangle of `Sakura_Hero_Blossoms_Stalked` and `Sakura_Hero_Stalks`.

A pixel counts when a flower or stalk covers a sheet and is in front of it (`front_px`). Pixels behind a sheet (`behind_px`) and pixels over a cord (`cord_px`) are counted separately. The script exits with 1 if a stalked flower or stalk covers a sheet or a cord.

| Published files                        | Screen   | Stalked flowers on a sheet (px) | Stalks on a sheet (px) | Behind a sheet (px) | On a cord (px) |
| -------------------------------------- | -------- | ------------------------------: | ---------------------: | ------------------: | -------------: |
| Before (main, f873a89)                 | 1440×900 |                   3 flowers, 8,641 |              1, 547 |               1,650 |             52 |
|                                        | 390×844  |                   3 flowers, 6,803 |              1, 438 |               1,311 |             37 |
|                                        | 360×640  |                   3 flowers, 5,744 |              1, 366 |               1,099 |             30 |
| **After**                              | all three |                           **0** |                  **0** |               **0** |          **0** |

The three flowers in front were:

- the large one over Caféy and Delphos, whose stalk crosses the top of Delphos;
- a foreground flower of #115, whose petal touched the lower left corner of Vetor;
- a small one at the lower left corner of Caféy.

The light flowers and the Tanabata limb's own flowers and buds cover no sheet from the front, before or after.

An intermediate build (2) cleared every sheet but put the large flower on the limb, right over the Delphos knot: 352 px on the cord at 1440×900. That is why the cord counts too.

## How the build places them

In `build_grove.py`, `paper_views` builds each paper's silhouette and projects it for the `#wishes` camera at the three screens. The silhouette has two parts:

- **The sheet**, at rest (`build_tanabata.PAPERS`, `WIDTH`, `HEIGHT`). It gets 1.5 cm of room on the sides and below for the wind sway, which is at most 0.045 rad on a cord of up to 0.375 m (`Tanabata.tsx`). It also gets 2.5 cm of depth for the sheet's curl.
- **The cord**, from the top of the limb down to the sheet, with 1.2 cm of room on each side.

All six papers in the GLB are tested. The scene hangs the first `PROJECT_COUNT` (5 today), so the sixth is covered too if a project is added. A flower's cup or stalk "covers a paper" if its convex outline on screen meets one of these silhouettes, in front of the paper or behind it.

`stalked_flowers` first runs exactly as in #143. Only a flower whose chosen route covers a paper searches again. That second search keeps every #143 rule (no wood, no stalk through a flower, no cup on another stalk) and adds the paper rule. It uses a generator of its own, `default_rng((155, n))`, so the shared stream does not shift and no other flower moves. If none of the #143 routes works, the spur may also leave from other points of the same twig, up to 4 flower radii away (`along_twig`).

| Build                     | Stalked flowers kept | Rerouted for a paper | Dropped for a paper |
| ------------------------- | -------------------: | -------------------: | ------------------: |
| Before (main)             |                3,208 |                    — |                   — |
| Without `along_twig`      |                3,207 |                    8 |                   1 |
| **Shipped**               |            **3,208** |               **10** |               **0** |

No flower was deleted. The 10 rerouted flowers are the only instances that changed in `Sakura_Hero_Blossoms_Stalked`, together with their own spurs and stalks in `Sakura_Hero_Stalks`. All of them sit near the papers. Each moved between about 3 and 23 cm (old and new positions paired by proximity). The large flower moved the most, about 23 cm to the right and up. The light flowers (`Sakura_Hero_Blossoms`) are identical.

## What stays

- **The foreground flowers of #115**, lower left: still there, between the camera and the papers. The one that touched Vetor moved about 9 cm along its twig and now sits below the paper's lower left corner, clear of it.
- **Mesh check (#132/#143)**, on the published files decoded, with `INNER` 0.25: 0 cut by wood, 0 by a stalk, in every group (1,353 light, 3,208 stalked, 157 Tanabata flowers, 82 buds). In the `#wishes` frame: 56 / 55 / 52 stalked flowers.
- **The pointed flower**: heart `[1.630, 1.639, −0.698]`, facing `[−0.022, −0.098, 0.995]`, as before. The build's own check passes.
- **Papers**: 5 of 5 take the pointer at all three sizes, with the same link sizes as before (1440×900: 96–98 × 345–353 px; 390×844: 44 × 152–156; 360×640: 44 × 140–144). Tapping the third shows "Delphos".
- **`tanabata.glb`**: byte-identical (published md5 `09eeff9d…`).

## Travel into `#wishes`

In each strip, the top row is before and the bottom row is after. The frames are at progress 0.300, 0.315, 0.330, 0.345, 0.360, 0.375 and 0.390, without reduced motion:

- [travel/into-desktop.jpg](travel/into-desktop.jpg)
- [travel/into-phone.jpg](travel/into-phone.jpg)

Up to 0.345, the camera is still in the crown and the two rows differ in only 1 to 228 pixels (fuzz 3%).

## Opening stills

The opening frame changes by a few pixels. Against main, the live opening differs in 10 pixels at 1440×900 and 14 at 390×844 (fuzz 3%). Two captures of main against each other differ in 0. So the three stills in `src/app/stills/` were redone by the method of [the M03 review](../m03/scene-still/REVIEW.md):

- reduced motion, scrollbars hidden;
- the narrow still resized with Lanczos (Pillow);
- `avifenc -q 45 -s 0 -y 420 -d 8`.

The same procedure run on main reproduces the committed stills exactly: decoded MAE 0 for all three, and the same byte sizes for wide and portrait.

| Still                | Before (B) | After (B) |
| -------------------- | ---------: | --------: |
| `hero-wide.avif`     |    149,658 |   149,686 |
| `hero-narrow.avif`   |     44,503 |    44,527 |
| `hero-portrait.avif` |     60,418 |    60,337 |

## Cost

| `grove-environment.glb` | Raw       | gzip -9 |
| ----------------------- | --------: | ------: |
| Before (main)           | 1,211,720 | 851,897 |
| After                   | 1,211,720 | 851,933 |

The instance counts are the same. Only the positions of 10 flowers and their stalks changed.

## Not done, and not verified

- **Swaying papers.** The papers were measured at rest. The room on the silhouette covers the sway in theory, but no frame of the sway was measured.
- **Travel by projection.** The travel into `#wishes` was checked by eye on the strips, not by projection. The issue asks for projection only in the `#wishes` frame.
- **Real phones.** No real phone was used. Everything was captured in headless Brave on this machine's GPU, on the static build.
- **Port.** The server ran on port 31555, not 3155: another session's server already held 3155.

## Method

- [`method/papercheck.py`](method/papercheck.py): the measurement above. It runs on the exported GLBs or on the published ones decoded with [`../m05-9/method/decode.mjs`](../m05-9/method/decode.mjs).
- [`method/cap.mjs`](method/cap.mjs): captures over raw CDP, covering the `#wishes` frame, paper taps, travel frames and the still PNGs.
- The mesh check is [`../m05-9/method/meshcheck.py`](../m05-9/method/meshcheck.py) with `INNER` 0.25.
