# M06-12 — The journey ends at dawn, with him facing the camera (#165)

The night at `#constellations` now turns into a dawn on the way to `#horizon`. The light goes back toward the golden hour, the stars go out, and a sun rises over the far hills behind the field. At `#horizon` he stands facing the camera, with the sun just beside his head and a warm rim of light on his outline. This is dawn B from the spike of #156, chosen by the owner on 2026-12-22. It reverses D1, D14 and D16 of [the Horizon's blueprint](../../blueprints/m05-horizon.md). The scroll length is the same, and the star buttons still leave halfway (D12).

- [end/desktop.jpg](end/desktop.jpg): `#horizon` at 1440×900, before and after. [end/desktop-after-full.jpg](end/desktop-after-full.jpg) is the same view after, at full size.
- [end/phones.jpg](end/phones.jpg): before and after at 390×844 and 360×640.
- [travel/desktop.jpg](travel/desktop.jpg), [travel/phone.jpg](travel/phone.jpg), [travel/small.jpg](travel/small.jpg): the travel from `#constellations` (980 svh) to `#horizon` (1,120 svh), before on top and after below. Motion is on, and each frame waits 3.5 s after the scroll.
- [travel/reduced-motion-desktop.jpg](travel/reduced-motion-desktop.jpg): with reduced motion, the camera and the light jump at halfway (1,049 → 1,051 svh).

## What changed

