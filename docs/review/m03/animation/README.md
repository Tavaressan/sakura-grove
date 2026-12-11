# M03: Character animation review

Approved by the owner on 2026-12-11.

[Before/after video](animation-review.mp4) | [Hand comparison](hands-before-after.jpg) | [Site walkthrough](walkthrough.mp4)

The walkthrough is the production site in one take, with no cut. The other two are offline renders of each clip: the former model on the left, the new one on the right, with the hands close up below.

## Changes

- **Idle:** added a restrained weight shift, breathing, and more relaxed hands.
- **Walk:** refined weight transfer and arm counter-swing; foot contact drift measures at most 0.26 cm.
- **LookAtSakura:** kept the approved arm, with the fingertip on the low blossoms, and reshaped the hand.
- **LyingDown:** the hand holds the hat by the brim, then by the crown until it is on the ground; the left hand rests on the ground; the forearm twist is continuous.
- **Hands:** added articulated fingers and thumb, a continuous hand mesh, and pose-specific shapes. Face, hair, hat, and clothing generation were not changed.
- **Reduced motion:** still poses blend over 1.2 seconds instead of snapping when the section changes; clips remain paused.

## Verification

- `npm run validate` passes. The production export was viewed in Chromium at 1440x900 and 390x844, with normal and reduced motion.
- 60 fps continuity sampling covered clip loops, transitions, interruptions, tab resume, and lying-down rewind. The largest sampled per-frame changes were 5.376 cm and 14.377 degrees; tab resume during Walk was 4.407 cm and 9.739 degrees. Reduced-motion toggle samples peaked at 0.878 cm and 3.612 degrees.
- The suspected jump at about 25 s in the earlier walkthrough is an editorial cut: the footage changes to a screen labeled "Temporary build - Walk," rather than showing a jump inside one animation.
- The exported GLB has 6 primitives (4 body, 2 hat) and 4 clips. At 2,226,576 bytes it is 14% larger than the prior 1,953,068-byte model despite reducing animation sampling to 24 fps. SHA-256: `f047932da45acb1d9b89fa8ca48f46aa0073d1f71f9cae922056fffdd6d8f326`.

The hands are more legible and articulated than before, but remain stylized; wrist transitions still look somewhat angular at close range. The model also remains larger than the original size target.
