# M06-26: the project's logo on the back of its Tanabata paper (#202)

Each paper now carries its project on its back, the side it turns to the visitor when revealed (pointer, focus, or the first tap on a phone). The front, the turn and the paper's interaction are unchanged.

- **Vetor, Caféy, UP Barber, Gisele Tavares:** the `logo` of the project (#199), centred under the band, as wide as 80% of the paper allows, at its own aspect. Vetor's and Gisele's square badges stay square.
- **Delphos** had no logo (since 2026-12-26 it has one, printed like the others; what follows is what a project without one gets): its name in the display face (Cormorant Garamond 600), in the card's ink (`--bark`), running down the paper and reading from the top. Set across the paper, its type would be about 10 px on a phone; running down it, about 27 px.
- **Faithful brand colors** (the owner's choice, 2026-12-24): the ink is kept out of the haze, the tone mapping and the paper's glow, and takes from the light only its diffuse shade. Vetor's navy and Gisele's black look as they do in their files, and no ink lights up by itself.
- **Rounded badges** (the owner's request, 2026-12-24): a logo whose file has an opaque background gets corners rounded by 20% of its width and height, both on the paper and at the top of its project page. The data says so (`opaqueBackground: true` in the `logo` of Vetor and Gisele), not the slug. Caféy and UP Barber are transparent and stay as they are.

![Each paper turned, desktop](turned-close-1440x900.png)
![Each paper turned, 390×844](turned-close-390x844.png)
![Each paper turned, 360×640](turned-close-360x640.png)

The full screens are in [turned/](turned/) (`<slug>-<screen>.jpg`, the paper revealed by a mouse on desktop and by a tap on the phones, with reduced motion so the turn is complete). The turn itself: [paper-turn-1440x900.gif](paper-turn-1440x900.gif) (hover, then the pointer leaves) and [paper-tap-390x844.gif](paper-tap-390x844.gif) (the first tap, on Gisele's paper).

## Size at the revealed framing

| Screen | Paper on screen (CSS px) | Printed width | Delphos, type size |
|---|---|---|---|
| 1440×900 | 96–98 × 345–353 | ~78 px | ~62 px |
| 390×844 | ~43 × 152–156 | ~34 px | ~27 px |
| 360×640 | ~40 × 140–144 | ~32 px | ~26 px |

The paper's width is its height × 0.075 / 0.27. On the phones the link over it is 44 px wide (its minimum), slightly wider than the paper.

## Color: the ink against its file

How it is drawn: the paper is lit, hazed and tone-mapped as before. Then, on the printed area of the back faces, the ink replaces the result: the file's color × the shade, where the shade is the paper's diffuse light (direct and ambient) over its albedo, as luminance, clamped to 0–1. The ink never gets brighter than its file, and its colors come only from the file. Neither the paper's glow (its emission) nor the haze reaches it.

**By day at `#wishes`**: the ink's median color in the capture against the file's reference color. The reference is the file's most frequent opaque color: the badge's background for Vetor and Gisele, the stroke for Caféy and UP Barber, and `--bark` for Delphos. Values are the mean difference per channel, 0–255 ([measure.py](method/measure.py), [color.json](method/color.json)):

| Back | Reference | 1440×900 | 390×844 | 360×640 |
|---|---|---|---|---|
| Vetor (navy) | 6, 18, 42 | 0.3 (ink 6, 18, 41) | 0.3 (ink 6, 18, 41) | 0.0 (ink 6, 18, 42) |
| Gisele (black) | 0, 0, 0 | 0.0 (ink 0, 0, 0) | 0.0 (ink 0, 0, 0) | 0.0 (ink 0, 0, 0) |
| Caféy (orange) | 209, 120, 77 | 4.0 (ink 201, 120, 81) | 5.0 (ink 201, 121, 83) | 5.7 (ink 201, 122, 84) |
| UP Barber (gold) | 255, 228, 28 | 17.3 (ink 240, 193, 26) | 17.7 (ink 240, 193, 25) | 17.2 (ink 240, 194, 26) |
| Delphos (`--bark`) | 41, 39, 35 | 2.0 (ink 43, 41, 37) | 4.0 (ink 45, 43, 39) | 3.0 (ink 44, 42, 38) |

UP Barber's gold is a gradient (from 156, 98, 0 to 255, 255, 76). Its most frequent color is the bright end, which the median of the whole stroke does not reach. Against the file's own median (253, 208, 18), the ink differs by about 12. Delphos's thin strokes blend into the paper at their edges, which lifts its median a little.

**At the golden hour, at night and at dawn** the ink does not light up: it is darker than its file (by day, Delphos's 1.05 is the blending of its edges noted above). The captures use the same pixels as by day (camera and paper held still), with the light of another point of the journey ([time-probe.patch](method/time-probe.patch), a build for measuring only). Values are the luminance of the ink over that of its file (1 = the file; Gisele's black stays 0, 0, 0 at all four times):

| Back | Day | Golden hour | Night | Dawn |
|---|---|---|---|---|
| Vetor | 1.0 | 0.23 | 0.19 | 0.52 |
| Caféy | 0.99 | 0.45 | 0.44 | 0.7 |
| UP Barber | 0.87 | 0.41 | 0.39 | 0.62 |
| Delphos | 1.05 | 0.34 | 0.33 | 0.64 |

![The backs by day, at the golden hour, at night and at dawn, 1440×900](times-close-1440x900.jpg)

## Rounded badges

On the paper, the canvas cuts the drawn logo with a rounded rectangle (`destination-in`, so the edge is antialiased), with radii of 20% of the logo's width and height (`BADGE_RADIUS`). On the project page, `.case-study-badge { border-radius: 20%; }` does the same. The top of the two pages:

| | 1440×900 | 390×844 |
|---|---|---|
| Vetor | ![](project-top/vetor-top-1440x900.jpg) | ![](project-top/vetor-top-390x844.jpg) |
| Gisele Tavares | ![](project-top/portfolio-gisele-top-1440x900.jpg) | ![](project-top/portfolio-gisele-top-390x844.jpg) |

## How, and what it costs

**A texture set at runtime**, printed in the paper's own material (`scene/paperBacks.ts`):

- When the camera first arrives at the papers (the same `hasArrived("wishes")` the card waits for), each back is drawn once into a 128×435 canvas: the logo file (with rounded corners if its background is opaque), or the name in the site's face (`document.fonts`). Each canvas becomes a `CanvasTexture` (sRGB, premultiplied alpha, mipmaps).
- Each paper gets a clone of the paper material with a small `onBeforeCompile` that prints the ink as described above. Coordinates come from the sheet's own vertices, so the print follows the curl of the paper. The clones share one shader program.
- **No new mesh and no new draw call.** Calls and triangles at `#wishes` are the same before and after: 49 calls / 1,600,984 triangles on desktop, 34 / 803,779 on the phone.
- **Requests:** the four logo files (15,186 bytes: Caféy 8,347, UP Barber 4,244, Vetor 1,660, Gisele 935), the same files the project pages show. None is requested before the papers are on screen: loaded at the top of the page and held there, no `/projects/` request. Scrolled to the papers, the four come right after arrival ([network.json](method/network.json)). Delphos needs none: the face is already the site's.
- **Bytes:** JavaScript +2,957 B (+1,105 B gzipped), the home page's HTML +404 B (+111 B gzipped, the logos' paths, sizes and badge flags), CSS +36 B. `tanabata.glb` is unchanged, so `build_tanabata.py` was not rerun (only its comments changed).
- **GPU memory:** five 128×435 RGBA textures with mipmaps, about 1.5 MB.
- **GPU time at `#wishes`**, ms per frame, timer queries, the view held with Vetor's paper revealed, reduced motion on; four windows of 2.5 s per load, median and range of all windows; on the phone, two more loads each, in alternating order, after the first two came out 0.1 ms apart ([gpu.json](method/gpu.json)):

| | Before | After |
|---|---|---|
| 1440×900 (2 loads each) | 3.37 (3.32–3.38) | 3.36 (3.34–3.41) |
| 390×844 @2× (4 loads each) | 2.13 (2.05–2.23) | 2.18 (2.11–2.26) |

On desktop there is no difference. On the phone the median is 0.05 ms higher (about 2%), inside the spread between loads: the first two loads differed by 0.1 ms, the next two, in the other order, by nothing. At most a few hundredths of a millisecond on this GPU.

The other two ways the issue names were weighed. A texture atlas would be the same thing in one texture, with cell offsets and bleeding to handle, for five small binds saved. A decal in `build_tanabata.py` would need the logos and the face in Blender, a rebuild of the GLB, and the logos' bytes before the scene is ready.

## Without WebGL

Nothing changes: with WebGL disabled the page is the list of links, pixel for pixel the same as before (same md5 at 1440×900 and 390×844), and no logo is requested ([network.json](method/network.json)).

## Decision replaced

"No logos on the paper" is gone from `src/content/projects/tanzaku.ts`, `docs/design/DESIGN_SYSTEM.md` (§5, Tanabata) and `docs/design/PROJECT_CONTENT.md` (§5). Technology logos stay off the paper, and the sky keeps names only (D14).

## Tests

- `src/content/projects/tanzaku.test.ts`: the back is each project's logo at its own size, with its badge flag, and Delphos's is its name.
- `src/components/experience/scene/paperBacks.test.ts`: a mark fits the area centred and at its aspect (square, tall, wide), the area lies under the band, and a texture cell has the area's shape.
- `src/components/case-study/badge.test.ts`: the logos with an opaque background are Vetor's and Gisele's, and the page rounds a logo from its data (no slug in the code), with the paper's radius.
- No existing test changed. None asserted "no logos" on the papers.

## Method

Static builds of `main` (`b5f8fad`, `/before/`), of this branch (`/after/`), and of this branch with [time-probe.patch](method/time-probe.patch) (`/probe/`, for the other times of day only), served locally. Headless Brave (Chromium 159) with Vulkan ANGLE on an integrated AMD GPU, driven by raw CDP with [cap.mjs](method/cap.mjs) and [pagetop.mjs](method/pagetop.mjs). Desktop 1440×900 at 1×; phones 390×844 and 360×640 at 2× with touch. Every capture waited for `.scene-stage[data-ready="true"]` with the tab visible, and checked that the intended paper was the revealed one (`.wish[data-revealed]`). The close-ups' md5s differ, except where they should match: the probe build by day gives the same pixels as the plain build.

## Not verified

- A real phone, other GPUs, Safari and Firefox (AVIF decoding in `Image.decode()` is assumed where the project pages already show these AVIFs).
- The papers at the golden hour, night and dawn are never seen that way on the site: the journey passes `#wishes` by day. They were checked with the probe build only.
