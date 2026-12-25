# The character: his own face, a body that breathes, cloth that folds

Samples of 2026-12-25, against `main` at `47d6254`, both under the post effects that were being prepared at the same time. The proportions of the head were set again from the references CHAR-001 to CHAR-003 ([matrix](../../references/reference-matrix.md)); the photographs are not in the repository. The game model of Kamisato Ayato is the reference for finish only (D15): nothing of it was copied, and no image of it is here. The owner found the jaw and chin of the first round too angular; they accepted this one for now, with more work to come (a lower hat, calmer eyes, the short hair at the temple, a darker skin).

Before is on top. In the site, at the profile and at the horizon, desktop and a phone-sized window:

![Profile and horizon, before and after](profile-horizon.webp)
![The same on a phone-sized window](profile-horizon-phone.webp)

On a plain background, in the light of the profile and in the light of the horizon:

![Daylight, before and after](studio-day.webp)
![Dawn, before and after](studio-dawn.webp)

After only: at rest, with the flower, the hand at the brim with a smile, lying down.

![Expressions](expressions.webp)

The cloth, before and after:

![Jacket, shirt, tie and trousers](fabrics.webp)

After only: four moments of `Idle`, four of `LookAtSakura`, and the hem of the jacket every half second or so in the wind of the scene.

![Movement](movement.webp)

## What changed

| Part | Change |
| --- | --- |
| Proportions | Oval face that tapers to a small round chin; no corner at the jaw; shorter, straighter nose with a round tip; narrower mouth with a fuller lower lip; ear higher and a little larger; arched brows; darker eyes with less slant; warmer brown skin |
| Face | One denser surface, with wings and nostrils, sockets, philtrum, lip corners and the fold under the lip. Brows, lips and skin tones are painted in the shader, so they stay sharp up close |
| Eyes | A real eyeball behind real lids, matte. The upper lid is a shell that slides out from a fold |
| Hair | Same cut. The fade thins out over a longer way, in tone and density, as in CHAR-002 |
| Hat | A sweatband closes the gap to the head. The brim's shade ends in a curve above the cheekbone |
| Light | Skin keeps some light past the edge of the shade. At the dawn a pale fill makes the face readable |
| Movement | Chest and shoulders breathe, the shoulders a little later; he sways over his ankles; no hand or finger rests for long in any loop; the eyes lead the head; a smile lifts the cheeks |
| Jacket | Single folds where the cloth pulls, at the elbow, the waist and the armhole; thicker lapel and collar with a stitched edge; creases that deepen as the elbow bends; a hem that trails the hips and leans downwind |
| Cloths | Wool brightens at a grazing angle, worsted less, silk darkens. Fine weave on the shirt, ribs on the tie, new folds on the trousers |

## Measures

| | Before | After |
| --- | ---: | ---: |
| Triangles | 64,602 | 85,992 |
| Bones | 55 | 64 |
| GLB, bytes | 725,504 | 947,768 |
| GLB, gzip -9 | 486,097 | 622,838 |
| Finger clearance: `Idle` | 13.7 mm | 13.6 mm |
| `LookAtSakura` | 15.8 mm | 13.7 mm |
| `LyingDown` | 5.4 mm | 6.4 mm |
| `Walk` | 8.5 mm | 15.3 mm |
| Transitions between clips | not measured | 11.4 mm |

GPU, milliseconds a frame: medians over rounds that alternate before and after, one browser, same canvas size. The difference is the median of the paired differences.

| | Rounds | Before | After | Difference |
| --- | ---: | ---: | ---: | ---: |
| Profile, 1440x900 | 8 | 16.40 | 16.68 | +0.28 |
| Horizon, 1440x900 | 8 | 11.49 | 11.74 | +0.24 |
| Profile, 390x844 | 4 | 7.58 | 7.86 | +0.28 |
| Horizon, 390x844 | 4 | 6.90 | 7.17 | +0.28 |

Three of the sixteen desktop pairs were off by more than 1 ms either way, from other work on the computer. "390x844" is a window of that size on this computer, not a phone.

- Clearances: [clearance.py](../m06-32/clearance.py), every third frame; transitions at a quarter, half and three quarters of the blend. They do not include the lean of the hem, which is in the shader.
- The four clips close with no jump. The feet do not move in `Idle` and `LookAtSakura`.
- With "Pause motion", two captures 2.5 s apart are identical at the profile and at the horizon.
- With the hat on, no vertex of the head or the hair is outside the crown; the least distance is 3.8 mm.
- Shimmer: with the camera moved by half a pixel at the size of the profile, the mean error is the same as before (1.8 of 255).

## What still falls short

- Simpler than the finish reference: the hair is a mass with drawn strands, and the skin has no fine relief.
- The front of the face rests on one small, dim photograph and one tilted one: its width is less certain than the profile.
- Folds do not move, except the creases of the elbow. The tie does not move either.
- Fingertips show their facets in a close-up. The file is at its size limit.
