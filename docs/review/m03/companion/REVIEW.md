# The companion: Columbina

Issues [#43](https://github.com/Tavaressan/sakura-grove/issues/43) and [#61](https://github.com/Tavaressan/sakura-grove/issues/61). Reviewed on 2026-12-11. The close-up and conversation live at `#companion`.

| View | Capture |
| --- | --- |
| The downloaded model | [model-original.jpg](./model-original.jpg) |
| Columbina close-up, 1440x900 | [wishes-desktop.jpg](./wishes-desktop.jpg) |
| Conversation open, 390x844 | [panel-mobile.jpg](./panel-mobile.jpg) |

## Owner decision and asset

The owner named the companion **Columbina** on 2026-12-11. The model is a stylized **European robin**; a real *Columbina* is a small, slender dove, brown to gray. It was neither recolored nor replaced: the owner approved it as it is.

The model is CC BY-NC-SA 4.0: no commercial use, and the adapted file keeps the license ([LICENSE.md](../../../../public/models/companion/LICENSE.md)). The owner approved its use in this portfolio on 2026-12-10.

## The downloaded FBX

| | |
| --- | --- |
| Mesh | One, 2,632 vertices, 5,062 triangles; one UV map |
| Material | One, Lambert, with a 2048 px color texture, also embedded in the FBX |
| Rig | 42 bones: head, beak, eyes, spine, tail, legs. Up to 5 influences per vertex on 23 vertices; the GLB keeps 4 |
| Animation | One clip, 5 s: a hop, then looking around while opening the beak |
| Axes and size | Y up, faces +Z, 3.8 cm long |

[`build_bird.py`](../../../../assets/blender/companion/build_bird.py) turns it into `bird.glb`. Two runs gave the same SHA-256.

## In the scene

- **Place:** on the Tanabata branch, past the last paper, turned toward the visitor and the conversation. It covers no paper.
- **Motion:** each time the visitor comes to her, she turns her head to them and looks around once (6 s), then keeps still. The hop is left out. With reduced motion she is already facing the visitor and never moves.
- **Loading:** the download starts once the environment and the character have arrived. Without the bird, or without the branch, the rest works.
- **Destination:** the camera continues from `#wishes` to a close-up at `#companion`.

## The control

A button beside Columbina, with a link in the navigation, opens the conversation: a search over written notes ([ADR](../../../implementation/ADR-0001-companion-runtime.md)), downloaded when it opens. Without JavaScript, the case-study links remain available; without WebGL the control is an ordinary section below the projects. The credit is always visible under About.

## Cost

| | Previous reviewed scene | Current close-up |
| --- | ---: | ---: |
| `bird.glb` | 247,060 bytes | 416,036 bytes |
| Draw calls at `#companion`, desktop / phone | 44 / 28 | 36 / 23 |
| Triangles at `#companion`, desktop | 451,252 | 478,416 |
| Triangles at `#companion`, phone | 140,104 | 169,940 |

## Limitations

- One machine, one browser (Chromium, headless). No real phone, Firefox, Safari or screen reader; frame rate and slow-network loading were not measured.
- The bird casts no shadow. The scene's tone mapping makes its colors a little more saturated than in the original.
- At 1440x900, 1920x1080, 390x844, 360x640 and 844x390, the closed card, open panel and answered panel were measured against Columbina's rendered bounds; none overlap. These are Chromium measurements, not real-device or screen-reader tests.
