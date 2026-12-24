# Smoother idle hands, and a closer camera when he touches the flower

Issue [#198](https://github.com/Tavaressan/sakura-grove/issues/198).

## Built (2026-12-24)

The owner chose **camera C1**, **the hand on the flower**, and **idle V3**. He also saw a thumb go into the clothes, so the build fixes that too. Measured on `main` at `c0072c9`, then rebased onto `8b6bb94`, which changes only the project pages, and validated there.

- **Idle:** V3 is ported into `idle()` in `animation.py` (`loop`, `wave`, the trailing wrists and fingers, the breathing hands). Its poses match the sample's exactly: the largest difference over the loop is 0° and 0 mm.
- **The hand:** `look_at_sakura` raises the hand as before, then moves the wrist by IK so the fingertip ends on the flower (`FLOWER_TOUCH`, `INDEX_TIP`).
  - The fingertip now stops 14.8 mm from the flower's centre, against 57.7 mm before. It is 17 mm away at 2.0 s and stays put from 2.6 s ([tipcheck.py](tipcheck.py)).
- **Camera C1:** set in `waypoints.ts` with the sample's values, and `journey.py` matches them (`journeyCopy.test.ts` passes).
  - New test, [profileCloseup.test.ts](../../../src/components/experience/camera/profileCloseup.test.ts), on all three screens: the camera is within 1.7 m of his eyes, his eyes are in the left half, and the flower is to their right, in frame. It failed before the change (4.42 m on the desktop).
  - No old test changed.
- **The flower's orientation is unchanged.** At C1 the flower he touches faces the camera, and the fingertip rests below its heart. Nothing looks wrong to me (an opinion, from the capture).
- **Final GIFs**, from the built page at 10 frames per second (each under 1 MB; [make_final_gifs.sh](make_final_gifs.sh)):
  - the idle at `#grove`, cropped around him: [final-idle-1440.gif](final-idle-1440.gif), [final-idle-390.gif](final-idle-390.gif);
  - the arrival from `#grove` at the profile: [final-arrival-1440.gif](final-arrival-1440.gif), [final-arrival-390.gif](final-arrival-390.gif).

### The thumb in the clothes

**Where it was.** In the standing clips, the tip of the curled thumb pushed into the front of the blazer, low on the skirt over the thigh. The right thumb went in most:

- **Idle:** right thumb 8.2 mm in at 3.71 s, left thumb 2.4 mm at 2.17 s. The other right fingertips went up to 12.2 mm into the trousers at 6.71 s.
- **LookAtSakura:** the right hand, which hangs, went 2.6 mm in at 1.5 s.
- **Blends between Idle and LookAtSakura, and from LyingDown back to Idle:** right thumb 5.5 to 6.7 mm in.
- **LyingDown:** 19.4 mm at 2.83 s.
- **Walk:** up to 22.8 mm. The page never plays Walk, but the clip is in the GLB.

**What changed.** Both changes are in `animation.py`:

- **The relaxed thumb** (`RELAXED`) lies closer to the palm and is almost straight: (16, 10, 14, 16) → (−8, 4, 6, 6). Of the candidates I swept, this one left the most room, and the close renders looked natural.
- **The right arm hangs 1.5° further out** in `stand()`. With the new thumb, the right middle and ring fingertips still went 2.4 to 6.3 mm into the trousers.

**Result.** The table gives the minimum clearance across every frame at 24 fps, for every finger of both hands against the clothes. A negative value means the finger is inside the cloth.

| Clip                |   Before |   After |
| ------------------- | -------: | ------: |
| Idle                | −12.2 mm |  9.5 mm |
| LookAtSakura        |  −2.6 mm | 16.0 mm |
| LyingDown           | −19.4 mm |  4.1 mm |
| Walk                | −22.8 mm |  8.3 mm |
| Idle → LookAtSakura |  −8.4 mm | 11.7 mm |
| LookAtSakura → Idle |  −8.6 mm | 12.5 mm |
| LyingDown → Idle    |  −8.1 mm | 12.5 mm |

The thumbs alone now keep at least 8.7 mm in the clips and 30 mm in the blends. The sleeves keep at least 14.6 mm, as before. Details, with the frame and vertex of each minimum, are in [clearance.json](clearance.json) ([thumbs.py](thumbs.py)).

**Limits of the measure:**

- It runs on Blender's poses, not on the optimized GLB, whose resampling can drop keys (this is an inference; not measured).
- The blends are a slerp of the two poses at weights 0.25, 0.5 and 0.75, which approximates the page's crossfade.
- A distance counts as negative only within 30 mm of a cloth face, and only when the nearest point lies inside that face.

### The environment changes too

`journey.py` is also an input of `build_grove.py`. A hero flower gets a stalk when the camera path brings it to 21 device px on screen (#143). With C1, 488 flowers without stalks would reach 41 px on the desktop and 45 px on the phone.

- **Rebuilt:** `build_grove.py` (7 min 51 s). From `main`'s sources it reproduces `main`'s GLB byte for byte (md5 `7fdd4fad…`).
- **Hero flowers:** 3,208 → 3,626 with stalks, 1,353 → 909 without.
- **Ume:** `build_ume.py` reads `journey.py` too. Rebuilt with C1, it comes out byte-identical (no ume flower is near C1).
- **Tanabata:** `build_tanabata.py` does not read `journey.py`.

### Opening stills

The opening stills were redone: the crown's stalked flowers and his pose show in them. Today's capture and the new one differ by more than 16 of 255 on these pixel counts:

- wide: 110,605 px;
- narrow: 50,294 px;
- portrait: 89,622 px.

**Method:** as in #191 and #196 ([stills.mjs](../m06-20/stills.mjs), resized as in [m03](../m03/scene-still/REVIEW.md), then `avifenc`), with no Exif, XMP or colour profile.

**Check of the method:** the committed stills differ from today's capture by a mean of 4.34, 3.02 and 3.10 of 255. #196 measured 4.29, 2.94 and 3.05.

**Sizes:**

- wide: 156,568 → 157,380 B;
- narrow: 47,199 → 47,783 B;
- portrait: 62,131 → 62,929 B.

### Cost

|                                                   |      Before |       After |
| ------------------------------------------------- | ----------: | ----------: |
| `public/models/character/vitor-character.glb`     |   498,260 B |   505,088 B |
| `public/models/environment/grove-environment.glb` | 1,211,692 B | 1,242,880 B |

The character's triangles are unchanged: 40,920 for the body and 4,908 for the hat.

GPU time per frame, measured in the static build with motion on (3 windows of 4 s; the median shown; [gpu-final.json](gpu-final.json)):

| Place                |  Before |   After | Draw calls | Drawn triangles       |
| -------------------- | ------: | ------: | ---------- | --------------------- |
| opening, 1440×900    | 4.00 ms | 4.23 ms | 57 → 57    | 1,564,728 → 1,615,112 |
| `#grove`, 1440×900   | 4.28 ms | 4.50 ms | 57 → 57    | 1,564,728 → 1,615,112 |
| `#profile`, 1440×900 | 4.12 ms | 4.13 ms | 48–49 → 43 | 1,431,041 → 1,444,363 |
| `#wishes`, 1440×900  | 3.30 ms | 3.23 ms | 50 → 50    | 1,552,000 → 1,602,384 |
| `#profile`, 390×844  | 2.94 ms | 2.77 ms | 28 → 28    | 628,002 → 653,194     |

- **Desktop, opening and `#grove`:** +0.22 ms. That is above the noise #196 measured (about ±0.1 ms). My inference is that it comes from the 418 more stalked flowers, about 50,000 more triangles drawn, including the shadow pass. I did not separate the two causes.
- **At the profile itself:** within the noise.

### Checked on screen

All captures come from the built page in headless Brave over CDP.

- **Profile to wishes:** the camera leaves the close-up, crosses the crown, and reaches the papers. Today's path also crosses the crown, and for one frame the new one passes close to a thick limb.
- **Reduced motion:** the view jumps from `#grove` to the profile, then to the wishes, then to the companion, with no frames in between.
- **Grove to profile:** the travel shows no clipping into him or the tree.

## Samples (2026-12-23)

Issue [#198](https://github.com/Tavaressan/sakura-grove/issues/198). Made on 2026-12-23 against `main` at `69e8ab0`. Samples only: nothing in `src/`, `assets/` or `public/` changed. The cameras and the hand are shown by a patch, [closeup198.patch](closeup198.patch), which adds two address parameters (no parameter = today's page):

- `?prof=a,r,u,ta,tr,tu,fov&nprof=a,r,u,ta,tr,tu,fov,minHfov`: the `profile` camera on wide and on upright screens, in his own axes (metres ahead of him, to his right, above the ground), as `besideCharacter` in `waypoints.ts`. The three cameras are in [cams.json](cams.json) and their addresses in [queries.json](queries.json).
- `?glb=reach`: loads `vitor-character-reach.glb`, today's character with the hand of [reach_variant.py](reach_variant.py) (below).

The framing reference is the hero image of the previous portfolio, `/home/tavaressan/Projects/orca/portfolio_vitor/public/media/hero-poster.webp`. It stays out of this repository; the boards here show only this site.

**Recommendation.** The numbers are measured; the judgement is my opinion from the boards.

1. **Camera C1** with **the hand on the flower**. C1 is the nearest to the reference: a near profile of his head, shoulders and raised hand on the left third, the branch on the right. His face and hand stay clear of the caption and of the header on the three screens. On 1440×900 the caption crosses his blazer below the chest, as the reference's frame edge does.
2. **Whatever the camera, the hand target has to move.** Today his fingertip stops 5.8 cm from the flower's centre. From 4.4 m (today) it reads as a touch; from 1-2.5 m the gap shows on every screen ([contact.png](contact.png)). The hand is what should move, not the flower or the camera: the change stays in `animation.py`, and the flower and the environment do not change.
3. **Idle: V3, breathing hands**, from the motion measures and the frames ([below](#the-idle-hands)). This is the least certain of the three: it should be judged in the GIF.

## The cameras

His place and facing are today's (`CHARACTER_POSITION`, `CHARACTER_FACING_Y`). "Eye" is the distance from the camera to his eyes. The fov is the vertical one the page uses (`cameraFov`): upright screens widen it to reach `minHfov`.

|                     | Wide (1440×900): ahead, right, up → target; fov | Upright (390×844, 360×640): same, fov, minHfov | Eye distance (wide / upright) |
| ------------------- | ----------------------------------------------- | ---------------------------------------------- | ----------------------------- |
| today               | −0.9, 4.3, 1.45 → 0.85, 0, 1.4; 40°             | −1.6, 4.6, 1.45 → 0.8, 0, 1.4; 31°             | 4.42 / 4.90 m                 |
| **C1** near profile | 0.25, 1.6, 1.62 → 0.55, 0, 1.52; 40°            | 0.1, 1.45, 1.6 → 0.15, 0, 1.47; 34°            | 1.61 / 1.45 m                 |
| C2 closer           | 0.3, 1.15, 1.64 → 0.38, 0, 1.56; 40°            | 0.15, 1.05, 1.62 → 0.15, 0, 1.5; 36°           | 1.17 / 1.05 m                 |
| C3 from the waist   | −0.2, 2.5, 1.55 → 0.75, 0, 1.35; 40°            | −0.2, 2.3, 1.5 → 0.3, 0, 1.25; 32°             | 2.52 / 2.32 m                 |

Stills: [board-1440.jpg](board-1440.jpg), [board-390.jpg](board-390.jpg), [board-360.jpg](board-360.jpg) (today, C1, C2, C3, with the page's text). The arrival from the grove, scrolled in 1.5 s, 7 s at 10 frames per second, today and the three cameras side by side: `arrival-1440.gif`, `arrival-390.gif`, `arrival-360.gif`, sent with the report and not committed (13 MB together). The cameras use `?glb=reach`; today uses today's model.

### What shares the screen

At the profile the page shows the caption "Every project starts with something worth noticing." at the bottom centre (1440×900: x 320-1105, y 739-820; 390×844: y 678-768; 360×640: y 493-583) and the header: the name at the top left, the sound and menu buttons at the top right (bottom at 60 px). Nothing else.

Where his points fall, in CSS pixels ([measure.json](measure.json), from [measure198.ts](measure198.ts)). The fingertip and the flower are measured (the fingertip on the posed mesh, the flower in the environment GLB); the eye and the chin are estimates in his axes (eye 1.66 m up, 8 cm ahead of his centre). "Clear" means outside the caption and the header's buttons, with 8 px to spare.

|        | 1440×900: eye / fingertip / elbow | 390×844: eye / fingertip | 360×640: eye / fingertip | Covered                                                                    |
| ------ | --------------------------------- | ------------------------ | ------------------------ | -------------------------------------------------------------------------- |
| today  | 517,377 / 567,403 / 524,518       | 103,385 / 126,398        | 95,286 / 117,298         | nothing                                                                    |
| **C1** | 348,342 / 504,411 / 421,702       | 164,338 / 246,377        | 151,243 / 227,278        | face and hand clear; on 1440 the caption covers his blazer below the chest |
| C2     | 392,342 / 603,436 / 500,808       | 155,330 / 262,380        | 143,235 / 242,281        | face and hand clear; on 1440 his elbow and blazer are under the caption    |
| C3     | 400,301 / 495,347 / 427,543       | 131,302 / 185,329        | 121,209 / 170,234        | face and hand clear; on 1440 the caption covers his legs                   |

On the upright screens the caption lies below his hand and face with every camera; it covers his blazer or legs, never the raised hand.

### Distance to every crown

From the camera at rest, to the nearest point of each crown. The hero sakura's flowers and its wood (with the low limb) are separate rows; the grove sakuras and the leaf trees are grouped by their nearest trunk.

| Crown                                             | today (wide / upright) | C1          | C2          | C3          |
| ------------------------------------------------- | ---------------------- | ----------- | ----------- | ----------- |
| hero sakura, flowers                              | 2.95 / 3.70            | 1.08 / 1.00 | 0.67 / 0.67 | 1.64 / 1.62 |
| hero sakura, wood and low limb                    | 2.99 / 3.74            | 1.15 / 1.07 | 0.74 / 0.73 | 1.71 / 1.69 |
| grove sakura at (9.6, 5.2)                        | 3.48 / 3.65            | 5.73 / 5.90 | 6.17 / 6.29 | 4.92 / 5.11 |
| grove sakura at (7.6, −4.4)                       | 6.78 / 7.53            | 5.29 / 5.46 | 5.30 / 5.47 | 5.74 / 5.74 |
| every other crown (4 grove sakuras, 4 leaf trees) | ≥ 10.75                | ≥ 8.57      | ≥ 8.17      | ≥ 9.44      |

On the way in, from the grove, no camera passes closer to a flower or a leaf than it rests (the nearest point is the profile itself), and none passes closer to him than it rests. On the way out to the wishes, every camera, today's included, comes within 0.06-0.07 m of the blossoms near the papers, which #115 keeps on purpose. The way out was measured, not filmed.

The ume of #196 is not in `main` yet and is on the rise, far from this view; it was not measured.

### Does his hand meet a flower in frame?

|                | Today's hand                                                             | The hand on the flower (`?glb=reach`)                                                               |
| -------------- | ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| today's camera | reads as a touch from 4.4 m; the tip is 5.8 cm from the flower's centre  | not sampled (no visible change expected at that distance)                                           |
| C1, C2, C3     | **no**: the fingertip stops under the flower, with a gap on every screen | **yes**: the fingertip rests on the flower's lower petals, 1.5 cm under its centre, on every screen |

[contact.png](contact.png) crops the hand at 1440×900 and 390×844, today's hand against the moved one, for each camera.

**What had to move: the hand target.** The flower is the stalked blossom nearest `BLOSSOM_FACE` in the environment, at (1.630, 1.639, −0.698), about 13 cm across. Today's `LookAtSakura` leaves the tip of the index finger at (1.608, 1.590, −0.676) once raised: 4.9 cm lower and 3.1 cm short of it. [reach_variant.py](reach_variant.py) keeps today's pose and, on top of it, moves the wrist by IK until the fingertip is 1.2 cm under the flower's centre and 0.8 cm on its near side, with the hand turned as today. The correction comes in with the arm's raise (0.7-2.3 s), so the gesture keeps its timing; afterwards the fingertip stays on the flower while he breathes. Measured on the mesh at 2.6, 4 and 6 s: 1.5 cm from the centre.

- Moving the flower instead means rebuilding the environment, whose `BLOSSOM_FACE` is shared with `layout.ts`.
- No camera can close the gap: it is mostly vertical, so it shows from any side.

**One thing to decide at build time.** `build_grove.py` turns that flower halfway between his eyes and today's profile camera (`PROFILE_CAMERA`). Seen from above, C1 looks at the flower 14° further round him than today's camera (C2 15°, C3 4°); on the boards it still faces the camera. Updating `PROFILE_CAMERA` would rebuild the environment GLB; I would leave it.

## The idle hands

`Idle` today ([animation.py](../../../assets/blender/character/animation.py), `idle()`): the arms follow the weight shifts and `settle`, and the fingers curl with `fidget` once per loop. The variants are in [idle_variants.py](idle_variants.py); each adds to the one before:

- **V1, curves.** The same gesture. The curves that move the arms (`hips`, `trunk`, `settle`, the chest's share of the glance, the knees' dip) become smooth through the acceleration and periodic, so nothing stops at the loop's seam. Today they are monotone cubic keys, which stop at every key and jump in acceleration there.
- **V2, overlap.** The wrist trails the forearm by 0.45 s (0.6 s in V3), so the hand follows the arm a moment later. The fingers trail the wrist and open or close with it, as a relaxed hand does. A slow, small wave runs through the fingers, index to little finger, base to tip; it replaces `fidget`.
- **V3, breathing.** The hands breathe: the fingers open a little at each breath in (three per loop), a quarter second after the chest, and the wrists roll by ±1.25°. The arms also hang behind the weight shifts a little more (0.35-0.6 s), like a pendulum.

The GIFs show every frame of the 10 s loop at 24 fps, today and V1-V3: `idle-hands.gif` (both hands, from the front) and `idle-full.gif` (the whole figure). They were sent with the report and are not committed (20 MB together). Rendered in Blender, not in the page: same model and clip, different light.

Measured on the poses, every frame ([metrics.json](metrics.json)):

|       | Hands still (< 1°/s), share of the loop, left / right | Peak angular acceleration of the hand, °/s², left / right | Fingertip jerk, 99th percentile, m/s³ | Finger curl range / peak speed | Most the fingertip moves away from today's |
| ----- | ----------------------------------------------------- | --------------------------------------------------------- | ------------------------------------- | ------------------------------ | ------------------------------------------ |
| today | 26% / 28%                                             | 19 / 17                                                   | 2.16                                  | 12° / 3.8°/s                   |                                            |
| V1    | 18% / 17%                                             | 10 / 6                                                    | 0.21                                  | 12° / 3.8°/s                   | 0.6 cm                                     |
| V2    | 18% / 18%                                             | 10 / 5                                                    | 0.19                                  | 6.9° / 4.9°/s                  | 1.6 cm                                     |
| V3    | 2% / 8%                                               | 13 / 8                                                    | 0.19                                  | 9.9° / 8.1°/s                  | 2.0 cm                                     |

None has a step at the seam: frame 240 equals frame 0 in every variant, today's included.

**My reading, an opinion.** V1 removes the jolts but moves the hands by 6 mm at most: next to today it may not read as a change at all. V2 adds visible overlap, but its hands still rest 18% of the time. **I would choose V3**: the hands are never quite still, and nothing in them moves faster than 9°/s. If V3 looks busy in the GIF, V2 is the calmer step.

## Cost

Today's generator reproduces today's GLBs byte for byte (`assets/source-models/character/vitor-character.glb`, and `public/models/character/vitor-character.glb` after the same steps as `npm run models:optimize`, [optimize1.mjs](optimize1.mjs)). No variant changes the mesh: triangles stay as today. Sizes after optimization:

| Model                   |   Bytes | Change |
| ----------------------- | ------: | -----: |
| today                   | 498,260 |        |
| hand on the flower      | 498,536 |   +276 |
| V1 + hand on the flower | 497,776 |   −484 |
| V2 + hand on the flower | 501,220 | +2,960 |
| V3 + hand on the flower | 505,536 | +7,276 |

GPU time was not measured for the samples: the camera moves closer to the same scene and the model gains no triangles. It will be measured at the build, as before.

## How these were made

- **Cameras:** the static build with the patch (`BASE_PATH=/proto npm run build`), served locally, in headless Brave by CDP ([capture.mjs](capture.mjs)): stills with reduced motion at `#profile` (the clip held at its rest), and the arrival with motion on, from `#grove` scrolled to the profile ([make_gifs.py](make_gifs.py)). Every still waited for `.scene-stage[data-ready="true"]` with the tab visible; their md5s all differ.
- **Idle:** rendered in Blender 5.3 (EEVEE, the review lights of `build_character.py`), every frame of the 10 s loop at 24 fps ([render_idle.py](render_idle.py), [make_idle_gifs.sh](make_idle_gifs.sh)); motion measures from the poses ([metrics.py](metrics.py), [metrics.json](metrics.json)).
- **Models:** [build_variant.py](build_variant.py) runs the generator with a clip swapped and exports.
- **Not checked:** the camera's travel out to the wishes on screen (only its distances); the reduced-motion jump; GPU time.
