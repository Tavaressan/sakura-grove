# The companion: the bird on the branch

Issue [#43](https://github.com/Tavaressan/sakura-grove/issues/43). Reviewed on 2026-12-10. Its panel became a conversation in [#45](https://github.com/Tavaressan/sakura-grove/issues/45).

| View | Capture |
| --- | --- |
| The downloaded model | [model-original.jpg](./model-original.jpg) |
| Wishes, 1440x900 | [wishes-desktop.jpg](./wishes-desktop.jpg) |
| Panel open, 390x844 | [panel-mobile.jpg](./panel-mobile.jpg) |

## Decided by the owner

1. **License.** The model is CC BY-NC-SA 4.0: no commercial use, and the adapted file keeps the license ([LICENSE.md](../../../../public/models/companion/LICENSE.md)). The owner approved its use in this portfolio on 2026-12-10.
2. **It is not a rolinha.** The model is a stylized **European robin**: round body, orange face and breast, white belly. A *Columbina* is a small, slender dove, brown to gray, with no orange breast. It was neither recolored nor replaced. The owner approved the model as it is; the site calls it "the rolinha".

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

- **Place:** on the Tanabata branch, between the second and third papers, turned toward the character. It covers no paper. About 55 px tall on desktop, 35 on the phone.
- **Motion:** it looks around once (6 s) each time the visitor reaches the Wishes, then keeps still. The hop is left out. With reduced motion it never moves.
- **Loading:** the download starts once the environment and the character have arrived. Without the bird, or without the branch, the rest works.
- **Opening:** not in view at 1440x900 or 390x844. It is at 1920x950 and 2160x900, so `hero-wide.avif` (#35) lacks it.

## The control

A button at the bottom of the Wishes view, with a link in the navigation, opens the conversation: a search over written notes ([ADR](../../../implementation/ADR-0001-companion-runtime.md)), downloaded when it opens. Without JavaScript it opens too, with links to the case studies instead of the search. Without WebGL the button is in an ordinary section below the projects. The credit is always visible under About.

## Cost

| | Without the bird | With it |
| --- | --- | --- |
| Download | | +247,060 bytes (128 KB gzipped) |
| Draw calls at `wishes`, desktop / phone | 43 / 27 | 44 / 28 |
| Triangles at `wishes`, desktop | 446,190 | 451,252 |
| Triangles at `wishes`, phone | 135,042 | 140,104 |

## Limitations

- One machine, one browser (Chromium, headless). No real phone, Firefox, Safari or screen reader; frame rate and slow-network loading were not measured.
- The bird casts no shadow. The scene's tone mapping makes its colors a little more saturated than in the original.
- The open panel covers no paper at 1440x900, 1024x768, on a phone held sideways, or, until there is an answer, at 390x844. It does on smaller phones, with an answer on any phone, and part of one at 200% zoom. Pressing outside closes it.
