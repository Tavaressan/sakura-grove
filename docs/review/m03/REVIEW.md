# M03 integrated review: The Wishes and The Companion

Issue [#46](https://github.com/Tavaressan/sakura-grove/issues/46). Reviewed on 2026-12-11.

**Result:** the M03 journey, project case studies and text-first Columbina pass the tested desktop and emulated-mobile checks. Two layout defects were fixed. **Open:** the first visit is slow on a phone ([below](#first-visit)). Real-phone frame rate and screen-reader behavior are **not measured**.

The owner approved the four M02 animations (#60) and the close-ups (#61) on 2026-12-11. They also opened the site on a phone. On 2026-12-14 the owner retested it on a phone (Galaxy A56, Brave, 4G, scene in under 3 s) and approved it, which closes the retest of M02 issue #39 ([M02 review](../m02/REVIEW.md#update-2026-12-14-real-phone-retest)).

## Captures

| View | Desktop, 1440x900 | Mobile, 390x844 |
|---|---|---|
| Wishes | [JPG](./final/wishes-desktop.jpg) | [JPG](./final/wishes-mobile.jpg) |
| Paper card open | [JPG](./final/paper-card-desktop.jpg) | [JPG](./final/paper-card-mobile.jpg) |
| Case study | [JPG](./final/case-study-desktop.jpg) | [JPG](./final/case-study-mobile.jpg) |
| Columbina | [JPG](./final/columbina-desktop.jpg) | [JPG](./final/columbina-mobile.jpg) |
| Conversation open | [JPG](./final/panel-desktop.jpg) | [JPG](./final/panel-mobile.jpg) |
| Answer | [JPG](./final/answer-desktop.jpg) | [JPG](./final/answer-mobile.jpg) |

[Continuous walkthrough, 40 s, 30 fps, 960x600](./final/walkthrough.mp4)

## Issue criteria

| Criterion | Result |
|---|---|
| Discover project papers and reveal/open evidence-backed case studies | Met: five projects; mouse, keyboard and two-tap paths pass |
| Open a case study directly, with or without JavaScript | Met: `/projects/vetor/` loads with one `h1`, no scene required |
| Discover Columbina and use grounded text answers | Met: known answer, honest no-match and local network-failure message tested |
| Keep essential content available without WebGL or JavaScript | Met: semantic project links and companion fallback remain |
| Keyboard, touch, reduced motion and focus behavior | Met in the tested Chromium cases; focus returns on Escape/Back |
| Responsive layout and readable text | Met after the two fixes, with a limit at 400% (below) |
| Measure runtime/network cost and preserve the static export | Met on the stated machine; physical-phone performance **not measured** |
| Record captures, results, limitations and plan deviations | Met in this review |

## Tests

| Command | Result |
|---|---|
| `npm run validate` | Pass without `BASE_PATH` |
| `BASE_PATH=/sakura-grove npm run validate` | Pass |
| `npm run companion:check` | Pass: 52 entries, 10 documented gaps |
| `npm run companion:eval` | **39/53 (74%); fails** on 14 cases across identity, education, experience, projects, architecture, skills and limitations. Out-of-scope and adversarial sets pass. |
| Interaction/resilience assertion script | Pass: five papers by mouse, keyboard and touch; direct anchors; continuous scroll; panel focus; five overlap viewports; reduced motion; no WebGL/JavaScript |
| Integrated browser audit | Pass: direct case study with/without JavaScript; semantics, contrast, overflow, Q&A and injected local fetch failure |

`npm ci` was not run. The browser audit used headless Chromium with Vulkan on an integrated AMD GPU. It logged a Three.js `Clock` deprecation warning; no application errors were observed.

## Accessibility

Both routes have `lang="en"` and one `h1`; headings are ordered. The home page has one named navigation landmark and one main landmark; the case study has a main landmark and footer. All links and buttons have accessible names. Tab starts at the skip link and follows the header in DOM order; keyboard focus has a visible 2 px outline. The companion popover is `role="dialog"` with resolving `aria-labelledby` and `aria-describedby`.

No horizontal scrolling was found on the home or a case study at 320, 360, 390, 768 or 1440 CSS px, nor at 720x450 and 360x225, which are 1440x900 at 200% and 400% zoom. **Limit:** at 400% the navigation covers part of Columbina's card while its button stays usable; the open panel covers her.

CSS-color contrast ratios: card 12.87:1, panel 12.87:1, case study 12.87:1; menu text 15.15:1 against the CSS night scrim base. The menu ratio does not sample the scene image pixels. A screen reader was **not measured**.

## Runtime and transfer cost

| First visit resource | Raw bytes | Gzip bytes |
|---|---:|---:|
| JavaScript | 1,456,116 | 404,325 |
| CSS | 14,145 | 4,037 |
| Images, desktop / mobile | 115,957 / 34,962 | 115,994 / 34,975 |
| 3D models | 4,549,596 | 2,549,602 |
| HTML and other | 17,603 | 4,665 |
| Total, desktop | 6,153,417 | 3,078,623 |

Gzip figures are bytes sent by the local gzip-enabled test server; mobile uses the mobile still instead of the desktop image. Draw-call instrumentation in the paper interaction test reported 36 calls / 478,416 triangles at 1440x900 and 23 / 169,940 at 390x844 for both Wishes and Companion. During a continuous full-page scroll, frame intervals were 16.7 ms median and 16.7–16.8 ms p95 on desktop and emulated mobile. These are browser/GPU observations, not phone results.

## First visit

On 2026-12-11 the owner opened the published site in Chrome on a phone (model and network not recorded). The first load stayed on the blurred still; after a reload the scene ran normally.

Measured against the published site, in emulated Chromium (390x844, processor 4x slower), one run each:

| Network | First visit | Reload |
|---|---:|---:|
| 1.4 Mbps, 562 ms | 17.0 s | 1.5 s |
| 4 Mbps, 150 ms | 6.6 s | 1.0 s |
| No limit | 1.5 s | 0.6 s |

So a slow first download is the likely cause, not a confirmed one: nothing tells the visitor that the scene is loading. Two other ways to the same result were reproduced: if the code of the scene cannot be downloaded, the page keeps the still until a reload; if both models stall, it waits without end.

## Plan deviations

| Class | Observation |
|---|---|
| IMPLEMENTED | Five linked tanzaku, accessible case studies, Columbina controls, curated corpus, static export and non-WebGL fallback |
| REINTERPRETED | The companion is deterministic corpus search, not a live model; this follows ADR-0001 and avoids an unapproved endpoint |
| LOST | None identified in the tested M03 criteria |
| UNINTENTIONAL | On windows up to about 900 px tall, the card of a paper ran past the bottom and could hide its link: fixed, measured at ten sizes. Zoomed in, Columbina's card ran off the right edge: fixed. The slow first visit: open |
| NEEDS DECISION | How to make the first visit faster; screen-reader testing. The phone retest (#39) was approved on 2026-12-14 |

## Deferred

M04+ owns twilight, constellations, reactive lake reflections, audio, TTS, the next sakura version, and repositioning the tanzaku and Columbina for that tree version. The real-phone M02 retest was approved by the owner on 2026-12-14, on one phone and without tool measurements. No visual comparison or real-device performance claim is made here.
