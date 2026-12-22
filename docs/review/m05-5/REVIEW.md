# M05.5: the arms of `LyingDown`

Issue [#116](https://github.com/Tavaressan/sakura-grove/issues/116). 2026-12-22, after the owner's phone test of the same day.

**Status: done; the owner has not seen it on the phone yet.**

## What changed

Everything is in `lie_back` in [`animation.py`](../../../assets/blender/character/animation.py). The clip times did not change (`LIE_HOLD` is still 9 s, the loop is still 9 to 14 s), so `characterAnimator.ts` stays as it was.

- **Right arm.** Before, it was solved twice: once propped behind and once on the belly. The two solutions were then blended joint by joint from 6.2 to 8.9 s, and the hand cut through the stomach on the way. Now it has one IK (inverse kinematics) target that follows a path, with one solve:
  1. Propped behind the hip, as before (3.3 to 5.4 s).
  2. Off the grass as the back goes down, to beside the hip, palm down (5.4 to 6.6 s).
  3. Up beside the flank (7.0 to 7.9 s).
  4. Down onto the belly (7.7 to 8.9 s).

  The elbow and the hand's orientation follow the same path. The orientations were picked so that the wrist and the forearm stay inside human ranges on every frame (see below).
- **The impossible twist.** The propped hand asked for the palm to face forward with the fingers pointing back. The solver could not do that with the forearm, so the hand turned on the wrist: up to 177° of forearm rotation and 119° of wrist extension. The ranges are in the table below. The propped hand now points its fingers down and out.
- **Left hand on the hat.** It went to 50° of radial deviation (the hand bent toward the thumb) while laying the hat down, 4.3 to 5.5 s. It is now tilted 25° the other way, turning around the point where the fingers pinch the crown. The arm bends a little more and the hat lands in the same place (`HAT_DOWN` did not change). [Before and after](browser-crops.jpg), middle and right columns; Blender view in [`katawaredoki-close-*`](katawaredoki-close-after.jpg).
- **Pose at rest (from 9 s): changed slightly, because the fix needed it.** The old resting pose had the right thumb 58 mm inside the belly and the edge of the sleeve 8 mm inside the flank, so this criterion could not pass without touching it. Three changes:
  - The thumb of `DRAPED` lies flat along the hand: `(-20, 4, 6, 4)` instead of `(22, 4, 12, 12)`.
  - The elbow rests a little higher (pole `(-1, -0.2, 0.1)`).
  - The fingers point slightly less toward the head (`0.05` instead of `0.15`).

  The hand stays in the same place on the belly. Compare the last frames of [before](belly-before.jpg) and [after](belly-after.jpg). The left arm, the legs, the head and the hat at rest are unchanged: the frames match to the number.

## How it was measured

Every frame of the four clips (24 fps, 791 frames) was measured with [`measure/measure.py`](measure/measure.py). It runs in Blender after `build_character.py` and works on the same source the GLB is built from. The tables per frame are [`before.csv`](measure/before.csv) and [`after.csv`](measure/after.csv). The summaries are [`before.txt`](measure/before.txt) and [`after.txt`](measure/after.txt).

- **Angles, both hands.**
  - Wrist flexion and extension, and radial and ulnar deviation: the angle between the forearm's axis and the hand's frame.
  - Forearm rotation: the twist of the forearm about its own axis plus the twist of the hand about the same axis. It is measured against the upper arm, with pronation positive.
  - Zero is the rig's rest pose: arm hanging, palm toward the body, thumb forward. That is the clinical neutral.
  - The signs were checked against single known rotations. For example, +30° about Y on `RightLowerArm` reads as 29.5° of pronation.
- **Penetration.**
  - The torso is a closed proxy. It is the convex hull of the torso's cross-section every 1 cm, from the hips (0.88 m) to the shoulders (1.42 m), skinned with the weights of the nearest torso vertex.
  - For each frame, every hand and forearm vertex is tested against the deformed proxy, using the parity of three rays. A vertex counts as inside when at least two of the three rays agree. The depth is the distance to the nearest surface of the proxy.
  - The hull covers the gap between the open lapels, so it errs toward finding more contact, not less.

### Human ranges used

| Motion | Limit used | Source |
|---|---|---|
| Wrist flexion | 74.0° | Lendner N, Wells E, Lavi I, Kwok YY, Ho PC, Wollstein R. *Utility of the iPhone 4 Gyroscope Application in the Measurement of Wrist Motion.* Hand (N Y). 2019;14(3):352–356. doi:10.1177/1558944717730604. Table 2, goniometer means (SD 13.0) |
| Wrist extension | 66.7° | Same, SD 14.1 |
| Radial deviation | 28.8° | Same, SD 10.8 |
| Ulnar deviation | 39.4° | Same, SD 11.8 |
| Pronation | 76.9° | Soucie JM, Wang C, Forsyth A, Funk S, Denny M, Roach KE, Boone D. *Range of motion measurements: reference values and a database for comparison studies.* Haemophilia. 2011;17(3):500–507. doi:10.1111/j.1365-2516.2010.02399.x. Values as published by the CDC on the study page (Joint Range of Motion Study, archive.cdc.gov/www_cdc_gov/ncbddd/jointrom): men 20–44, mean (95% CI 75.6–78.2) |
| Supination | 85.0° | Same, men 20–44 (95% CI 83.8–86.2) |

Both sources were opened for this review (2026-12-22). The limits are population **means** of active motion, not maximums: many people go further. A pose inside them is one most adults can make. Soucie gives values for men, and the character is a man. Norkin & White and the AAOS (American Academy of Orthopaedic Surgeons) tables were not accessible, so they were not used.

## Results

### `LyingDown`

| | Before | After |
|---|---|---|
| Right hand inside the torso | 165 frames (7.2 to 14 s), up to 787 of 806 vertices, **100 mm** deep | **none** |
| Right forearm inside the torso | 159 frames, up to 26 mm | **none** |
| Right hand at rest (the loop) | thumb 55 to 58 mm inside the belly | **none** |
| Left hand and forearm inside the torso | none | none |
| Right forearm rotation | −172° to +178° (it flips through 180° at 6.7 s); 83 frames out of range | 69° supination to 34° pronation |
| Right wrist extension | up to 119°; 40 frames out | up to 55° |
| Right radial / ulnar deviation | up to 174° radial; 53 frames out | 24° radial / 38° ulnar |
| Left radial deviation (hat) | up to 50°, frames 103 to 133 | up to 16° |
| Frames out of range, right / left | 108 / 31 | **0 / 0** |

The before values beyond 90° of extension are partly an artifact of the measure: deviation is not well defined there. They are out of range either way.

The closest calls after the fix are:
- right ulnar deviation, 38.1° against 39.4° at 5.9 s, while the hand leaves the grass;
- left supination, 81.4° against 85° at 1.9 s, while taking off the hat (that part was not changed).

### `Idle`, `Walk`, `LookAtSakura`

Nothing is out of range and no vertex is inside the torso. These clips were not touched: their frames are identical before and after. The largest values are:
- forearm pronation of 18°, the relaxed standing arms;
- wrist flexion of 5°;
- radial deviation of 6°, the left hand raised to the blossom in `LookAtSakura`.

### Measured but outside the criteria

- **Shoulder rotation.** It was measured as the twist of the upper arm about its own axis, which depends on the decomposition when the arm is far from the body, so it is only a guide. It reads:
  - left arm at rest, out on the grass: 107° of internal rotation, against about 70° in the usual tables (unchanged);
  - right arm at rest: 66°, up from 55°.

  The criteria do not cover the shoulder, and neither arm was changed for it.
- **Pelvis and thighs.** A run with the proxy extended down to 0.78 m, across the tops of both thighs, flags a hand brushing the side of the thigh in `Walk` and `LookAtSakura`. It also flags `LyingDown` at 2.6 to 3.0 s, while he is still standing, and that flag was there before too. The hull of the two thighs is cruder than the torso's, so these are probably contacts with the trousers, not crossings. They were not changed.

## Images

- **Contact sheets** (Blender, Workbench), before and after:
  - from his right side, above: [before](right-side-before.jpg), [after](right-side-after.jpg);
  - from the `#katawaredoki` camera, cropped to him: [before](katawaredoki-close-before.jpg), [after](katawaredoki-close-after.jpg);
  - close on the belly: [before](belly-before.jpg), [after](belly-after.jpg);
  - the phone framing (390×844) of `#katawaredoki` and `#constellations`, with the cameras of `waypoints.ts` moved into the character's space: [before](phone-before.jpg), [after](phone-after.jpg).
- **Browser** (headless Brave, static build, 390×844 at 2×):
  - straight to `#katawaredoki`: [before](browser-before-katawaredoki.jpg), [after](browser-after-katawaredoki.jpg);
  - straight to `#constellations`: [before](browser-before-constellations.jpg), [after](browser-after-constellations.jpg);
  - scrolled from `#companion` to `#katawaredoki` and captured 6.5 s and 8 s later, while the clip plays: [before 6.5 s](browser-before-arrive-6500.jpg), [before 8 s](browser-before-arrive-8000.jpg), [after 6.5 s](browser-after-arrive-6500.jpg), [after 8 s](browser-after-arrive-8000.jpg);
  - [the character cropped from these six](browser-crops.jpg): before on top, after below.

  Every capture waited for `.scene-stage[data-ready="true"]` with the tab visible, and the before and after captures differ. The two clip moments caught while scrolling (about 2.6 s and 4.7 s into the clip) come before the arm's path. The motion itself is in the Blender sheets.

## Model

Rebuilt with `build_character.py` and optimized with `npm run models:optimize`. A second build from the same scripts gives the same file byte for byte. The other three models came out identical.

| `vitor-character.glb` | Before | After |
|---|---|---|
| Source (`assets/source-models`) | 2,226,576 B | 2,226,576 B |
| Served (`public/models`) | 492,652 B | 491,832 B |
| Served, gzip | 319,484 B | 319,602 B (+118) |

## Not verified

- On a physical phone. The browser captures are a headless Brave with SwiftShader.
- Contact between the hands and the ground. During the prop the fingertips touch the grass as before, but that was not measured.
- The look of the new path in motion at full speed. It was judged from sheets 0.3 to 0.6 s apart and the measures per frame.
