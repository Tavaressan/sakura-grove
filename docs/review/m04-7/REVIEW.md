# M04.7 review: Reflection

Issue #82, blueprint milestone 7 (S2, S5; part "Lake reflection"). Run on 2026-12-15 on branch `feat/82-m04-7-lake-reflection`, with the static export served locally and captured in Chromium (`/usr/bin/chromium`, Vulkan ANGLE). One run each, no network throttling, no phone.

## Result

- **The stars in the lake:** every tool star and every background star (900 on a desktop, 300 on a phone) has a reflection on the water. It is an approximation of the stars only, never a reflection of the scene.
- **The wobble:** each reflection sways sideways on its own beat and its light flickers a little. It is drawn as a light narrower than tall, as on rippled water.
- **A moment later:** when a tool is selected, focused or hovered, its star brightens at once (#81) and its reflection brightens 0.35 s later, over 0.6 s. It dims the same way after the tool is let go. A tool lit for less than 0.35 s leaves its reflection dark.
- **Still on a phone and with reduced motion:** the reflections keep their place, slightly off the true one, and do not move.
- **Gated by the quality profile:** `reflection` in `runtime/quality.ts` is `"wobbling"` on a desktop and `"still"` on a phone; `"off"` does not draw it. The README's table lists it.

## How it is drawn

`scene/StarReflection.tsx` is one `Points` object with a shader, one draw call for all the reflections. Its geometry holds the positions of the tool stars and of the background stars, which `Stars.tsx` already has. The vertex shader mirrors each star under the water and draws it where the line from the camera to that image meets the lake's surface (`LAKE_LEVEL` in `scene/layout.ts`, from `build_grove.py`). The ground, the trees and the rise are in front of the water, so the depth test hides what falls behind them: no mask, no render target, no second render of the scene.

**Squashed, not a true mirror.** A true mirror puts the tool stars' reflections behind the rise at `#constellations`: the tool stars stand higher over the horizon than the open water reaches under it, which is a band a few degrees deep. So each star is mirrored as deep under the water as a share of its height over it: 0.55 on wide screens and 0.3 on upright ones (below `NARROW_ASPECT`, where the camera looks higher and frames less water). With these shares the rows of tool stars land, upside down, on the open water at 1440×900, 390×844 and 360×640 (checked on the captures).

**The delay** is plain logic in `scene/reflection.ts`, fed by `isToolLit()` from `scene/selectedTool.ts` (#81 unchanged). Each frame, only the 33 tool stars are stepped, and the glow buffer is uploaded only when one of them changed.

## Measurements (Chromium, the night view, reduced motion)

Counted on the WebGL calls themselves, shadow pass included, averaged over 30 frames.

| Viewport | Profile | Draw calls before → after | Triangles before → after | Points before → after |
|---|---|---|---|---|
| 1440×900 | desktop | 75 → 76 | 766,487 → 766,487 | 900 → 1,833 |
| 390×844 (3x) | mobile | 63 → 64 | 120,321 → 120,321 | 300 → 633 |
| 360×640 (3x) | mobile | — → 64 | — → 120,321 | — → 633 |

"Before" is `main` at 612dd5f, built and captured the same way. The reflection adds one draw call and one point per star (933 on a desktop, 333 on a phone), and no triangles. No phone GPU figure (milestone 8).

Behavior measured on the captures:

- **Delay (1440×900):** clicking Java, the brightest pixel of its reflection is 109 (0–255) 150 ms later, the same as before the click, and 225 after 1.65 s.
- **Phone (390×844, tap):** Sanity's reflection goes from 35 to 105.
- **Small phone (360×640, keyboard focus):** AWS IoT Core's reflection goes from 29 to 84.
- **Wobble:** two frames 400 ms apart differ on 469 pixels of the lake (by more than 20 of 255) on a desktop with normal motion, and on none with reduced motion or on a 390×844 phone.

## Tests

- `scene/reflection.test.ts`: a selected tool's reflection stays dark for the delay, then brightens fully, while the others stay dark; it dims a moment after the panel closes; a focused tool's reflection brightens too; a tool lit for less than the delay leaves it dark; both profiles draw the reflection, and it wobbles only on a desktop without reduced motion.

`npm run validate` passes.

## Captures

| | Desktop 1440×900 | Phone 390×844 | Small phone 360×640 |
|---|---|---|---|
| Night, before | [night-desktop-before](night-desktop-before.jpg) | [night-phone-before](night-phone-before.jpg) | |
| Night, after | [night-desktop](night-desktop.jpg) | [night-phone](night-phone.jpg) | [night-small-phone](night-small-phone.jpg) |
| A tool lit | [select-desktop](select-desktop.jpg) (Java), [select-delay-desktop](select-delay-desktop.jpg) (the lake 150 ms and 1.65 s after the click) | [select-phone](select-phone.jpg) (Sanity) | [focus-small-phone](focus-small-phone.jpg) (AWS IoT Core, focused) |

## Deviations and open points

- **The reflection is squashed** (see How it is drawn): it is not where a mirror would put it. It is an approximation, as the issue allows; the shares are tuned to the three viewports above.
- **An open panel can cover the reflection on a phone:** the panel sits under the stars (#81), over the lake. At 360×640 it covers all of the water, so a selected tool's reflection is seen only while its star is focused or before the panel opens. At 390×844 it covers the reflections of the top rows of stars.
- **Some reflections fall behind the banks or the rise,** as the depth test hides them; at 390×844, tapping AWS IoT Core, at the left edge of the sky, changed no pixel of the lake.
- **The reflections are not fogged:** the haze tints the water but not them.
- **No phone performance figure** (milestone 8).
