# M04.4 review: dusk

Issue #79, blueprint milestone 4 (S1, S4, D10). Run on 2026-12-15 against `main` at `b3a049f`, with the static export served locally and captured in Chromium (`/usr/bin/chromium`, Vulkan ANGLE).

## Result

The time of day (`scene/timeOfDay.ts`) is a pure function of the journey progress: 0 (afternoon) up to the companion, warming to `GOLDEN_HOUR` (0.5) at the new `#katawaredoki` waypoint and held through its rest, then falling to 1 (night). After the night is whole, a quiet pause of `QUIET_PAUSE` (40svh) passes with no star, and the stars come out over `STARRISE` (30svh) up to `#constellations`. `starlight()` gives that second value; the tool stars are sized by it instead of by the time of day.

One frame callback (`scene/dusk.ts`, priority −1, before the others) reads the progress, snapped to the nearest waypoint with reduced motion as the camera is, and drives:

- the sky: a shader over the painted dome, which keeps the painted afternoon at 0, a warm gradient with the painted clouds at the golden hour, and a dark gradient at night;
- the far hills (unlit, painted) and the lake (lit) by tinting their material colors;
- the lights (`scene/Daylight.tsx`) and the haze color (`scene/Haze.tsx`), which read the drawn time.

Nothing is drawn as a full-scene reflection: the lake keeps its lit material, tinted.

## Track and anchors

Keeping the M03 scroll positions in both tracks and starting the dusk a screen past the companion (so that the overlays of the wishes and the companion have left the screen) sets the track to 1080svh, or 800svh with reduced motion: a screen per waypoint plus one. A first try with 940/700svh put `#katawaredoki` 57svh past the companion with reduced motion, and the tail of the Wishes overlay showed over the golden view.

Measured scroll positions (svh from the top, `scrollIntoView` on each destination, 1440×900), on a build of `main` (before) and of this branch (after):

| Destination | Before | After | Before, reduced | After, reduced |
|---|---:|---:|---:|---:|
| `#arrival` | 0 | 0 | 0 | 0 |
| `#grove` | 151.222 | 151.222 | 108 | 108 |
| `#profile` | 302.444 | 302.444 | 216 | 216 |
| `#wishes` | 420 | 420 | 300 | 300 |
| `#companion` | 560 | 560 | 400 | 400 |
| `#katawaredoki` | — | 700 | — | 500 |
| `#constellations` | 700 | 980 | 500 | 700 |

`camera/waypoints.test.ts` checks the same against the M03 values, and that the views after the companion are at least a screen apart in both tracks.

The spans after the companion, on the 980svh of travel: warm-up 140, rest at `#katawaredoki` 40, twilight 170, quiet pause 40, star rise 30.

## Captures

| | Desktop 1440×900 | Phone 390×844 |
|---|---|---|
| Golden hour (`/#katawaredoki`) | [golden-desktop](golden-desktop.jpg) | [golden-phone](golden-phone.jpg) |
| Night (`/#constellations`) | [night-desktop](night-desktop.jpg) | [night-phone](night-phone.jpg) |

On the way, desktop: [warming](warming-desktop.jpg) (640svh), [twilight](twilight-desktop.jpg) (830svh), [quiet pause](pause-desktop.jpg) (930svh, night and no star), [star rise](starrise-desktop.jpg) (968svh).

- **Direct link:** `/#katawaredoki` lands at 6300px (700svh at 900px) on the first ready frame and is still there 2.5 s later; the camera starts on the golden view, with no travel.
- **Reduced motion:** two PNG frames 1.5 s apart are byte-identical at the golden hour and at night, on desktop and phone (4 of 4). Samples: [golden, desktop](reduced-golden-desktop.jpg), [night, phone](reduced-night-phone.jpg). The time of day only takes the values 0, 0.5 and 1 (unit test).

## Open

- The `#katawaredoki` and `#constellations` views were temporary (settled in the [M04.5 review](../m04-5/REVIEW.md)): the camera path from the rest to the night passes close to a tree on the right (see the quiet pause), and the composition is settled with the character on the rise.
- The night is dark; whether the trees and the lake read well enough on a phone screen is left to the M04.8 review on the real phone.
