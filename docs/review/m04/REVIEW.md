# M04 integrated review: Katawaredoki and Constellations

Issue [#83](https://github.com/Tavaressan/sakura-grove/issues/83), blueprint milestone 8 (D6, D16, D17). Reviewed on 2026-12-18 against `main` at `64880a7`, plus the new opening stills of this branch.

**Result:** the M04 journey (dusk, Katawaredoki, the constellations and their reflection) passes scenarios S1–S5 in the tested desktop and emulated-phone cases, and on the owner's phone. One defect was fixed: the opening stills still showed the old tree. At 400% zoom the fixed menu covered the focused link ([below](#open-points)), fixed afterwards in [#98](../m04-10/REVIEW.md). Screen-reader behavior is **not measured**.

Method, unless a section says otherwise: the static export served with `python3 -m http.server`, one browser context per case, each view opened by its anchor once `.scene-stage` reported `data-ready` and all four models had loaded. The browser is headless Brave 159 (Chromium 159; `/usr/bin/chromium`, used by the M04.1 to M04.9 reviews, is no longer installed here) with Vulkan ANGLE on an integrated AMD GPU, through `playwright-core`. Captures use `prefers-reduced-motion: reduce` so that they repeat. One run each, no network throttling.

## Owner's approval (2026-12-18)

The owner tested M04 on their own phone (Galaxy A56, Brave, 4G) and **approved M04** on 2026-12-18. The opening took under 3 s with a cold cache and scrolling was smooth ([below](#download-and-opening-time)). The owner also reported that the phone first showed the old tree and then the new one: that was the opening still, fixed here ([below](#opening-still)).

## Captures

| View | Desktop 1440×900 | Phone 390×844 | Small phone 360×640 |
|---|---|---|---|
| Arrival (opening) | [arrival-desktop](arrival-desktop.jpg) | [arrival-phone](arrival-phone.jpg) | [arrival-small-phone](arrival-small-phone.jpg) |
| Katawaredoki (`/#katawaredoki`) | [katawaredoki-desktop](katawaredoki-desktop.jpg) | [katawaredoki-phone](katawaredoki-phone.jpg) | [katawaredoki-small-phone](katawaredoki-small-phone.jpg) |
| Constellations (`/#constellations`) | [constellations-desktop](constellations-desktop.jpg) | [constellations-phone](constellations-phone.jpg) | [constellations-small-phone](constellations-small-phone.jpg) |
| A tool's panel | [panel-desktop](panel-desktop.jpg) (Java, click) | [panel-phone](panel-phone.jpg) (Docker, tap) | [panel-small-phone](panel-small-phone.jpg) (Docker, tap) |
| Keyboard focus on a star | [focus-1440x900](focus-1440x900.jpg) (Java) | | [focus-360x640](focus-360x640.jpg) (Java) |
| Direct link, normal motion | [direct-katawaredoki-desktop](direct-katawaredoki-desktop.jpg), [direct-constellations-desktop](direct-constellations-desktop.jpg) | | |
| No WebGL / no JavaScript | [no-webgl-desktop](no-webgl-desktop.jpg) | [no-js-390x844](no-js-390x844.jpg) | [no-js-360x640](no-js-360x640.jpg) |
| Zoom (1440×900 at 200% and 400%) | [zoom200-constellations](zoom200-constellations.jpg), [zoom400-constellations](zoom400-constellations.jpg), [zoom400-focus](zoom400-focus.jpg) | | |

Earlier captures still stand and are not repeated: the way through the dusk ([M04.4](../m04-4/REVIEW.md#captures)), the character lying down in one take ([M04.5, `scroll.mp4`](../m04-5/scroll.mp4)), hovering a star ([M04.9](../m04-9/REVIEW.md#captures)) and the reflection answering a moment later ([M04.7](../m04-7/REVIEW.md#captures)).

## Opening still

**Fixed here.** The three stills of the hero (`src/app/stills/`) were made on 2026-12-11 and showed the old hero sakura; tree D came in on 2026-12-14 (#73). The still shows until the scene fades in over it, so a visitor saw the old tree first. They were redone with the current scene by the method of the [scene-still review](../m03/scene-still/REVIEW.md#the-stills): the same viewports (2160×900 at 1.5, 768×549 at 2, 390×867 at 2), the same resizing (to 2160×900 and 1260×900) and the same `avifenc -q 45 -s 0 -y 420 -d 8` encoding, with no Exif, XMP or color profile.

| File | Before | Now |
|---|---:|---:|
| `hero-wide.avif` (2160×900) | 115,957 B | 136,551 B |
| `hero-narrow.avif` (1260×900) | 30,984 B | 43,667 B |
| `hero-portrait.avif` (780×1734) | 34,962 B | 58,284 B |

Tree D has more fine detail than the old tree, so each still is larger; a visitor downloads one of them.

**Side by side** (live scene on the left, the still on the right): [before, desktop](still/before-1440x900.jpg), [before, phone](still/before-390x844.jpg), [now, desktop](still/after-1440x900.jpg), [now, phone](still/after-390x844.jpg). Same method as the scene-still review: HTML hidden, a screenshot of the live scene, then one with `.scene-stage` removed. "Offset" is the phase correlation of the edges, on the whole image and on each half.

| Viewport | Before: offset, mean difference of 255 | Now: offset, mean difference of 255 |
|---|---|---|
| **1440×900** | 0 px, 21.1 (old tree) | 0 px, **5.2** |
| **390×844** (pixel ratio 2) | 0 px, 19.0 (old tree) | 0 px, **3.1** |
| 360×640 (pixel ratio 3) | | 0 px, 3.2 |
| 360×800, 375×667, 768×1024, 1920×950, 2560×1080 | | 0 px, 2.9 to 5.8 |
| 1024×768 | | 0 px, 10.0: the narrow still is made at the mobile profile, with less vegetation and no shadow |
| 390×664 (a phone with the browser bars) | | 2 to 3 px, 14.8: the still is about 1% off in scale, as in the scene-still review |
| 844×390 (phone on its side) | | 0 px, 4.6 |

The new stills line up with the first frame of the scene: zero offset wherever the scene-still review found it. The mean differences are higher than that review's 3.9 and 2.0 because of the encoding: at 1440×900 the lossless capture is 2.5 from the live scene and the AVIF at `-q 45` is 5.2, since it softens the many thin branches and blossoms of tree D.

## Scenarios

| Scenario | Result | Evidence |
|---|---|---|
| **S1 — Dusk** | Met. With normal motion, `/#katawaredoki` lands at 6300 px (700svh) and `/#constellations` at 8820 px (980svh) at 1440×900, and both stay there 2.5 s later. The character is already lying with the hat beside him; nobody waits through an animation. | [direct-katawaredoki-desktop](direct-katawaredoki-desktop.jpg), [direct-constellations-desktop](direct-constellations-desktop.jpg); the way through the dusk in [M04.4](../m04-4/REVIEW.md) and [M04.5](../m04-5/REVIEW.md) |
| **S2 — A tool** | Met. Clicking Java (desktop) and tapping Docker (390×844, 360×640) set `aria-expanded="true"` and open a `role="dialog"` panel named by the tool, with its domain, usage and case-study links. | [panel-desktop](panel-desktop.jpg), [panel-phone](panel-phone.jpg); hover and lit lines in [M04.6](../m04-6/REVIEW.md#measurements-chromium) and [M04.9](../m04-9/REVIEW.md#measurements); the reflection 0.35 s later in [M04.7](../m04-7/REVIEW.md#measurements-chromium-the-night-view-reduced-motion) |
| **S3 — No WebGL or no JavaScript** | Met. With `--disable-3d-apis` at 1440×900 and with JavaScript off at 390×844 and 360×640, `#constellations` is a plain list: 11 domain headings, 33 tools, 47 links, all 33 panels showing, no star button and no dialog, no horizontal scroll. Without WebGL no model is requested. | [no-webgl-desktop](no-webgl-desktop.jpg), [no-js-390x844](no-js-390x844.jpg), [no-js-360x640](no-js-360x640.jpg) |
| **S4 — Reduced motion** | Met. Two screenshots 1.5 s apart are byte-identical at `#katawaredoki` and `#constellations`, at 1440×900 and 390×844 (4 of 4). Selecting React (click, tap) still opens its dialog. | the time of day takes only 0, 0.5 and 1 ([M04.4](../m04-4/REVIEW.md#captures)) |
| **S5 — Phone** | Met. All 33 tool stars have a button at 390×844 and 360×640, each the topmost element at its center (33 of 33), with 32 px and 28 px targets; the desktop has 24 px (mouse). Background stars: 300 on a phone, 900 on a desktop ([M04.6](../m04-6/REVIEW.md)). The reflection is still on a phone: with normal motion, two frames 400 ms apart differ by more than 20 of 255 on 14 px (390×844) and 12 px (360×640) of the lower half of the screen, against 391 px on the desktop, where the reflection wobbles. | [constellations-phone](constellations-phone.jpg), [constellations-small-phone](constellations-small-phone.jpg); the lake alone in [M04.7](../m04-7/REVIEW.md) |

The lower half of the screen holds more than the lake (grass, the character and the stars' reflections), so the few changed pixels on a phone are not attributed to the reflection. M04.7 measured the lake alone: no changed pixel on a phone.

## Accessibility

- **Structure:** `lang="en"`, one `h1`, headings in order (`h1`, then the section `h2`s, the domains as `h3` and each tool as `h4` inside the list), one navigation landmark (`Primary`) and one main landmark.
- **Keyboard order (1440×900, from the top):** skip link, the site name, the nine menu links (Arrival to Source, with Katawaredoki and Constellations after Companion), then the papers of the wishes. From the `#constellations` section, Tab goes to TypeScript, Kotlin and Java, the order of the list. Twelve Tabs across the stars leave the scroll position unchanged ([M04.6](../m04-6/REVIEW.md#measurements-chromium)).
- **Focus ring:** a focused star has a solid 2 px outline, `rgb(240, 196, 207)`, offset 2 px, at 1440×900 and 360×640 ([focus-1440x900](focus-1440x900.jpg), [focus-360x640](focus-360x640.jpg)).
- **Accessible names:** all 145 links, buttons and focusable elements of the home page have a name.
- **The panel's dialog:** Enter on Java opens `tool-java` with `role="dialog"`, named "Java" by `aria-labelledby`, without `aria-modal`; the focus moves into it. Chromium's accessibility tree shows `dialog "Java"` with the heading, the usage, the links and Close. Escape closes it and returns the focus to `star-java`, without moving the page (1440×900 and 360×640). The companion's popover is the only other `role="dialog"` on the page.
- **Zoom (1440×900 at 200% and 400%, that is 720×450 and 360×225):** no horizontal scroll at `#arrival`, `#katawaredoki` or `#constellations`. The sky is too small for the stars at both zooms, so `#constellations` shows the plain list with every panel, as on a screen none of the arrangements fits ([M04.9](../m04-9/REVIEW.md#deviations-and-open-points)). **At 400% the menu covers the content:** it is fixed, wraps to four rows and ends at 175 of 225 px. Tabbing through 40 links of the list, the center of each focused link was under the menu (40 of 40), behind its dark scrim ([zoom400-focus](zoom400-focus.jpg)). At 200% it ends at 138 of 450 px. See [open points](#open-points).
- **Screen reader:** not measured.

## Download and opening time

D16 sets no byte cap; D17 sets no opening-time limit (owner, 2026-12-18). The gzip bytes of every model, next to the opening time, so that growth stays visible:

| Model | Loaded | Raw bytes | Gzip bytes |
|---|---|---:|---:|
| `grove-environment.glb` (tree D) | opening | 991,364 | 719,277 |
| `vitor-character.glb` | opening | 492,652 | 319,493 |
| `tanabata.glb` | after the scene is ready | 137,028 | 98,692 |
| `bird.glb` | after the scene is ready | 199,260 | 177,117 |
| **Opening pair** | | 1,484,016 | **1,038,770** |
| **All four** | | 1,819,304 | **1,314,579** |

`stat -c%s` and `gzip -c | wc -c` (gzip 1.15, default level). The models are those of the [M04.1 review](../m04-1/REVIEW.md#bytes), unchanged since (`git log public/models`); before meshopt the opening pair was 2,470,024 gzip bytes and all four 2,953,712. M04 added no model: the sky, the stars and the reflection are shaders and points.

**Opening time on the real phone:** **under 3 s, reported by the owner**, on 2026-12-18. Method: Galaxy A56, Brave, 4G, cold cache, the owner's own reading without tools. No exact figure, number of runs or range was taken. Scrolling was smooth, by the owner's eye; no frame times were measured on the phone.

**Lab frame intervals (not a phone):** a scripted scroll from top to bottom over 20 s, normal motion, measured with `requestAnimationFrame`: 1,200 frames, median 16.7 ms, p95 16.7 ms, maximum 16.8 ms, none over 50 ms, at 1440×900 and at 390×844 (mobile profile). Draw calls at night are 76 on a desktop and 64 on a phone ([M04.7](../m04-7/REVIEW.md#measurements-chromium-the-night-view-reduced-motion)).

## Tests

| Command | Result |
|---|---|
| `npm run validate` | Pass: lint, typecheck, 71 of 71 tests, build |
| `BASE_PATH=/sakura-grove npm run build` | Pass |

## Open points

Not fixed here; each needs its own issue or a decision.

- **400% zoom: the fixed menu covers the focused link.** With the scene running, the menu stays fixed and takes 175 of the 225 px of the window. Keyboard focus in the `#constellations` list lands under it (40 of 40 links tried). Its scrim is translucent, so the focused link shows dimly through it. Worth checking against WCAG 2.2 SC 2.4.11 (Focus Not Obscured, Minimum) and SC 1.4.10 (Reflow); not judged here. The M03 review saw the same menu cover part of Columbina's card at 400%. Without the scene (`data-scene="static"`, no JavaScript) the menu scrolls with the page. Fixed in [#98](../m04-10/REVIEW.md): in a window up to 30rem tall the menu scrolls with the page.
- **The narrow still and the desktop profile:** at 1024×768 the still (made at the mobile profile) has less vegetation and no shadow than the live scene, so the fade from still to scene shows a change of 10 of 255 on average. Same place and scale. This follows from the method, which makes one still per camera behavior, not per quality profile.
- **The night is dark** (M04.4, M04.5): on a phone the character at `#constellations` is hard to see ([constellations-phone](constellations-phone.jpg)). The owner approved M04 on the phone; noted, not changed. Lit in [#99](../night-phone/REVIEW.md), pending the owner's check on the phone.
- **Carried from earlier reviews:** small touch targets on phones, accepted ([M04.6](../m04-6/REVIEW.md#owners-decisions-2026-12-15)); phones still look like a grid ([M04.9](../m04-9/REVIEW.md#deviations-and-open-points)); an open panel covers the reflection on a phone and some reflections fall behind the banks, not fogged ([M04.7](../m04-7/REVIEW.md#deviations-and-open-points)); the small sakura passes large in the frame on the way to `#katawaredoki` ([M04.5](../m04-5/REVIEW.md#deviations)).

## Limitations

- One machine and one browser (headless Brave 159 on Chromium 159); no Firefox or Safari. The M04.1 to M04.9 captures used Chromium 159 with the same flags.
- The real-phone figures are the owner's reading on one phone, one network and one visit, without tools.
- A screen reader was not tested.
