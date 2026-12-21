# An anime-style look for the character

Issue [#109](https://github.com/Tavaressan/sakura-grove/issues/109), decision D15 of the [M05 blueprint](../blueprints/m05-horizon.md). Investigated on 2026-12-21 against `main` at `25bbc01e473f5ab1e6afe7fffac3571a3c7ba286`. It is separate from the M05 sign-off: nothing in `src/`, the scene or the published models changed.

**Recommendation:** take the livelier `Idle` first, on its own. Leave the cel look and the anime face for the owner to decide after the phone check. Both work and cost almost nothing to run, but no view of the journey shows his face, and the outline makes him the only drawn thing in the grove.

**Pending:** the owner's check on the real phone ([steps](#phone-check-for-the-owner)). Everything here was seen on a desktop computer; phones were emulated.

## Question

Can the current procedural character get an original anime-style look (cel shading, outline, face and eyes, a livelier idle), what does it cost, and does it sit well in a grove that is not cel shaded? The likeness is the owner's own: brown jacket, straw hat, straight dark brows, brown eyes, short faded sides. No model, texture or shader comes from a game or another character.

## Options evaluated

| | What changes | For | Against |
|---|---|---|---|
| **Livelier `Idle`** | The clip only | Visible in the opening, which shows him from behind; +4,223 B gzip; no new look to match | More movement beside the opening text |
| **B. Cel shading** | Material | Closest to the grove; fewer draw calls than today | Flat in the opening: the light comes from behind the camera, so the shadow step hardly shows |
| **C. Cel + outline** | B and a line | Clearest drawn look; he stands out | The only outlined thing in the scene: he looks pasted on (opinion) |
| **D. C + anime face** | C and a new face, fringe and eyes that turn | The full look; the best result up close | In the journey only the fringe and the lighter skin show |

Boards: [desktop, cropped](anime-character-spike/coherence-desktop.jpg), [desktop, whole frame, A and D](anime-character-spike/coherence-full.jpg), [phone](anime-character-spike/coherence-phone.jpg). They cover the opening, the profile, Katawaredoki and the night, with the page's text hidden.

## Evidence

### Shading and outline

Board: [shading](anime-character-spike/shading.jpg).

- **Material:** three.js's own `MeshToonMaterial`, with a three-step gradient. It keeps the vertex colors, the haze and the shadows. As it ships, the sky light still adds a smooth gradient; a one-line shader change makes that light flat, which is the "cel" of every other board.
- **Outline:** a second copy of the mesh drawn from its back faces, pushed out along the normals. The line is up to 1.5 px wide at 900 px of height, and never more than 4.5 mm on him. At the journey's distances that cap rules: about 1.1 to 1.3 px standing on the desktop, and about 0.5 to 0.6 px on the phone.
- **The grove's light:** the cel material makes him lighter everywhere. Mean lightness (L*, 0 to 100) over the pixels it changes:

| Desktop | Today | B | C | D | Around him |
|---|---:|---:|---:|---:|---:|
| Opening | 36.1 | 44.5 | 42.8 | 43.5 | 58.0 |
| Profile | 41.0 | 48.5 | 45.6 | 45.8 | 57.7 |
| Katawaredoki | 27.8 | 32.9 | 30.5 | 30.8 | 51.1 |
| Constellations | 11.4 | 15.9 | 14.6 | 14.9 | 14.7 |

- **Haze:** it starts 30 m away in these views and he is about 5 m away, so it does not reach him.
- **Night of #99:** the four looks are hard to tell apart. His outline disappears against his dark suit. He gets lighter, up to the lightness of what is around him, so he stands out by lightness slightly less than today. On the phone his values are within 0.7 of these.

### Face and eyes

Boards: [face](anime-character-spike/face.jpg), [eyes](anime-character-spike/eyes.jpg).

- **It needs no texture.** Geometry and vertex colors are enough: larger eyes with a brown gradient, a pupil and two glints, heavy lashes, a small nose, a line for a mouth, a narrower jaw and a fringe under the hat. It adds 1,164 triangles. The face also gets the normals of a plain oval, so the cel shadow falls in one shape.
- **Blink: yes, with the current rig.** The existing lid bones do it.
- **Turning the eyes: not with the current rig.** The iris is cut to the shape of the lids when it is built, and follows the head. It took two new bones (`LeftEye`, `RightEye`), a whole iris, and a band of skin around the eye that hides what passes the lids. White, iris and lid sit on spheres with one center, so they slide without crossing. The lid joints moved to that center.
- **The journey never shows it.** Angle from his front, and size on screen:

| View | Camera, from his front | Head, desktop / phone | Eye opening, desktop / phone |
|---|---:|---:|---:|
| Opening | 159° | 57 / 26 px | hidden |
| Grove | 131° | 48 / 26 px | hidden |
| Profile | 102° / 109° | 68 / 35 px | about 6 / 3 px, edge on |
| Katawaredoki | lying, from behind | 59 / 23 px | hidden or edge on |
| Constellations | lying, from behind | 36 / 17 px | hidden or edge on |

Sizes are in CSS pixels at 1440x900 and 390x844. The lying ones are approximate. The close-ups on the boards use a camera that exists only in the patch.

### Idle

Boards: [frames](anime-character-spike/idle.jpg), [video](anime-character-spike/idle.mp4) (opening today, opening livelier, front today, front livelier with the anime look).

It has the same 10 s, 24 fps and export settings. It breathes deeper, moves the weight to the other leg and back, and looks left and right: eyes first, then head, then trunk. The feet stay planted and the loop closes with no jump.

| | Today | Livelier |
|---|---:|---:|
| Hips, side to side | 19 mm | 53 mm |
| Head, side to side | 27 mm | 45 mm |
| Head turn | -1° to 11° | -21° to 19° |
| Eye turn (anime face only) | none | -7° to 7° |

With reduced motion he holds the first pose, as today.

### Cost

**Model.** Same optimizer as the published one. All have 6 parts and no textures.

| Published GLB | Raw | gzip -9 | Triangles | Bones |
|---|---:|---:|---:|---:|
| Today | 492,652 | 318,935 | 45,828 | 55 |
| Livelier idle | 499,096 | 323,158 | 45,828 | 55 |
| Anime face | 498,784 | 321,938 | 46,992 | 57 |
| Both | 506,192 | 326,574 | 46,992 | 57 |

The page's JavaScript grows by 7,433 B (2,294 B gzip), evaluation switches included.

**Drawing.** Whole scene, draw calls / triangles per frame. "D" includes the livelier idle.

| View | Today | B | C | D |
|---|---:|---:|---:|---:|
| Opening, desktop | 48 / 1,120,504 | 40 / same | 42 / 1,166,332 | 42 / 1,169,824 |
| Profile, desktop | 42 / 1,109,268 | 34 / same | 36 / 1,155,096 | 36 / 1,158,588 |
| Katawaredoki, desktop | 33 / 746,661 | 26 / same | 28 / 792,489 | 28 / 795,981 |
| Constellations, desktop | 76 / 766,487 | 69 / same | 71 / 812,315 | 71 / 815,807 |
| Opening, phone | 33 / 513,814 | 29 / same | 31 / 559,642 | 31 / 561,970 |
| Profile, phone | 27 / 481,035 | 23 / same | 25 / 526,863 | 25 / 529,191 |
| Katawaredoki, phone | 21 / 120,255 | 17 / same | 19 / 166,083 | 19 / 168,411 |
| Constellations, phone | 64 / 120,321 | 60 / same | 62 / 166,149 | 62 / 168,477 |

- **Fewer draw calls:** the cel material has no roughness, so his six parts merge into two. The outline draws him a second time: 4% more triangles in the desktop opening, but 38% more at Katawaredoki on the phone profile.
- **GPU time: no difference found.** Medians were 4.0 to 4.3 ms in the desktop opening and 2.4 to 2.6 ms in the phone one, for every look. Differences between looks (up to 0.3 ms) are no larger than those between runs of one look.
- **Loading:** preparing the outline took 27 to 51 ms of the main thread at load on this computer, and a phone will likely take longer. A production version should store those normals in the GLB, which adds bytes not measured here.

### What a production version would still need

- New opening stills (`src/app/stills`) for B, C or D: they show today's character, and the page swaps them for the live scene.
- For the outline: clean up the double line on the trousers in the profile, and tune its width on the phone.
- A rebase on M05, as D15 accepts.

## Recommendation

1. **Take the livelier `Idle`.** It is the only part visible in the opening without changing the style, and it depends on nothing else.
2. **Do not take the outline into today's grove.** This is a judgment from the boards, not a measurement. If the owner wants a drawn feel now, B fits best.
3. **Take the anime face only together with a view that shows it**, such as a closer one from his front. That is a change to the journey, to be decided apart. If it is taken, D is the look to take: the face reads better with the line.

What would change this: the owner likes C or D on the phone, or wants the grove to move toward the same style.

## Phone check, for the owner

One build holds every look, chosen in the address. From a spare worktree at the commit above, with `npm ci` done:

```bash
git apply docs/investigations/anime-character-spike/prototype.patch
bash docs/investigations/anime-character-spike/build_looks.sh   # needs Blender 5.3; about 30 s
npm run build
python3 -m http.server 3109 -d out
```

On the phone, on the same network, open `http://<computer's address>:3109/` with:

| Address ends with | Look |
|---|---|
| `/` | A. Today |
| `/?look=idle` | Today, with the livelier idle |
| `/?look=toon` | B |
| `/?look=toon,outline` | C |
| `/?look=toon,outline,face,idle` | D, with the livelier idle |
| `/?look=toon,outline,face,idle&view=face` | D up close (`view=body` for all of him) |

1. In the opening, wait 10 s per look. Is the livelier idle better, or does it distract from the text?
2. Scroll to the profile, Katawaredoki and the constellations in B, C and D. Does he belong in the grove?
3. Open the last address. Is the likeness yours, and would you want a view that shows it?
4. Does scrolling feel as smooth as today, and does it open as fast?

If the page does not open, the computer's firewall may be blocking port 3109.

## Method and limits

- Headless Brave (Chromium 159) with Vulkan on an integrated AMD GPU. Desktop is 1440x900. The phone is 390x844 at 2x with touch, which selects the mobile profile; its GPU times are this computer's, not a phone's.
- Stills used reduced motion, so only the character differs. Between today and B, every pixel that changed lies inside the box around him.
- Costs are medians of 3 runs of 2.5 s per look and view, with GPU timer queries. Other work ran on the computer at the same time.
- Rebuilding today's model from its script gave a file identical to the one in the repository. The patch and `build_looks.sh` were rerun from a clean tree and gave the same models, and `npm run validate` passed with the patch applied.
- Scripts: [capture.mjs](anime-character-spike/capture.mjs) and [measure.mjs](anime-character-spike/measure.mjs). Models are not included, since the patch rebuilds them.
- Not tested: a real phone, other GPUs, Safari and Firefox.
