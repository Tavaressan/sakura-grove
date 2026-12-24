# Scene still: the static background

Issue [#35](https://github.com/Tavaressan/sakura-grove/issues/35), deviation 14 of the [M02 review](../../m02/REVIEW.md#deviations). Reviewed on 2026-12-10.

The hero paints a still of its opening view until the live scene fades in over it, and keeps it where there is no scene. It replaces the dark M01 gradients.

**Redone on 2026-12-11** for the new hands and pose ([#60](https://github.com/Tavaressan/sakura-grove/issues/60)) and the close-ups ([#61](https://github.com/Tavaressan/sakura-grove/issues/61)): the three stills and the six captures. 1440x900 and 390x844 were measured again, with the same result; the other numbers are from the first version.

**Redone again on 2026-12-18** for tree D ([#73](https://github.com/Tavaressan/sakura-grove/pull/73)), by the method below: the three stills only. Their sizes and the comparison with the live scene are in the [M04 review](../../m04/REVIEW.md#opening-still); the captures and numbers on this page are from the earlier versions.

**Redone again on 2026-12-21** for the flowers moved out of the wood ([#106](https://github.com/Tavaressan/sakura-grove/issues/106)): the three stills only. Sizes and comparison are in the [M05.3 review](../../m05-3/REVIEW.md#opening-stills).

**Redone again on 2026-12-24** for the new hero sakura and ume (#230) and the character's polish (#232, [m06-32](../../m06-32/REVIEW.md)), with both on the branch: the three stills only, now 165 KB, 58 KB and 80 KB (wide, narrow, portrait), by the method below, waiting for `sakura.glb` and `ume.glb` too.

| View | Still | Live scene | With the text, no WebGL |
| --- | --- | --- | --- |
| Desktop, 1440x900 | [still](./still-1440x900.jpg) | [live](./live-1440x900.jpg) | [page](./no-webgl-1440x900.jpg) |
| Phone, 390x844 | [still](./still-390x844.jpg) | [live](./live-390x844.jpg) | [page](./no-webgl-390x844.jpg) |

## The stills

In `src/app/stills/`. A visitor downloads one of them, chosen by the shape of the window.

| File | Window width / height | Image | Size |
| --- | --- | --- | --- |
| `hero-wide.avif` | 1.4 or more | 2160x900 | 116 KB |
| `hero-narrow.avif` | Between | 1260x900 | 31 KB |
| `hero-portrait.avif` | 0.6 or less | 780x1734 | 35 KB |

There are three because the camera has three behaviors (`JourneyCamera`, `waypoints.ts`): the wide pose; the narrow pose at a fixed vertical field of view; and, on phones, the narrow pose at a fixed horizontal one. In each range, `background-size: cover` scales the still as the camera scales the scene.

**To redo them** when the opening view changes:

1. Serve the production build. The scene is ready before `tanabata.glb` loads: wait for it and `bird.glb` too. Open it in Chromium on the real GPU, with `prefers-reduced-motion: reduce` (the character holds the first pose of `Idle`) and `--force-color-profile=srgb`.
2. Once `.scene-stage` has `data-ready="true"`, hide `.site-header`, `.hero-copy`, `.skip-link`, `.wishes`, `#companion`, `.about`, `.constellations` and `.horizon`. Take a PNG screenshot at each viewport: 2160x900 at pixel ratio 1.5, 768x549 at 2, and 390x867 at 2. The last two are narrow enough to get the mobile quality profile.
3. Resize the first to 2160x900 and the second to 1260x900. Encode each: `avifenc -q 45 -s 0 -y 420 -d 8 --ignore-exif --ignore-xmp --ignore-icc in.png out.avif`.

They show only the models. `avifdec --info` reports no Exif, XMP or color profile.

## Still against live scene

Same page, HTML hidden, reduced motion: a screenshot of the live scene, then one with `.scene-stage` removed. "Offset" is the phase correlation of the edges, on the whole image and on each half; zero in all of them means same place and same scale.

| Viewport | Offset | Mean difference, of 255 |
| --- | --- | --- |
| **1440x900** | 0 px | 3.9 |
| **390x844** (pixel ratio 2) | 0 px | 2.0 |
| 360x800, 375x667, 768x1024, 1024x768, 1920x950, 2560x1080 | 0 px | 2.3 to 4.5 |
| 390x664 (a phone with the browser bars; pixel ratio 2) | 2 to 3 px: the still is 1% off in scale | 8.5 |
| 844x390 (phone on its side) | 0 px | 16: the still has the desktop vegetation and shadow |

The change itself was also recorded, with motion on (screencast, HTML visible). The largest difference between two consecutive frames was 1.2 of 255 on desktop and 0.3 on the phone; before this change, 15.2 and 2.8.

## Loading

| Slow 4G, processor 4x slower, median of 5 | Text painted (FCP = LCP) | Still downloaded | Scene appears |
| --- | --- | --- | --- |
| Phone 390x844, before | 1.22 s | | 15.5 s |
| Phone 390x844, **now** | **1.20 s** | 2.2 s | 15.7 s |
| Desktop 1440x900, before | 1.20 s | | 15.6 s |
| Desktop 1440x900, **now** | **1.22 s** | 2.6 s | 15.7 s |

FCP did not change: all 20 runs, before and after, took 1.20 to 1.25 s. The browser only finds the still once it has the CSS, when it can already paint the text. The scene appears 0.1 s later. Between the text and the still, the hero shows a gradient of the still's colors.

Method: that of the [M02 review](../../m02/REVIEW.md#size-and-loading) (static export under `/sakura-grove`, gzip, cache off, limits through the DevTools protocol: 180,000 B/s and 562.5 ms), alternating the build before and the build after.

## Fallbacks

At 1440x900 and 390x844:

| Case | Result |
| --- | --- |
| No WebGL | Still, text, five links; no model downloaded |
| JavaScript off | Still, text and links |
| Both models hang | The still is there after 19 s, past the 15 s limit |
| WebGL context lost | Still, then the scene returns. After the fourth loss the still stays (**fixed here:** the stage went on reporting the scene as ready, which would have hidden it) |
| Environment missing | The character on the plain gradient, as before. The still is hidden, or he would be drawn twice |

**Contrast** of text against the worst pixel behind it, not counting the text shadow:

| | Small text (needs 4.5) | Hero name (large: needs 3) |
| --- | --- | --- |
| Still, 1440x900 | 5.6:1 | 3.4:1 |
| Still, 390x844 | 5.4:1 | 8.5:1 |
| Gradient before the still, 1440x900 | 5.5:1 | 4.7:1 |
| Gradient before the still, 390x844 | 6.3:1 | 8.9:1 |

## Limitations

- One machine, one browser (Chromium 159, headless, integrated AMD GPU). No real phone, Firefox or Safari.
- A browser without AVIF shows the gradient instead of the still.
- The still is always the opening view. Opening `#grove` or `#profile` directly, it fades into a different view.
