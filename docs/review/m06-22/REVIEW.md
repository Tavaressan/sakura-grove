# The ume V1 over him: the phones' night camera first

Issue [#196](https://github.com/Tavaressan/sakura-grove/issues/196). Made on 2026-12-23 against `main` at `69e8ab0`, where the right-hand tree already stands at x 19.2 (#191). This first part is samples only: nothing in `src/`, `assets/` or `public/` changed. The build waits for the owner's pick below.

The tree is V1 as #175 built it, unpruned (the owner's pick), built again with [build_ume192.py](../m06-21/build_ume192.py) without `PRUNE` and with the camera set `night-a` (stalked flowers chosen for that path). 1,468 flowers, 144,209 triangles.

## What the owner asked

On the desktop, #192's `night-a`: he lies large in the lower left, the crown at the top left, all 15 names. The owner wants the same kind of close view on the phones, with him visible above the introduction's card (`.constellations-intro`, its top measured at 692.8 px on 390×844 and 488.8 px on 360×640).

## Result

**No phone camera tried shows him close and keeps the crown off the stars.** On an upright screen the crown that stands over him fills the sky above him. On the desktop's wide frame it fits in the top-left corner. The numbers are measured, and the reason is my inference from the boards.

- In 177,840 phone poses (x 10 to 15, y 3.5 to 6.5, z −6 to 8; yaw −50° to 20°; pitch −6° to 18°; sky floor 6°, 12° and 18°), 5,360 keep him above the card and the crown off every star button and name. In all of them he is at most 61 px long on the 390 px screen (today 53 px). None is close.
- A first pass, stopped part way, laid the stars out for every pose (y 3.5 m, z −6 to 3). It found 332 poses where he is 130 px long or more and above the card. All of them put the crown under 13 to 31 star buttons and 2 to 10 names.
- A change of `starPlaces.ts` that keeps the stars to the open sky right of the crown (the sky's left edge moved, [hill196.patch](hill196.patch)) helps only part of the way. In 370,575 more poses, 5 clear the crown, all at a middle distance (him about 78 px long), and they lose many names.

The counts are in [search-summary.json](search-summary.json). [phonescan.ts](phonescan.ts) is the search.

## The options

Boards ([phones-night-390.jpg](phones-night-390.jpg), [phones-night-360.jpg](phones-night-360.jpg)) show today and the four options at `#constellations`, with the page's text. The desktop is `night-a` in all of them.

|                                   | Camera (phone)                                                         | Him on the phone (px long) | Names, phone (of today's 10)                                | Names, small (of today's 7)                                                  | Crown on star buttons / names (frames, phone; small) | "Vitor Tavares" at night (phone / small) | Dawn travel (test's rules, narrow)                 |
| --------------------------------- | ---------------------------------------------------------------------- | -------------------------: | ----------------------------------------------------------- | ---------------------------------------------------------------------------- | ---------------------------------------------------- | ---------------------------------------- | -------------------------------------------------- |
| Today                             | (12.6, 3.9, −1.2), no ume                                              |                         53 | 10                                                          | 7                                                                            | —                                                    | 18.11 / 18.11                            | passes                                             |
| **C1, close**                     | (12, 3.5, −4), yaw −15°, pitch −4°, floor 6°                           |                        143 | 8: loses Data and messaging, Embedded and hardware          | 6: loses Cloud and delivery, Agent tooling; Content shows                    | **16 / 4; 13 / 2**                                   | **3.59 / 3.38**                          | passes (ume 1.66 m)                                |
| **C2, close, turned**             | (13, 3.5, −4), yaw −30°, pitch −2°, floor 6°                           |                        147 | 9: loses Embedded and hardware                              | 7: loses Cloud and delivery, Agent tooling; Content, Data and messaging show | **19 / 4; 17 / 4**                                   | 4.88 / 4.71                              | passes (ume 2.26 m)                                |
| M, middle, sky right of the crown | (12.75, 3.5, −2.25), yaw −5°, pitch −5°, floor 4°, sky's left edge −7° |                         78 | 7: loses Data and messaging, Embedded and hardware, Testing | **3**: keeps AI, Cloud and delivery, Agent tooling                           | 0; 0                                                 | 18.11 / **4.10**                         | passes                                             |
| D, crown clear                    | (15, 5.5, 2), yaw −5°, pitch 2°, floor 12°                             |                         47 | 10                                                          | 6: loses Cloud and delivery, Agent tooling; Content shows                    | 0; 0                                                 | 18.11 / 18.11                            | **fails**: 1.11 m inside the small sakura's canopy |

The camera sets are in [cams.json](cams.json) and the captures in [jobs.json](jobs.json).

What the boards show (my opinion):

- **C1 and C2** are the desktop's kind of view: he lies large over the card, the crown arches over him from the top left. The stars and names on the left half lie over the flowers. The crown also reaches behind "Vitor Tavares": light ink over pale flowers. C1 is under WCAG 2.2's 4.5:1 for that text (SC 1.4.3); C2 is just over it.
- **M**: the crown is a strip at the left edge and he is small at the left. The small screen keeps only 3 names.
- **D**: he is smaller than today, at the screen's left edge, and only a corner of the crown shows. Its dawn travel would need a new `via`.

## Recommendation

My pick is **C2**, if the owner accepts the stars and names over the flowers on the left half. It is the only option that gives the phones the close view asked for. It keeps 9 of 10 names on the phone and 7 names on the small screen, and its header passes, just. The cost is the crown under 19 star buttons (17 on the small screen). The stars stay tappable, but on the left they are drawn over the flowers instead of the open sky.

If the stars must stay off the crown, no phone camera is close. Then the choice is #192's B (him small above the card) or D (as today, crown clear, needs a new dawn `via`).

## Method and limits

- **The builds.** A static build of `69e8ab0` with #192's [hill192.patch](../m06-21/hill192.patch) and [hill196.patch](hill196.patch) on it (`sky.leftNarrow`, the sky's left edge on upright screens, for M), served at `/proto/`. With no parameters the page is today's.
- **The captures.** Headless Brave with Vulkan ANGLE by raw CDP, with #175's [capture.mjs](../m06-16/capture.mjs) unchanged. Each capture waited for `.scene-stage[data-ready="true"]` with the tab visible. No two captures share an md5. Each image cited was looked at.
- **The crown on the stars** comes from the frames: [coverage.py](../m06-16/coverage.py) against the same camera without the ume, in each star button and name box ([coverage.jsonl](coverage.jsonl)). **The header** comes from [contrast.py](../m06-16/contrast.py) ([contrast.jsonl](contrast.jsonl)). **The travel** comes from [travelcheck.ts](travelcheck.ts), the test's rules with the right-hand tree at 19.2 ([travel.jsonl](travel.jsonl)).
- **The search's geometry** uses every 9th point of the ume and his body's two ends. It does not check the grove's other trees or whether something hides him. The frames do show those.
- **Not done:** a real phone; the desktop (unchanged, `night-a`); the dawn travel's frames; a phone camera that also changes the names' region (`skyNames.ts`).

# The header over the crown: a halo on the glyphs (sample)

The owner chose to sample a halo before the build (2026-12-23). With the crown behind it, neither ink reads on its own: the dark ink gives 1.18:1 on the wood, and the light ink 1.86:1 on the sky ([header-contrast.jsonl](header-contrast.jsonl), [contrast2.py](contrast2.py)). The halo is a CSS `drop-shadow` chain on the name and the two icons, in the color opposite the ink (`--paper` under the dark ink, `--night` under the light). It has no band and no background. It fades in and out over 0.5 s.

## Strengths

|     | Chain (each `drop-shadow(0 0 …)` in the halo color) |
| --- | --------------------------------------------------- |
| 1   | 2px at 70%                                          |
| 2   | 1px at 90%, 3px at 70%                              |
| 3   | 1px, 2px, 5px at 80%                                |
| 4   | 1px, 1px, 3px, 6px at 80%                           |
| 5   | 1px, 1px, 2px, 2px, 6px                             |

## Contrast, 2 CSS px around the glyphs (crown / sky)

| Where (needs)                                               | Off          | 3               | 4                | 5                |
| ----------------------------------------------------------- | ------------ | --------------- | ---------------- | ---------------- |
| Name, Katawaredoki, desktop (4.5)                           | 1.18 / 7.67  | 1.58 / 9.53     | 2.74 / 10.56     | **5.74** / 12.33 |
| Name, Katawaredoki, 390×844 (4.5)                           | 1.18 / 6.05  | 3.31 / 9.14     | **5.22** / 10.43 | 8.67 / 12.22     |
| Name, Katawaredoki, 360×640 (4.5)                           | 1.19 / 9.25  | 2.49 / 10.50    | **4.65** / 11.29 | 8.46 / 12.62     |
| Sound, dawn, 390×844 (3)                                    | 1.16 / 11.86 | 1.64 / 12.52    | 2.70 / 12.99     | **5.42** / 13.68 |
| Sound, dawn, 360×640 (3)                                    | 1.16 / 11.77 | 1.67 / 12.49    | 2.75 / 12.86     | **5.52** / 13.61 |
| Menu, Katawaredoki, desktop, over the tree line, no ume (3) | 1.08         | 2.56            | **4.03**         | 7.34             |
| Sound, arrival, desktop (3)                                 | 1.26 / 4.87  | **4.74** / 7.28 | 6.55 / 8.80      | 10.62 / 10.95    |
| Sound, arrival, 360×640 (3)                                 | 1.04 / 1.31  | **3.68** / 3.43 | 5.46 / 5.03      | 9.12 / 8.44      |

The lowest strength that passes everywhere is **5**: the name on the desktop needs it. Strength 4 passes on the phones' name and on the old failure of the desktop's menu. Strengths 1 and 2 pass nowhere on the crown. At night the light ink already gives 15:1 or more with the crown behind the menu, so the halo is not needed there. Every number is in [halo-contrast-r2.jsonl](halo-contrast-r2.jsonl). The same measure 1 px from the glyphs is in [halo-contrast-r1.jsonl](halo-contrast-r1.jsonl): there the desktop's name gives 4.03 at strength 4 and 8.26 at strength 5.

**The desktop's sound icon at Katawaredoki.** #192 measured it at 1.5:1, but that number was taken over the button's whole 44 px box, which takes in the tree line's leaves. Around the icon itself, the sky gives 9.45:1. The glyph that sits on the leaves is the menu's (1.08:1), and the ume is not behind it.

## Boards and the fade

Each board shows the header with the halo off and at the five strengths: [k-d](halo/k-d.png), [k-p](halo/k-p.png), [k-s](halo/k-s.png) (Katawaredoki), [h-p](halo/h-p.png), [h-s](halo/h-s.png) (dawn), [a-d](halo/a-d.png), [a-s](halo/a-s.png) (arrival), [c-d](halo/c-d.png) (night). [toggle-desktop.gif](halo/toggle-desktop.gif) shows strength 5 fading in and out at Katawaredoki on the desktop. The attribute is switched by hand in that GIF, not by the scroll.

## Method and limits

- **The captures.** [halo.mjs](halo.mjs) takes them on the static build of `48a5edd` with the CSS injected, so `src` is unchanged. It is raw CDP in headless Brave with Vulkan, with reduced motion. The GIF comes from `Page.startScreencast` frames.
- **The measure.** [halocontrast.py](halocontrast.py) finds the glyphs as the pixels that differ between frames with the ink in magenta and in green. It measures the ring within 2 px of them, using the same WCAG ratio as contrast2.py (the lower of the ratios against the 5% darkest and the 5% brightest pixels). The split between crown and sky comes from the frames of the same view without the ume, from #192's prototype build. The scene outside the header matched those captures (0 differing pixels).
- **The ring width is a choice.** WCAG has no rule for halos. 2 px is a little wider than the strokes of the name.
- **Not done:** a real phone; GPU cost of the filters; the halo's switch along the scroll.

# The build

The owner's choices (2026-12-23):

- The desktop keeps `night-a` of #192 for the night. The phones get camera D.
- The six old assertions that follow the new cameras change as proposed: `skyNames.test.ts`, `characterPlace.test.ts`, `starPlaces.test.ts` and `horizonTravel.test.ts` (the right-hand tree moves to 19.2).
- The header gets halo 3, per part, only while the ume is behind that part and the ink is dark, and never at the opening.

## What changed

- **The ume is its own GLB.** It is built by `assets/blender/environment/build_ume.py` into `assets/source-models/environment/ume.glb`, and `npm run models:optimize` turns that into `public/models/environment/ume.glb` (157,692 B, 114,612 B with gzip -9). `Ume.tsx` places it with `UME_PLACE` in `layout.ts`, inside its own `ModelBoundary`. The scene does not wait for it.
  - **Why a separate GLB:** it can be rebuilt and measured alone. It also leaves the grove's GLB, the opening's largest download, unchanged.
  - **Triangles:** 124,469. Wood 6,597; 894 flowers × 60; 518 stalked flowers × 106; 1,036 stalks × 9. The browser counts the same, plus 6,597 more on the desktop for the wood's shadow.
- **Shadow from the wood only, on the desktop.** The phones' quality profile has no shadows. On the desktop the shadow adds 1 draw call and 6,597 triangles. Its GPU cost is within the noise: −0.04 to +0.09 ms per frame against a build without it. On the phones the same two builds differ by −0.07 to +0.03 ms, which shows the noise level. So the shadow stays.
- **No wind on the ume.** It stays still, like the hero sakura and the near trees, so the stalked flowers never come off their shoots in the close-ups.
- **The cameras:**
  - The desktop's night is `night-a`. The phones' night is D, and the sky starts at 12° on upright screens.
  - The phones' dawn travel goes out east and comes back past his right: via (24, 4, −2), target via (−1, 2.4, −2). See the dawn travel section above.
  - `journey.py` follows the page, and `journeyCopy.test.ts` checks it.
- **The header's halo** is decided by `src/components/headerHalo.ts` and set by `HeaderVisibility.tsx` as `data-header-halo`. The CSS in `globals.css` shows it only under the dark ink. It fades over 0.5 s, with no fade when motion is reduced.
  - **The stretches** come from [headerwin2.ts](headerwin2.ts) ([headerwin2.json](headerwin2.json)). It projects the tree's faces, not only its vertices, because a long limb can cross a box with no vertex inside it. That is what happens at the phones' dawn.
  - **What was left out:** runs touched by fewer than 50 faces or points, and the stretch that starts at the opening. Gaps under 0.015 are closed, and each stretch gets 0.003 of padding at both ends.
  - **Checked in the built page** with captures: halo on the name at Katawaredoki on the desktop, on the sound button at the phone's dawn, and none at the opening.
- **The opening stills** were redone, without a halo, because the ume shows at the top right. Compared with the same capture without the ume, 24,621 px change in the wide still, 15,596 in the narrow one and 14,887 in the portrait one.
  - **Method:** as in #191, [stills.mjs](../m06-20/stills.mjs) with this issue's ports, then `avifenc`. There is no Exif, XMP or colour profile.
  - **Check of the method:** the committed stills differ from today's capture without the ume by a mean of 4.29, 2.94 and 3.05 of 255, and #191 measured 4.25, 2.91 and 3.09.
  - **Sizes:** `hero-wide.avif` 152,835 → 156,568 B, `hero-narrow.avif` 45,401 → 47,199 B, `hero-portrait.avif` 59,980 → 62,131 B.

## Known accessibility deviation: the header over the crown

The owner chose halo 3 knowing that it does not reach WCAG 2.2's minimums over the crown: 4.5:1 for the name (SC 1.4.3) and 3:1 for the icons (SC 1.4.11). The table gives the measures 2 px from the glyphs, crown / sky ([halo-contrast-r2.jsonl](halo-contrast-r2.jsonl)):

|                              | No halo      | Halo 3           |
| ---------------------------- | ------------ | ---------------- |
| Name, Katawaredoki, 1440×900 | 1.18 / 7.67  | **1.58** / 9.53  |
| Name, Katawaredoki, 390×844  | 1.18 / 6.05  | **3.31** / 9.14  |
| Name, Katawaredoki, 360×640  | 1.19 / 9.25  | **2.49** / 10.50 |
| Sound, dawn, 390×844         | 1.16 / 11.86 | **1.64** / 12.52 |
| Sound, dawn, 360×640         | 1.16 / 11.77 | **1.67** / 12.49 |

At 1 px from the glyphs these are 2.28, 4.80, 3.95, 3.02 and 3.11 ([halo-contrast-r1.jsonl](halo-contrast-r1.jsonl)). The sky's part passes everywhere.

**Old failures, left as they were** (no ume behind them, no halo), as the owner asked:

- the desktop's menu at Katawaredoki, over the tree line: 1.08;
- the desktop's name at `#grove`: 1.18;
- the desktop's and the small phone's icons at the opening: 1.0 to 1.31;
- the small phone's name at the opening: 3.55.

## Measures, three screens

|                                                                  | 1440×900                                   | 390×844                                    | 360×640                                    |
| ---------------------------------------------------------------- | ------------------------------------------ | ------------------------------------------ | ------------------------------------------ |
| Names shown at night (with ume / without)                        | 15 / 15                                    | 10 / 10                                    | 6 / 6                                      |
| Star buttons and names the crown touches at night (frames)       | 0 of 33, 0 of 15                           | 0, 0                                       | 0, 0                                       |
| Sun at Katawaredoki: changed within 45 px, centre                | 0, clear                                   | 0, clear                                   | 0, clear                                   |
| Sun at `#horizon`                                                | 0, clear                                   | 0, clear                                   | 0, clear                                   |
| Nearest ume vertex to the sun (geometry, Katawaredoki / dawn)    | 233 / 96 px                                | 85 / 100 px                                | 78 / 76 px                                 |
| Camera to the ume: travel to Katawaredoki / night / dawn         | 2.72 / 2.32 / 1.97 m                       | 3.06 / 3.06 / 2.57 m                       | as the phone                               |
| Camera to the small sakuras: to the night / the dawn             | 1.69 / 1.70 m                              | 1.50 / 1.45 m                              | as the phone                               |
| Dawn travel (`horizonTravel.test.ts`'s rules)                    | lowest 3.50 m, him 2.41 m, turn 1.87°      | 3.45 m, 2.43 m, 1.85°                      | as the phone                               |
| Draw calls, Katawaredoki (without the ume → with)                | 33 → 38                                    | 21 → 25                                    | 21 → 25                                    |
| Triangles, Katawaredoki                                          | 876,915 → 1,007,981                        | 120,255 → 244,724                          | 120,255 → 244,724                          |
| GPU time per frame, Katawaredoki / night / dawn (without → with) | 2.41 → 2.60 / 2.52 → 2.72 / 2.20 → 2.30 ms | 1.46 → 1.91 / 1.51 → 1.56 / 1.70 → 1.80 ms | 1.24 → 1.53 / 1.28 → 1.36 / 1.63 → 1.75 ms |

**Sources.**

- **The frames:** [coverage-final.jsonl](coverage-final.jsonl), each frame against a build of the same commit without the `Ume` component. The suns' centres come from the geometry.
- **The geometry:** [measure-final.json](measure-final.json), #192's [measure192.ts](../m06-21/measure192.ts) on [variants-final.json](variants-final.json).
  - Its own count of names and its margin to the trees are not cited. It still uses the right-hand tree at 15.2 and an older name count.
  - The camera's margin to every tree of the grove on the phones' dawn travel, 1.42 m, is from [viatrees.ts](viatrees.ts) (above).
  - At the companion's pose the camera stands 0.81 m from a small sakura on the desktop. That pose is older than this issue and did not change.
- **The GPU:** [gpu.json](gpu.json), the median of three 3 s windows of `EXT_disjoint_timer_query_webgl2`, Brave with Vulkan on this machine.

**The mesh.** [meshcheck.py](meshcheck.py) is #120's check with the ume added. It runs on the decoded published GLBs, with the ume set in place by [umeplace.mjs](umeplace.mjs) (`INNER` 0.25). No flower of the ume, the hero or the Tanabata is cut ([meshcheck.json](meshcheck.json)).

**Boards and GIFs.**

- [final-1440.jpg](final-1440.jpg) and [final-phones.jpg](final-phones.jpg): Katawaredoki, the night and the dawn, canvas only.
- [journey-1440.gif](journey-1440.gif) and [journey-390.gif](journey-390.gif): a pass from Katawaredoki through the night to the dawn, at 5 frames a second, from [journeygif.mjs](journeygif.mjs). The header hides while the scroll goes down and comes back at the end, as it always has.

**Not done:** a real phone; other GPUs and browsers; the camera's margin to every grove tree on the desktop's travels.
