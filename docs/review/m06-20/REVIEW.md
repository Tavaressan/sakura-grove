# The right-hand tree, moved 4 m to the right

Issue [#191](https://github.com/Tavaressan/sakura-grove/issues/191), M06.1 (S2 of the [blueprint](../../blueprints/m06-finish.md)). It is the owner's pick of 2026-12-23 from [#175's samples](../m06-16/REVIEW.md). Built on `main` at `cd401d8`.

## What changed

- `assets/blender/environment/build_grove.py`: `OPEN_TREES[0]` is (19.2, −11.6) instead of (15.2, −11.6). The contact shade comes from the same list (`SHADE`), so it moved with the tree and the old one is gone.
- `assets/source-models/environment/grove-environment.glb` rebuilt (Blender 5.3.0) and `npm run models:optimize` run: only `public/models/environment/grove-environment.glb` changed in `public/`.
- The three opening stills in `src/app/stills/` redone (below).
- The comment in `src/components/experience/camera/horizonTravel.test.ts` and its `NEAR_TREES` entry still say (15.2, −11.6). I did not touch the test (rule: existing tests unchanged without the owner's approval). The entry is now stricter than needed, so the test passes; the owner may want it moved to 19.2.

## The GLB is otherwise the same

A rebuild of the unchanged script reproduces the committed source GLB byte for byte (cmp), so the build is deterministic. After the move, the build report has the same triangles per node (790,091 drawn, 72,454 unique, 25 draw calls, 2,716,436 B). A node-by-node diff of the source GLBs finds three nodes that differ and nothing else:

| Node | What differs |
|---|---|
| `Trees_Open_Wood` | 1 of 3 instances moved by exactly (+4.000, −0.149, 0.000) m (the ground is 0.149 m lower there) |
| `Trees_Near_Leaves` | 74 of 330 instances, the same move; the other 256 (including the overhang tree's) are identical |
| `Terrain_Ground` | positions and normals identical; 92 of 7,925 vertex colours differ, all in x 13.1 to 21.0, z −13.4 to −9.7 (the old shade cleared, the new one laid) |

Meshcheck (`../m05-9/method/meshcheck.py`, `INNER` 0.25, on the decoded published GLBs): exits 0 before and after, no flower cut ([meshcheck.json](meshcheck.json) is the after).

## Gzip bytes of `public/models/environment/grove-environment.glb`

| | bytes | `gzip -9` | `gzip` (default) |
|---|---:|---:|---:|
| Before | 1,211,720 | 851,911 | 852,543 |
| After | 1,211,692 | 851,889 | 852,522 |
| Change | −28 | **−22** | −21 |

## Measured as #175 did

Static build in headless Brave over CDP, with the scene ready and the tab visible. Method and scripts of [#175](../m06-16/REVIEW.md) ([capture.mjs](capture.mjs) with three more window sizes for the stills, `coverage.py`, `measure.ts`). The "tree hidden" frame is #175's `?tree=x,z,hide` (its patch, applied only to the measuring builds, not committed). A pixel counts as changed when a channel differs by more than 16 of 255.

**Control.** Today's frames with the tree hidden reproduce #175's counts exactly: 9, 6 and 9 star buttons and 3, 1 and 2 names covered at 1440×900, 390×844 and 360×640.

| Frame at `#constellations` | Star buttons covered | Names covered |
|---|---|---|
| 1440×900, before | 9 of 33 | 3 of 15 |
| 1440×900, **after** | **0** | **0** |
| 390×844, before | 6 of 33 | 1 of 10 |
| 390×844, **after** | **0** | **0** |
| 360×640, before | 9 of 33 | 2 of 7 |
| 360×640, **after** | **0** | **0** |

On both phones the tree is out of the frame (0 changed pixels against the tree hidden). On desktop it stays at the top-right corner (box x 1197 to 1424, y 0 to 180). The geometry check (`measure.ts` on the new GLB) agrees: 0 stars, 0 names on all three.

One thing the table does not say: at 1440×900 the tree's leaves are behind the header's mute button ("Sound"): 330 px of the 44×44 button box at `#constellations` and 375 px at Katawaredoki, down from 108 and 1,408 before. It is not a star or a name, and it is less than before; I list it so it is not a surprise.

**Nothing else measured changes** ([cover-before-after.jsonl](cover-before-after.jsonl), before against after on the same frames):

- `#horizon`: 0.0 of the frame changes on all three screens (the frames are pixel-equal within the threshold).
- Katawaredoki: the changes are the tree's old place (bounding box x 734 to 1424 on desktop, x 257 to 389 on the phone, x 237 to 359 on the small one); 0.0 within 45 px of the sun on all three, and the sun's centre is unchanged.
- Dawn travel (1,050 svh, 5 s in): the frame differs where the tree left it. Distance from the camera path to the tree, nearest point, from `measure.ts`: **5.25 m** desktop and **5.16 m** on the phones (the nearest is at the end, at 1,120 svh), against 2.55 and 2.59 m before ([#175's measure.json](../m06-16/measure.json), same GLB). `horizonTravel.test.ts` passes.
- The other travels: 8.24 m (desktop) and 8.69 m (phones) from the tree to Katawaredoki and to `#constellations`, against 7.00 and 7.48 m.
- The night sky fits the screen on all three (`stars fit` true), as before.

## Opening stills

**The tree shows in them, so they were redone.** With the tree hidden, 41,045 px of the 2160×900 wide frame, 22,919 of the narrow and 3,169 of the portrait one change; it is the leafy crown at the right edge. The stills were redone by the [scene-still method](../m03/scene-still/REVIEW.md#the-stills) ([stills.mjs](stills.mjs): reduced motion, the page's text hidden, 1440×600 at 1.5, 768×549 at 2 and 390×867 at 2, then `avifenc -q 45 -s 0 -y 420 -d 8 --ignore-exif --ignore-xmp --ignore-icc`; no Exif, XMP or colour profile). The method was checked first: a capture of today's scene against the committed stills gives a mean difference of 4.25, 2.91 and 3.09 of 255 (the encoding's own loss is the same size); the committed stills against the new scene give 8.14, 4.82 and 3.28.

| Still | Before | After |
|---|---:|---:|
| `hero-wide.avif` | 149,686 B | 152,835 B |
| `hero-narrow.avif` | 44,527 B | 45,401 B |
| `hero-portrait.avif` | 60,337 B | 59,980 B |

## Boards

Top row before, bottom row after. Columns: Katawaredoki, `#constellations`, `#horizon`, the dawn travel at 1,050 svh (not on the 360×640 board). Page text on, reduced motion on except in the travel.

- [board-1440.jpg](board-1440.jpg), [board-390.jpg](board-390.jpg), [board-360.jpg](board-360.jpg).
- [jobs-today.json](jobs-today.json), [jobs-new.json](jobs-new.json) and [results.json](results.json) (the boxes of every star, name, header and Horizon text) are the capture's inputs and outputs.

## Not verified

- No real phone, Safari or Firefox; headless Brave only (S6's work).
- The 360×640 dawn travel was not captured (#175 did not either).
- The stills are checked against my capture, not against the live page on every window size the CSS picks them for.
