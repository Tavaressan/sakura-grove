# Tanabata branch and close-up

Issues [#41](https://github.com/Tavaressan/sakura-grove/issues/41) and [#61](https://github.com/Tavaressan/sakura-grove/issues/61). Reviewed on 2026-12-11. The owner chose 7.5 × 27 cm sheets and a close-up at `#wishes`.

**Moved on 2026-12-21** ([#106](https://github.com/Tavaressan/sakura-grove/issues/106)): the branch now grows from another limb of the tree. Its place, the cameras and the captures are in the [M05.3 review](../../m05-3/REVIEW.md); the location on this page is the earlier one.

| View | Capture |
| --- | --- |
| Wishes, 1440x900 | [wishes-desktop.jpg](./wishes-desktop.jpg) |
| Wishes, 390x844 | [wishes-mobile.jpg](./wishes-mobile.jpg) |
| Opening, 1440x900: the branch from afar | [arrival-desktop.jpg](./arrival-desktop.jpg) |

## Location

A low limb of the hero sakura grows from its right trunk out toward the lake and ends at about (6.5, 2.2, -5.4). The papers hang between 1.8 and 2.2 m above the ground, within reach of a person.

- **Camera:** from the profile the camera goes past the character and under the sakura to `#wishes`, about a meter from the papers, and on along the branch to Columbina at `#companion`. `JourneyCamera` is still the only writer of the camera. The journey is longer (660svh instead of 520svh), so the earlier views keep their scroll distances.
- **Character:** he looks at the blossom on the other side of the trunk. The papers are out of the profile frame and never in front of him.
- **Background:** the lake and the far shore, in a haze that comes closer near the branch, so that the papers and the bird stand out (`Haze.tsx`).
- **Opening:** the branch is far behind the trunk; the papers come into view after the profile.

## Papers

One per project in `src/content/projects`, left to right in that order. The branch has six, as many as `MAX_PROJECTS`; the scene hides the rest. Each is a node (`Tanzaku_1`...) that pivots where its cord leaves the branch and carries its project in `userData.slug`. They are blank.

Each sheet is 7.5 × 27 cm in the model. At `#wishes` it is about 44x154 CSS px on a phone (390x844).

**Wind:** each paper swings up to 2.6 degrees and turns up to 7 around its cord. The pose depends only on the time and the paper. With reduced motion they hang still, also when the preference changes while the page is open.

## Cost

| | Previous reviewed scene | Current close-up |
| --- | ---: | ---: |
| `tanabata.glb` | 67,736 bytes | 355,832 bytes |
| Draw calls at `#wishes`, desktop / phone | 43 / 27 | 36 / 23 |
| Triangles at `#wishes`, desktop | 446,190 | 478,416 |
| Triangles at `#wishes`, phone | 135,042 | 169,940 |

The current counts include the bird; the phone now draws all of the blossoms. They are medians of rendered WebGL frames in Chromium at 1440x900 and 390x844; the previous values are the 2026-12-10 review. The scene does not wait for the model: if it is missing, everything else works.

## Source and license

All original: [`build_tanabata.py`](../../../../assets/blender/environment/build_tanabata.py) generates the model from code with a fixed seed. No external asset. Two runs gave the same SHA-256.

## Limitations

- One machine, one browser (Chromium, headless). No real phone, Firefox or Safari; frame rate was not measured.
- The branch and the papers cast no shadow.
