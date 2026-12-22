# M06.7 header: hides while scrolling down (#148)

Frame strips, left to right: top, scrolled down (hidden), scrolled up (shown), down again (hidden), the Horizon (shown).

- `header-hide-desktop.jpg` (1440x900), `header-hide-phone.jpg` (390x844).
- `header-shadow-desktop.jpg`: the header over the opening and over Katawaredoki, no band.

Measured over the static build with headless Brave (state read after a frame is painted): at 1440x900, 390x844 and 360x640 the header goes `data-header="hidden"` and opacity 0 on every step down, and returns (opacity 1) on the step up and at the end of the page.

## Contrast without the band

Glyph (paper) against the pixels around it, shadow included (p75 of the 2 to 4 px ring around the strokes), and against the bare sky under the glyph (the same frame with the header at opacity 0).

| View | Name, with shadow | Name, bare sky | Icon, with shadow | Icon, bare sky |
|---|---|---|---|---|
| Daylight, 1440x900 | 2.0 to 2.5 | 1.4 to 1.9 | 2.2 to 4.8 | 1.4 to 1.6 |
| Daylight, 390x844 | 2.6 to 3.1 | 1.4 to 1.7 | 3.5 to 5.3 | 1.7 to 2.7 |
| Daylight, 360x640 | 2.5 to 2.7 | 1.4 to 1.6 | 3.6 to 5.0 | 1.6 to 2.5 |
| Night (Constellations, Horizon) | 16 to 17 | 15 to 18 | 16 to 17 | 14 to 18 |

The name does not reach 4.5:1 and the icon does not always reach 3:1 in daylight (the opening, the grove, the profile, the wishes, the companion, Katawaredoki). A shadow alone cannot: the sky itself is 1.4:1 to 1.9:1 against the paper colour. Least visible fix to choose from: a small dark patch, blurred, only behind the name and behind the icon (not full width), or a dark glyph colour in daylight views.
