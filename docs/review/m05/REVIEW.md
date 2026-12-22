# M05 integrated review: the Horizon

Issue [#108](https://github.com/Tavaressan/sakura-grove/issues/108), delivery step 4 of the [M05 blueprint](../../blueprints/m05-horizon.md) (S1 to S6, D1, D7, D16), by the method of the [M04 review](../m04/REVIEW.md). Reviewed on 2026-12-21 against `main` at `b63ce8d`, measured again from a fresh build; the reviews [m05-2](../m05-2/resume-metadata.txt), [m05-3](../m05-3/REVIEW.md) and [m05-4](../m05-4/REVIEW.md) are only context.

**Result:** S1 to S6 are met in the cases tested, with one reservation on S2 (below). No scenario fails, so there is no grave defect. Nothing was fixed here: this is a review. The owner's pass on a real phone was done on 2026-12-22 and went well ([below](#owners-pass-on-the-phone)); it asked for three follow-ups, #115 to #117. Screen-reader behavior is **not measured**.

Method, unless a section says otherwise: `npm run validate` (lint, typecheck, 94 of 94 tests, build) passes on the tree; the static export in `out/` served with `python3 -m http.server`, one browser context per case, each view opened by its anchor once `.scene-stage` reported `data-ready`, all four models had loaded and the tab was visible (`document.visibilityState`). A tab that is not visible keeps an old frame, so the captures were taken with focus emulation on and the state checked again at the shot. The browser is headless Brave 159 (Chromium 159) over the DevTools protocol, with `--enable-unsafe-swiftshader` (software WebGL; the M04 review used Vulkan ANGLE on an integrated GPU, so lab frame times are not comparable and none were taken). Phones are emulated (pixel ratio 2 at 390×844, 3 at 360×640, touch on). One run each, no throttling. The capture scripts are not in the repository.

## Captures

Normal motion, the view opened by its anchor. "Grove" and "profile" are with reduced motion (they do not change with it).

| View | Desktop 1440×900 | Phone 390×844 | Small phone 360×640 |
|---|---|---|---|
| Arrival | [arrival-1440x900](arrival-1440x900.jpg) | [arrival-390x844](arrival-390x844.jpg) | [arrival-360x640](arrival-360x640.jpg) |
| Grove | [grove-1440x900](grove-1440x900.jpg) | [grove-390x844](grove-390x844.jpg) | [grove-360x640](grove-360x640.jpg) |
| Profile | [profile-1440x900](profile-1440x900.jpg) | [profile-390x844](profile-390x844.jpg) | [profile-360x640](profile-360x640.jpg) |
| The wishes | [wishes-1440x900](wishes-1440x900.jpg) | [wishes-390x844](wishes-390x844.jpg) | [wishes-360x640](wishes-360x640.jpg) |
| Companion | [companion-1440x900](companion-1440x900.jpg) | [companion-390x844](companion-390x844.jpg) | [companion-360x640](companion-360x640.jpg) |
| Katawaredoki | [katawaredoki-1440x900](katawaredoki-1440x900.jpg) | [katawaredoki-390x844](katawaredoki-390x844.jpg) | [katawaredoki-360x640](katawaredoki-360x640.jpg) |
| Constellations | [constellations-1440x900](constellations-1440x900.jpg) | [constellations-390x844](constellations-390x844.jpg) | [constellations-360x640](constellations-360x640.jpg) |
| **Horizon** | [horizon-1440x900](horizon-1440x900.jpg) | [horizon-390x844](horizon-390x844.jpg) | [horizon-360x640](horizon-360x640.jpg) |
| Horizon, reduced motion | [reduced-horizon-1440x900](reduced-horizon-1440x900.jpg) | [reduced-horizon-390x844](reduced-horizon-390x844.jpg) | [reduced-horizon-360x640](reduced-horizon-360x640.jpg) |
| Horizon, no WebGL | [no-webgl-1440x900](no-webgl-1440x900.jpg) | [no-webgl-390x844](no-webgl-390x844.jpg) | [no-webgl-360x640](no-webgl-360x640.jpg) |
| Horizon, no JavaScript | [no-js-1440x900](no-js-1440x900.jpg) | [no-js-390x844](no-js-390x844.jpg) | [no-js-360x640](no-js-360x640.jpg) |
| Columbina's answer to "How can I contact Vitor?" | [ask-contact-1440x900](ask-contact-1440x900.jpg) | [ask-contact-390x844](ask-contact-390x844.jpg) | [ask-contact-360x640](ask-contact-360x640.jpg) |
| Way from the companion to Katawaredoki (15 frames, 10 svh apart) | [sweep, desktop](sweep-companion-katawaredoki-1440x900.jpg) | [sweep, phone](sweep-companion-katawaredoki-390x844.jpg) | |
| Zoom, focus on "GitHub" (Tab) | [100%](zoom-100pct-1440x900-contact-focus.jpg), [200%](zoom-200pct-720x450-contact-focus.jpg), [400%](zoom-400pct-360x225-contact-focus.jpg) | | |
| Zoom, constellations | [200%](zoom-200pct-720x450-constellations.jpg), [400%](zoom-400pct-360x225-constellations.jpg) | | |

## Scenarios

| Scenario | Result | Evidence |
|---|---|---|
| **S1 — The Horizon** | **Met.** `/#horizon` lands at 1120 svh on the three screens and stays there. The view opens over the lake to the far tree line under the night sky; he and the hat stay small in the foreground (by eye on the captures, about 90 px tall on the desktop and 25 px on the small phone; not measured). 0 of 33 star buttons are visible at the Horizon, 33 of 33 at `#constellations`. The section shows GitHub, LinkedIn, Email and Résumé (PDF) as `<a>` with targets of at least 44×44 px, then the prototype note and the bird's credit with "Source". No horizontal scroll. Whether the night reads as a release is an opinion, [below](#the-night-at-the-horizon-d1). | [horizon-1440x900](horizon-1440x900.jpg), [horizon-390x844](horizon-390x844.jpg), [horizon-360x640](horizon-360x640.jpg) |
| **S2 — Direct** | **Met, with a reservation.** The "Contact" link of the menu goes to `#horizon` (the address changes at once, the scroll ends at 1120 svh on the three screens), and opening `/#horizon` lands there with no wait. But a click with normal motion is an animated scroll (`scroll-behavior: smooth` on `html`): measured 100 ms, 0.4 s, 1 s and 2.5 s after the click, the page was at 0, 0 and 983 svh and 1120 svh on the desktop, and at 0, 431, 1113 and 1120 svh on the phone. So the camera flies through the whole journey, the night included, for 1 to 2.5 s. If "jumps; nobody waits" is read as no animation at all, S2 is not met for the click. With reduced motion `scroll-behavior` is `auto` (CSS; the click was not measured in that mode). | [Open points](#open-points) 1 |
| **S3 — No WebGL or no JavaScript** | **Met.** With `--disable-gpu --disable-3d-apis` and with JavaScript off, at the three screens, `/#horizon` and `/#about` land on the section (it ends at the bottom of the screen) with the same seven links: GitHub, LinkedIn, `mailto:`, the résumé, the bird, the licence, Source. No model is requested, no `<canvas>`, no horizontal scroll. The star list is the plain one (11 domains, 47 links, 33 panels showing, no star button shown) at 390×844. The résumé: `/resume-portfolio-en.pdf` answers 200, `application/pdf`, 61,067 bytes, `%PDF-1.4`, byte-identical to `public/resume-portfolio-en.pdf`; with JavaScript off the browser navigates to it. `pdfinfo`: title "Vitor Tavares Chaves — Résumé", no custom metadata, no metadata stream. | [no-webgl-1440x900](no-webgl-1440x900.jpg), [no-js-390x844](no-js-390x844.jpg), [no-js-360x640](no-js-360x640.jpg) |
| **S4 — Reduced motion** | **Met.** Two PNG screenshots 1.5 s apart are byte-identical at `#horizon` on the three screens (3 of 3, and 3 of 3 at `#constellations`); with normal motion they differ at both (he breathes). The scene cuts to the horizon view: scroll position 800 svh against 1120 svh. | [reduced-horizon-1440x900](reduced-horizon-1440x900.jpg), [reduced-horizon-390x844](reduced-horizon-390x844.jpg), [reduced-horizon-360x640](reduced-horizon-360x640.jpg) |
| **S5 — Asking Columbina** | **Met.** Typing "How can I contact Vitor?" in the panel and pressing Ask, at the Horizon on the three screens, answers: "You can reach Vitor on GitHub, on LinkedIn or by email, and his résumé is a PDF. All four links are below. Whether he is available for hire is not documented in my sources, so I cannot say." The four links are the same as the section's (same addresses). | [ask-contact-1440x900](ask-contact-1440x900.jpg), [ask-contact-360x640](ask-contact-360x640.jpg) |
| **S6 — The tree** | **Met in what could be seen; one count not repeated.** The hero views (arrival, grove, profile, wishes, companion) on the three screens show no flower cut by a branch that I could see. The 5 papers are in view at `#wishes` and each link is the topmost element at its center (5 of 5 on the three screens), with targets of 96×345, 44×152 and 44×140 px; the scroll positions are 2700 and 3600 px for `#wishes` and `#companion` at 1440×900, as before. Columbina and the papers sit on the limb toward the lake. The opening stills match the live scene: offset 0 px at the three screens, mean difference 4.1, 2.2 and 2.4 of 255 (every second pixel, luminance; not the same arithmetic as the M04 and m05-3 figures, which were 5.1 and 3.1). **Not repeated:** the count of flowers cut by wood (m05-3: 0 of 5,267 in the crown and 79 on the low limb). It needs Blender and a script that is not in the repository; the models have not changed since `53fd45a`. One flower fills a large part of the frame on the way to Katawaredoki ([open points](#open-points) 2). | [grove](grove-1440x900.jpg), [profile](profile-1440x900.jpg), [wishes](wishes-1440x900.jpg), [companion](companion-1440x900.jpg), [sweep](sweep-companion-katawaredoki-1440x900.jpg) |

## The night at the Horizon (D1)

Measured on the captures, as luminance (0 to 255, gamma-encoded as in the JPEG):

| Region | Desktop 1440×900 | Phone 390×844 |
|---|---:|---:|
| Lake | 5.0 | 8.3 |
| Sky, away from the stars | 14.6 | 11.6 |
| Far tree line | 20.4 | |
| Grass of the rise | 46.3 | 49.7 |
| Whole frame, share of pixels under 16 | 53% | 26% (360×640: 15%) |
| The lake at `#constellations`, for comparison | 7.2 | |

- **Fact:** the lake is nearly black (mean 5 of 255 on the desktop) and the sky behind the tree line is little brighter (15). The lake is not darker than at `#constellations` (7), and the whole Horizon frame is no darker than the last view.
- **Fact:** what separates the shapes is the bank (46 against 5), the tree line (20) and the faint reflections of the stars; the water itself shows no detail.
- **Opinion:** the view does open: the lake and the far tree line fill the frame, which is what D1 asked of the camera. But the opening comes from the wider frame, not from the light. The lake is a dark void, and on the small phone he is about 25 px tall (by eye) and hard to find, which D16 allows ("small in the foreground"). Whether it reads as an ending is a judgment the owner makes on their own phone; the pass below asks for it. The alternative B (dawn) stays possible, as D1 says.

## Zoom (1440×900 at 200% and 400%, that is 720×450 and 360×225)

Method as in [M04.10](../m04-10/REVIEW.md): the window is resized, not the browser's own zoom; scene running, normal motion. Every Tab stop from the skip link until the focus returns to it was probed 90 ms after each Tab.

| Window | Menu | Tab stops (outside the menu) | Focused element's center inside the menu | Menu on top at its center | Horizontal scroll at `#arrival`, `#constellations`, `#horizon` |
|---|---|---:|---:|---:|---|
| 100% (1440×900) | fixed, 64 px | 62 (51) | 0 | 0 | none |
| 200% (720×450) | scrolls with the page (`absolute`) | 76 (65) | 0 | 0 | none |
| 400% (360×225) | scrolls with the page, 175 px | 76 (65) | 0 | 0 | none |

The fix of [#98](../m04-10/REVIEW.md) holds. Focus on "GitHub" is clear of the menu and shows its 2 px ring at [200%](zoom-200pct-720x450-contact-focus.jpg) and [400%](zoom-400pct-360x225-contact-focus.jpg) (and [100%](zoom-100pct-1440x900-contact-focus.jpg)). At 200% and 400% the sky is too small for stars, and `#constellations` is the plain list ([200%](zoom-200pct-720x450-constellations.jpg), [400%](zoom-400pct-360x225-constellations.jpg)). The count of stops is lower than the 213 of M04.10; I did not look into why. Caveat: the probe came 90 ms after the key, while the page could still be scrolling after a long jump, so a few stops (4 to 6 per window) were measured mid-scroll and counted as outside the window; the two focus captures, taken 1.2 s later, show the focused link in view. A first run of this table was discarded because the scene had not loaded in it (the menu was `absolute` at 1440×900).

## Other things looked at

- **Keyboard order at the Horizon:** Tab from the last star goes to "GitHub" ([m05-4](../m05-4/REVIEW.md) found it too). **Shift+Tab from "GitHub" goes to "Ask Columbina", and the tools are skipped** (the star buttons are not focusable at the Horizon). Tab from the last link, "Source", leaves the page. Focus ring on the contact links: solid 2 px `rgb(240, 196, 207)`, offset 3 px.
- **Text sizes:** the notes are 14 px on the desktop and **13 px on both phones**, the title 32 px on the desktop and 28 px on the phones, the links 16 px. There is no WCAG minimum size; 13 px is small for a phone held at arm's length. This is an opinion.
- **The menu over Columbina:** at 360×640 and 390×844 the menu takes 175 px and its dark veil reaches the top of Columbina's head at `#companion` ([companion-360x640](companion-360x640.jpg)); in the way there, the Columbina card passes under the menu and stays visible through it for a moment ([phone sweep](sweep-companion-katawaredoki-390x844.jpg)). It is the shade that m05-3 recorded.
- **Large flower, companion to Katawaredoki:** [on the desktop](sweep-companion-katawaredoki-1440x900.jpg), at 580 to 600 svh a pink flower and blossoms fill about a quarter to a third of the frame; [on the phone](sweep-companion-katawaredoki-390x844.jpg), at 600 to 620 svh, flowers fill most of the frame for three steps. They are in the way for a moment, as m05-3 said, and not at `#wishes` or `#companion` themselves.
- **No WebGL, desktop:** [the Horizon block](no-webgl-1440x900.jpg) sits at 400 px from the left while the lists above it start at 48 px. It is all readable; it only looks out of line.

## Download and opening time

D7 sets no byte cap and no opening-time limit. The gzip bytes of every model, by the method of the [M04 review](../m04/REVIEW.md#download-and-opening-time) (`stat -c%s` and `gzip -c | wc -c`, gzip default level), next to the opening time:

| Model | Loaded | Raw bytes | Gzip bytes | M04 gzip bytes |
|---|---|---:|---:|---:|
| `grove-environment.glb` (tree D) | opening | 989,164 | 717,106 | 719,277 |
| `vitor-character.glb` | opening | 492,652 | 319,493 | 319,493 |
| `tanabata.glb` | after the scene is ready | 130,648 | 93,649 | 98,692 |
| `bird.glb` | after the scene is ready | 199,260 | 177,117 | 177,117 |
| **Opening pair** | | 1,481,816 | **1,036,599** | 1,038,770 |
| **All four** | | 1,811,724 | **1,307,365** | 1,314,579 |

M05 added no model and the total fell by 7,214 gzip bytes (the tree and the Tanabata branch were rebuilt in #106). The opening stills, which a visitor downloads one of: `hero-wide.avif` 135,408 B, `hero-narrow.avif` 43,198 B, `hero-portrait.avif` 57,541 B (M04: 136,551, 43,667 and 58,284).

**Opening time on the real phone:** the owner found it fine on 2026-12-22 but gave no figure. No lab figure was taken (software WebGL; it would not stand for a phone).

## Tests

| Command | Result |
|---|---|
| `npm run validate` | Pass: lint, typecheck, 94 of 94 tests, build |

## Deviations

| # | Deviation | Class |
|---|---|---|
| 1 | The "Contact" click animates through the night for 1 to 2.5 s (S2) | Behavior against the wording of S2, not against its destination; minor |
| 2 | A large flower fills a quarter to most of the frame on the way to Katawaredoki | Polish; not a scenario failure; carried from m05-3 |
| 3 | Shift+Tab from the contact links skips the tools | Accessibility, minor; follows from "no star button at the Horizon" (D12) and was known |
| 4 | Menu veil over Columbina on 360×640 and 390×844 | Polish; carried from m05-3 |
| 5 | Notes at 13 px on a phone | Opinion; legibility |
| 6 | The Horizon block is out of line with the lists without WebGL (desktop) | Cosmetic |
| 7 | The count of flowers cut by wood was not repeated | Limit of this review, not a defect |

## Open points

Not fixed here; each needs its own issue or a decision. In order of weight:

1. **S2, the click.** To make it jump, the menu's link to `#horizon` could use `scroll-behavior: auto` (or `scrollIntoView({ behavior: "instant" })`), keeping the smooth scroll for the other links. The owner decides which reading of S2 stands.
2. **The large flower on the way to Katawaredoki.** The `via` of that stretch (`waypoints.ts`) or dropping the flowers nearest the camera path would help; the owner chose place A in #106 knowing a flower comes close.
3. **Shift+Tab at the Horizon.** Accepted so far (m05-4). If it matters, the star buttons could stay focusable but hidden only to the pointer, which would trade one problem for another; not judged here.
4. **The night as an ending (D1).** A question for the owner's phone, in the pass below.
5. **13 px notes on a phone.** The owner's phone shows whether they read.
6. **Carried:** the small touch targets and the grid look of the phones, the reflection and the panel on a phone, the narrow still at 1024×768 (M04); the shade over Columbina at 360×640 (m05-3).

## Owner's pass on the phone

**Done on 2026-12-22, on the owner's phone.** The owner's answer, as given: everything went well. No item was reported as a problem and no opening time was given, so the blanks below stay blank. The pass covers step 5, the owner's check of #99; closing #99 stays the owner's call.

The owner asked for three changes after it, each with its own issue: bring back the flowers between the camera and the papers at `#wishes` that #106 removed (#115; the owner prefers candidate A as first shown), fix the lying-down clip, where the right arm goes through the stomach and a hand twists past what is possible (#116), and make the opening copy fade in place instead of scrolling up (#117).

The script, as it was given:

A short script of about 5 minutes, on the published site (https://tavaressan.github.io/sakura-grove/), on the Galaxy A56, in Brave, with a cold cache. Write the answers in this section.

1. **Opening time.** Clear the site's data, open the link on 4G and count until the grove shows without the scene changing under you. M04 was under 3 s. Time: ______. Did the first tree you saw change into another when the scene came in? ______
2. **The opening and the new crown.** Look at the tree for a moment. Does the crown look full and pink, without flowers cut through by the wood? ______
3. **The wishes and Columbina.** Scroll to "The wishes": are the five papers on the limb toward the lake and easy to tap? Then "Companion": is Columbina visible, or does the menu cover her head? ______
4. **The way to Katawaredoki.** Scroll on slowly from Columbina to Katawaredoki (the character stands, takes off the hat). Does a flower fill the screen for too long, or is it fine? ______
5. **The night (#99).** Scroll to "Constellations". At a glance, can you see the character, his hat, the hill and the shore of the lake? Answer yes or no for each. ______
6. **A star.** Tap a tool's star and read the panel; close it. ______
7. **The Horizon.** Scroll on to the end. Does the night read as an ending, or would you rather have a different light (dawn)? Is the 13 px text easy to read? Then tap the four links: GitHub, LinkedIn, Email and Résumé (PDF); does each open, and does the résumé open as a PDF? ______
8. **Columbina and the contact.** Open "Ask Columbina", type "How can I contact Vitor?" and ask. Do the same four links come back? ______

Closing #99 (night lighting) and the sign-off of M05 are the owner's call, after this.

## Limitations

- One machine, one browser (headless Brave 159 on Chromium 159, software WebGL); no Firefox or Safari.
- No real phone; the phones are emulated. The opening time is the owner's.
- A screen reader was not tested.
- The star-focus and zoom probes were taken 90 ms after each key.
- The darkness figures are from JPEG captures, with gamma, not from the render buffer.
