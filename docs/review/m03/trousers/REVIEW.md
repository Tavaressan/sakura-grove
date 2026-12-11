# Trousers: new proportions, in gray

Issue [#51](https://github.com/Tavaressan/sakura-grove/issues/51). Reviewed on 2026-12-10. The owner chose the mid gray on the same day.

After [#47](../../../implementation/evidence/character-fbx-evaluation.md), the owner kept the character and changed only the trousers. That model's trousers were measured and looked at; no geometry or file from it is used.

| View | Image |
| --- | --- |
| Front, three-quarter, side, back; before above, after below | [before-after](./before-after.jpg) |
| Opening view, before and after | [opening](./opening-before-after.jpg) |
| Three tones in the opening view | [tones](./tones.jpg) |
| The four clips | [animations](./animations.jpg) |

## Why the other trousers read better, and what changed

| | Before | Man in Suit | Now |
| --- | --- | --- | --- |
| Thigh | Narrower than the blazer's hem: two tubes hanging from a box | Fills the hem | Fills it: outer edge 164 mm from the center, was 155 (the hem is at 176) |
| Outer line | Steps in to the knee | Almost straight; the taper is on the inside | Almost straight |
| Leg, front to back | Straight | The thigh sits forward, the calf back | The same, milder |
| Hem | Level, above the shoe; the ankle shows | Wide, lower at the heel | Wide, 28 mm lower at the heel; covers the ankle |
| Break | Ripples all around | None | One dent over the instep |
| Crotch | A rounded tip below the blazer, between its skirts | A clean split | A clean split, in shadow behind the skirts |
| Crease | Too soft to see | None | Front and back |

Width x depth of one leg, in mm:

| Height | Before | Man in Suit | Now |
| --- | --- | --- | --- |
| Top of the thigh, 0.75 m | 145 x 182 | 159 x 152 | 159 x 192 |
| Knee, 0.50 m | 107 x 127 | 119 x 115 | 115 x 141 |
| Hem, 0.10 m | 91 x 103 | 113 x 134 | 107 x 137 |

Not copied: its knee bend and full width, to stay close to the slim build of the references.

## Tone

| | Color | In the opening view |
| --- | --- | --- |
| Light | `#a8abb0` | Pale: competes with the hat |
| **Medium, adopted** | `#76797f` | Apart from the brown, the black, the grass and the path, in sun and shade |
| Charcoal | `#585b61` | Elegant, but as dark as the blazer: from behind, one dark mass |

To change it: `TROUSERS` in `build_character.py`, then rebuild the model and the [stills](../scene-still/REVIEW.md).

## Checks

- **Nothing else moved:** the vertices, colors and weights of the head, hair, blazer, shirt, tie, hands and shoes are equal in the old and new generators. Only the baked shading near the trousers differs.
- **Clips:** rendered at sampled frames, all four. No blazer, shirt or shoe was seen through the trousers. Standing and walking, the trousers stay 1.5 mm or more inside the blazer; the shoe crosses the hem by up to 4 mm walking and 6 mm in `LyingDown`, not visible at the size of the scene.
- **Cost:** GLB 1,953,068 bytes (was 1,942,184, +0.6%); six primitives, as before; 44,008 triangles (was 44,092).

## Limitations

- `Walk` and `LyingDown` were rendered in Blender only: the page does not use them yet.
- Clips were not watched in real time, and the model was not seen on a phone.
