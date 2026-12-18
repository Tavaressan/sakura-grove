# Night on a phone: lighting the grove at `#constellations`

Issue [#99](https://github.com/Tavaressan/sakura-grove/issues/99), the open point "The night is dark" of the [M04 review](../m04/REVIEW.md#open-points). Reviewed on 2026-12-18 against `main` at `eb6721b` (before) and this branch (after).

**Result:** at `#constellations` the character, his hat, the rise and the edge of the lake now read on 390×844 and 360×640, measured below. The sky, the tool stars and their lines are unchanged, so the view still reads as night. The afternoon and the golden hour give byte-identical frames to before. **Pending:** the owner's check on the real phone (Galaxy A56).

Method: the static export served with `python3 -m http.server`, one browser context per case, each view opened by its anchor once `.scene-stage` reported `data-ready`, then 2.5 s. The browser is headless Brave 159 (Brave 1.101.63, Chromium 159) with Vulkan ANGLE on an integrated AMD GPU, through `playwright-core`. Captures use `prefers-reduced-motion: reduce` so that they repeat; phones are emulated at a pixel ratio of 2 with touch, and get the mobile quality profile. One run each, no network throttling. Repeating the "after" build gave byte-identical captures.

## The change

Only the existing night values of the grove's light changed; no light or material was added. The keys moved from `scene/Daylight.tsx` to `LIGHT` in `scene/dusk.ts`, next to the other night values, so that a test can read them.

| Night value | Before | After |
|---|---:|---:|
| Moonlight (the directional light) intensity | 0.4 | **1.2** |
| Sky light (the hemisphere light) intensity | 0.55 | **1.1** |
| Light on the grove, as a share of the afternoon's | 6.9% | **18.7%** |

The share is the luminance of each light's color times its intensity, summed, at night against the afternoon. Colors are unchanged: the moonlight stays blue (`#a9bce8`). The sky is drawn by its own shader, which no light reaches, so its night gradient (`#18213a` to `#03060f`) does not move. The haze and the far hills keep their colors too.

`scene/dusk.test.ts` holds the night light between 15% and 30% of the afternoon's and below the golden hour's. It failed at 6.9% before the change.

## Captures

| `#constellations` | Before | After |
|---|---|---|
| Phone 390×844 | [constellations-phone-before](constellations-phone-before.jpg) | [constellations-phone-after](constellations-phone-after.jpg) |
| Small phone 360×640 | [constellations-small-phone-before](constellations-small-phone-before.jpg) | [constellations-small-phone-after](constellations-small-phone-after.jpg) |
| Desktop 1440×900 | [constellations-desktop-before](constellations-desktop-before.jpg) | [constellations-desktop-after](constellations-desktop-after.jpg) |

Afternoon and golden hour, after (byte-identical to before, see below): [arrival-desktop](arrival-desktop.jpg), [arrival-phone](arrival-phone.jpg), [katawaredoki-desktop](katawaredoki-desktop.jpg), [katawaredoki-phone](katawaredoki-phone.jpg).

A gentler step that was tried and not taken (moonlight 0.9, sky light 0.85, 14.1% of the afternoon's light): [constellations-phone-moderate](constellations-phone-moderate.jpg), [constellations-desktop-moderate](constellations-desktop-moderate.jpg).

## Measurements

Lightness is CIE L* (0 black, 100 white) of the relative luminance of the lossless captures, in fixed boxes marked on the "before" captures: the character (with the grass between his limbs), the hat, the rise beside him, the open water, the sky below the stars and the area of the tool stars. Same boxes before and after; the camera does not change.

| L* | Phone before | Phone after | Small phone before | Small phone after | Desktop before | Desktop after |
|---|---:|---:|---:|---:|---:|---:|
| Character (mean) | 3.5 | **14.4** | 3.4 | **14.3** | 3.4 | **14.1** |
| Hat (90th percentile) | 21.2 | **45.8** | 21.1 | **45.5** | 21.2 | **45.8** |
| Rise (median) | 7.5 | **23.6** | 6.3 | **20.9** | 6.7 | **22.3** |
| Lake (median) | 0.1 | 0.8 | 0.1 | 0.7 | 0.1 | 0.9 |
| Sky (median) | 2.7 | 2.7 | 3.7 | 3.8 | 3.8 | 4.0 |
| Tool stars (99.8th percentile) | 39.2 | 39.2 | 48.7 | 48.7 | 54.0 | 54.0 |

What this says:

- **The character and the rise:** the difference in lightness between the rise and the character, which is what makes his dark suit stand out, went from 3.9 to 9.2 (phone), 2.9 to 6.7 (small phone) and 3.4 to 8.2 (desktop). He is a dark figure on lit grass, with his shirt and hat lighter than the grass.
- **The edge of the lake:** the rise against the water went from 7.4 to 22.8 (phone), 6.2 to 20.3 (small phone) and 6.6 to 21.4 (desktop) of L*. The water stays under 1.
- **Still night:** the sky's median moved by at most 0.3 of L* and the tool stars' peak did not move, so their contrast with the sky (WCAG ratio, 2.98 on the phone, 4.12 on the small phone, 4.95 to 4.98 on the desktop) is the same. In the area of the tool stars, 4.9% (phone), 8.5% (small phone) and 13.8% (desktop) of the pixels changed by more than 2 of 255, a mean of 0.9 to 2.4 of 255: these are the lit leaves of the trees in that area, not the sky. The constellation lines are drawn over the same sky.
- **The reflection:** the stars' reflections are drawn with additive blending over the water (`scene/StarReflection.tsx`), whose median went from 0.1 to under 1 of L*, so the dark they stand on barely moved. They show in all three "after" captures; their own contrast was not isolated (the lake box also holds part of the bank, now lit).

## Desktop

The desktop night was as dark as the phone's (same L* in every box), and the light is one value for every screen, so it changed too. It still reads as night: the sky and the stars are unchanged and the lake stays black; the trees and the grass now show their green under the moon. Keeping the desktop as it was would need a night value per quality profile, which this issue did not ask for; it is left to the owner.

## Golden hour, afternoon and reduced motion

- **Golden hour and afternoon:** `#katawaredoki` and `#arrival` at 1440×900 and 390×844 are byte-identical before and after (4 of 4). The light keys at the afternoon and the golden hour did not change, and with reduced motion the time of day takes only 0, 0.5 and 1.
- **Reduced motion at night:** two screenshots 1.5 s apart at `#constellations` are byte-identical at 1440×900, 390×844 and 360×640 (3 of 3).

## Checks

- `npm run validate` (lint, typecheck, 72 tests, build): passed.
- `BASE_PATH=/sakura-grove npm run build`: passed.

## Pending

- **The owner's check on the real phone.** The captures are emulated phones on a desktop GPU and screen. A real phone screen, its brightness and the room's light change how dark the night looks; the owner confirms on the Galaxy A56 before #99 closes. If it is too bright, the moderate step above is the tried alternative.
