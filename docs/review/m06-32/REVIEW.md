# The character's polish

Issues #207 to #213 and #215, in one pass, on 2026-12-24, against `main` at `55983ae`, then moved on top of `41600b5`. The owner saw each round and approved the last one.

On each board, before is on the left or on top. The "after" captures of the site also show the scenery that reached `main` in between.

![Close-up and opening, before and after](site-day.jpg)
![Night and dawn, before and after](site-dusk-night.jpg)
![The model in Blender, before and after](model.jpg)

## What changed

| Issue | Change |
| --- | --- |
| #207 tie, collar | One flow of cloth: the blade is gathered inside the mouth of the knot, almost level with its front, dimple and pleats included, and settles on the chest lower down; silk rib in the shader. Shirt collar closed around the knot on a neck band, collar and lapel meeting in one notch |
| #208 deformation | Folds at the elbow, a fuller elbow and sleeve head. The skin weights did not change |
| #209 hands | Wider palm, tapered fingers, marked knuckles; a softer hand on the flower |
| #210 fabric | Cut of the owner's own jacket (sixth round): centre back seam, back panels, side seams, front darts, two-piece sleeve, welted pockets with a rounded flap, four cuff buttons in a row; herringbone and straw weave drawn in the shader, with no texture and no UVs |
| #211 face | Larger eyes, an iris in bands (dark under the lid, warm below), a lash line that thickens outwards, an ear with helix, antihelix, concha, tragus and lobe, proportions from the owner's photographs (third round); lids 28% closed at the flower instead of 50%; the step in the hair is gone; new fringe |
| #212 details | Hat a little darker, with a bound brim, stitched band and bow; welt, toe cap and laces; rounded cuffs |
| #213 materials | Eyes, lips with tie, jacket and hat band have their own |
| #215 light | A soft light that only he receives: from ahead of him by day, from the camera's side at night. Off at the golden hour, the sunset and the dawn |

## Measures

| | Before | After |
| --- | ---: | ---: |
| Front of the face in C1, L\* (side) | 51.9 (61.5) | 63.4 (62.5) |
| Fingertip to the flower's centre | 14.8 mm | 14.6 mm |
| Finger clearance: Idle | 9.5 mm | 9.5 mm |
| LookAtSakura | 16.0 mm | 16.1 mm |
| LyingDown | 4.1 mm | 5.4 mm |
| Walk | 8.3 mm | 8.3 mm |
| Triangles | 45,828 | 63,858 |
| GLB, bytes | 505,088 | 666,656 |
| GLB, gzip -9 | 327,969 | 450,161 |
| Draw calls, opening / C1, 1440x900 | 57 / 43 | 63 / 49 |
| Draw calls, opening / C1, 390x844 | 39 / 28 | 42 / 31 |
| GPU, opening / C1, 1440x900 | 3.87 / 3.78 ms | 3.91 / 3.95 ms |
| GPU, opening / C1, 390x844 | 2.32 / 1.99 ms | 2.41 / 2.22 ms |

