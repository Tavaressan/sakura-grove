# Tanabata branch and papers

Issue [#41](https://github.com/Tavaressan/sakura-grove/issues/41). Reviewed on 2026-12-10. Scenery only: the text, links and interaction are [#42](https://github.com/Tavaressan/sakura-grove/issues/42).

| View | Capture |
| --- | --- |
| Wishes, 1440x900 | [wishes-desktop.jpg](./wishes-desktop.jpg) |
| Wishes, 390x844 | [wishes-mobile.jpg](./wishes-mobile.jpg) |
| Opening, 1440x900: the branch from afar | [arrival-desktop.jpg](./arrival-desktop.jpg) |

## Location

A low limb of the hero sakura grows from its right trunk toward the visitor, and ends at about (6.8, 2.1, 0.3). The papers hang between 1.4 and 2 m above the ground, within reach of a person.

- **Camera:** a new waypoint, `wishes`, at the end of the journey. From the profile the camera turns right, away from the character, until it faces the limb. `JourneyCamera` is still the only writer of the camera. The journey is longer (520svh instead of 400svh), so the earlier views keep their scroll distances.
- **Character:** he looks at the blossom on the other side of the trunk. The papers are out of the profile frame and never in front of him.
- **Background:** the lake and the grassy rise, darker than the paper. Higher up, the papers were lost against the pale sky.
- **Opening:** the limb crosses the right edge at 1440x900, with one paper; wider windows show more. On a phone only the base of the limb is seen.

## Papers

One per project in `src/content/projects`, left to right in that order. The branch has six, as many as `MAX_PROJECTS`; the scene hides the rest. Each is a node (`Tanzaku_1`...) that pivots where its cord leaves the branch and carries its project in `userData.slug`. They are blank.

At the `wishes` waypoint a paper is about 60x170 CSS px on desktop and 38x105 on the phone.

**Wind:** each paper swings up to 2.6 degrees and turns up to 7 around its cord. The pose depends only on the time and the paper. With reduced motion they hang still, also when the preference changes while the page is open.

## Cost

| | Before | After |
| --- | --- | --- |
| Download | | +67,736 bytes (40 KB gzipped): `tanabata.glb` |
| Draw calls at `wishes`, desktop | 36 | 43 |
| Draw calls at `wishes`, phone | 20 | 27 |
| Triangles drawn at `wishes`, desktop | 441,313 | 446,190 |
| Triangles drawn at `wishes`, phone | 131,253 | 135,042 |

"Before" is the same camera without the model. No textures and no transparency; the phone draws 60% of the blossoms. The scene does not wait for the model: if it is missing, everything else works.

## Source and license

All original: [`build_tanabata.py`](../../../../assets/blender/environment/build_tanabata.py) generates the model from code with a fixed seed. No external asset. Two runs gave the same SHA-256.

## Limitations

- One machine, one browser (Chromium, headless). No real phone, Firefox or Safari; frame rate was not measured.
- The branch and the papers cast no shadow.
- The loading stills (#35) predate the branch.
