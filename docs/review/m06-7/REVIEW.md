# M06.7 header: hides while scrolling down (#148), two ways to keep it legible

The hide and show behaviour is the same in both (hides on the way down, shows on the way up, at the top, at the Horizon, with the menu open and with the focus inside). Only how the name and the icon stay readable without the full-width band differs. Variant 1 is applied in the commit. Variant 3 is kept as a patch: `variants/variant-3-dark-ink.patch` (variant 1 is `variants/variant-1-patch-behind.patch`; both apply on the first #148 commit, ab7a1d9).

- Variant 1: a soft dark patch (night colour at 76%, blurred 0.45rem) behind the name only and behind the icon only. It is inside the header, so it hides and shows with it.
- Variant 3: no patch; the name and the icon turn dark (`--night`) in daylight and stay light at night. The switch follows `timeOfDay()` at 0.75, set by the same passive scroll listener (an attribute on the root, no setState).

## Images, variants side by side

- `compare-top-desktop-1440x900.jpg` and `compare-top-phone-390x844.jpg`: the top of the screen over the opening, the wishes, Katawaredoki and the night (Constellations); each pair is variant 1 above variant 3.
- `frames-desktop.jpg` and `frames-phone.jpg`: frame strips, variant 1 on top, variant 3 below: top, scrolling down (hidden), scrolling up (shown), down again (hidden), the Horizon (shown).
- `dusk-worst-frames.jpg`: the worst dusk frames (phone, step t6, where variant 3 is just about to flip; desktop, step t0, Katawaredoki), variant 1 and 3.

The "wishes" view is the anchor of the wishes (profile to wishes sweep points are in the table's worst row); the close-up of the papers themselves was not a separate capture.

## Contrast on pixels

Method: for each frame, the header forced visible; a frame with the glyph transparent gives the pixels behind it (patch included for variant 1, nothing for variant 3); a frame with the glyph pure white gives the glyph's footprint (coverage above 0.7). The contrast is the glyph's real colour (paper, or `--night` for variant 3 in daylight) against each of those pixels; the number shown is the worst pixel. Cells are name / icon. The last row is the worst over the 8 views, a sweep of the whole journey (17 points) and 5 points of the dusk. Needed: name 4.5, icon 3.

### Variant 1

| View | 1440x900 name / icon | 390x844 name / icon | 360x640 name / icon |
|---|---|---|---|
| arrival | 6.16 / 4.97 | 6.28 / 4.47 | 6.05 / 4.82 |
| grove | 7.08 / 5.07 | 5.58 / 5.94 | 6.35 / 5.55 |
| wishes | 7.28 / 5.45 | 6.34 / 5.43 | 6.26 / 4.58 |
| companion | 6.70 / 5.72 | 6.21 / 7.19 | 6.12 / 6.86 |
| katawaredoki | 7.22 / 5.94 | 7.18 / 7.51 | 6.45 / 7.24 |
| constellations | 15.89 / 14.72 | 16.01 / 16.14 | 10.74 / 16.14 |
| horizon | 15.14 / 15.86 | 16.01 / 16.14 | 14.51 / 16.13 |
| WORST (sweep of 17 points + 5 dusk points + 8 views) | 5.43 / 4.79 | 5.44 / 4.47 | 5.86 / 4.13 |

### Variant 3

| View | 1440x900 name / icon | 390x844 name / icon | 360x640 name / icon |
|---|---|---|---|
| arrival | 10.50 / 3.59 | 2.74 / 13.40 | 1.01 / 1.00 |
| grove | 1.08 / 1.00 | 8.31 / 8.41 | 5.61 / 3.22 |
| wishes | 1.02 / 1.21 | 9.17 / 8.94 | 1.33 / 1.03 |
| companion | 9.06 / 1.02 | 9.90 / 5.95 | 7.73 / 6.43 |
| katawaredoki | 7.77 / 1.03 | 5.68 / 5.47 | 9.25 / 5.84 |
| constellations | 17.78 / 14.01 | 18.11 / 18.11 | 3.06 / 18.11 |
| horizon | 15.33 / 17.21 | 18.11 / 18.11 | 12.85 / 18.00 |
| WORST (sweep of 17 points + 5 dusk points + 8 views) | 1.01 / 1.00 | 1.00 / 1.00 | 1.00 / 1.00 |

## Reading

- Variant 1 passes with room at the three sizes: the worst name is 5.43:1 (needed 4.5) and the worst icon 4.13:1 (needed 3), in every daylight and night view and in the dusk. The cost is a visible dark pill behind the name and a small dark disc behind the icon over bright sky (see the opening and Katawaredoki crops).
- Variant 3 fails. Dark ink works on the clear sky (the name reaches 10:1 at the opening on desktop), but the header often sits over dark things in daylight: the leaves and trunks in the grove and the companion, the dark card of the wishes, the dark side of the dusk trees. There the dark ink falls to 1.0:1 to 1.2:1. In the dusk the worst frame for the name is 4.17:1 on the phone just before the switch, and on desktop at Katawaredoki the icon is 1.03:1 over the dark leaves. A switch by time of day does not follow what is behind the glyph; it would need a read of the pixels or a per-view choice.
- The measurement favours variant 1, which is also the recommendation.
- Not captured: no reduced-motion pass, and no real video (frame strips).
