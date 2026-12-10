# M02.5 review: scene integration and framing

Issue [#24](https://github.com/Tavaressan/sakura-grove/issues/24). Reference IDs are those of the [reference matrix](../../../references/reference-matrix.md). The photographs are private: every capture shows only the models.

**Framing approved by the owner** on 2026-12-09, with the character in three-quarter view in the hero. The self-assessment below predates the approval.

## What changed

- The environment model replaces the M01 ground, trees and sakura. It loads in the existing client-side scene, with its own error boundary.
- **The character now stands turned 34 degrees toward the sakura.** The hero shows him in three-quarter view; from his right side, the tree is behind him. This is what lets one low branch meet his finger in the profile view without crossing his face in the hero.
- In the generator, the low branch ends above the raised finger, the crown of the rise is level where he lies, and the ground mesh is coarser (4,594 fewer triangles). Two runs gave the same SHA-256.
- `LookAtSakura` starts when the profile becomes the nearest waypoint, and `Idle` returns on the way back. `Walk` is never triggered: the character does not travel.
- The scene fades in after both models have loaded or failed; until then the CSS background stays.
- Afternoon light comes from over the hero camera's shoulder. Desktop has one shadow map.

## Captures

Static export under `/sakura-grove`, Chromium headless on a real GPU (integrated AMD, Vulkan).

| View | Files |
| --- | --- |
| Desktop, 1440x900 | [hero](./hero-desktop.jpg), [grove](./grove-desktop.jpg), [profile](./profile-desktop.jpg) |
| Tablet, 820x1180 | [hero](./hero-tablet.jpg) |
| Phone | [hero](./hero-mobile.jpg) and [profile](./profile-mobile.jpg) at 390x844, [hero](./hero-mobile-small.jpg) at 375x667 |
| Reduced motion | [profile](./reduced-motion-profile.jpg) |
| Fallbacks | [no WebGL](./no-webgl.jpg), [environment missing (404)](./environment-missing.jpg) |
| Lying pose | [desktop](./lying-desktop.jpg), [phone](./lying-mobile.jpg), [ground contact, close](./lying-contact.jpg) |

The lying captures come from a temporary build, with the page text hidden. Nothing in the site shows that view yet.

## Cost per frame

Triangles and draw calls were counted on the WebGL calls themselves, shadow pass included.

| | Desktop | Mobile profile |
| --- | --- | --- |
| Triangles, hero | 444,700 | **135,258** |
| of which: environment / character / shadow pass | 320,028 / 44,092 / 80,580 | 91,166 / 44,092 / 0 |
| Draw calls, hero | 38 | 23 |
| Environment model | 1,543,460 bytes | same |

The mobile target was about 120,000 triangles. The rest is close to its floor: the character is a third of the frame, and ground, sky, water and trunks, which cannot be thinned, are about half of the environment. Going lower needs a lighter character for phones, or a visibly emptier shore.

Frames were steady at 60 per second on this desktop GPU, in both profiles. **No phone was measured.**

Two departures from the [environment notes](../environment/README.md): `Sakura_Grove_Wood` is hidden on mobile together with its blossoms (thinning it would leave blossom floating; hiding both does not), and `fog = false` is set on the sky and hills.

## Acceptance criteria, self-assessed

| Criterion | State | Evidence or limit |
| --- | --- | --- |
| Character and environment render in the R3F scene | Met | All captures |
| Placeholders removed | Met | `Ground`, `Trees` and `Sakura` deleted; the mannequin left in #20 |
| Copy and navigation clear of the character, readable | Met | No overlap at the four sizes. Contrast below |
| Profile includes character and sakura | Met | He fills 60% of the height, under the tree. The crown is cut at the top |
| Lying pose reads, hat beside him | Met | Level ground under the whole body, no visible gap. Grass blades cross the hat and the hand up close |
| One writer of the camera | Met | `JourneyCamera` is unchanged |
| No WebGL and reduced motion work | Met | Table below |

**C-04 (blossom side):** resolved, with the blossom just above the raised finger. **C-07 (rise over the lake):** composed as the owner decided.

Contrast of the text color against the worst pixel behind each line, in eight views: at least 5.5:1, except the 88 px hero name at 3.5:1 (its 99th percentile is 5.0). WCAG AA asks for 4.5 and, for large text, 3.

| Test | Result |
| --- | --- |
| Reduced motion: two frames 1.5 s apart, desktop profile and phone hero | Identical pixels |
| Stage scrolled off screen | No frames |
| No WebGL | Static background, text and links; one-screen track |
| Environment answers 404 | Character, text and links remain, on the plain gradient |
| Character model blocked | Scene, text and links remain |
| Opening `#profile` directly; focusing that destination | Lands on the profile view; the name chip shows |
| StrictMode (development server), mobile profile | Instance counts right, so thinning is not applied twice |
| Horizontal overflow at the four sizes | None |
| Animator: `LyingDown` interrupted, then faded out | The rewound clip stays at 0 for the whole fade (fixed here) |

## Lying pose, for the later chapter

World units. The spot is `Marker_LyingPose`, which is now the middle of the level ground.

| | Value |
| --- | --- |
| Character position | (10.5, 2.22, -7.09): half a meter lakeward of the marker, because he lies backward |
| Character rotation, Y | -2.945 rad: feet to the lake |
| Camera position / target | (9.9, 3.2, -3.3) / (10.5, 2.8, -7.2) |
| Field of view | 36 degrees; at least 36 horizontal on portrait screens |

The shadow map covers only the area around the standing character, so that chapter must move or enlarge it. Further left, the small sakura at (7.6, -4.4) blocks the camera.

## Weak points

- The character looks past the visitor in the hero, toward the tree: warm, but less direct than a frontal view.
- The level crown makes the rise look like a small mesa in the profile and grove views.
- Phones: the far shore is sparse, the blossom thin, and without shadows he is lightly grounded.
- On the phone hero, only the trunk and low branches of the sakura fit.
- Branches pass behind his head in the profile view, so the hat does not stand out cleanly.
- The scrims that keep the text readable darken the top of the sky and the lower left corner.
- With the environment missing, he stands on a bare gradient.
- Small pale slivers show where branches join (open tube ends).
- The "About" text still calls this milestone M01.