- **Time of day** (`scene/timeOfDay.ts`). `timeOfDay` and `starlight` are unchanged and still pure. A new `dawnAt` beside them goes from 0 at 20 svh past the constellations to 1 at 20 svh before the end, eased. `skyTimeOfDay` and `skyStarlight` apply the dawn to them: the sky's time goes from the night (1) back to `DAWN_TIME` = 0.56, a little past the golden hour, and the stars fade to 0. The scene (`dusk.ts`) and the header's ink (`HeaderVisibility.tsx`) read these.
- **The sun** (`scene/sunset.ts`). `sunAt` is unchanged. A new `dawnSunAt` writes the rising sun over the dawn: it rises from −3° to 4.5° elevation at azimuth −7° (from +Z toward +X), and its disc and glow come up with the dawn. The night's light turns toward it with no dimming in between (`light` stays 1). The sky and the lake use the sunset's shaders again during the dawn. `Daylight.tsx` dims the sky light by 25% more at the dawn, so he is against the light.
- **The rim light** (`scene/rimLight.ts`, `Character.tsx`). A Fresnel term is added to his materials on the sun's side. It is weighted by how far the sun is behind him, as the camera sees him, and scaled by the dawn. It is 0 everywhere else. The opening and night frames are byte-identical to before ([md5](method/md5.txt)). The spike's version kept 25% of the rim even with the sun in front of him. That share is dropped, so the rim shows only where the sun is behind him.
- **His pose** (`characterPlace.ts`). At `horizon` he is in `Idle`. `LyingDown` rewinds, so he stands up within the clip (the animator already rewinds it). No turn is needed: B has him facing his place's direction (π), toward the camera. The stand-up starts halfway, while the camera is coming around his left side and he is out of frame (frames at 1,053 and 1,075 svh).
- **The camera** (`camera/waypoints.ts`, `camera/interpolate.ts`). B's close-up is now the `horizon` waypoint, on desktop and `narrow`. From the night, the camera goes around his left side, over the slope between him and the small sakura beside the rise. It then turns about 180° to him and the sun. With a straight aim, that turn bunched up into a swing of 11° per 1% of the travel at the end. `Waypoint` therefore gets an optional `targetVia`, a quadratic bend of the aim like `via` bends the path. The turn is now spread over the travel, at 2.5° or less per 0.5%.
- **Comments** in `globals.css` (the Horizon's scrim is now over the dawn) and the blueprint note.

## One change from the spike's frame: 15° around him

With the spike's B camera, and the header ink dark in daylight since #158, the name "Vitor Tavares" sat over the leaves of the open tree at (25, 4.5) on desktop. Its contrast was **1.07:1** ([end/desktop-spike-camera.jpg](end/desktop-spike-camera.jpg)). Light ink would fail the same way over the bright sky between the leaves, and the owner chose no patch behind the header (#158). The camera and the sun are therefore turned 15° together around him (sun azimuth 8° → −7°). He and the sun stay where they were on screen. The tree moves to the left edge, so the name is over the sky (**8.93:1**). The phone camera is turned 12.6° to stay clear of the open tree at (15.2, −11.6). The sun then sits 2.4° off from where the spike's phone frame had it, still behind his shoulder. These were tried at −10°, −12°, −15° and −18° with a probe build that was not shipped. At −10° and −12° the name was still over leaves (1.86:1 at −12°).

## Text over the dawn

Each text's color is measured against what is behind it, with the text made transparent. The worst case is taken against the darkest 5% and the brightest 5% of the pixels in its box ([contrast.py](method/contrast.py), WCAG 2.2 SC 1.4.3: 4.5:1). The contact buttons with their own light background are left out, as in #156.

| Lowest, after | 1440×900 | 390×844 | 360×640 |
|---|---:|---:|---:|
| Header's name (22 px, dark ink) | 8.93 | 11.08 | 10.98 |
| Menu icon | 10.66 | 11.26 | 10.99 |
| The Horizon's title | 7.58 | 13.16 | 12.46 |
| Lowest of all | 7.58 (title) | 11.08 (name) | 10.98 (name) |

Before (night), the lowest text was 7.37 on desktop ("Play motion") and over 13 on the phones. The header's ink turns dark at 1,051 svh. That is where the sky's time passes 0.75 (`INK_LIGHT_FROM`), next to halfway, where the star buttons leave (with reduced motion: ink light at 1,049 svh, dark at 1,051 svh, from `data-header-ink` in the captures).

## GPU time at `#horizon`

These are times per frame, from timer queries, with the view held and reduced motion on. Each load has four windows of 2.5 s, and the table gives their median and range for two loads. The page's text is hidden. This is headless Brave (Chromium 159) on an integrated AMD GPU, not a phone ([gpu.json](method/gpu.json)).

| | Before, load 1 | Before, load 2 | After, load 1 | After, load 2 | Calls | Triangles |
|---|---|---|---|---|---|---|
| 1440×900 | 4.55 (3.13–4.56) | 3.62 (3.11–4.14) | **2.09** (2.08–2.11) | **1.92** (1.91–1.97) | 85 → 34 | 1,427,406 → 878,315 |
| 390×844 | 1.75 (1.47–2.12) | 1.79 (1.73–2.05) | **1.34** (1.27–1.49) | **1.34** (1.26–1.77) | 48 → 21 | 548,493 → 147,319 |
| 360×640 | 1.51 (1.48–1.52) | 1.22 (1.18–1.42) | 1.32 (1.22–1.44) | 1.25 (1.17–1.39) | 50 → 22 | 548,495 → 487,367 |

The end costs less than today's on desktop and on the 390×844 phone. The stars and their lines are no longer drawn, and the view is a field and him instead of the lake and its far banks. On 360×640 it costs about the same, within the spread: a small sakura fills more of that frame.

## Fallbacks and what did not change

- **Reduced motion**: the camera, the light and his pose jump at halfway, and he is standing at the dawn view ([frames](travel/reduced-motion-desktop.jpg)). The time cuts between 1 and 0.56, with no in-between (`dawn.test.ts`).
- **No WebGL** (Brave with `--disable-3d-apis`) and **no script**: at `#horizon` the page is byte-identical to before on all three screens ([md5](method/md5.txt)). The section follows the list over the dark page, as before. In the static scene the header's ink attribute turns dark, but the CSS ignores it there (`:not([data-scene="static"])`), so nothing changes on screen.
- **The opening** (top of the page) and **the night** (`#constellations`): byte-identical to before on all three screens. The stills in `src/app/stills` are untouched.

## Tests

- New: [`scene/dawn.test.ts`](../../../src/components/experience/scene/dawn.test.ts). It pins the dawn's span, the sky's time at the end (`DAWN_TIME`) and the stars out, the monotonic return of the light, the reduced-motion cut and the header's ink. It also pins the star buttons leaving halfway, the sun rising in the east only after the constellations (light 1 all through), the sun on screen beside his head and behind him at all three screens, and the rim light's hook.
- Changed, as the issue allows (approved by the owner on 2026-12-22):
  - `characterPlace.test.ts:106`: the clip at `horizon` is now `Idle`.
  - `:190`: D16 is replaced by the end pose. He stands facing the camera, large in the frame, in the right third and clear of the text on desktop, and all of him over the text on phones. The far bank is behind the camera.
  - `:217`: the camera comes down in front of him, a little under his eyes, 2.2 to 3.2 m away.
  - `camera/horizonTravel.test.ts:19`: the travel stays out of the trees and over the rise, clear of him (1.8 m), with the turn spread. The import of `RISE_POSITION` at its top serves this test.
- `timeOfDay.test.ts` and `sunset.test.ts` are unchanged: `timeOfDay`, `starlight` and `sunAt` keep their behavior, and the dawn is a separate function next to them.

## Not done

- A real phone, other GPUs, Safari and Firefox.
- A continuous recording of the scroll: the travel is shown as held frames.
- His face up close: the anime face of look D stays a separate decision (#156).
- The rim light at other views is 0 by construction. It was not tuned beyond the spike's values.
- Small phone: the text covers him from the waist down. The spike's phone frame was 390×844 only.

## Method

The two static builds are served side by side at `/before/` (main at `a1adc39`) and `/after/` (`BASE_PATH`). Captures were taken by raw CDP ([cap.mjs](method/cap.mjs)). Before each capture the scene had loaded (`.scene-stage[data-ready="true"]`, no `data-loading`) and the tab was visible. The travel starts from a direct link to `#constellations`, so he is already lying.
