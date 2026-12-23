# M06-11 — One wind for the papers, the grass and the far crowns, and petals near the cherry (#164)

From the wind spike ([#157](../../investigations/wind-spike.md)), as the owner chose on 2026-12-22: the shared wind, the Tanabata papers in it, falling petals only while he is near the cherry, and the grass, the reeds and the far crowns. The clothes are left out. There is no `?wind=` switch anymore: the wind is the default.

## What changed

- **`scene/wind.ts`** (new): one wind clock, its direction (almost +X) and its strength by the time of day the sky shows (`skyTimeOfDay`: 0.6 in the afternoon, 1.0 at the golden hour, 0.35 at night, and back toward the golden hour's at the dawn of #167), and `gustAt` in JS and in GLSL, as in the prototype. Paused (Pause motion or reduced motion), the clock holds **and the strength is 0**. `paperSway` gives a paper's lean and turn as shares of today's limits. `petalPresence` gives the share of petals drawn along the journey.
- **Papers** (`Tanabata.tsx`): today's sines are replaced by the prototype's `windSway`. The gust leans each paper downwind and a swing rides on it. The peaks are `SWING × strength` and `TURN × strength`, and the strength is at most 1, so a paper never swings or turns past today's limits. Paused, they hang at rest exactly as today. **The rest pose did not change.**
- **Petals** (`Petals.tsx`, new): the prototype's GPU petals. They use one `InstancedBufferGeometry` and one draw call. The count is a new field of the quality profile, `petals` (700 desktop, 300 phone), because `quality.ts` asks for that for new effects.
- **Grass, reeds and far crowns** (`Environment.tsx`): the prototype's vertex sway, added after three's own projection, for `Grass_Short`, `Grass_Tall`, `Shore_Reeds` and `TreeLine_Spreading/Round/Tall`, with the prototype's amplitudes.
- **`SakuraGroveScene.tsx`**: two lines, `<WindClock />` and `<Petals />`.

### Where the petals fall

| Journey | Petals |
|---|---|
| Opening, grove, profile, papers, bird (progress 0 to 0.5) | all |
| From the bird to where he lies down (0.5 to 0.5625) | fewer and fewer (smoothstep) |
| From where he lies down (0.5625) through Katawaredoki, the constellations and the Horizon to the end (where, since #167, he stands again at the dawn) | none: the mesh is not drawn |
| Paused, anywhere | none |

"He lies down" is `characterState`: from halfway between the bird and Katawaredoki, Katawaredoki is the nearest view and his clip is `LyingDown`. The owner's words were that the petals are gone once he is lying. A first version ended the fade at Katawaredoki itself, and the travel frames then showed him already lying at 0.59 with about 10% of the petals still falling. The function is pure in the progress, so the petals behave the same both ways along the journey.

## Without the wind: today's frames, to the pixel

**Reduced motion** (which pauses everything), the committed build against a build of `main` (a1adc39): 8 views (`arrival`, `grove`, `profile`, `wishes`, `companion`, `katawaredoki`, `constellations`, `horizon`) × 1440×900 and 390×844 gave **16 of 16 PNGs pixel-identical** (PIL difference, 0 pixels). In a later run, `phone-constellations` differed by 1 pixel at (208, 1144). Main alone does the same thing: in 11 captures of main, that pixel differed in 2. It is run-to-run noise of that view, not the wind.

**After rebasing on `main` at 815a6f4** (the dawn of #167), the same 16 views were captured again against a build of that `main`. Two references of main were themselves outliers by 1 pixel (`desktop-constellations` and `phone-profile`). In four further captures of each case, main and the wind matched pixel for pixel every time (8 of 8 pairs). Petals on that build, scrolling down and back: drawn at 0.50 and 0.56, not drawn at 0.59, 0.70, 0.90 and 1 (the dawn, him standing), and drawn again at 0.56 and 0 on the way back, on both screens.

Getting there needed one change from the prototype. With the swaying materials attached, the paused frames differed from main by 1 to 4 pixels at grove, profile, Katawaredoki and Horizon on desktop. The cause was the draw order, not the shader: guarding the displacement with `if (windStrength > 0.0)` left the same pixels. The material copies change three's sort among opaque objects, so ties in depth resolve differently. So the foliage draws its loaded materials whenever the strength is 0 and its copies only while the wind blows (`blow` in `Environment.tsx`), the same way `dusk.ts` swaps the sunset materials.

**Pause motion** with motion on (opening, both screens): before the click the frame had the petal draw call (52 calls desktop, 35 phone). After it, the petal pass was gone (51 / 34, which matches main), and two frames 2.5 s apart were byte-identical.

**Without WebGL or script:** the static HTML is unchanged. `index.html` differs from main's only in the chunk names and the build id, and no static still changed (the stills are reduced-motion captures, which are identical above).

## Papers: the links stay on the sheets

The links are still placed at the rest pose (`placeLink` is unchanged). A probe build (`method/probe.py`, never committed) measured how far the lower middle of each sheet drifts from that point, in CSS px, over 60 s of real time at `#wishes` with motion on:

| Screen | Today (main), max / mean | Wind, max / mean |
|---|---:|---:|
| 1440×900 | 13.0 / 5.1 | **7.4 / 2.6** |
| 390×844 | 19.8 / 7.6 | **11.3 / 4.0** |

The wind is never stronger than 0.6 where the papers are in view, because the time of day only starts to warm after the bird. So its peak lean is 0.6 × 0.045 rad = 0.027 rad. Today's peak tilt is about 0.055 rad (√(0.0315² + 0.045²)). That bound is arithmetic. The table is the measurement, and it matches the spike's (7.5 / 11.3 px).

## Frames and videos (motion on)

- **Videos** of 4 s per view, in real time (CDP screencast at about 60 fps, encoded at 30): opening, profile, papers, bird, Katawaredoki. [wind-desktop.mp4](wind-desktop.mp4) (1.4 MB), [wind-phone.mp4](wind-phone.mp4) (0.5 MB).
- **Strips**: [strip-desktop.jpg](strip-desktop.jpg), [strip-phone.jpg](strip-phone.jpg). One row per view: main, then four frames of the wind 0.4 s apart.
- **The fade**: [travel-desktop.jpg](travel-desktop.jpg), [travel-phone.jpg](travel-phone.jpg), at progress 0.50, 0.53, 0.56, 0.59, 0.625 and 0.70.
- **Reading**: [crop-opening-desktop.jpg](crop-opening-desktop.jpg), [crop-opening-phone.jpg](crop-opening-phone.jpg), [crop-wishes-desktop.jpg](crop-wishes-desktop.jpg), [crop-wishes-phone.jpg](crop-wishes-phone.jpg) (main, then wind frames).

Petal draw call per frame, read from the WebGL calls (an instanced draw of 6 indices × 700 or 300), scrolling down from the bird and back up:

| Progress | 0.50 | 0.53 | 0.56 | 0.59 | 0.62 | 0.625 | 0.70 | 0.90 | 1 | back to 0.59 | 0.56 | 0.50 | 0.375 | 0.27 | 0 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1440×900 | yes | yes | yes | no | no | no | no | no | no | no | yes | yes | yes | yes | yes |
| 390×844 | yes | yes | yes | no | no | no | no | no | no | no | yes | yes | yes | yes | yes |

What the frames show (my reading of them, not a measurement):

- **Opening and profile:** sparse pale flecks over the sky, the blazer and the path. Up close (the profile video, left edge) a few petals come within a metre and read as small pale cards before they shrink away, as in the prototype.
- **Text:** the petals are drawn in the canvas, under the HTML. So they can pass behind the opening copy and the "Five projects" card, but never over them. In the crops, the copy and the card read the same in every frame.
- **Papers:** the sheets lean and swing a little. The links are invisible overlays, so their fit was measured (above), not judged on the frames.
- **Katawaredoki:** no petals (the dark specks of the spike are gone with them). The far crowns and the grass sway: in the tree-line band above the lake, 20,708 pixels changed in 1 s, against 0 in main.

## Cost

**Bytes.** JavaScript, all 14 chunks: from 1,677,090 to 1,682,578 B raw (+5,488), and from 477,771 to 479,711 B with gzip -9 (+1,940). There are no new models, textures or dependencies.

**GPU time per frame**, in ms. Medians of 3 runs of 2.5 s each (`EXT_disjoint_timer_query_webgl2`), motion on and the view held. Headless Brave (Chrome/159), ANGLE on Vulkan, AMD Radeon (RENOIR). The phone is emulated, on the same GPU. Raw values are in [method/gpu.json](method/gpu.json).

| View | Main | Wind | Draw calls, main → wind |
|---|---:|---:|---|
| Opening, desktop | 4.02 | 4.27 | 51 → 52 |
| Profile, desktop | 4.35 | 4.29 | 47 → 48 |
| Papers, desktop | 3.19 | 3.16 | 44 → 45 |
| Bird, desktop | 3.11 | 3.27 | 39 → 40 |
| Katawaredoki, desktop | 2.48 | 2.81 | 33 → 33 |
| Opening, phone | 2.25 | 2.42 | 34 → 35 |
| Profile, phone | 2.34 | 2.42 | 27 → 28 |
| Papers, phone | 1.70 | 1.68 | 30 → 31 |
| Bird, phone | 1.48 | 1.53 | 26 → 27 |
| Katawaredoki, phone | 0.98 | 0.98 | 21 → 21 |

The runs of one case differ by up to 1.4 ms (for example, Opening desktop, main: 5.31 / 3.94 / 4.02). Every difference in the table is inside that spread, so read it as "not measurable here", not as zero. The largest, Katawaredoki desktop (+0.33 ms, foliage only), has overlapping runs: 2.41–3.45 for main and 2.35–3.07 for the wind.

## Tests

`src/components/experience/scene/wind.test.ts` (new, 6 tests):

- all petals at the opening, grove, profile, papers and bird;
- fewer petals on the way from the bird, never coming back, and none wherever `characterState` is `LyingDown`, nor at Katawaredoki, the constellations, the Horizon and 1;
- the same along the upright screen's waypoints;
- no petals anywhere while paused;
- on pause, the wind clock holds and the strength is 0, and it runs again on play;
- a paper's lean and turn stay within ±1 of today's limits, at every time of day.

`npm run validate` passes (167 tests). No existing test was changed.

## Not done, and not verified

- **Clothes:** left out, as the owner chose.
- **Blossoms, bushes and the near leaves:** the prototype swayed them too, by millimetres. The issue names only the grass, the reeds and the far crowns, and a blossom moving off its branch would show at the profile close-up. So they stay still.
- **Real phone:** everything is headless Brave with phone emulation, on this machine's GPU. Frame rate, heat and how the petals read on a real screen were not checked.
- **The petal "cut" across the screen** (spike, not prototyped): not built.
- **Drift beyond 60 s:** the probe ran for 60 s of real time per case. The bound above covers any length.
- **Ports:** the builds were served on 3164 (wind), 31641 (main) and 31642/31643 (the probe builds), with CDP on 9364.

## Method

- [method/cap.mjs](method/cap.mjs): captures over raw CDP (stills, strips, travel, pause, GPU time, the probe and screencast videos), with a WebGL hook that counts draw calls and spots the petal pass.
- [method/probe.py](method/probe.py): injects the drift probe into `Tanabata.tsx` for a measurement build only.
- [method/pxdiff.py](method/pxdiff.py): pixel difference between two captures.
- [method/compose.py](method/compose.py): the strips.
