# The background: far land, sky, lake and field

Asked by the owner on 2026-12-24: evaluate and improve everything in the distance, a snowy mountain at the Horizon among it, for the best picture first. Cuts for phones come later, on measurements.

[Before and after, 1440x900](./before-after-desktop.jpg) and [390x844](./before-after-phone.jpg) (before on top on the phone).

## What changed

All of it is made when the scene starts, in `src/components/experience/scene/backdrop/`: no new download, and the environment model is the same file.

| Part | Before | Now |
| --- | --- | --- |
| Far land | Flat bands of color | A range with snow behind wooded hills, in air that thickens with the distance (`relief.ts`, `land.ts`, `air.ts`, `Backdrop.tsx`) |
| Horizon | An empty field | The great mountain left of the rising sun; on a narrow screen it stands nearer the sun, or he would hide it |
| Far woods | None | Up to 5,600 painted trees (3,200 on a phone), with cherries at the edges and on the field (`paint.ts`, `woods.ts`) |
| Sky | Shapeless smears | Heaped clouds lit from one side, never over the sun; a faint Milky Way at night (`clouds.ts`, `dusk.ts`) |
| Trees around the lake | Large flat leaves | Tufts of painted leaves, lit as round masses, in the same places (`foliage.ts`) |
| Small cherries | Square petals | Bunches of painted flowers, with light through them |
| Lake | One color | Mirrors the sky, the mountains and the banks, broken by ripples (`LakeMirror.tsx`, `water.ts`) |
| Field | Smears on 4.6 m triangles | A painted meadow with grass that moves with the wind (`field.ts`) |
| Life | None | Two small flocks far off, by day (`Flock.tsx`) |

The three opening stills were redone by the method of [the scene still](../m03/scene-still/REVIEW.md). The scrim under the Horizon's text is darker, for the pale flowers behind it.

**Corrected on 2026-12-24:** the trunks around the lake were thin, and on a phone their upper half was missing. The material that hides leaf cards seen from the side, and reads holes from the sheet of tufts, was applied to the wood too. Wood is now solid; trunks are also thicker, wider at the roots, and limbs rise from the right height. The three stills were redone. GPU time did not change beyond the noise of the measurement.

## Checked

- Lint, types, 295 tests and the build pass. New tests: the land never covers the setting or the rising sun, on both screens; no cloud does; every visit builds the same land.
- Reduced motion: two visits to the production build gave the same picture to the pixel, at the three sizes of the stills.
- A lost and restored WebGL context brings back the clouds, the trees and the mirror.
- Contrast at the Horizon, against the brightest 1% behind each text: on the desktop, title 4.1:1 (large text) and the rest 8.3:1 or more; on the phone, 11:1 or more.

## Cost

Production build, headless Brave, integrated Radeon (Cezanne). GPU time per frame, over the eight stops:

| Screen | Before | Now | Draw calls now | Triangles now |
| --- | --- | --- | --- | --- |
| 1440x900 | 2.2 to 4.1 ms | 6.8 to 10.8 ms | 57 to 97 | 1.3 to 1.9 M |
| 390x844, 2x | 1.1 to 2.5 ms | 2.6 to 3.4 ms | 44 to 86 | 0.4 to 1.0 M |

"Before" was measured on the development server, so compare the two with care. In development, making it all took about 0.24 s of the loading on the desktop size and 0.15 s on the phone's, on this computer.

The owner accepted this cost. The levers for the cuts are in `backdrop` of each profile in `runtime/quality.ts`. The mirror is the first to try: about 2 to 3 ms of the desktop frame.

## Not checked

- No real phone: the phone numbers are this computer drawing a phone's screen.
- Safari and Firefox.