- The face is the median of a hand-placed box in the same place of both captures, not the region mask of [m06-27](../m06-27/REVIEW.md), so compare it only with itself.
- Clearances: every frame at 24 fps, with [clearance.py](clearance.py) (m06-24's `thumbs.py`, which did not know the new `jacket` material). The earlier numbers and the fingertip's are m06-24's. The blends between clips keep 11.7 mm or more.
- GPU: measured in the sixth round, on the scenery of `55983ae` and before the vent went and the fourth cuff button came (232 more triangles), median of three 0.7 s windows; C1 is the mean of two rounds in alternating order, the opening is one round, other programs open. "Phone" is a window of that size on this computer.
- At all five stops captured at 1440x900, the pixels that changed are on him or his shadow (99% of them inside his box).
- The model's previews come from [preview.py](preview.py).

## Second round: the tie, the ear and the quality bar

The owner found that the tie still read as two levels, knot over blade, and that the ear could be better, and set the in-game model of Kamisato Ayato as the level of finish to reach, not a design to copy. The reference was the game's [official character demo](https://www.youtube.com/watch?v=KxMs7IsSTgs); no frame of it is in this repository.

- Taken from it as technique: banded irises, a drawn lash line, few but clean folds in the ear.
- The dawn's outline no longer sparkles in the ear's folds, and less on the lapels: relief finer than a pixel gets none (`rimLight.ts`).
- The larger eyes of the first round had stopped the lids from closing fully; they close again (`LID_CLOSED` 44 to 50 degrees), with nothing showing through.
- Tie: 0.1 mm or more in front of the shirt; it crosses the shirt collar and the lapels only where it goes under them.
- Still short of that model: the hair and the hat are plainer, the clothes have no trim or pattern of their own, and the shading is soft, not the game's two flat tones with outlines.

## Third round: the owner's face

The owner asked for his own face, from the photographs behind CHAR-001 and CHAR-002, with light brown eyes. Compared side by side outside the repository, from the front and in profile:

- Fuller, almost straight brows (the second round had thinned them); a wider mouth with a fuller lower lip; a straight nose that projects more, with a wider base; a wider jaw at the mouth; narrower, almond eyes with a light brown iris.
- The ear leans back more, with a darker concha; the fade goes down behind it to the nape.
- Read by eye and with a grid: the front photograph is small and dim, so the widths are approximate.
- The opening's still images were captured again, since the nape is in them.

## Fourth round: eyes and jaw

The owner found that the eyes looked like plastic and that the jaw was one diagonal, and pointed again to the game's models.

- The eyes are painted, not varnished: roughness 0.28 to 0.95, so no light of the scene reflects as a white patch. The lid's shadow, the light in the lower iris and both points of light are vertex colour. Brows and lashes share that matte material.
- The jaw keeps its width down to an angle under the ear, then turns to the chin; behind the angle the skin falls back to the neck. A painted shade under it separates face and neck in any light. The bridge of the nose and the edge of the lips are softer.
- Lids still close, and the opening's still images were captured again.

## Fifth round: nose, and a hair that was turned down

- Nose: a flat front plane instead of a ridge, so the light no longer cuts the bridge in two; a rounder tip and clearer wings.
- The dawn's outline no longer lights the skin under the chin, where it drew a pale band on the neck in the fourth round (`rimLight.ts`).
- The owner said that his hair is curly. Two versions were tried, thick coils and thin curled strands, and he chose to keep the hair of the fourth round.

## Sixth round: the jacket

The owner gave photographs of the back and then the front of his own jacket, which stay outside the repository.

- Cut: the back panels start at the armhole and enter at the waist (they used to start in the middle of the cloth); a side seam runs through the pocket; a dart on each front; the sleeve has a seam behind, down to the four cuff buttons, as the owner said (there were three); the pocket has two thin welts and a wider flap, square behind and rounded in front, without topstitching. The seams are thin lines, not grooves.
- Cloth: the herringbone is finer, with a mixed yarn. It is still about twice its real size (an estimate), or the close-up could not show it.
- Front: a notch lapel, with the collar's seam running down to the notch (it was a flat-topped lapel with a gap under the collar), and no topstitching or buttonhole on it; three larger copper buttons, wider apart, with a rim and four holes; a larger, slanted chest pocket; round front corners at the hem.
- Colour: from the decision on C-01 toward the greyer brown of the photographs, by eye, since their light is uneven (`#5a4b3f` to `#62564f`).
- The dawn's outline skips more of the fine relief, since the new seams drew white lines on the chest.
- The back has no vent, as the owner confirmed: the centre seam runs whole to the hem.

## Not done, or not checked

- The front of the face in C1 was measured in the first round and not again.
- The clearance between collar, shirt and jacket was looked at, not measured. The tie's was measured in the rest pose only.
- The elbow's cross-section was not measured, and the posture of Idle and Walk did not change.
- The night on a phone (#99) was not captured; the light only reaches him, not the rise or the lake.
- A real phone, Safari and Firefox (#180).
- Whether the face still looks like the owner: only the owner can say.
