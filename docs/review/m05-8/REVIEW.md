# M05.8: the sun setting in view at Katawaredoki

Issue [#130](https://github.com/Tavaressan/sakura-grove/issues/130). 2026-12-22. The owner chose variant **b** of the spike [#124](../../investigations/sunset-spike.md): at `#katawaredoki` the camera turns toward the setting sun.

**Status: done; the owner has not seen the built version on a phone.**

## What changed

Ported by hand from the spike's [`prototype.patch`](../../investigations/sunset-spike/prototype.patch), variant b only. There is no `?sunset` switch and no variant a code.

- [`camera/waypoints.ts`](../../../src/components/experience/camera/waypoints.ts): b's `#katawaredoki` camera, as the spike had it (desktop `[11.7, 3.15, −2.7]` → `[10.9, 4.0, −14]`, fov 46; upright `[11.6, 3.1, −2.2]` → `[9.6, 4.6, −14]`, fov 62). Progress, hold and every other waypoint are unchanged.
- [`scene/sunset.ts`](../../../src/components/experience/scene/sunset.ts): the sun's path, `sunAt`, as in the spike, and `duskShaders`, which says when the sunset's shaders are needed.
- [`scene/dusk.ts`](../../../src/components/experience/scene/dusk.ts): the sky and the lake **swap materials** at the dusk. Outside it they draw today's materials; inside it, a copy of today's sky shader with the disc and glow, and a clone of the lake's material with the glitter path and the light's highlight cut. The loaded water material is never touched (the spike patched it in place), and the clone is disposed on unmount.
- [`scene/Daylight.tsx`](../../../src/components/experience/scene/Daylight.tsx): the light turns toward the sun and aims at him on the rise, so the shadow box follows him (desktop only; phones have no shadows), and the sky light drops by up to 30% so he is against the light. No bloom, no post-processing.

The dusk, where the swap is on, runs from the end of the companion to the nightfall (560 to 910 svh). Elsewhere every field of the sun is neutral, so the views and their GPU time are today's.

## Tests

New file [`scene/sunset.test.ts`](../../../src/components/experience/scene/sunset.test.ts), 6 tests. Existing tests unchanged; all 107 pass.

- today's shaders outside the dusk (the switch, over 4,001 progress steps), and nothing of the sun left there for them to miss;
- the sun up and whole through `#katawaredoki`, also snapped (reduced motion);
- the sun only sinks, and is below the horizon with its disc gone by the nightfall and at `#constellations`;
- the sun in the middle half of the frame at `#katawaredoki`, over him, on desktop, phone and small phone. This one fails on today's camera (the sun is at the corner on desktop, off the frame on phones) and passes with b.

## Nothing else changes

Headless Brave (Chromium 159) over CDP, Vulkan, integrated AMD GPU; the static build served locally; reduced motion, view held, page text hidden. Before every capture `.scene-stage[data-ready="true"]` and the tab visible. md5 of every PNG: [`measure/views-md5.txt`](measure/views-md5.txt).

| View | Desktop 1440×900 | Phone 390×844 @2× |
|---|---|---|
| arrival, grove, profile, wishes, companion | identical | identical |
| **katawaredoki** | differs (the change) | differs (the change) |
| constellations, horizon | identical | identical |

14 of 14 pairs outside `#katawaredoki` are byte-identical, so the night of #99 looks as today. Reduced motion: two captures of `#katawaredoki`, 2.5 s and 6 s after loading, are byte-identical on desktop and on phone.

Scroll positions: no `at` or `hold` changed, nor `JOURNEY_LENGTH`; the existing tests of the scroll positions pass.

## Katawaredoki

Today on the left, after on the right, page text hidden:

- [1440×900](katawaredoki-desktop.jpg), [390×844](katawaredoki-phone.jpg), [360×640](katawaredoki-small.jpg).
- With the page as it is (header and menu button): [1440×900](katawaredoki-desktop-ui.jpg), [390×844](katawaredoki-phone-ui.jpg), [360×640](katawaredoki-small-ui.jpg).

They match the spike's b boards.

## The scroll, from the companion to the constellations

Motion allowed, 120 eased steps with 12 held frames at each end, 24 fps, today on the left (top) and after on the right (bottom). The camera's follow smoothing runs in real time, so the pace is approximate.

- Videos: [desktop](scroll-desktop.mp4) (1.1 MB), [phone](scroll-phone.mp4) (0.6 MB).
- Boards, labelled with the scroll position: [desktop](scroll-desktop.jpg), [phone](scroll-phone.jpg).

The sun comes into view on the way from the companion, sinks while he lies down, goes behind the far hills, and the night and the stars follow as today. As in the spike, between the sunset (830 svh) and the nightfall (910 svh) the scene is darker than today for a moment: the sun's light has faded and the moonlight is coming up.

## GPU time per frame

ms, medians of 3 runs of 2.5 s each, timer queries, view held, reduced motion ([`measure/gpu.json`](measure/gpu.json)). The spike's column is its variant b, with the shaders on in every view.

| View | Today | After | Spike b | Draw calls, today / after |
|---|---:|---:|---:|---|
| Opening, desktop | 3.95 | 3.94 | 4.03 | 48 / 48 |
| Katawaredoki, desktop | 2.66 | 2.25 | 2.47 | 33 / 31 |
| Constellations, desktop | 2.62 | 2.64 | 2.81 | 74 / 74 |
| Opening, phone | 2.40 | 2.41 | 2.44 | 33 / 33 |
| Katawaredoki, phone | 1.15 | 1.04 | 1.23 | 21 / 21 |
| Constellations, phone | 1.05 | 1.06 | 1.15 | 64 / 64 |

With the swap, the opening and the night are within 0.02 ms of today, inside the spread between runs. Katawaredoki is cheaper than today: the camera looks over less grass (715,121 triangles against 744,201 on desktop).

**The swap's first compile.** The sunset's materials compile the first time the scroll enters the dusk. Crossing from the companion into it, the longest frames were 16.8 ms, today and after alike, desktop and phone, two runs each ([`measure/hitch.mjs`](measure/hitch.mjs)). On this computer there is no visible hitch; a slow phone was not measured.

**Bytes.** All JavaScript chunks: +4,784 B, +1,594 B with gzip -9 (the two builds differ in base path too, so give or take a few bytes). No new models, textures or dependencies.

## Header contrast at Katawaredoki

The name and the folded menu button of #122, each against the page behind it with its text made transparent, using the brightest 5% of the pixels in its box. For the button, inside its padding, where the icon and the word are (its own border is not behind them). WCAG 2.2 [SC 1.4.3](https://www.w3.org/TR/WCAG22/#contrast-minimum), minimum 4.5:1. [`measure/contrast.txt`](measure/contrast.txt).

| | Name, today | Name, after | Menu, today | Menu, after |
|---|---:|---:|---:|---:|
| 1440×900 | 7.46 | 7.98 | 13.75 | 13.77 |
| 390×844 | 9.22 | 7.68 | 14.10 | 14.13 |
| 360×640 | 8.40 | 7.55 | 13.93 | 14.10 |

Lowest after: 7.55:1, the name on the small phone.

## Not done, not verified

- A real phone, other GPUs, Safari and Firefox: not tested.
- The rim light on him against the sun, which the spike left open: not done.

## Method

Scripts in [`measure/`](measure/): the spike's `capture.mjs`, `video.mjs`, `measure.mjs` and `contrast.py`, adapted to connect over CDP (port 9330) to a Brave started by hand and to measure the menu button; `hitch.mjs` is new. Both builds, today's (`main` at `3dc4613`) and this branch's, were built with `BASE_PATH` and served side by side at `/today/` and `/new/`. playwright-core is not a dependency: point `PLAYWRIGHT` at an installed copy.
