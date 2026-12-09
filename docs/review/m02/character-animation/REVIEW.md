# M02.3 review: character animation

Issue #22. Poses are cited by logical ID from the [reference matrix](../../../references/reference-matrix.md). The photographs are private: every capture shows only the model.

**Waiting for the owner:** the motion has not been reviewed. The self-assessment below is not an approval.

## Clips

| Clip | Duration | Plays | Evidence |
| --- | --- | --- | --- |
| `Idle` | 10 s | Loop | POSE-003 as the base, POSE-002 as the drift |
| `Walk` | 1.2 s | Loop, in place; the feet do not slide at **0.8 m/s** | None: interpretation (G-06) |
| `LookAtSakura` | 7.6 s | Once to 2.6 s, then loops the rest | POSE-001, above the waist only |
| `LyingDown` | 14 s | Once to 9 s, then loops the rest | None: interpretation (G-03); only the hat in the left hand comes from POSE-003 |

`vitor-character.glb` is 1,942,184 bytes (1,509,024 before): 44,092 triangles, 29 bones, 6 draw calls. All four names and durations were read back from the file. The GLB also gained two eyelid bones and the inside of the hat, which was see-through once off the head.

## Captures

| File | Shows |
| --- | --- |
| `states-and-transitions.mp4` | 57 s: every state, the transitions, getting up, and `LyingDown` interrupted twice |
| `keyframes-idle.jpg`, `keyframes-walk.jpg`, `keyframes-look-at-sakura.jpg`, `keyframes-lying-down.jpg` | Key frames with the clip time |
| `lying-pose.jpg` | Final pose: left side, right side, from above |
| `eyelids.jpg` | Open, half, closed |
| `scene-hero-idle.jpg`, `scene-mobile-hero-idle.jpg` | `Idle` in the static export |

The video and key frames come from a temporary page with neutral light that runs the project's GLB and its real controller. The grid squares are 0.5 m.

## Evidence and interpretation

| Clip | Seen in a photograph | Interpretation |
| --- | --- | --- |
| `Idle` | Upright stance, hanging arms, half-curled fingers (POSE-003); head toward the right shoulder, gaze up and to the left, right shoulder lower (POSE-002) | All of the motion: breathing, timing, blinks, the weight moving to the right leg. POSE-002 is used at roughly a third of its tilt |
| `LookAtSakura` | Level head, lowered eyelids, left arm raised with the elbow bent, hand near mouth height, index finger up, other fingers curled, right arm hanging (POSE-001) | Everything below the waist, and the path the arm takes |
| `Walk` | Nothing | All of it |
| `LyingDown` | Hat held by the crown beside the left thigh (POSE-003) | Everything else: taking the hat off, sitting, the final pose, where the hat goes |

**Direction of `LookAtSakura` (C-04).** It follows POSE-001: the character faces forward (+Z) and the profile camera sees its right side. The current tree stands behind it. Turning to the tree would show the back of the head to that camera, so the branch has to come to the character.

## Self-assessment

| Clip | Read | Weak points |
| --- | --- | --- |
| `Idle` | Good: alive without calling attention | The same drift returns every 10 s; with a long look the repetition may show. The eyes do not move: the head and the eyelids carry the gaze |
| `Walk` | Fair to good: calm, weight transfer and heel-to-toe read at scene scale | Generic, not this person's walk. Trousers and sleeves do not swing |
| `LookAtSakura` | Good: the closest to a photograph | Halfway up, the arm briefly reads as a handshake. Without a branch, the hand points at nothing |
| `LyingDown` | Good: reads as a man sitting and lying down; feet planted, hands support the weight | The blazer follows the thighs stiffly when seated. The hat passes in front of the face. The fingers hold the hat only approximately, and the left fingertips dip up to 1.6 cm into the ground for 0.2 s. The back and head rest within 1 cm of the ground |
| Eyelids | Good | They lower over the eye; the eye itself does not turn |

The visible line where the hair meets the fade, seen in profile without the hat, is still there: fixing it was not trivial.

## Controller

`src/components/experience/scene/characterAnimator.ts` is the only writer of the rig, hat bone included. `<Character animation="Walk" />` selects a state by name; the default is `Idle`, and nothing triggers the others yet.

- **Interruption:** the weights always add up to 1 and a blend starts from wherever the last one was, so no state pops.
- **Getting up:** leaving `LyingDown` plays it backward, 1.3 times faster, until he is standing with the hat on; then the new state blends in. From the ground it takes about 7 s. Asking for `LyingDown` again on the way up lies him down again.
- **Reduced motion:** one still pose per state, also when the preference changes at runtime. `Walk` stands still.
- **Cost:** it never requests a frame, so nothing renders off screen; a step is limited to 0.1 s after a pause.

## Tests

No test suite exists in the project; these were temporary scripts.

| Test | Result |
| --- | --- |
| Real GLB and controller, 60 steps/s: `LyingDown` interrupted at 15 moments through three other states, plus 400 random changes of state | Continuous. No joint moves more than 5.3 cm in a step: that is the hat coming back up, and 4.1 cm is its authored speed |
| Loops and holds | `Idle` and `Walk` close exactly; the two holds repeat exactly |
| After any interruption | Standing, hat back on the head |
| Feet in `Walk` at 0.8 m/s | Less than 2 mm/s of slide while the foot is flat |
| Missing clip, or no clips | `Idle`, or the rest pose |
| Chromium, dev server with StrictMode: states, unmount and remount of the cached model, lost WebGL context | Pass; unmounting restores the rest pose |
| Chromium: reduced motion on and off at runtime; scene scrolled off screen | Pass; no frames off screen, also after a change of state |
| Chromium, static export under `/sakura-grove`, model blocked | Scene and HTML keep working |

Phones and frame rate were not measured. A hidden tab was not tested in the browser; the step limit was.

## Notes for #24

- **Branch for `LookAtSakura`:** the fingertip rests at (0.04, 1.57, 0.27) from the character's origin, or (0.64, 1.57, 0.77) in the world today. Put the blossom just above it. The state is not wired to the profile waypoint because there is no branch yet.
- **`Walk`:** move the parent group at 0.8 m/s, or scale the two together. Do not move the rig's bones.
- **`LyingDown`:** he lies **backward** from where he stands: the top of the head ends about 1.3 m behind the origin, the right heel 0.3 m in front, the hat at (0.56, 0, -0.66). It needs flat ground, and clear space behind.
- **Navigation:** getting up takes about 7 s, so a visitor who jumps away may still see him rising. If that reads badly, cut to the new state while he is out of frame.
- **Hat:** the clips own the `Hat` bone. To move the hat freely, attach `HatMesh` elsewhere instead.
