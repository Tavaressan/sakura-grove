# M06-26: the project's logo on the back of its Tanabata paper (#202)

Each paper now carries its project on its back, the side it turns to the visitor when revealed (pointer, focus, or the first tap on a phone). The front, the turn and the paper's interaction are unchanged.

- **Vetor, Caféy, UP Barber, Gisele Tavares:** the `logo` of the project (#199), centred under the band, as wide as 80% of the paper allows, at its own aspect. Vetor's and Gisele's square badges stay square.
- **Delphos** has no logo: its name in the display face (Cormorant Garamond 600), in the card's ink (`--bark`), running down the paper and reading from the top. Set across the paper, its type would be about 10 px on a phone; running down it, about 27 px.

![Each paper turned, desktop](turned-close-1440x900.png)
![Each paper turned, 390×844](turned-close-390x844.png)
![Each paper turned, 360×640](turned-close-360x640.png)

The full screens are in [turned/](turned/) (`<slug>-<screen>.jpg`, the paper revealed by a mouse on desktop and by a tap on the phones, with reduced motion so the turn is complete). The turn itself: [paper-turn-1440x900.gif](paper-turn-1440x900.gif) (hover, then the pointer leaves) and [paper-tap-390x844.gif](paper-tap-390x844.gif) (the first tap).

## Size at the revealed framing

| Screen | Paper on screen (CSS px) | Printed width | Delphos, type size |
|---|---|---|---|
| 1440×900 | 96–98 × 345–353 | ~78 px | ~62 px |
| 390×844 | ~43 × 152–156 | ~34 px | ~27 px |
| 360×640 | ~40 × 140–144 | ~32 px | ~26 px |

The paper's width is its height × 0.075 / 0.27. On the phones the link over it is 44 px wide (its minimum), slightly wider than the paper.

## How, and what it costs

**A texture set at runtime**, printed in the paper's own material (`scene/paperBacks.ts`):

- When the camera first arrives at the papers (the same `hasArrived("wishes")` the card waits for), each back is drawn once into a 128×435 canvas: the logo file, or the name in the site's face (`document.fonts`). Each canvas becomes a `CanvasTexture` (sRGB, premultiplied alpha, mipmaps).
- Each paper gets a clone of the paper material with a small `onBeforeCompile`: on the back faces only, inside the printed area, the texture replaces the paper's color **before the light**. The ink takes the paper's tint, light, haze and faint glow, and has no glow of its own. Coordinates come from the sheet's own vertices, so the print follows the curl of the paper. The clones share one shader program.
- **No new mesh and no new draw call.** Calls and triangles at `#wishes` are the same before and after: 49 calls / 1,550,600 triangles on desktop, 34 / 778,587 on the phone.
- **Requests:** the four logo files (15,186 bytes: Caféy 8,347, UP Barber 4,244, Vetor 1,660, Gisele 935), the same files the project pages show. None is requested before the papers are on screen: loaded at the top of the page and held there, no `/projects/` request. Scrolled to the papers, the four come right after arrival ([network.json](method/network.json)). Delphos needs none: the face is already the site's.
- **Bytes:** JavaScript +2,368 B (+916 B gzipped), the home page's HTML +298 B (+95 B gzipped, the logos' paths and sizes). `tanabata.glb` is unchanged, so `build_tanabata.py` was not rerun (only its comments changed).
- **GPU memory:** five 128×435 RGBA textures with mipmaps, about 1.5 MB.
- **GPU time at `#wishes`**, ms per frame, timer queries, the view held with Vetor's paper revealed, reduced motion on; two loads per case, four windows of 2.5 s each, median and range of the eight windows ([gpu.json](method/gpu.json)):

| | Before | After |
|---|---|---|
| 1440×900 | 3.44 (3.29–3.46) | 3.39 (3.31–3.67) |
| 390×844 @2× | 2.26 (2.20–2.42) | 2.30 (2.24–2.40) |

The difference is inside the spread between loads: nothing measurable on this GPU.

The other two ways the issue names were weighed. A texture atlas would be the same thing in one texture, with cell offsets and bleeding to handle, for five small binds saved. A decal in `build_tanabata.py` would need the logos and the face in Blender, a rebuild of the GLB, and the logos' bytes before the scene is ready.

## Without WebGL

Nothing changes: with WebGL disabled the page is the list of links, pixel for pixel the same as before (same md5 at 1440×900 and 390×844), and no logo is requested ([network.json](method/network.json)).

## Decision replaced

"No logos on the paper" is gone from `src/content/projects/tanzaku.ts`, `docs/design/DESIGN_SYSTEM.md` (§5, Tanabata) and `docs/design/PROJECT_CONTENT.md` (§5). Technology logos stay off the paper, and the sky keeps names only (D14).

## Tests

- `src/content/projects/tanzaku.test.ts`: the back is each project's logo at its own size, and Delphos's is its name.
- `src/components/experience/scene/paperBacks.test.ts`: a mark fits the area centred and at its aspect (square, tall, wide), the area lies under the band, and a texture cell has the area's shape.
- No existing test changed. None asserted "no logos" on the papers.

## Method

Static builds of `main` (`8b6bb94`, `/before/`) and of this branch (`/after/`), served locally. Headless Brave (Chromium 159) with Vulkan ANGLE on an integrated AMD GPU, driven by raw CDP with [cap.mjs](method/cap.mjs). Desktop 1440×900 at 1×; phones 390×844 and 360×640 at 2× with touch. Every capture waited for `.scene-stage[data-ready="true"]` with the tab visible, and checked that the intended paper was the revealed one (`.wish[data-revealed]`). The close-ups' md5s all differ.

## Not verified

- A real phone, other GPUs, Safari and Firefox (AVIF decoding in `Image.decode()` is assumed where the project pages already show these AVIFs).
- Night and dawn: the papers are seen at `#wishes` by day. The print takes the scene's light whatever it is, but it was not captured at other times.
- The dark badges (Vetor's navy, Gisele's black) come out a warm grey: they are multiplied into the paper and then lit and hazed with it. This is "lit like the paper". A darker ink would need the print kept out of the haze or the glow, which the issue did not ask for.
