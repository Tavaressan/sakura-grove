# The sun setting in view at Katawaredoki

Issue [#124](https://github.com/Tavaressan/sakura-grove/issues/124). Investigated on 2026-12-22 against `main` at `1a2d8d0`. Nothing in `src/` changed: the prototype is [prototype.patch](sunset-spike/prototype.patch).

**Recommendation:** if the owner likes it on the phone, take variant **b**, the camera turned toward the sun, as its own issue. It works on desktop and phone, every other view stays exactly as it is today, and it costs about 1.6 KB of gzipped JavaScript and no more than 0.2 ms of GPU time per frame on this computer. Variant **a**, which keeps today's camera, only shows the sun at the edge of the frame. That choice is a judgment from the boards, not a measurement.

**Pending:** the owner's check on a real phone ([steps](#phone-check-for-the-owner)). Phones were only emulated here.

## Question

1. What does a view toward the setting sun look like at `#katawaredoki` on desktop and phone: the sun low over the far tree line, a warm sky around it, its path on the lake, and him lying against the light?
2. Can the sun move with the scroll, from the afternoon through Katawaredoki and down behind the trees before `#constellations`, without breaking the views before and after?
3. What does it cost in GPU time, bytes and post-processing, and what does reduced motion show?
4. What would a production version need, and what does it change in decisions already taken?

## What the prototype does

Without `?sunset` in the address, the page is today's. With it:

- **Sky** (`dusk.ts`): today's sky shader plus a sun disc about 1.3° across, a warm glow around it, and a brighter band along the horizon on the sun's side. All of it is added before the tone mapping, so the disc saturates without blowing out. At the afternoon and at night it adds exactly zero.
- **Lake:** a path of glints under the sun, added to the lit water through `onBeforeCompile`. Fixed ripples tilt the surface so the reflection breaks into a column. Most of the directional light's own highlight on the water is switched off, because at this angle it was the blot the earlier sketch saw. The ripples move only with motion allowed.
- **Light** (`Daylight.tsx`): the directional light turns from today's direction to the sun's on the way from the companion. It is aimed at him on the rise, so the 12 m shadow box follows him and he and the hat cast long shadows toward the camera (desktop only, since phones have no shadows). The sky light drops by up to 30%, which leaves him against the light. Once the sun has set the light returns to today's moonlight.
- **The sun's path** (`sunset.ts`, a pure function of progress like `timeOfDay`), in scroll distance along the 1,120 svh of travel:

| Scroll (svh) | Where | Sun elevation |
|---|---|---|
| up to 560 | up to the companion | 16°, out of every view. Disc, glow and light all as today |
| 560 to 700 | the travel to `#katawaredoki` | sinks to 5.2°, over the gap in the far trees |
| 700 to 740 | the hold at `#katawaredoki` | 5.2° to 4.2°: it sinks while the view holds |
| 740 to 830 | toward the night | down to −2.5°, behind the far hills. The disc fades over the last 10 svh and the sun's light fades out |
| 830 to 910 | the dusk | today's moonlight comes up. The afterglow fades by the nightfall (910) |
| from 910 | the quiet pause and the night | today's, unchanged |

- **Two framings.** `?sunset=a` keeps today's camera. `?sunset=b` moves the `#katawaredoki` camera lower and turns it toward the sun: desktop `[11.7, 3.15, −2.7]` looking at `[10.9, 4.0, −14]`, fov 46; phone `[11.6, 3.1, −2.2]` looking at `[9.6, 4.6, −14]`, fov 62. These are the review sketch's values, kept as they were. No other view, scroll position or test changed.

## Evidence

### The views

Boards, with the page's text hidden, the view held and reduced motion on:

- [Desktop, 1440x900](sunset-spike/katawaredoki-desktop.jpg): today, a, b.
- [Phone, 390x844](sunset-spike/katawaredoki-phone.jpg): today, a, b.
- [Small phone, 360x640](sunset-spike/katawaredoki-360.jpg): today, a, b.

What they show:

- **b, desktop:** the disc sits over the gap at the end of the lake, just above the far bank, between the tree masses. The glints run from it to him. He lies in the lower third with his face in shade, and the hat's shadow points at the camera. The big tree closes the right side.
- **b, phones:** the same order from top to bottom: sky, sun, glints, him. On the small phone it all fits above the middle. Below him is mostly grass in shade, darker than today.
- **a:** today's camera looks down at the grass, so the sun lands at the top right corner on desktop. On phones only its glints show, cut by the edge. To work, a would need the sun moved into its view, and then the glints would no longer reach him.

### The scroll

Videos of the scroll from `#companion` to `#constellations`, with today on the left and b on the right, 6 s at 24 fps: [desktop](sunset-spike/scroll-desktop.mp4) (1.7 MB), [phone](sunset-spike/scroll-phone.mp4) (0.6 MB). Frame boards: [desktop](sunset-spike/scroll-desktop.jpg), [phone](sunset-spike/scroll-phone.jpg).

- The sun comes into view during the travel from the companion, already low. It sinks while he lies down, goes behind the far hills, and the dusk and the night follow as today. There is no visible jump when the light switches to the moon's, because the light has faded to zero first.
- He is seen standing, then lying down, as the camera arrives. That is today's behavior too, not the prototype's. With b he does it against the sun.

### Nothing else changes

With reduced motion, each view was captured from today's build and from the prototype with `?sunset=a`, `?sunset=b` and no parameter:

- `arrival`, `grove`, `profile`, `wishes`, `companion`, `constellations` and `horizon`, on desktop and phone: **byte-identical** to today in a and b (28 of 28 pairs).
- Without the parameter, `arrival`, `katawaredoki` and `constellations` are also byte-identical to today, on both screens.
- Reduced motion: two captures of b at `#katawaredoki`, taken 2.5 s and 6 s after loading, were byte-identical. The sun holds at 5.2° and, like the camera, jumps between views.
- With variant b's waypoints in place, the 46 existing tests of the camera, his places and the time of day pass unchanged, including "the travel to #katawaredoki keeps out of the small sakura" and "he is in frame on the rise at #katawaredoki". The tests were run with `?sunset=b` simulated, without editing them. `npm run validate` passes with the patch applied (95 tests).

### Cost

**Bytes.** The page's JavaScript, all chunks, grows by 4,615 B (1,580 B with gzip -9). That includes the variant switches. There are no new models, textures or dependencies.

**GPU time per frame**, in ms. Medians of 3 runs of 2.5 s each, measured with timer queries, the view held, reduced motion on.

| View | Today | a | b | Draw calls, today / a / b |
|---|---:|---:|---:|---|
| Opening, desktop | 3.98 | 3.98 | 4.03 | 48 / 48 / 48 |
| Katawaredoki, desktop | 2.71 | 2.70 | 2.47 | 33 / 35 / 31 |
| Constellations, desktop | 2.65 | 2.83 | 2.81 | 74 / 74 / 74 |
| Opening, phone | 2.38 | 2.54 | 2.44 | 33 / 33 / 33 |
| Katawaredoki, phone | 1.18 | 1.25 | 1.23 | 21 / 21 / 21 |
| Constellations, phone | 1.08 | 1.15 | 1.15 | 64 / 64 / 64 |

- The extra sky and water shaders run in every view, even where they add nothing. That is the likely cause of up to 0.18 ms more at the night view and 0.16 ms more at the phone's opening, differences of the same size as the spread between runs of one variant (up to 0.3 ms). A production version can switch them on only between the companion and the nightfall.
- b is cheaper at Katawaredoki because it looks over less grass (715,121 triangles against 744,201). In a, the two extra draw calls are probably him drawn into the shadow map, which now reaches the rise (inference, not traced).
- **Post-processing: none.** The glow around the disc is painted in the sky shader, so the sun reads as bright without bloom. Bloom was not tried. It would add at least one full-screen pass and its render targets, which is not worth it for this look (opinion).

**Contrast of the text over the bright sky.** At `#katawaredoki` the only text is the header (name and menu). Each link's color was measured against the page behind it with the text made transparent, using the brightest 5% of pixels in its box (WCAG 2.2 contrast ratio, [SC 1.4.3](https://www.w3.org/TR/WCAG22/#contrast-minimum), minimum 4.5:1):

| Lowest link | Today | a | b |
|---|---:|---:|---:|
| Desktop | 7.24 | 6.36 | 7.82 |
| Phone | 7.61 | 7.26 | 6.88 |
| 360x640 | 6.96 | 6.70 | 7.09 |

Every link stays above 6:1, because the header's dark scrim (`.site-header::before`) holds even over the sun's glow. The folded menu being built in #122 changes the header, so this needs measuring again on top of it.

## Options evaluated

| | For | Against |
|---|---|---|
| **Today** | Nothing to build | The "sunset" is only a color change. The view looks mostly at grass, and the light comes from the front |
| **a. Sun, today's framing** | Same camera, same composition as M04 | The sun lands at the corner on desktop and outside the frame on phones. Moving it into view would take the glints away from him |
| **b. Sun, camera toward it** | The sunset is the subject: disc, glints and him on one line, on every screen. Cheaper to draw than today at that view | A new camera for the view, and the phone's lower half is grass in shade |

## What a production version would need

- **Tests** for `sunAt`: that it changes nothing before the companion or from the nightfall on, sets before `#constellations`, and only moves one way. Then turn b's waypoints into the real ones. The existing tests stay as they are; with b they already pass.
- **Switch the shaders off outside the dusk**, so the opening and the night cost what they cost today.
- **Undo the water's `onBeforeCompile` on unmount.** The model is cached, and today's code restores everything it changes there.
- **Rim light on him (not done).** Against the light, his outline does not glow, because the standard material has no fresnel term. It would take a small change to his material, plus a check of the profile and the night.
- **Decisions it touches:**
  - The continuous journey and the scroll positions: unchanged.
  - The night of #99: `#constellations`, the quiet pause and the stars are byte-identical. The dusk between 740 and 910 svh changes: the sun's light fades out by 830 and the moonlight comes up after it, where today one light dims evenly.
  - M04's Katawaredoki: b gives it a new camera and a new mood (against the light instead of a warm close-up). That is the owner's decision.
- **Opening stills** (`src/app/stills`): unaffected, since the opening does not change.

## Phone check, for the owner

One build holds today and both variants. From a spare worktree at `1a2d8d0` (or later, if the patch still applies), with `npm ci` done:

```bash
bash docs/investigations/sunset-spike/build_sunset.sh   # applies the patch and builds
python3 -m http.server 3124 -d out
```

On the phone, on the same network, open `http://<computer's address>:3124/` and add:

| Address ends with | What it shows |
|---|---|
| `/#katawaredoki` | Today |
| `/?sunset=a#katawaredoki` | The sun, today's framing |
| `/?sunset=b#katawaredoki` | The sun, camera toward it |

1. Open b and wait a few seconds. Does the sunset read as a moment, and is he clear enough against it?
2. From `/?sunset=b#companion`, scroll slowly to the constellations. Does the sun set at the right pace, and does the night arrive as today?
3. Compare it with today. Is it worth a new camera for Katawaredoki?

If the page does not open, the computer's firewall may be blocking port 3124.

## Method and limits

- Headless Brave (Chromium 159) with Vulkan on an integrated AMD GPU. Desktop is 1440x900 at 1x. The phone is 390x844 at 2x with touch, which selects the mobile profile, and the small phone is 360x640 at 2x. GPU times are this computer's, not a phone's.
- Before every capture the scene had loaded (`.scene-stage[data-ready="true"]`) and the tab was visible. Images that should match were compared by md5.
- Videos: frames captured while the scroll moves from `#companion` to `#constellations` in 120 steps (eased), with motion allowed and 12 held frames at each end, encoded with ffmpeg (libx264, CRF 27). The camera's follow smoothing runs in real time, so the pace is approximate.
- Reproduced: the patch was applied to a clean tree and built with `build_sunset.sh`, and its captures matched the earlier ones byte for byte.
- Scripts: [capture.mjs](sunset-spike/capture.mjs), [video.mjs](sunset-spike/video.mjs), [measure.mjs](sunset-spike/measure.mjs) (adapted from #109's) and [contrast.py](sunset-spike/contrast.py). They expect two builds served side by side: today's at `/today/` and the patch's at `/proto/`, built with `BASE_PATH`. playwright-core is not a dependency: point `PLAYWRIGHT` at an installed copy.
- Not tested: a real phone, other GPUs, Safari and Firefox.
