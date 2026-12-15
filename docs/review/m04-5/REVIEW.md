# M04.5 review: Katawaredoki

Issue #80, blueprint milestone 5 (S1, S4, D11). Run on 2026-12-15 on branch `feat/80-m04-5-katawaredoki`, with the static export served locally and captured in Chromium (`/usr/bin/chromium`, Vulkan ANGLE). One run each, no network throttling, no phone.

## Result

The character has one writer of his root, `scene/Character.tsx`. Each frame it reads the progress the camera was drawn at (`camera/drawnJourney.ts`, written by `JourneyCamera` only) and gets his place and clip from `scene/characterPlace.ts`:

- **Place:** by the sakura until the camera reaches `#wishes`, and on the rise from then on (`RISE_POSITION` in `scene/layout.ts`, on the level crown the generator keeps as `LYING`, facing the lake). The move is a cut while he is out of frame (D11). It is not a walk: at the wishes and the companion he is out of frame at both places, so the "short walk at the frame edge" fallback was not needed.
- **Clip:** the view nearest to the progress, as before. That is `LookAtSakura` at the profile and `LyingDown` from `#katawaredoki` on, where he takes the hat off, sits, lays it on the grass and lies back (the M02 clip, approved in #60).
- **Drawn progress, not scroll:** the camera lags the scroll and sweeps through the views on a navigation jump, so the place follows what is on screen.
- **Direct link or reload:** on his first frame the animator starts the clip at its held part (`CharacterAnimator.settle`). A visitor landing on `#katawaredoki` or `#constellations` finds him already lying, the hat beside him (S1: nobody waits through an animation).

The camera stays the only camera writer and there is no new render loop: both writers are `useFrame` callbacks in the existing canvas.

## Tests

`scene/characterPlace.test.ts` poses a camera as `JourneyCamera` does (desktop 1440×900 and phone 390×844) and checks:

- the place and the clip at every waypoint. `LookAtSakura` only happens by the sakura and `LyingDown` only on the rise.
- neither place is in the frustum from the last quarter of the way to the wishes until the camera leaves them, and the move happens only inside that span. A sphere of 1.9 m stands in for him, standing or lying.
- with reduced motion, he is out of frame at the view where he moves.
- he and the hat are in frame at `#katawaredoki`. At `#constellations` the hat and the lake are in frame, and the hat is above the introduction card.
- he lies on the level crown.

`scene/characterAnimator.test.ts` checks that `settle` starts `LyingDown` in its held part, and only before any other state. `camera/waypoints.test.ts` checks that the travel to `#katawaredoki` keeps 1.55 m or more from the small sakura beside the rise.

`npm run validate` passes.

## Captures

| | Desktop 1440×900 | Phone 390×844 |
|---|---|---|
| Golden hour (`/#katawaredoki`) | [rise-golden-desktop](rise-golden-desktop.jpg) | [rise-golden-phone](rise-golden-phone.jpg) |
| Night (`/#constellations`) | [rise-night-desktop](rise-night-desktop.jpg) | [rise-night-phone](rise-night-phone.jpg) |

These use reduced motion, so the poses are repeatable. [direct-night-desktop](direct-night-desktop.jpg) is `/#constellations` with normal motion, 1.5 s after the scene is ready: he is already lying.

**Recording:** [scroll.mp4](scroll.mp4) is one continuous take at 1440×900 with normal motion, a CDP screencast at about 60 fps encoded to 30 fps. The script scrolls from `#profile` to the wishes (he moves there, out of frame), the companion and `#katawaredoki`. Three seconds into lying down, with the hat in his hand, it scrolls back 100svh and then forward again: he stands up and lies down again with no jump. It then holds while he lies down and goes on to `#constellations`.

**Reduced motion:** two loads 2 s apart are byte-identical, at `#katawaredoki` on desktop and at `#constellations` on phone. He holds one pose per view and his place cuts with the camera.

## Composition

- **`#katawaredoki`:** low over the crown, from behind his right shoulder. He lies across the middle of the frame with the hat beside him, the lake and the far bank behind, and the golden sky above.
- **`#constellations`:** a step back and up from the golden view. He and the hat sit in the middle third, the lake above them, the night sky and the first star above that, all clear of the introduction card. The hat and the lake share the frame on desktop and phone.
- **The travel from the companion:** a straight line went through the canopy of the small sakura beside the rise. `#katawaredoki` now has a `via` point, so the camera bends back off the branch and around the tree (`Waypoint.via` in `camera/waypoints.ts`).

## Deviations

- **The small sakura in the foreground:** the companion view is 1.7 m from that tree, so any path out of it starts close to the tree. In the first quarter of the travel, forward or back, its blossoms pass large in the right of the frame (`scroll.mp4`, around the reversal). The camera no longer goes through the canopy. Accepted for now; moving the tree or the companion view is out of scope.
- **Per-frame change:** the root moves once each way, out of frame, and the unit test checks this. For the rig, the bound comes from the M03 sampling (#60), which this change leaves as it was. The recording shows the reversal; no new per-bone sampling was run.
- **Reduced-motion blend:** with reduced motion he still blends over 1.2 s into the lying pose after the cut to `#katawaredoki`. That is the approved M03 still-pose policy, unchanged.
- **The night is dark**, as noted in the M04.4 review. Whether the figure reads on a phone screen is left to the M04.8 real-phone review. No claim about phone performance.
