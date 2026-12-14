# M02 final review: Character and Place

Issue [#25](https://github.com/Tavaressan/sakura-grove/issues/25), epic [#19](https://github.com/Tavaressan/sakura-grove/issues/19). Reviewed on 2026-12-09 against section 8 of the [M02 plan](../../implementation/M02-CHARACTER-AND-PLACE.md). Earlier reviews: [blockout](./character-blockout/REVIEW.md), [rig](./character-rig/REVIEW.md), [animation](./character-animation/REVIEW.md), [environment](./environment/README.md), [scene integration](./scene-integration/REVIEW.md).

**Result:** everything in M02 is built and working. The owner's checks are done:

1. **Real phone:** tested and approved by the owner on 2026-12-14 ([below](#update-2026-12-14-real-phone-retest), issue #39). One phone, reported by the owner; no frame rate or other tool measurement.
2. **Phone hero:** seen by the owner on that phone, as the opening of the approved test. The framing has changed since the [capture in this review](./final/hero-mobile.jpg): see the [opening update](#update-2026-12-10-the-opening-view).
3. **Motion:** the owner approved the four animations on 2026-12-11, after the polish of issue #60 ([review](../m03/animation/README.md)).

## Update, 2026-12-10: the opening view

The owner asked for a new opening: **the camera starts behind the character, with the sakura ahead of him, and comes around to the profile, where he poses with the tree.** This replaces the three-quarter hero of deviation 9.

- He now faces the tree, 2.9 m from its trunk (he was 4.2 m away, turned to a low branch only). The low branch was rebuilt to end at his raised finger.
- His face is not visible in the hero; it first shows on the way to the profile.
- Captures: [hero](./opening/hero-desktop.jpg), [grove](./opening/grove-desktop.jpg), [profile](./opening/profile-desktop.jpg); phone [hero](./opening/hero-mobile.jpg), [profile](./opening/profile-mobile.jpg). The hero, grove and profile captures and the recording below show the earlier framing.

## Update, 2026-12-10: first look on a real phone

The owner opened the site on a phone: **no stutter, but jagged edges.** The mobile profile drew at pixel ratio 1 without antialiasing, on a screen of 2x to 3x. It now draws at up to 2x, with antialiasing.

That is about four times the pixels, so smoothness has to be **checked again on the phone**. The phone model, loading time and heat were not recorded.

## Update, 2026-12-14: real-phone retest

Issue [#39](https://github.com/Tavaressan/sakura-grove/issues/39). The owner retested the published site on a phone, after the antialiasing and pixel-ratio change and after M03: **approved.**

| | |
| --- | --- |
| Phone | Samsung Galaxy A56 |
| Browser | Brave |
| Network | 4G |
| Time to the scene | Under 3 s |
| Result | Approved by the owner |

**Not recorded:** the version of Android, orientation, whether the page was already cached, smoothness on slow and fast scrolling, heat and clipped text. The time was observed by the owner, not measured by a tool. The site under test includes M03 (papers, Columbina, loading screen), so it is the current scene, not only M02's.

This covers one phone. It says nothing about weaker phones, iOS or Safari.

## Captures

| View | Files |
| --- | --- |
| Desktop, 1440x900 | [hero](./final/hero-desktop.jpg), [grove](./final/grove-desktop.jpg), [profile](./final/profile-desktop.jpg), [character close-up](./final/character-closeup.jpg) (a crop of the hero, text hidden) |
| Phone, 390x844 | [hero](./final/hero-mobile.jpg), [grove](./final/grove-mobile.jpg), [profile](./final/profile-mobile.jpg) |
| Other sizes | [375x667](./final/hero-mobile-small.jpg), [844x390, phone on its side](./final/hero-landscape.jpg) (with desktop detail: no touch in that test), [1440x900 at 200% zoom](./final/hero-zoom200.jpg) |
| Lying pose | [desktop](./final/lying-desktop.jpg), [phone](./final/lying-mobile.jpg) |
| Recording, 55 s | [walkthrough.mp4](./final/walkthrough.mp4) |

**What is the site and what is not.** Everything is the production build under `/sakura-grove`, except the lying captures and the parts of the recording labeled "Temporary build". The site never triggers `Walk` or `LyingDown`, so those parts come from a build with review hooks that was not committed: it picks the state, moves him 2.4 m along the path at 0.8 m/s, and uses the lying-pose values of the [scene integration review](./scene-integration/REVIEW.md#lying-pose-for-the-later-chapter). That camera is framed for the lying pose, so it cuts his hat off while he stands.

The recording shows, in order: hero, grove and profile by scrolling and back (`Idle`, `LookAtSakura`); `Walk`; `LyingDown` and getting up.

## Build

| Step | Result |
| --- | --- |
| `npm ci`, Node 26 | 368 packages, 0 vulnerabilities |
| `npm run validate` (lint, types, build without `BASE_PATH`) | Pass |
| `BASE_PATH=/sakura-grove npm run build` | Pass |
| Environment generator, run twice | Same SHA-256 |

Test machine: Linux desktop with an integrated AMD GPU. Chromium 158, headless, on the real GPU (Vulkan).

## Size and loading

| Downloaded | Raw | Compressed (gzip) | When |
| --- | --- | --- | --- |
| HTML and CSS | 14.8 KB | 4.4 KB | First |
| React and Next.js | | about 140 KB | First, in parallel |
| three.js and the scene (one chunk) | 972 KB | 257 KB | Only where WebGL works |
| `grove-environment.glb` | 1.55 MB | 0.89 MB | After the three.js chunk |
| `vitor-character.glb` | 1.94 MB | 0.83 MB | At the same time |

Total: about 2.1 MB compressed. GitHub Pages does compress GLB files (checked: 878 KB for the environment model published before this review).

| Connection and processor | Text painted (FCP = LCP) | Scene appears |
| --- | --- | --- |
| Desktop, local, no limits | 0.04 s | 0.8 s |
| Desktop, fast 4G | 0.4 s | 3.3 s |
| Phone-sized, fast 4G, processor 4x slower | 0.4 s | 3.5 s |
| Phone-sized, slow 4G, processor 4x slower | 1.2 s | 15.1 s |

**The models do not delay the content.** Text and links are in the HTML; the models are requested last, after the scene code. They could be requested about 0.8 s earlier on fast 4G with a preload hint; that was not done, because it would compete with the essential files.

Method: static export served locally with gzip, cache off; limits applied through the DevTools protocol (`Network.emulateNetworkConditions`, with the DevTools presets: fast 4G 1,012,500 B/s and 165 ms, slow 4G 180,000 B/s and 562.5 ms; `Emulation.setCPUThrottlingRate`). Times from `performance` entries and from the moment `.scene-stage` gets `data-ready="true"`.

**Stalled downloads** (a model request held open with the protocol's `Fetch.enable`):

| Case | Result |
| --- | --- |
| One model hangs | The scene shows 15 s after the canvas starts, with the other model. If the late one arrives, it joins |
| Both hang | The static background stays. Text and links work |

## Cost and speed at run time

| | Desktop | Mobile profile |
| --- | --- | --- |
| Triangles, hero | 446,221 | 135,853 |
| Draw calls, hero | 38 | 23 |

Closing the branch ends added 595 triangles on mobile. Counted on the WebGL calls.

| Test, 6 s at rest and 6 s scrolling | Result on the test machine |
| --- | --- |
| Desktop 1440x900, and 1920x1080 at pixel ratio 1.5 | Steady 60 frames/s; no frame over 25 ms |
| Mobile profile, 390x844 | Steady 60 frames/s; no frame over 25 ms |
| Desktop 1440x900, frame limit removed | About 3.5 ms per frame |
| 2880x1620 pixels, frame limit removed | About 10 ms per frame; some 27 ms frames while scrolling |
| **Indicative only:** JavaScript per frame, mobile profile, processor 4x and 6x slower | 1.5 and 2.2 ms (median) |

The last line says the processor has room. It says **nothing about a phone's GPU**, which draws the 135,853 triangles and cannot be imitated this way. The owner accepted that number for now; there is no evidence of a problem, so nothing was simplified.

Method: intervals between rendered `requestAnimationFrame` calls; frame limit removed with `--disable-gpu-vsync --disable-frame-rate-limit`.

### Test on a real phone

1. Open https://tavaressan.github.io/sakura-grove/ after this change is published, on mobile data, in a private tab.
2. Count the seconds until the scene appears.
3. Scroll slowly to the end and back, then fast. Tap each link in the menu.
4. Turn the phone on its side and back.
5. Leave it open on the first view for two minutes.

Write down: phone model and browser; seconds to the scene; smooth, some stutter or constant stutter, and where; whether the phone got warm; anything cut off or hard to read. If it stutters, the first things to cut are the far trees and the character's triangles (a third of the frame).

## Accessibility and resilience

| Test | Result |
| --- | --- |
| Tab order | Skip link, name, five menu links, in that order; each with a visible 2 px outline |
| Menu link with Enter | Scrolls to the destination and focuses it |
| Skip link, Page Down, End | Work |
| Menu at 375x667 | All five links fully on screen. At 320 px the last one is reached by sliding, or with Tab |
| Structure | `lang`, banner, navigation, main, two labeled regions; one `h1`, three `h2` |
| Anchors `#arrival`, `#grove`, `#profile`, `#about` opened directly | Land in place, desktop and phone. `#about` ends at the bottom of the page, with its title on screen |
| Zoom 200% (720x450) and 400% (320x256) | No horizontal scrolling; nothing cut |
| Contrast of text against the worst pixel behind it, ten views | 5.2:1 or more, except the 88 px hero name: 3.5:1 (large text needs 3) |
| Reduced motion, desktop and phone | Two frames 1.5 s apart are identical; the view changes only at a destination |
| No WebGL | Static background, text, five links; one-screen page; no model downloaded |
| JavaScript off | Same background, text and links |
| Lost WebGL context, three times | Background, then the scene returns; the fourth time the background stays |
| Hidden tab; scene scrolled off screen | No frames; resumes |
| Console | Clean, apart from a three.js deprecation notice for `Clock`, used inside React Three Fiber |

The hidden tab was simulated through `document.visibilityState`. A screen reader was not used.

**M03+ scope:** none. No Tanabata, dove, agent, constellation, dusk or audio in the code or the models.

## Deviations

| # | Observation | Class | Action |
| --- | --- | --- | --- |
| 1 | Character, rig, four clips, separate hat, place, GLB in the existing scene, one camera owner | IMPLEMENTED | None |
| 2 | Phone hero showed the trunk and bare branches of the sakura, not its crown | UNINTENTIONAL | **Fixed:** the camera steps back. He is smaller on screen; his feet stay above the text |
| 3 | A stalled model download hid the whole scene, with no time limit | UNINTENTIONAL | **Fixed:** 15 s limit |
| 4 | Pale slivers where branches join | UNINTENTIONAL | **Fixed** in the generator |
| 5 | Scrolling showed the straight lower edge of the dark area behind the hero text | UNINTENTIONAL | **Fixed:** it fades out |
| 6 | Phone on its side and 200% zoom: text over the character's legs. 400%: text under the header | UNINTENTIONAL | **Fixed** |
| 7 | Phone menu: "Source" was off screen, with no sign of it; links 16 px tall | UNINTENTIONAL | **Fixed:** the link to "About the prototype" now says "About"; links are 36 px tall |
| 8 | "About" text and README still described M01; the profile state compared against a literal `1`; environment README numbers | UNINTENTIONAL | **Fixed** |
| 9 | He looks past the visitor, toward the tree | REINTERPRETED | Approved by the owner, then replaced on 2026-12-10 (see the update above) |
| 10 | Fuller blossom than in the photographs (C-08); the rise overlooks the lake (C-07) | REINTERPRETED | Deliberate; C-07 is the owner's decision |
| 11 | `Walk` and `LyingDown` have no photograph behind them | REINTERPRETED | Motion approved by the owner on 2026-12-11 (#60) |
| 12 | Reflections and lights on the far bank (ENV-001), branches over the view from the rise (ENV-003), young leaves (ENV-005) | LOST | Accepted; reflections and dusk are out of scope |
| 13 | `Walk` and `LyingDown` exist but nothing in the site triggers them | IMPLEMENTED | The chapters that use them come later |
| 14 | The static background is still the M01 one: dark, with rectangular "trees". On slow 4G it is on screen for about 14 s | NEEDS DECISION | Suggestion: replace it with a still of the scene |
| 15 | Phone performance unknown | NEEDS DECISION | **Resolved:** the owner tested one phone and approved it on 2026-12-14 (#39) |

## Acceptance criteria: M02 plan, section 8

| Criterion | State |
| --- | --- |
| **Character** | |
| Stylized likeness, not a mannequin; fidelity gate | Met. Approved by the owner in #21 |
| Head, hair, proportions and face consistent across views | Met, with the rig review's limits (hair line visible without the hat) |
| Opening outfit; hat separate | Met |
| Rig without severe deformation | Met. The blazer follows the thighs stiffly when seated |
| Four named clips that play at run time | Met. Motion approved by the owner on 2026-12-11 (#60) |
| Lying pose: supine, hat beside him | Met, in a temporary build |
| **Environment and composition** | |
| Lake, tree line, rise, ground, horizon; traceable to the references | Met |
| Distinct depth planes; organic silhouettes | Met. Up close, leaves are flat diamonds |
| Materials and light tie character and place together | Met on desktop. **Partly** on phones: without shadows he is lightly grounded |
| Hero leaves room for the text; character stays the focus | Met on desktop. Phone hero: met, seen by the owner on a phone on 2026-12-14 |
| Profile shows character and sakura | Met. The crown is cut at the top on desktop |
| **Run time, accessibility, performance** | |
| Loads through the existing R3F boundary; one camera owner; no Vetor abstraction | Met |
| Usable without WebGL and with reduced motion | Met |
| Cheaper mobile profile, same narrative | Met: 30% of the desktop triangles |
| Sizes, loading and representative-device performance recorded | Met: measured on one desktop; one phone tested by the owner (Galaxy A56, 4G, scene under 3 s), observed, not measured |
| `npm run validate` | Met |
| **Evidence** | |
| Captures, recording, deviations, limits | Met |

## Epic #19

All criteria of the epic are met with the evidence above. The epic was closed on 2026-12-10; the two open checks moved to issue #39: the motion was approved on 2026-12-11 and the phone test on 2026-12-14.

## Limitations

- One machine and one browser for the measurements. One phone, tested by the owner without tools. No Firefox, no Safari, no screen reader.
- Throttled numbers are indicative.
- The site uses fallback fonts: Cormorant Garamond and Inter are named in the CSS but not loaded, so line breaks differ between devices.

## Deferred to M03 and later

- Real-phone measurement: one phone approved by the owner (2026-12-14); no tool measurement yet. A lighter character only if a phone shows a problem.
- A still of the scene as the static background (deviation 14).
- Smaller models: mesh compression would need a decoder. Gzip already halves them.
- Bring `Walk` and `LyingDown` into the journey. Moving the shadow area, and what a visitor sees if they leave during the 7 s it takes him to get up, are noted in the earlier reviews.
- The rise reading as a small mesa; the sparse far shore on phones; leaves up close; the matte water.
- Dusk, Tanabata, dove, constellations, audio: not started, by design.
