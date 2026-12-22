# M05.6: the livelier `Idle`

Issue [#123](https://github.com/Tavaressan/sakura-grove/issues/123). 2026-12-22. The owner chose today's look with the livelier idle of the spike [#109](../../investigations/anime-character-spike.md#idle).

**Status: done; the owner has not seen it on the phone yet.**

## What changed

Only `idle()` in [`animation.py`](../../../assets/blender/character/animation.py). It is the `lively_idle` of the spike's [`prototype.patch`](../../investigations/anime-character-spike/prototype.patch), ported by hand onto today's file (the patch predates #116):

- the same 10 s, 24 fps and export settings, so `characterAnimator.ts` stays as it was;
- a deeper breath (1.7 times), the weight to the left leg and back, the knees giving a little at each step of the weight;
- a glance up to the blossoms on his left, then over the lake on his right: the head first, the trunk 0.3 s later;
- the arms settle after the weight, the hands open and close a little, five blinks.

Left out: the toon material, the outline, the new face, the fringe, the eye bones, the `?look=` and `?view=` switches, and the `--lively` flag. The spike's `gaze()` call is also out: it turned eyes that only the anime face has, so with today's face it did nothing. "Eyes, then head, then trunk" is therefore "head, then trunk" here.

## Checks

[`measure/check_idle.py`](measure/check_idle.py) runs the clip functions in Blender. It failed on the old `Idle` (hips 18.8 mm, head turn -0.6° to 10.9°) and passes on the new one:

| | Before | After | Spike |
|---|---:|---:|---:|
| Hips, side to side | 18.8 mm | 53.2 mm | 53 mm |
| Head, side to side | 26.6 mm | 45.4 mm | 45 mm |
| Head turn | -0.6° to 10.9° | -21.4° to 18.9° | -21° to 19° |
| Chest turn | -0.6° to 1.6° | -4.4° to 4.1° | |
| Feet (ankle drift, turn) | 0.7 mm, 0° | 0.0 mm, 0° | |
| Last frame vs first | equal | equal | |
| Change of speed across the loop | 0.002° | 0.007° | |

The head passes 5° at frame 27 and the chest reaches half its turn at frame 45. The same script dumps every frame of the four clips before the change and compares them after: `Walk` (30 frames), `LookAtSakura` (183) and `LyingDown` (337) are identical, the #116 fix included. In the GLB, before and after, their animation channels are identical too, both in the source file and in the optimized one (compared with glTF-Transform).

## Wrist, forearm and torso (#116)

The #116 tools ([`measure.py`](../m05-5/measure/measure.py), [`analyze.py`](../m05-5/measure/analyze.py)) were run unchanged on the new `Idle`, all 241 frames: [`idle-after.csv`](measure/idle-after.csv), [`idle-after.txt`](measure/idle-after.txt). The old clip, measured the same way, matches the `Idle` of #116's `after.txt`: [`idle-before.txt`](measure/idle-before.txt).

| Both hands, all frames | Before | After | Limit |
|---|---|---|---|
| Wrist flexion | 4.0° / 5.0° | 4.0° / 5.0° | 74.0° flexion, 66.7° extension |
| Radial / ulnar deviation | -4.1° / -3.1° | -4.1° / -3.1° | 28.8° radial, 39.4° ulnar |
| Pronation, left | 14.0° to 14.4° | 14.4° to 18.8° | 76.9° pronation, 85.0° supination |
| Pronation, right | 18.4° | 17.9° to 18.4° | same |
| Elbow flexion, left / right | 11.2-16.1° / 8.2° | 11.2-17.9° / 8.2-13.0° | |
| Hand or forearm inside the torso | none | **none** | |

Values are left / right where there are two. The limits and their sources are in [#116's review](../m05-5/REVIEW.md#human-ranges-used). Nothing is out of range.

**Outside the criteria.** The #116 run with the proxy extended down over the thighs (`MEASURE_Z0=0.78`) flags the right hand at 3.0 to 8.0 s (frames 72-191, up to 18 mm), while the weight is on the left leg, and the left hand for 15 frames (up to 4.5 mm). The old clip has none. That hull wraps the blazer's hem as well as the trousers, so it errs toward contact. In Blender close-ups of the worst frame (4.33 s) the hand hangs against the hem, outside the cloth: [right-hand-thigh.jpg](right-hand-thigh.jpg). It was not changed. Summaries: [`idle-thigh-before.txt`](measure/idle-thigh-before.txt), [`idle-thigh-after.txt`](measure/idle-thigh-after.txt).

## The opening

Headless Brave over CDP, the static build served locally, motion allowed. Frames 1 s apart, from 1 to 11 s after `.scene-stage[data-ready="true"]` (at 0 s the loading veil is still fading), cropped to him. The tab was visible on every frame, and all 11 crops of each row differ.

- 1440×900: [opening-desktop.jpg](opening-desktop.jpg), and the whole frame at 5 s: [opening-desktop-full.jpg](opening-desktop-full.jpg).
- 390×844 at 2×: [opening-phone.jpg](opening-phone.jpg), and the whole frame at 5 s: [opening-phone-full.jpg](opening-phone-full.jpg).

Top row: the GLB on `main`. Bottom row: the new one. The time in each row counts from when the page was ready, not from the start of the clip, so the two rows are not in phase. From behind, the hips and shoulders sway wider, and the head turns enough that the hat brim and an ear show on either side. Compare the spike's front view of the same motion: [idle.jpg](../../investigations/anime-character-spike/idle.jpg) (its bottom row also has the anime look, which is not part of this change).

## Model

Rebuilt with `build_character.py` (a second build gives the same file byte for byte) and optimized with `npm run models:optimize`; the other three models came out identical.

| `vitor-character.glb` | Before | After |
|---|---:|---:|
| Source (`assets/source-models`) | 2,226,576 B | 2,230,652 B |
| Served (`public/models`) | 491,832 B | 498,260 B |
| Served, gzip | 319,582 B | 323,857 B (+4,275) |
| Served, gzip -9 | 319,031 B | 323,281 B (+4,250) |

Triangles (45,828) and bones (55) did not change.

## Not verified

- On a physical phone. The captures are a headless Brave.
- The motion at full speed in the browser: the sheets are 1 s apart. The clip itself is checked frame by frame above.
- With reduced motion. The controller code did not change, so he should still hold the first pose, as before.
