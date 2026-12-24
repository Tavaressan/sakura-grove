# How the character reads in the site's light

Issue [#206](https://github.com/Tavaressan/sakura-grove/issues/206). Measured on 2026-12-24 on `main` at `7245fb9`. Nothing in `src/`, `assets/` or `public/` changed. The opening stills were not redone, because the opening did not change.

Numbers are measured unless a sentence says "inference" or "opinion".

## Verdict

- **Opening: he reads well as a figure; the hat is the weak spot.** The jacket stands out from the background at 3.5:1 on the desktop and 4.2:1 on the phones, and none of its outline is lost. The hat has only 1.34:1, and 28% of its outline is lost on the desktop. What it blends into is the pale blossom, not a dark tree.
- **Close-up (C1, `#profile`): the outline is good; the inside of the jacket is flat.** The near arm merges into the jacket: 97% of that edge is lost (1.04:1). The front of his face gets almost no sun, and is 8 L\* darker than the side of the face.
- **Night (`#constellations`): the suit does not merge with the grass, but everything inside it disappears.** The jacket is a dark shape on lighter grass, and none of its outline is lost. The lapel, sleeve and pocket edges are 100% lost. The shoes (36%) and trousers (27%) lose outline against the water. On the phones he is too small to show a face.

![The three stops at 1440×900](board-1440.jpg)

![The three stops at 390×844 and 360×640](board-phones.jpg)

Blue edges can be seen; red edges are lost (a lightness difference under 5 L\*). Opening and C1 on top, night below, 1440×900:

![Outline and seams, visible and lost](edges.jpg)

## The three hypotheses

| Hypothesis | Result |
| --- | --- |
| **1. The cloth loses contrast in the close-up and merges with the background at night** (Codex) | **Half right.** In C1 the arm-to-jacket edge is lost. At night the jacket keeps its whole outline (1.58:1, 19 L\* darker than the grass). What merges is the shoes, part of the trousers, and all the detail inside the jacket. |
| **2. Nothing separates the hat and shoulders from the dark tree, at the opening and in C1** (Gemini) | **Not confirmed as stated.** The shoulders have 3.5:1 at the opening, with 0% lost, and 1.8:1 in C1, with 20% lost on the desktop and 5–6% on the phones. The hat has 3.6:1 in C1 on the desktop and 1.9:1 on the phones, with 2–5% lost. At the opening the hat is weak, but against pale blossom. It is true that the rim light is zero at all three stops. |
| **3. The baked vertex AO (ambient occlusion) smudges the jaw, neck and collar** (Gemini) | **Right for the neck and the shirt collar, not for the face or the ear.** In C1 the AO darkens 38% of the visible neck and 34% of the shirt by more than 10%. The same is true of 1.4% of the face and 0% of the ear. On the neck it fades over about 22 mm, so it is a soft patch, not a contact line. Without it, the darkest tenth of the neck gains 5.8 L\* and the face 0.2–0.3. |

Two details about the AO:

- The body is built with a strength of 0.58 and the hat with 0.4. The 0.62 in the issue is the function's default, which no part uses.
- The underside of the chin counts as neck here.

## What to fix first

The numbers are measured; the order is my opinion.

**Before the list: light on the front of his face.** No issue owns this, and #213 depends on it. See [the next section](#does-the-face-lack-light).

1. **#210, fabric and seams.** The jacket is the largest thing in C1 (90,180 px, 7% of the 1440×900 screen) and the flattest.
   - Start with the shoulder and sleeve seam: 97–98% of that edge is lost in C1 on all three screens (1.4–1.9 L\*).
   - Lower roughness will not help: from 0.92 to 0.60 the lost share stays at 96%.
   - The jacket's back has almost no folds to show: 0.05% of its inner surface has any relief at the opening. That needs geometry or a normal map, not light.
   - The AO makes this edge worse, because it darkens both sides. Without it the lost share falls from 97% to 63%. The lapel is the opposite: it needs the AO (8.5 L\* with it, 5.7 without).
2. **#211, face.** The front of the face is at 54 L\* and the side at 62. Most of the face (10th to 90th percentile) spans only 13 L\*. The eyes take up 326 px in C1 on the desktop and the lips 129, so small changes there will not be seen. Softening the AO on the neck fits here.
3. **#209, hands.** They cover 3,608 px in C1 on the desktop, 6.5 times the tie. In the still pose a petal hides the middle of the index finger, so the fingertip looks detached from the hand on all three screens.
4. **#213, materials: decide the light first.** With today's light, new roughness values are close to invisible and slightly darker (table below).
5. **#212, hat, shoes and cuffs.** At the opening the hat needs a darker edge, or a different tone from the blossom: the crown is at 86 L\*, and its outline differs from the background by 10. At night the shoes are practically black (0.2 L\*), and 36–54% of their outline is lost.
6. **#207, tie and collar.** Contrast is not the problem: tie on shirt is 12.4:1. The tie covers 552 px in C1 on the desktop, and 96 CSS px² on the 390×844 phone. A sample judged in C1 will barely show it, so the front view should decide.
7. **#208, deformation.** This issue did not measure deformation, so its place in the list is not based on evidence from here.

## Does the face lack light?

**In C1, yes, at the front of the face.** The sun is 41° high and behind him. The scene has no environment map, so only the sky light reaches the front.

| C1, face | 1440×900 | 390×844 | 360×640 |
| --- | ---: | ---: | ---: |
| Front of the face, L\* | 54.4 | 54.6 | 54.6 |
| Side of the face, L\* | 62.5 | 62.5 | 62.5 |
| Part of the front that gets no sun at all | 41% | 36% | 36% |
| How squarely the sun hits the front (0 = grazing, 1 = head-on) | 0.03 | 0.04 | 0.04 |
| Lit side against shadow side, contrast | 1.44:1 | 1.45:1 | 1.45:1 |

- **How much is missing:** matching the side of the face takes about +8 L\* at the front. A straight-line fit of brightness against sun angle (`sun_fit` in [measure.json](measure.json)) puts skin with no sun at 53 L\*, and skin with the sun half head-on (0.5) at about 68 L\*. That fit is an estimate, because tone mapping is not linear.
- **At the opening** he is seen from behind. Only 275 px of face show, so face light does not matter there.
- **At night** on the desktop, most of the face lies between 6 and 29 L\*. Its shadow side has too few pixels to give a ratio.

**Roughness barely shows in this light.** The probe set the cloth to 0.45 (from 0.92) and the skin, eyes and lips to 0.08 (from 0.72):

| C1, 1440×900, median L\* | Today | Probe |
| --- | ---: | ---: |
| Eyes | 34.1 | 31.5 |
| Eyes, brightest tenth | 61.3 | 60.7 |
| Tie | 6.2 | 5.3 |
| Jacket | 21.7 | 20.2 |
| Shirt | 84.7 | 84.7 |

The probe has two visible side effects ([probes.jpg](probes.jpg): today, no AO, probe). The shoulder gets a plastic-looking highlight, and a hard line appears in the hair, because the scalp under it uses the skin material.

**My opinion for #213:** choose the light first (a soft fill from the front, or a small environment map), then tune the materials under it. I measured neither option.

## Daytime rim light, a sample

[rim206.patch](rim206.patch) adds `?rim=x`: a thin glow in the sun's color on the edges that face the sky. It is not on the site. From left to right: 0 (today), 0.25, 0.5 and 1.

![Rim light at 0, 0.25, 0.5 and 1](rim.jpg)

Share of each edge that is lost:

| | Today | 0.25 | 0.5 | 1 |
| --- | ---: | ---: | ---: | ---: |
| Opening, 1440×900: whole outline | 16% | 19% | 23% | 20% |
| Opening, 1440×900: hat | 28% | 27% | 29% | 28% |
| Opening, 390×844: whole outline | 19% | 21% | 23% | 24% |
| C1, 1440×900: arm against jacket | 97% | 16% | 7% | 5% |
| C1, 1440×900: shoulders | 20% | 32% | 25% | 2% |
| C1, 1440×900: jacket outline | 4% | 6% | 8% | 27% |
| C1, 390×844: arm against jacket | 98% | 60% | 19% | 8% |
| C1, 390×844: trousers | 0% | 46% | 50% | 30% |
| Night, 1440×900: trousers | 27% | 6% | 3% | 15% |
| Night, 1440×900: jacket outline | 0% | 19% | 10% | 15% |

- **It does not do what it was proposed for.** He is a dark figure on a bright background, so lighting his edge brings it closer to the background. By day the hat barely changes at any strength (1.34 to 1.42:1 at the opening and 3.49 to 3.56:1 in C1, on the desktop).
- **It does separate the arm from the jacket in C1**, which is the worst edge there.
- **At night it does lift the hat** on the desktop: from 1.80:1 to 2.33, 2.81 and 3.72:1 at 0.25, 0.5 and 1. The hat was already readable there (3% lost), and the jacket loses outline in exchange. At 390×844 the hat stays near 2.1–2.2:1.
- **No GPU cost measured at 0.5**, the only strength timed, at the opening and in C1, at 1440×900 and 390×844: between −0.12 and +0.07 ms against the same build at 0, within the noise. The night, 360×640 and the other strengths were not timed. The likely reason (inference) is that the site already runs the dawn rim's calculation in every view, multiplied by zero.

**My opinion:** do not adopt it for the opening. If the seam work in #210 is not enough for the arm, try it in C1 only, at 0.25 or less.

## Measures per stop

Contrast ratio, with the share of the outline lost in brackets. A dash means that the part is not in view, or has too few pixels to measure.

| Against the background | Opening 1440 | Opening 390 | Opening 360 | C1 1440 | C1 390 | C1 360 | Night 1440 | Night 390 | Night 360 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Hat | 1.34 (28%) | 1.39 (13%) | 1.35 (14%) | 3.56 (2%) | 1.92 (5%) | 1.92 (5%) | 1.80 (3%) | 2.12 (0%) | 2.24 (0%) |
| Shoulders | 3.47 (0%) | 4.12 (0%) | 4.26 (0%) | 1.83 (20%) | 1.96 (5%) | 1.96 (6%) | 1.66 (0%) | 1.59 (0%) | – |
| Jacket | 3.54 (0%) | 4.16 (0%) | 4.21 (0%) | 3.38 (4%) | 3.44 (1%) | 3.46 (1%) | 1.58 (0%) | 1.54 (0%) | 1.55 (0%) |
| Trousers | 1.35 (33%) | 1.31 (39%) | 1.26 (43%) | – | 2.42 (0%) | 2.45 (0%) | 1.40 (27%) | 1.21 (33%) | 1.23 (29%) |
| Shoes | 5.87 (0%) | 5.98 (0%) | 5.94 (0%) | – | – | – | 1.24 (36%) | 1.05 (53%) | 1.08 (54%) |

The trousers at the opening are close to the ground in lightness but not in hue: none of their lost outline is also close in color (ΔE under 10).

| Inside the suit | Opening 1440 | C1 1440 | C1 390 | C1 360 | Night 1440 |
| --- | --- | --- | --- | --- | --- |
| Shirt / jacket | – | 8.35 | 7.16 | 7.16 | 3.91 |
| Shirt / tie | – | 12.39 | – | – | 4.15 |
| Jacket / tie | – | 1.48 | – | – | 1.06 |
| Edge: sleeve and jacket | 1.23 (40%) | 1.04 (97%) | 1.06 (98%) | 1.06 (98%) | 1.05 (100%) |
| Edge: lapel or collar and jacket | 1.21 (46%) | 1.31 (16%) | 1.24 (18%) | 1.22 (20%) | 1.04 (100%) |
| Edge: pocket and jacket | – | 1.26 (8%) | 1.17 (47%) | 1.17 (48%) | 1.03 (100%) |

- **Folds:** in C1 only 3% of the inner jacket surface has relief. There the light changes by 1.6 L\* on the desktop, and about a third of it by less than 1. At night all of the jacket's relief is under 1 L\*. The trousers' creases read better at the opening: 1.6 L\*, 24% under 1.
- **On the page as the visitor sees it,** the text's dark gradient also covers him on the phones. At 360×640 the jacket drops from 4.21:1 to 1.61:1, and the hat's lost outline rises from 14% to 41%. At 390×844 the trousers' lost outline rises from 39% to 68%.
- **Night on the phones:** his whole figure is about 2,600 device px at 390×844, with 70 px of face. Neither the face nor the folds can be measured there, and nor can the shirt and tie.

## Cost today

This is the baseline for #207 to #213. There is no "after", because nothing changed.

- **`vitor-character.glb`:** 505,088 B, or 327,989 B with gzip -9.
- **Triangles:** 45,828 (40,920 in the body, 4,908 in the hat), in 6 meshes, one per material: 6 draw calls, and 6 more for shadows on the desktop (the shadow count is inferred from the code).

| Whole scene | Draw calls | Triangles drawn | GPU, round 1 / round 2 |
| --- | ---: | ---: | --- |
| Opening, 1440×900 | 57 | 1,615,112 | 3.94 / 3.97 ms |
| Opening, 390×844 | 39 | 818,419 | 2.29 / 2.25 ms |
| Opening, 360×640 | 39 | 818,419 | 1.88 / 1.89 ms |
| C1, 1440×900 | 43 | 1,444,363 | 3.79 / 3.76 ms |
| C1, 390×844 | 28 | 653,194 | 1.99 / 1.94 ms |
| C1, 360×640 | 28 | 653,194 | 1.64 / 1.63 ms |
| Night, 1440×900 | 80 | 1,029,731 | 2.31 / 2.28 ms |
| Night, 390×844 | 68 | 244,790 | 0.88 / 0.92 ms |
| Night, 360×640 | 68 | 244,790 | 0.72 / 0.74 ms |

- Each round is the median of three 4-second windows with motion on ([gpu.json](gpu.json)). An earlier round was thrown away, because other work was using the same GPU.
- **"Phone" is a phone-sized window on this computer** (integrated AMD Radeon). These times say nothing about a real phone; that is #180.
- Compare them only with runs from the same session: #198 measured C1 at 390×844 at 2.77 ms.

## How it was measured

- **Captures:** the static build in headless Brave, driven over CDP ([capture.mjs](capture.mjs), [jobs.json](jobs.json)), with reduced motion, so the pose is held. Each stop was captured with the page's text and with the canvas alone. The tables use the canvas alone, except where they say otherwise.
- **Regions:** a second pass of the same page draws each part of him as a flat code, and everything else in black. The codes come from the generator's own parts ([probe_glb.py](probe_glb.py)), so no region was picked by eye. Without options, that script reproduces the site's GLB byte for byte. The background around him was identical in both passes (at most 0.004% of pixels differed). A third pass gives the surface direction.
- **Contrast:** relative luminance L = 0.2126 R + 0.7152 G + 0.0722 B on linear values, and the ratio (L1 + 0.05) / (L2 + 0.05), from [WCAG 2.2](https://www.w3.org/TR/WCAG22/#dfn-relative-luminance). L\* is CIE lightness, from 0 to 100.
- **Edges:** at each edge pixel, the mean of each side within 4 CSS px. "Lost" means a difference under 5 L\*.
- **Too few pixels:** a region under 100 CSS px² is not reported. All values are in [measure.json](measure.json) ([measure.py](measure.py)).

To rebuild the probes, from the repository root:

```bash
# <options>: regions (region codes), noao (no AO), rough=0.6 (rough60), rough=0.45 skin=0.08 (gloss)
blender -b --factory-startup --python-exit-code 1 \
  --python docs/review/m06-27/probe_glb.py -- <name>-src.glb <options>
node docs/review/m06-24/optimize1.mjs <name>-src.glb <GLBS>/<name>.glb

# The site, served as /base, and the rim sample, served as /rim
BASE_PATH=/base npm run build   # copy out/ to <served folder>/base
git apply docs/review/m06-27/rim206.patch
BASE_PATH=/rim npm run build    # copy out/ to <served folder>/rim
git apply -R docs/review/m06-27/rim206.patch
```

`capture.mjs` reads the probe GLBs from the folder in `GLBS`, under the names in `jobs.json`: `regions`, `noao`, `rough60` and `gloss`.

Limits:

- WCAG's ratio is made for text. Its 0.05 term squeezes dark scenes: at night pure black on this grass would only reach about 1.7:1. Read the night by L\*.
- The 5 L\* limit is my choice, not a standard. Luminance ignores hue, so a "lost" edge can still show by color.
- The rim, AO and roughness probes were measured at 1440×900 and 390×844, not at 360×640; the roughness-and-skin probe also skipped the night on phones.
- **Not checked:** a real phone; the dusk and the dawn, where the dawn rim is on and he faces the camera; other moments of the clips; a front light or an environment map.
